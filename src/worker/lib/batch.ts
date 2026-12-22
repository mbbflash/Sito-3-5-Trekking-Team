// Scritture che valgono solo se quello che si è letto prima è ancora vero (change accessi-chiusi-insieme).

type Valore = string | number | null;

/** Condizione SQL con i suoi valori, per esempio `EXISTS (SELECT 1 FROM utenti WHERE id = ? AND hash = ?)`. */
export interface Condizione {
  sql: string;
  valori: Valore[];
}

/** Tutte le condizioni insieme. */
export const tutte = (...c: Condizione[]): Condizione => ({
  sql: c.map((x) => `(${x.sql})`).join(' AND '),
  valori: c.flatMap((x) => x.valori),
});

/**
 * Esegue le istruzioni in una sola transazione, ma solo se la condizione è vera in quel momento: altrimenti non cambia
 * niente e restituisce null. La prima istruzione legge un JSON apposta non valido quando la condizione è falsa, e in D1
 * un errore dentro un batch annulla tutto il batch.
 */
export async function batchSe(
  db: D1Database,
  se: Condizione,
  istruzioni: D1PreparedStatement[],
): Promise<D1Result[] | null> {
  const guardia = db
    .prepare(`SELECT json(CASE WHEN ${se.sql} THEN '1' ELSE 'condizione non vera' END) AS ok`)
    .bind(...se.valori);
  try {
    return (await db.batch([guardia, ...istruzioni])).slice(1);
  } catch (e) {
    if (e instanceof Error && /malformed JSON/i.test(e.message)) return null;
    throw e;
  }
}
