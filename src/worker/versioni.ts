import type { Blocco } from '../shared/blocchi';

// Storico delle versioni pubblicate e avviso "sta modificando" (change storico-pagine, spec pagine-sito).
// La versione si salva nella stessa batch della pubblicazione: o entrambe o nessuna.

export type TipoVersione = 'pagina' | 'uscita';

/** Mesi dopo cui la pulizia giornaliera cancella le versioni, tenendo sempre le ultime TENUTE di ogni pagina. */
export const MESI_VERSIONI = 24;
export const TENUTE = 10;
/** Minuti in cui l'ultimo salvataggio di un altro fa comparire l'avviso "sta modificando". */
export const MINUTI_IN_MODIFICA = 5;

/** Istruzione che salva una versione. Con `se` la versione si salva solo se la condizione SQL è vera dopo le
 *  istruzioni precedenti della batch (per esempio: la pubblicazione è andata a buon fine). */
export function salvaVersione(
  db: D1Database,
  v: {
    tipo: TipoVersione;
    rif: string;
    titolo: string;
    blocchi: Blocco[];
    nota?: string | null;
    autoreId: number | null;
  },
  se?: { sql: string; valori: unknown[] },
): D1PreparedStatement {
  const valori = [v.tipo, v.rif, v.titolo.slice(0, 200), JSON.stringify(v.blocchi), v.nota || null, v.autoreId];
  return db
    .prepare(
      `INSERT INTO versioni_pagine (tipo, rif, titolo, blocchi, nota, autore_id) SELECT ?, ?, ?, ?, ?, ? WHERE ${se ? se.sql : '1'}`,
    )
    .bind(...valori, ...(se?.valori ?? []));
}

export const cancellaVersioni = (db: D1Database, tipo: TipoVersione, rif: string): D1PreparedStatement =>
  db.prepare('DELETE FROM versioni_pagine WHERE tipo = ? AND rif = ?').bind(tipo, rif);

/** Chi ha salvato la bozza negli ultimi minuti, se non è chi sta aprendo la pagina. */
export async function inModifica(
  db: D1Database,
  da: number | null | undefined,
  dal: string | null | undefined,
  io: number,
): Promise<{ nome: string; minuti: number } | null> {
  if (!da || !dal || da === io) return null;
  const r = await db
    .prepare(
      "SELECT nome, CAST((julianday('now') - julianday(?)) * 1440 AS INTEGER) AS minuti FROM utenti WHERE id = ? AND julianday('now') - julianday(?) < ? / 1440.0",
    )
    .bind(dal, da, dal, MINUTI_IN_MODIFICA)
    .first<{ nome: string; minuti: number }>();
  return r ? { nome: r.nome || 'Un altro membro del direttivo', minuti: Math.max(0, r.minuti) } : null;
}

/** Cancella le versioni più vecchie di MESI_VERSIONI mesi, tenendo sempre le ultime TENUTE di ogni pagina. */
export async function pulisciVersioni(db: D1Database): Promise<{ versioni: number }> {
  const r = await db
    .prepare(
      `DELETE FROM versioni_pagine WHERE creato < datetime('now', ?) AND id NOT IN (
         SELECT id FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY tipo, rif ORDER BY id DESC) AS n FROM versioni_pagine)
         WHERE n <= ?)`,
    )
    .bind(`-${MESI_VERSIONI} months`, TENUTE)
    .run();
  return { versioni: r.meta.changes ?? 0 };
}
