import { describe, expect, it } from 'vitest';
import {
  FIRMA_GUIDA,
  MODELLI,
  RIGA_GUIDA,
  RUOLO_GUIDA,
  didascaliaConFirma,
  schedeDaDisegnare,
} from '../../src/app/componenti/testi-social';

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
  it('firma della guida: a scelta su curiosità, caroselli e consigli, mai sugli annunci', () => {
    const t = [{ titolo: 'T', testo: 'x' }];
    expect(schedeDaDisegnare('curiosita', t, FIRMA_GUIDA, 'post', RUOLO_GUIDA)[0]?.guida).toBe(true);
    expect(schedeDaDisegnare('consiglio', t, FIRMA_GUIDA, 'post', RUOLO_GUIDA)[0]?.guida).toBe(false);
    expect(schedeDaDisegnare('consiglio', t, FIRMA_GUIDA, 'post', RUOLO_GUIDA, true)[0]?.firma).toBe(FIRMA_GUIDA);
    expect(schedeDaDisegnare('curiosita', t, FIRMA_GUIDA, 'post', RUOLO_GUIDA, false)[0]?.firma).toBeUndefined();
    const a = schedeDaDisegnare('annuncio', t, FIRMA_GUIDA, 'post', RUOLO_GUIDA, true);
    expect(a.every((x) => !x.firma && !x.guida)).toBe(true);
    const c = schedeDaDisegnare('carosello', [...t, ...t], FIRMA_GUIDA, 'post', RUOLO_GUIDA, true);
    expect(c.map((x) => x.guida)).toEqual([true, true, false]);
  });
  it('senza testo di firma niente logo della guida', () => {
    const [c] = schedeDaDisegnare('curiosita', [{ titolo: 'T', testo: 'x' }], '  ', 'post', RUOLO_GUIDA);
    expect(c?.firma).toBeUndefined();
    expect(c?.guida).toBe(false);
  });
  it('la riga della guida in didascalia si aggiunge prima degli hashtag e si toglie', () => {
    const d = 'Ciao\n\n#a #b';
    const con = didascaliaConFirma(d, true);
    expect(con).toBe(`Ciao\n\n${RIGA_GUIDA}\n\n#a #b`);
    expect(didascaliaConFirma(con, true)).toBe(con);
    expect(didascaliaConFirma(con, false)).toBe(d);
    for (const m of MODELLI) expect(m.didascalia.includes('@simonettimattiaguida')).toBe(false);
  });
});
