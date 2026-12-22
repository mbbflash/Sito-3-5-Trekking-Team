import { describe, expect, it } from 'vitest';
import { copiaScaduta, testoValido } from '../../src/app/pwa/durata';

// Dati sul dispositivo (change dispositivo-pulito, spec pwa "Durata della copia per l'uso senza rete" e "Testi in
// preparazione legati a chi li scrive"). Il resto si prova nel browser: tests/e2e/dispositivo.spec.ts.

const ORA = Date.UTC(2026, 11, 22, 12);
const giorniFa = (n: number) => new Date(ORA - n * 864e5).toISOString();

describe('durata della copia', () => {
  it('30 giorni per un socio, 7 per il direttivo', () => {
    expect(copiaScaduta(giorniFa(8), 'socio', ORA)).toBe(false);
    expect(copiaScaduta(giorniFa(30), 'socio', ORA)).toBe(false);
    expect(copiaScaduta(giorniFa(31), 'socio', ORA)).toBe(true);
    expect(copiaScaduta(giorniFa(7), 'direttivo', ORA)).toBe(false);
    expect(copiaScaduta(giorniFa(8), 'direttivo', ORA)).toBe(true);
  });

  it('una data illeggibile vale come scaduta', () => {
    expect(copiaScaduta('', 'socio', ORA)).toBe(true);
  });
});

describe('testo in preparazione', () => {
  const testo = (utente: number | undefined, giorni: number) => ({ titolo: 'x', utente, quando: ORA - giorni * 864e5 });

  it('lo rivede solo chi lo ha scritto, entro 30 giorni', () => {
    expect(testoValido(testo(1, 2), 1, ORA)).toMatchObject({ titolo: 'x' });
    expect(testoValido(testo(1, 2), 2, ORA)).toBeNull();
    expect(testoValido(testo(1, 31), 1, ORA)).toBeNull();
  });

  it('senza proprietario o senza data non vale', () => {
    expect(testoValido(testo(undefined, 1), 1, ORA)).toBeNull();
    expect(testoValido({ titolo: 'x', utente: 1 }, 1, ORA)).toBeNull();
    expect(testoValido(null, 1, ORA)).toBeNull();
    expect(testoValido('testo', 1, ORA)).toBeNull();
  });
});
