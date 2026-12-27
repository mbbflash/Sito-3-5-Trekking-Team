import { romaInUtc } from '../shared/apertura';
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
  stato: string;
  partiti: string | null;
}

/** Data e ora UTC nel formato di `datetime('now')` di SQLite. */
export function sqlUtc(d: Date): string {
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

/** L'istante UTC che corrisponde a `ora`:00 di `giorno` (YYYY-MM-DD) a Roma, ora legale compresa. */
export function oraRomaInUtc(giorno: string, ora: number): Date {
  const utc = romaInUtc(`${giorno}T${String(ora).padStart(2, '0')}:00`);
  if (!utc) throw new Error(`Giorno non valido: ${giorno}`);
  return new Date(utc.replace(' ', 'T') + 'Z');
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
export const POSIZIONE_SQL = `CASE WHEN i.in_attesa = 1 AND i.disdetto IS NULL THEN (SELECT COUNT(*) FROM iscrizioni j
  WHERE j.evento_id = i.evento_id AND j.in_attesa = 1 AND j.disdetto IS NULL AND (j.creato < i.creato OR (j.creato = i.creato AND j.id <= i.id)))
  END`;

/** Riga in coda che può prendere un posto: non disdetta e, se è un ospite, con l'email confermata. */
function puoSubentrare(i: string): string {
  return `${i}.in_attesa = 1 AND ${i}.disdetto IS NULL AND ${i}.da_verificare = 0`;
}

/**
 * Uscita al completo, da usare dentro l'istruzione che scrive l'iscrizione (change iscrizioni-atomiche): `?1` è l'id
 * dell'uscita e `?6` i posti (0 = senza limite). Contare e scrivere insieme evita che due iscrizioni simultanee
 * prendano lo stesso ultimo posto. È piena anche un'uscita con qualcuno in coda che può subentrare: un posto appena
 * liberato è suo, non di chi arriva in quel momento (change iscrizioni-e-presenze-ferme).
 */
export const PIENO_SQL = `(?6 > 0 AND ((SELECT COUNT(*) FROM iscrizioni WHERE evento_id = ?1 AND in_attesa = 0
  AND disdetto IS NULL) >= ?6 OR EXISTS (SELECT 1 FROM iscrizioni q WHERE q.evento_id = ?1 AND ${puoSubentrare('q')})))`;

/** L'uscita è al completo per chi arriva adesso. */
export async function alCompleto(db: D1Database, eventoId: number, posti: number | null): Promise<boolean> {
  const r = await db
    .prepare(`SELECT ${PIENO_SQL} AS pieno`)
    .bind(eventoId, null, null, null, null, posti ?? 0)
    .first<{ pieno: number }>();
  return !!r?.pieno;
}

/** Numero di persone in coda davanti o uguali a chi è appena entrato (l'ultimo arrivato è l'ultimo della fila). */
export async function lunghezzaCoda(db: D1Database, eventoId: number): Promise<number> {
  const r = await db
    .prepare('SELECT COUNT(*) AS n FROM iscrizioni WHERE evento_id = ? AND in_attesa = 1 AND disdetto IS NULL')
    .bind(eventoId)
    .first<{ n: number }>();
  return r?.n ?? 0;
}

/**
 * Riempie i posti liberi di un'uscita con i primi della coda, in un solo statement: D1 esegue le scritture una alla
 * volta, quindi due annullamenti contemporanei non fanno subentrare più persone dei posti liberi. Restituisce quante
 * persone sono passate dalla coda agli iscritti.
 */
export async function promuoviDaCoda(db: D1Database, eventoId: number): Promise<number> {
  const ev = await db
    .prepare(
      'SELECT id, data, posti, lista_attesa, conferma_subentro, stato, partiti FROM eventi_pubblicati WHERE id = ?',
    )
    .bind(eventoId)
    .first<UscitaCoda>();
  // anche con la lista spenta dal direttivo chi era già in coda subentra quando c'è posto: spegnerla ferma solo
  // i nuovi ingressi (change iscrizioni-rifiniture)
  if (!ev || ev.data < oggiRoma()) return 0;
  // rimandata, annullata o già partita: la coda resta ferma (change iscrizioni-e-presenze-ferme)
  if (ev.stato !== '' || ev.partiti === ev.data) return 0;
  const entro = ev.conferma_subentro ? limiteConferma(ev.data) : null;
  // posti vuoti = nessun limite: entra tutta la coda (LIMIT -1 in SQLite)
  const { results } = await db
    .prepare(
      `UPDATE iscrizioni SET in_attesa = 0, subentrato = datetime('now'),
              conferma_entro = CASE WHEN utente_id IS NOT NULL THEN ?3 END
       WHERE id IN (SELECT q.id FROM iscrizioni q WHERE q.evento_id = ?1
                      -- l'ospite che non ha ancora confermato l'email aspetta (change ospite-conferma-posto)
                      AND ${puoSubentrare('q')} ORDER BY q.creato, q.id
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

/**
 * L'uscita torna in programma (change iscrizioni-e-presenze-ferme): chi doveva ancora confermare ha di nuovo tempo, poi i
 * posti liberi vanno alla coda, che nel frattempo era ferma.
 */
export async function riprendiCoda(db: D1Database, eventoId: number): Promise<void> {
  const data = await db.prepare('SELECT data FROM eventi_pubblicati WHERE id = ?').bind(eventoId).first<string>('data');
  if (!data) return;
  await db
    .prepare('UPDATE iscrizioni SET conferma_entro = ? WHERE evento_id = ? AND conferma_entro IS NOT NULL')
    .bind(limiteConferma(data), eventoId)
    .run();
  await promuoviDaCoda(db, eventoId);
}

/**
 * Subentri non confermati in tempo. Il + davanti a evento_id fa partire SQLite dall'indice iscrizioni_conferma, dove di
 * solito non c'è niente, invece che da tutti gli eventi (change rifiniture-backend).
 */
export const SCADUTA_SQL = `conferma_entro IS NOT NULL AND conferma_entro < datetime('now')
         AND +evento_id IN (SELECT id FROM eventi_pubblicati WHERE stato = '')`;

/**
 * Cancella i subentri non confermati in tempo e passa il posto al successivo. Restituisce quanti ne ha tolti. Solo per le
 * uscite in programma: con una rimandata nessuno perde il posto (change iscrizioni-e-presenze-ferme).
 */
export async function scadiConferme(db: D1Database): Promise<number> {
  // ci passa ogni lettura degli eventi: quasi sempre non c'è niente da togliere, e così non si apre una scrittura
  const scaduta = await db.prepare(`SELECT 1 FROM iscrizioni WHERE ${SCADUTA_SQL} LIMIT 1`).first();
  if (!scaduta) return 0;
  // un solo comando: le uscite da riempire sono proprio quelle delle iscrizioni tolte (conteggio da RETURNING,
  // meta.changes conterebbe anche gli avvisi email cancellati a cascata)
  const { results } = await db
    .prepare(`DELETE FROM iscrizioni WHERE ${SCADUTA_SQL} RETURNING evento_id`)
    .all<{ evento_id: number }>();
  for (const evento of new Set(results.map((r) => r.evento_id))) await promuoviDaCoda(db, evento);
  return results.length;
}
