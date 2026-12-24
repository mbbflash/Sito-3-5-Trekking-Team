// Passaggio dell'archivio dei file (R2) al bucket con giurisdizione europea (change archivio-in-ue).
// FOTO è il bucket nuovo, FOTO_PRECEDENTE quello di prima, collegato solo in produzione e solo finché serve.

/** File copiati al massimo a ogni giro orario: ognuno costa tre chiamate a R2. */
export const FILE_PER_GIRO = 60;
const CHIAVE_FATTO = 'archivio_spostato';

/**
 * Archivio unico davanti ai due bucket: si legge dal nuovo e, se il file manca, dal precedente; si cancella da entrambi,
 * così un dato tolto non resta nell'altro. Scritture ed elenchi riguardano solo il nuovo.
 */
export function archivioDoppio(nuovo: R2Bucket, precedente: R2Bucket): R2Bucket {
  return new Proxy(nuovo, {
    get(bucket, nome) {
      if (nome === 'get')
        return async (chiave: string, opzioni?: R2GetOptions) =>
          (await bucket.get(chiave, opzioni)) ?? precedente.get(chiave, opzioni);
      if (nome === 'head') return async (chiave: string) => (await bucket.head(chiave)) ?? precedente.head(chiave);
      if (nome === 'delete')
        // prima il precedente: se si ferma a metà il file resta nel nuovo e la pulizia successiva ci riprova
        return async (chiavi: string | string[]) => {
          await precedente.delete(chiavi);
          await bucket.delete(chiavi);
        };
      const valore: unknown = Reflect.get(bucket, nome, bucket);
      return typeof valore === 'function' ? (valore.bind(bucket) as unknown) : valore;
    },
  });
}

/** L'ambiente con l'archivio unico al posto di FOTO. Senza bucket precedente non cambia nulla. */
export function conArchivio(env: Env): Env {
  return env.FOTO_PRECEDENTE ? { ...env, FOTO: archivioDoppio(env.FOTO, env.FOTO_PRECEDENTE) } : env;
}

async function chiavi(bucket: R2Bucket): Promise<string[]> {
  const elenco: string[] = [];
  let cursor: string | undefined;
  do {
    const r = await bucket.list({ cursor });
    elenco.push(...r.objects.map((o) => o.key));
    cursor = r.truncated ? r.cursor : undefined;
  } while (cursor);
  return elenco;
}

/**
 * Copia nel bucket nuovo i file che stanno solo nel precedente, al massimo `max` per volta, senza cancellare nulla.
 * Vuole i due bucket veri, non l'archivio unico. Restituisce quanti file ha copiato e quanti ne mancano.
 */
export async function spostaArchivio(
  db: D1Database,
  nuovo: R2Bucket,
  precedente: R2Bucket,
  max = FILE_PER_GIRO,
): Promise<{ copiati: number; mancanti: number }> {
  const fatto = await db.prepare('SELECT valore FROM impostazioni WHERE chiave = ?').bind(CHIAVE_FATTO).first();
  if (fatto) return { copiati: 0, mancanti: 0 };
  const [prima, dopo] = await Promise.all([chiavi(precedente), chiavi(nuovo)]);
  const presenti = new Set(dopo);
  const daCopiare = prima.filter((k) => !presenti.has(k));
  let copiati = 0;
  for (const chiave of daCopiare.slice(0, max)) {
    const o = await precedente.get(chiave);
    if (!o) continue;
    await nuovo.put(chiave, o.body, {
      httpMetadata: o.httpMetadata,
      customMetadata: o.customMetadata,
      // R2 rifiuta la scrittura se i byte arrivati non sono quelli; i file caricati a pezzi non hanno l'MD5
      md5: o.checksums.md5,
    });
    // cancellato proprio mentre si copiava: non deve ricomparire
    if (!(await precedente.head(chiave))) await nuovo.delete(chiave);
    copiati++;
  }
  const mancanti = Math.max(0, daCopiare.length - max);
  if (!mancanti)
    await db
      .prepare(
        `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now'))
         ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
      )
      .bind(CHIAVE_FATTO, new Date().toISOString())
      .run();
  return { copiati, mancanti };
}
