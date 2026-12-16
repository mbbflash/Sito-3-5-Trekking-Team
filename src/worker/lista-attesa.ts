import { oggiRoma } from '../shared/testo';
import { accodaSubentri } from './avvisi';

// Change lista-attesa: coda per le uscite piene, subentro automatico e conferma a tempo.

export type ModoLista = 'no' | 'tutti' | 'soci';

interface UscitaCoda {
  id: number;
  data: string;
  posti: number | null;
  lista_attesa: ModoLista;
  conferma_subentro: number;
}

/** Data e ora UTC nel formato di `datetime('now')` di SQLite. */
export function sqlUtc(d: Date): string {
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

/** L'istante UTC che corrisponde a `ora`:00 di `giorno` (YYYY-MM-DD) a Roma, ora legale compresa. */
export function oraRomaInUtc(giorno: string, ora: number): Date {
  const prova = new Date(`${giorno}T${String(ora).padStart(2, '0')}:00:00Z`);
  const aRoma = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hourCycle: 'h23' }).format(prova),
  );
  return new Date(prova.getTime() - (aRoma - ora) * 3600_000);
}

/**
 * Entro quando chi subentra deve confermare: il più vicino tra adesso + 24 ore e le 20 (Roma) del giorno prima
 * dell'uscita. `null` se quel limite è già passato: non c'è tempo per aspettare e il posto è confermato subito.
 */
export function limiteConferma(dataUscita: string, adesso = new Date()): string | null {
  const vigilia = new Date(`${dataUscita}T12:00:00Z`);
  vigilia.setUTCDate(vigilia.getUTCDate() - 1);
  const sera = oraRomaInUtc(vigilia.toISOString().slice(0, 10), 20);
  const giorno = new Date(adesso.getTime() + 24 * 3600_000);
  const limite = sera < giorno ? sera : giorno;
  return limite > adesso ? sqlUtc(limite) : null;
}

/** Posizione in coda (da 1) calcolata in SQL per la riga `i` della tabella iscrizioni. */
export const POSIZIONE_SQL = `CASE WHEN i.in_attesa = 1 THEN (SELECT COUNT(*) FROM iscrizioni j
  WHERE j.evento_id = i.evento_id AND j.in_attesa = 1 AND (j.creato < i.creato OR (j.creato = i.creato AND j.id <= i.id)))
  END`;

/**
 * Uscita al completo, da usare dentro l'istruzione che scrive l'iscrizione (change iscrizioni-atomiche): `?1` è l'id
 * dell'uscita e `?6` i posti (0 = senza limite). Contare e scrivere insieme evita che due iscrizioni simultanee
 * prendano lo stesso ultimo posto.
 */
export const PIENO_SQL = `(?6 > 0 AND (SELECT COUNT(*) FROM iscrizioni WHERE evento_id = ?1 AND in_attesa = 0
  AND disdetto IS NULL) >= ?6)`;

/** Numero di persone in coda davanti o uguali a chi è appena entrato (l'ultimo arrivato è l'ultimo della fila). */
export async function lunghezzaCoda(db: D1Database, eventoId: number): Promise<number> {
  const r = await db
    .prepare('SELECT COUNT(*) AS n FROM iscrizioni WHERE evento_id = ? AND in_attesa = 1')
    .bind(eventoId)
    .first<{ n: number }>();
  return r?.n ?? 0;
}

/**
 * Riempie i posti liberi di un'uscita con i primi della coda, in un solo statement: D1 esegue le scritture una alla
 * volta, quindi due annullamenti contemporanei non fanno subentrare più persone dei posti liberi.
 */
/** Restituisce quante persone sono passate dalla coda agli iscritti. */
export async function promuoviDaCoda(db: D1Database, eventoId: number): Promise<number> {
  const ev = await db
    .prepare('SELECT id, data, posti, lista_attesa, conferma_subentro FROM eventi_pubblicati WHERE id = ?')
    .bind(eventoId)
    .first<UscitaCoda>();
  // anche con la lista spenta dal direttivo chi era già in coda subentra quando c'è posto: spegnerla ferma solo
  // i nuovi ingressi (change iscrizioni-rifiniture)
  if (!ev || ev.data < oggiRoma()) return 0;
  const entro = ev.conferma_subentro ? limiteConferma(ev.data) : null;
  // posti vuoti = nessun limite: entra tutta la coda (LIMIT -1 in SQLite)
  const { results } = await db
    .prepare(
      `UPDATE iscrizioni SET in_attesa = 0, subentrato = datetime('now'),
              conferma_entro = CASE WHEN utente_id IS NOT NULL THEN ?3 END
       WHERE id IN (SELECT id FROM iscrizioni WHERE evento_id = ?1 AND in_attesa = 1 ORDER BY creato, id
                    LIMIT CASE WHEN ?2 IS NULL THEN -1 ELSE max(0, ?2 - (SELECT COUNT(*) FROM iscrizioni
                                                                         WHERE evento_id = ?1 AND in_attesa = 0 AND disdetto IS NULL)) END)
       RETURNING id`,
    )
    .bind(ev.id, ev.posti, entro)
    .all<{ id: number }>();
  // chi subentra riceve un'email (change avvisi-email-iscritti)
  await accodaSubentri(
    db,
    results.map((r) => r.id),
  );
  return results.length;
}

/** Cancella i subentri non confermati in tempo e passa il posto al successivo. Restituisce quanti ne ha tolti. */
export async function scadiConferme(db: D1Database): Promise<number> {
  const { results } = await db
    .prepare(
      "SELECT DISTINCT evento_id FROM iscrizioni WHERE conferma_entro IS NOT NULL AND conferma_entro < datetime('now')",
    )
    .all<{ evento_id: number }>();
  if (!results.length) return 0;
  // conteggio da RETURNING: meta.changes conterebbe anche gli avvisi email cancellati a cascata
  const tolte = await db
    .prepare(
      "DELETE FROM iscrizioni WHERE conferma_entro IS NOT NULL AND conferma_entro < datetime('now') RETURNING id",
    )
    .all();
  for (const r of results) await promuoviDaCoda(db, r.evento_id);
  return tolte.results.length;
}
