/** Salva un valore della tabella `impostazioni`: istruzione da eseguire da sola con `.run()` o dentro un batch. */
export const salvaImpostazione = (db: D1Database, chiave: string, valore: string): D1PreparedStatement =>
  db
    .prepare(
      `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now'))
       ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
    )
    .bind(chiave, valore);

export async function leggiImpostazione(db: D1Database, chiave: string): Promise<string | null> {
  const r = await db
    .prepare('SELECT valore FROM impostazioni WHERE chiave = ?')
    .bind(chiave)
    .first<{ valore: string }>();
  return r?.valore ?? null;
}
