// Foto dell'archivio R2 (change manutenzione-codice, spec pagine-uscite "Foto dalla cache", "Foto non usate",
// "Eliminazione delle foto non usate"). Nessuna pulizia automatica: le foto non usate le elimina il direttivo.

/** Giorni di margine: una foto più recente può essere in una bozza salvata solo sul dispositivo di chi la modifica. */
export const GIORNI_MARGINE = 7;
/** Foto mostrate al massimo per volta. */
const MAX_ELENCO = 300;
/** Pagine di `list` lette al massimo (1000 oggetti ciascuna). */
const MAX_PAGINE = 5;

/**
 * Dove si scrive `/foto/<nome>`: blocchi delle pagine e delle uscite, versioni salvate, descrizioni, avvisi e valori
 * delle impostazioni. Una funzione nuova che salva foto altrove va aggiunta qui.
 */
const SORGENTI = [
  'SELECT pagina AS t FROM eventi WHERE pagina IS NOT NULL',
  'SELECT pagina_bozza AS t FROM eventi WHERE pagina_bozza IS NOT NULL',
  'SELECT descrizione AS t FROM eventi WHERE descrizione IS NOT NULL',
  'SELECT bozza AS t FROM pagine WHERE bozza IS NOT NULL',
  'SELECT pubblicata AS t FROM pagine WHERE pubblicata IS NOT NULL',
  'SELECT blocchi AS t FROM versioni_pagine',
  'SELECT testo AS t FROM avvisi',
  'SELECT valore AS t FROM impostazioni',
];

const NOME = /^[a-z0-9-]+\.(jpg|png|webp)$/;

/** Nomi delle foto usate da qualche parte nel database. */
export async function fotoUsate(db: D1Database): Promise<Set<string>> {
  const usate = new Set<string>();
  const risultati = await db.batch(SORGENTI.map((q) => db.prepare(q)));
  for (const r of risultati)
    for (const riga of r.results as { t: string | null }[])
      for (const m of String(riga.t ?? '').matchAll(/\/foto\/([a-z0-9-]+\.(?:jpg|png|webp))/g))
        if (m[1]) usate.add(m[1]);
  return usate;
}

export interface FotoNonUsata {
  nome: string;
  /** indirizzo della foto, /foto/<nome> */
  url: string;
  dimensione: number;
  /** data di caricamento ISO */
  caricata: string;
}

/** Caricate dopo questo momento = troppo recenti. `adesso` si sposta solo nei test. */
const limite = (adesso: number) => adesso - GIORNI_MARGINE * 864e5;

/** Foto in R2 caricate da più di 7 giorni e non usate, dalla più vecchia. */
export async function fotoNonUsate(
  bucket: R2Bucket,
  db: D1Database,
  adesso = Date.now(),
): Promise<{ foto: FotoNonUsata[]; totale: number; spazio: number }> {
  const usate = await fotoUsate(db);
  const tutte: FotoNonUsata[] = [];
  let cursore: string | undefined;
  for (let i = 0; i < MAX_PAGINE; i++) {
    const r = await bucket.list({ prefix: 'foto/', cursor: cursore, limit: 1000 });
    for (const o of r.objects) {
      const nome = o.key.slice('foto/'.length);
      if (!NOME.test(nome) || usate.has(nome) || o.uploaded.getTime() > limite(adesso)) continue;
      tutte.push({ nome, url: '/foto/' + nome, dimensione: o.size, caricata: o.uploaded.toISOString() });
    }
    if (!r.truncated) break;
    cursore = r.cursor;
  }
  tutte.sort((a, b) => a.caricata.localeCompare(b.caricata) || a.nome.localeCompare(b.nome));
  return {
    foto: tutte.slice(0, MAX_ELENCO),
    totale: tutte.length,
    spazio: tutte.reduce((s, f) => s + f.dimensione, 0),
  };
}

/** Elimina la foto se è ancora non usata e non recente. Restituisce un messaggio d'errore o null. */
export async function eliminaFoto(
  bucket: R2Bucket,
  db: D1Database,
  nome: string,
  origine: string,
  adesso = Date.now(),
): Promise<string | null> {
  if (!NOME.test(nome)) return 'Nome della foto non valido.';
  const o = await bucket.head('foto/' + nome);
  if (!o) return 'Foto non trovata.';
  if (o.uploaded.getTime() > limite(adesso)) return `La foto è stata caricata da meno di ${GIORNI_MARGINE} giorni.`;
  if ((await fotoUsate(db)).has(nome)) return 'La foto è di nuovo usata in una pagina: non è stata eliminata.';
  await bucket.delete('foto/' + nome);
  await caches.default.delete(new URL('/foto/' + nome, origine).toString());
  return null;
}

/** Risposta di GET /foto/:nome, dalla cache di Cloudflare quando c'è (spec pagine-uscite "Foto dalla cache"). */
export async function serviFoto(
  bucket: R2Bucket,
  nome: string,
  richiesta: Request,
  attendi: (p: Promise<unknown>) => void,
): Promise<Response> {
  const chiave = new Request(new URL(new URL(richiesta.url).pathname, richiesta.url).toString());
  const inCache = await caches.default.match(chiave);
  if (inCache) return inCache;
  const o = await bucket.get('foto/' + nome);
  if (!o) return new Response('Foto non trovata', { status: 404 });
  const risposta = new Response(o.body, {
    headers: {
      'content-type': o.httpMetadata?.contentType || 'image/jpeg',
      'cache-control': 'public, max-age=31536000, immutable',
      etag: o.httpEtag,
    },
  });
  attendi(caches.default.put(chiave, risposta.clone()));
  return risposta;
}
