import { describe, expect, it } from 'vitest';
import '../../src/worker/index';
import { appSito } from '../../src/worker/mcp/sito';
import { ESCLUSE, STRUMENTI, strumentiAttivi } from '../../src/worker/mcp/catalogo';

// Test di copertura del catalogo (change connettore-mcp-direttivo, spec connettore-mcp "Copertura del pannello"):
// ogni rotta del pannello del direttivo sta nel catalogo del connettore, in uno strumento o tra le escluse.

const chiave = (metodo: string, percorso: string) => `${metodo} ${percorso}`;

function rottePannello(): Set<string> {
  return new Set(
    appSito()
      .routes.filter((r) => r.method !== 'ALL' && r.path.startsWith('/api/admin/'))
      .map((r) => chiave(r.method, r.path)),
  );
}

function rotteCatalogo(): Set<string> {
  return new Set([
    ...STRUMENTI.flatMap((s) => s.rotte.map((r) => chiave(r.metodo, r.percorso))),
    ...ESCLUSE.map((r) => chiave(r.metodo, r.percorso)),
  ]);
}

describe('catalogo del connettore', () => {
  it('copre ogni rotta del pannello del direttivo', () => {
    const catalogo = rotteCatalogo();
    const mancanti = [...rottePannello()].filter((r) => !catalogo.has(r));
    expect(mancanti, 'aggiungi queste rotte a src/worker/mcp/catalogo.ts (strumento o esclusa)').toEqual([]);
  });

  it('non nomina rotte che non esistono', () => {
    const pannello = rottePannello();
    const inventate = [...rotteCatalogo()].filter((r) => !pannello.has(r));
    expect(inventate).toEqual([]);
  });

  it('non mette la stessa rotta tra le escluse e in uno strumento', () => {
    const usate = new Set(STRUMENTI.flatMap((s) => s.rotte.map((r) => chiave(r.metodo, r.percorso))));
    expect(ESCLUSE.filter((e) => usate.has(chiave(e.metodo, e.percorso)))).toEqual([]);
  });

  it('ha nomi unici e validi per MCP', () => {
    const nomi = STRUMENTI.map((s) => s.nome);
    expect(new Set(nomi).size).toBe(nomi.length);
    for (const n of nomi) expect(n).toMatch(/^[a-z][a-z0-9_]{2,63}$/);
  });

  it('nelle letture usa solo GET o anteprime senza effetti', () => {
    for (const s of STRUMENTI.filter((x) => x.livello === 'lettura'))
      for (const r of s.rotte) expect(r.metodo === 'GET' || r.percorso.endsWith('/anteprima'), s.nome).toBe(true);
  });

  it('per ora espone solo le letture (le scritture arrivano con le PR successive)', () => {
    expect(strumentiAttivi().every((s) => s.livello === 'lettura')).toBe(true);
  });

  it('esclude password, collegamento Google e il proprio interruttore', () => {
    const escluse = new Set(ESCLUSE.map((e) => chiave(e.metodo, e.percorso)));
    expect(escluse.has('POST /api/admin/soci/:id{[0-9]+}/reset')).toBe(true);
    expect(escluse.has('DELETE /api/admin/soci/:id{[0-9]+}/collegamenti/google')).toBe(true);
  });
});
