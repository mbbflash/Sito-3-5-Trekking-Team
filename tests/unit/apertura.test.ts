import { describe, expect, it } from 'vitest';
import { messaggioApertura, nonAncoraAperte, quandoApre, romaInUtc, utcInRoma } from '../../src/shared/apertura';

// Ora di apertura delle iscrizioni (change avvisami-iscrizioni): ora italiana nel pannello, UTC nel database.

describe('Conversioni tra ora italiana e UTC', () => {
  it('inverno (UTC+1) ed estate (UTC+2)', () => {
    expect(romaInUtc('2026-12-18T20:00')).toBe('2026-12-18 19:00:00');
    expect(romaInUtc('2027-07-10T20:00')).toBe('2027-07-10 18:00:00');
    expect(utcInRoma('2026-12-18 19:00:00')).toBe('2026-12-18T20:00');
    expect(utcInRoma('2027-07-10 18:00:00')).toBe('2027-07-10T20:00');
  });
  it('valori non validi', () => {
    expect(romaInUtc('')).toBeNull();
    expect(romaInUtc('domani')).toBeNull();
    expect(romaInUtc(42)).toBeNull();
    expect(utcInRoma(null)).toBe('');
  });
  it('testo per i soci', () => {
    expect(quandoApre('2026-12-18 19:00:00')).toBe('venerdì 18 dicembre alle 20:00');
    expect(messaggioApertura('2026-12-18 19:00:00')).toBe('Le iscrizioni aprono venerdì 18 dicembre alle 20:00.');
  });
  it('prima e dopo l’apertura', () => {
    const e = { iscrizioni_dal: '2026-12-18 19:00:00' };
    expect(nonAncoraAperte(e, new Date('2026-12-18T18:30:00Z'))).toBe(true);
    expect(nonAncoraAperte(e, new Date('2026-12-18T19:01:00Z'))).toBe(false);
    expect(nonAncoraAperte({ iscrizioni_dal: null })).toBe(false);
  });
});
