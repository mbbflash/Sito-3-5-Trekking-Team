// Change migrazioni-database: le migrazioni di migrations/, applicate in ordine a un database vuoto, devono dare
// lo stesso schema di schema.sql. Se qualcuno cambia uno dei due senza l'altro, questo test fallisce.
import { env } from 'cloudflare:workers';
import { beforeAll, describe, expect, it } from 'vitest';

function istruzioni(sql: string): string[] {
  return sql
    .replace(/--.*$/gm, '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
}

type Riga = Record<string, unknown>;

async function righe(db: D1Database, sql: string): Promise<Riga[]> {
  return (await db.prepare(sql).all<Riga>()).results;
}

// Fotografia dello schema: per ogni tabella colonne, indici e chiavi esterne, in ordine stabile.
// L'ordine delle colonne non conta: ALTER TABLE ... ADD COLUMN le mette in fondo.
async function schema(db: D1Database): Promise<Record<string, unknown>> {
  const tabelle = (
    await righe(
      db,
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations' ORDER BY name",
    )
  ).map((r) => String(r.name));
  const foto: Record<string, unknown> = {};
  for (const t of tabelle) {
    const colonne = (await righe(db, `PRAGMA table_info("${t}")`))
      .map((c) => ({ nome: c.name, tipo: c.type, obbligatoria: c.notnull, predefinito: c.dflt_value, chiave: c.pk }))
      .sort((a, b) => String(a.nome).localeCompare(String(b.nome)));
    const indici = [];
    for (const i of await righe(db, `PRAGMA index_list("${t}")`)) {
      const campi = (await righe(db, `PRAGMA index_info("${String(i.name)}")`)).map((c) => c.name);
      // gli indici automatici dei vincoli UNIQUE hanno nomi che dipendono dall'ordine di creazione
      const nome = i.origin === 'c' ? i.name : `${String(i.origin)}:${campi.join(',')}`;
      indici.push({ nome, unico: i.unique, campi });
    }
    indici.sort((a, b) => String(a.nome).localeCompare(String(b.nome)));
    const esterne = (await righe(db, `PRAGMA foreign_key_list("${t}")`))
      .map((f) => `${String(f.from)} -> ${String(f.table)}(${String(f.to)}) ${String(f.on_delete)}`)
      .sort();
    foto[t] = { colonne, indici, esterne };
  }
  // viste (change uscite-guidate): stesso nome e stessa definizione, spazi a parte
  for (const v of await righe(db, "SELECT name, sql FROM sqlite_master WHERE type = 'view' ORDER BY name"))
    foto[`vista ${String(v.name)}`] = String(v.sql)
      .replace(/\s+/g, ' ')
      .replace(/ IF NOT EXISTS/i, '');
  return foto;
}

describe('migrazioni del database', () => {
  beforeAll(async () => {
    for (const m of env.TEST_MIGRAZIONI) {
      await env.DB_MIGRAZIONI.batch(istruzioni(m.sql).map((s) => env.DB_MIGRAZIONI.prepare(s)));
    }
  });

  it('i file sono numerati NNNN_nome.sql in sequenza da 0000', () => {
    const nomi = env.TEST_MIGRAZIONI.map((m) => m.nome);
    expect(nomi.length).toBeGreaterThan(0);
    nomi.forEach((nome, i) => {
      expect(nome).toMatch(/^\d{4}_[a-z0-9_]+\.sql$/);
      expect(Number(nome.slice(0, 4))).toBe(i);
    });
  });

  it('applicate a un database vuoto danno lo stesso schema di schema.sql', async () => {
    const daMigrazioni = await schema(env.DB_MIGRAZIONI);
    const daSchema = await schema(env.DB);
    expect(Object.keys(daMigrazioni)).toEqual(Object.keys(daSchema));
    for (const t of Object.keys(daSchema)) {
      expect(daMigrazioni[t], `tabella ${t}`).toEqual(daSchema[t]);
    }
  });
});
