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

  it('attiva ogni irreversibile con il riepilogo per la pagina di conferma e il soggetto per l avviso', () => {
    const irreversibili = STRUMENTI.filter((s) => s.livello === 'irreversibile');
    expect(irreversibili.length).toBeGreaterThan(10);
    for (const s of irreversibili) {
      expect(typeof s.richiesta, s.nome).toBe('function');
      expect(typeof s.riepilogo, s.nome).toBe('function');
      expect(typeof s.oggetto, s.nome).toBe('function');
    }
  });

  it('segna come invio di gruppo comunicazioni, annullamenti e inviti a tutti', () => {
    for (const nome of ['invia_comunicazione', 'annulla_evento', 'invito_primo_accesso_a_tutti'])
      expect(STRUMENTI.find((s) => s.nome === nome)?.gruppo, nome).toBe(true);
  });

  it('ogni scrittura dice come si annulla, o perché non si può', () => {
    for (const s of strumentiAttivi().filter((x) => x.livello === 'scrittura')) {
      expect(s.annulla, s.nome).toBeDefined();
      if (s.annulla && 'no' in s.annulla) expect(s.annulla.no.length, s.nome).toBeGreaterThan(10);
    }
  });

  it("ogni importante ha il riepilogo dell'anteprima", () => {
    for (const s of strumentiAttivi().filter((x) => x.livello === 'importante'))
      expect(typeof s.riepilogo, s.nome).toBe('function');
  });

  it('fa confermare nel sito accessi, soldi, contatti e le email agli iscritti', () => {
    const di = (nome: string) => STRUMENTI.find((s) => s.nome === nome);
    for (const nome of ['nuovo_socio', 'email_socio', 'paypal', 'contatti'])
      expect(di(nome)?.confermaSito, nome).toBe(true);
    for (const nome of ['modifica_evento', 'stato_evento'])
      expect(typeof di(nome)?.confermaSito, nome).toBe('function');
    // gli altri del direttivo ricevono l'avviso per accessi e pagamenti
    for (const nome of ['nuovo_socio', 'email_socio', 'paypal'])
      expect(typeof di(nome)?.oggetto, nome).toBe('function');
  });

  it('manda alle rotte solo campi che il loro schema conosce', () => {
    // i campi che servono solo a trovare la rotta (id nel percorso) non arrivano nel corpo
    const soloPercorso = new Set(['id', 'evento_id', 'iscrizione_id', 'cosa', 'azione', 'da', 'codice']);
    for (const s of strumentiAttivi().filter((x) => x.corpo)) {
      const noti = new Set(Object.keys(s.corpo?.shape ?? {}));
      const ignoti = Object.keys(s.input.shape).filter((k) => !soloPercorso.has(k) && !noti.has(k));
      expect(ignoti, s.nome).toEqual([]);
    }
  });

  it('non lascia toccare all assistente il ruolo Direttivo né la disattivazione', () => {
    const socio = STRUMENTI.find((s) => s.nome === 'modifica_socio');
    expect(Object.keys(socio?.input.shape ?? {})).not.toContain('direttivo');
    expect(Object.keys(socio?.input.shape ?? {})).not.toContain('attivo');
    expect(Object.keys(socio?.input.shape ?? {})).not.toContain('ruolo');
  });

  it('esclude password, collegamento Google e il proprio interruttore', () => {
    const escluse = new Set(ESCLUSE.map((e) => chiave(e.metodo, e.percorso)));
    expect(escluse.has('POST /api/admin/soci/:id{[0-9]+}/reset')).toBe(true);
    expect(escluse.has('DELETE /api/admin/soci/:id{[0-9]+}/collegamenti/google')).toBe(true);
  });
});
