import { describe, expect, it } from 'vitest';
import { FIRMA_GUIDA, MODELLI, RUOLO_GUIDA, schedeDaDisegnare } from '../../src/app/componenti/testi-social';

describe('post social (change post-social)', () => {
  it('ogni tipo ha almeno un testo proposto e i caroselli da 3 a 7 schede', () => {
    for (const t of ['annuncio', 'carosello', 'curiosita', 'consiglio'])
      expect(MODELLI.some((m) => m.tipo === t)).toBe(true);
    for (const m of MODELLI.filter((x) => x.tipo === 'carosello')) {
      expect(m.schede.length).toBeGreaterThanOrEqual(3);
      expect(m.schede.length).toBeLessThanOrEqual(7);
    }
  });
  it('il carosello ha numeri, "Scorri" sulla copertina e la scheda finale', () => {
    const s = schedeDaDisegnare(
      'carosello',
      [
        { titolo: 'A', testo: '' },
        { titolo: 'B', testo: '' },
      ],
      '',
      'storia',
    );
    expect(s.map((x) => x.numero)).toEqual(['1/3', '2/3', '3/3']);
    expect(s[0]?.scorri).toBe(true);
    expect(s[2]?.titolo).toBe('Cammina con noi');
    expect(s.map((x) => !!x.link)).toEqual([false, false, true]);
  });
  it('curiosità: una scheda con etichetta e firma', () => {
    const [s] = schedeDaDisegnare('curiosita', [{ titolo: 'T', testo: 'x' }], 'a cura di Mario', 'post');
    expect(s?.etichetta).toBe('Lo sapevi?');
    expect(s?.firma).toBe('a cura di Mario');
    expect(s?.link).toBe(false);
    expect(s?.guida).toBe(true);
  });
  it('la firma della guida resta solo nelle curiosità', () => {
    for (const tipo of ['annuncio', 'carosello', 'consiglio'] as const) {
      const s = schedeDaDisegnare(tipo, [{ titolo: 'T', testo: 'x' }], FIRMA_GUIDA, 'post', RUOLO_GUIDA);
      expect(s.every((x) => !x.firma && !x.guida && !x.ruolo)).toBe(true);
    }
    const [c] = schedeDaDisegnare('curiosita', [{ titolo: 'T', testo: 'x' }], FIRMA_GUIDA, 'storia', RUOLO_GUIDA);
    expect(c?.firma).toBe('A cura di @simonettimattiaguida');
    expect(c?.ruolo).toBe('Guida Ambientale Escursionistica');
  });
  it('senza firma niente logo della guida', () => {
    const [c] = schedeDaDisegnare('curiosita', [{ titolo: 'T', testo: 'x' }], '  ', 'post', RUOLO_GUIDA);
    expect(c?.firma).toBeUndefined();
    expect(c?.guida).toBe(false);
  });
  it('solo le didascalie delle curiosità citano la guida', () => {
    for (const m of MODELLI) expect(m.didascalia.includes('@simonettimattiaguida')).toBe(m.tipo === 'curiosita');
  });
});
