// SEGNAPOSTO: sostituito dal registro comune degli interruttori (src/shared/funzioni.ts) quando arriva in main.
// Valore in impostazioni con chiave "funzione:<chiave>", '1' o '0', riga assente = accesa.
export async function funzioneAccesa(db: D1Database, chiave: string): Promise<boolean> {
  const r = await db
    .prepare('SELECT valore FROM impostazioni WHERE chiave = ?')
    .bind(`funzione:${chiave}`)
    .first<{ valore: string }>();
  return r ? r.valore === '1' : true;
}
