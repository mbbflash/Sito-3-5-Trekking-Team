import { describe, expect, it } from 'vitest';
import { conTipo, daIgnorare, pulisciMessaggio, tipoErrore } from '../../src/shared/errori';

// Revisione del 16 dicembre (B17): telefoni con spazi o +39 e codici fiscali non finiscono nel registro degli errori.
// Dati inventati.
describe('testi degli errori ripuliti', () => {
  it('toglie telefoni scritti a gruppi e codici fiscali', () => {
    expect(pulisciMessaggio('Errore per +39 333 123 4567 e 0583.123456')).toBe('Errore per <numero> e <numero>');
    expect(pulisciMessaggio('Socio RSSMRA80A01H501U non trovato')).toBe('Socio <codice> non trovato');
  });

  // change limiti-moduli-pubblici
  it('un testo enorme si guarda solo all’inizio, senza lasciare a metà un indirizzo', () => {
    const inizio = Date.now();
    expect(pulisciMessaggio('1-'.repeat(500_000)).length).toBeLessThanOrEqual(300);
    expect(pulisciMessaggio('a@'.repeat(500_000)).length).toBeLessThanOrEqual(300);
    expect(Date.now() - inizio).toBeLessThan(1000);
    const m = pulisciMessaggio(`${'mario@esempio.it '.repeat(117)}mario.rossi@esempio.it e altro testo`);
    expect(m).not.toContain('mario');
  });

  it('riconosce solo i tipi di errore del browser', () => {
    expect(tipoErrore('TypeError: x is undefined')).toBe('TypeError');
    expect(tipoErrore('Trusted Types: Element innerHTML')).toBe('Trusted Types');
    expect(tipoErrore('Vai su esempio.it')).toBeNull();
    expect(conTipo('RangeError', 'troppo')).toBe('RangeError: troppo');
    expect(conTipo('Vai su esempio.it', 'troppo')).toBe('troppo');
  });

  // change avvisi-errori-chiari: se cambia il testo in api.ts, qui si vede
  it('il messaggio del sito senza rete si ignora, un errore che lo contiene no', () => {
    const [codice = ''] = Object.values(
      import.meta.glob<string>('../../src/app/api.ts', { query: '?raw', import: 'default', eager: true }),
    );
    const SERVE_RETE = /SERVE_RETE = '([^']+)'/.exec(codice)?.[1] ?? '';
    expect(daIgnorare(SERVE_RETE)).toBe(true);
    expect(daIgnorare(`TypeError: ${SERVE_RETE}`)).toBe(false);
  });

  it('lascia numeri corti, righe e versioni', () => {
    expect(pulisciMessaggio('x is undefined at main.js:12:345 (v2.1.3)')).toBe(
      'x is undefined at main.js:12:345 (v2.1.3)',
    );
    expect(pulisciMessaggio('Posti 12 su 30')).toBe('Posti 12 su 30');
  });
});
