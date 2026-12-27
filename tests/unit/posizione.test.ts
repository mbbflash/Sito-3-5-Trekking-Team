import { describe, expect, it } from 'vitest';
import { esito } from '../../src/app/pwa/esito-coda';
import {
  diradare,
  kmCumulati,
  linkSms,
  mancano,
  passaggi,
  proiezione,
  scala,
  scegliPassaggio,
  testoPosizione,
} from '../../src/shared/posizione';
import type { PuntoTraccia } from '../../src/shared/traccia';

// "Dove sono?", SMS con la posizione e coda delle azioni senza rete (change uscita-senza-rete). Coordinate inventate.

/** Traccia verso nord: ogni passo di 0,001° di latitudine è circa 111 m. */
const traccia = (quote: (number | null)[]): PuntoTraccia[] =>
  quote.map((ele, i) => ({ lat: 44 + i * 0.001, lon: 10.5, ele }));

/** Passaggio senza un km precedente. */
const sullaTraccia = (p: PuntoTraccia[], km: number[], pos: { lat: number; lon: number }) =>
  scegliPassaggio(passaggi(p, km, pos), null);

describe('dove sono sul percorso', () => {
  const punti = traccia([500, 550, 600, 650, 700, 650]);
  const km = kmCumulati(punti);

  it('somma i km di ogni punto', () => {
    expect(km[0]).toBe(0);
    expect(km[5]).toBeCloseTo(0.556, 2);
  });

  it('trova il punto più vicino anche in mezzo a un tratto', () => {
    // a metà tra il secondo e il terzo punto, 30 m a est della traccia
    const pos = { lat: 44.0015, lon: 10.5 + 30 / (111_320 * Math.cos((44 * Math.PI) / 180)) };
    const s = sullaTraccia(punti, km, pos);
    expect(s?.km).toBeCloseTo(0.1668, 3);
    expect(s?.distanza).toBeCloseTo(30, 0);
    expect(s?.quota).toBeCloseTo(575, 0);
  });

  it('fuori traccia dice quanto si è lontani', () => {
    const s = sullaTraccia(punti, km, { lat: 43.9969, lon: 10.5 });
    expect(s?.km).toBe(0);
    expect(s?.distanza).toBeGreaterThan(330);
    expect(s?.distanza).toBeLessThan(360);
  });

  it('andata e ritorno sullo stesso sentiero: il km segue il cammino (change senza-rete-affidabile)', () => {
    const andata = traccia(Array.from({ length: 41 }, () => null));
    const ar = [...andata, ...andata.slice(0, -1).toReversed()];
    const kmAr = kmCumulati(ar);
    const totale = kmAr.at(-1) ?? 0;
    const a = (i: number) => ({ lat: 44 + i * 0.001, lon: 10.50005 });
    expect(passaggi(ar, kmAr, a(10)).map((x) => x.km.toFixed(2))).toEqual(['1.11', (totale - 1.112).toFixed(2)]);
    // si sale fino in cima e si torna: ogni lettura parte dalla precedente
    let ultimo: number | null = null;
    const letti = [5, 15, 25, 35, 39, 40, 38, 30, 20, 10, 0].map((i) => {
      ultimo = scegliPassaggio(passaggi(ar, kmAr, a(i)), ultimo)?.km ?? null;
      return ultimo ?? 0;
    });
    expect(letti).toEqual(letti.toSorted((x, y) => x - y));
    expect(letti.at(-1)).toBeCloseTo(totale, 1);
  });

  it('un passo indietro non fa saltare al ritorno', () => {
    const vicini = [
      { km: 1, distanza: 3, quota: null },
      { km: 9, distanza: 3, quota: null },
    ];
    expect(scegliPassaggio(vicini, 1.2)?.km).toBe(1);
    expect(scegliPassaggio(vicini, 7)?.km).toBe(9);
    expect(scegliPassaggio([], 1)).toBeNull();
  });

  it('calcola km e salita che mancano dal punto in cui si è, senza il rumore', () => {
    const profilo: [number, number][] = [
      [0, 500],
      [1, 600],
      [1.5, 601],
      [2, 600],
      [3, 800],
      [4, 700],
    ];
    expect(mancano(profilo, 4, 1)).toEqual({ km: 3, salita: 200, discesa: 100 });
    // a metà del primo tratto la quota è 550: mancano 50 m per arrivare a 600 e poi 200
    expect(mancano(profilo, 4, 0.5)).toEqual({ km: 3.5, salita: 250, discesa: 100 });
    expect(mancano([], 4, 1)).toEqual({ km: 3, salita: null, discesa: null });
  });

  it('disegna con la stessa scala in orizzontale e in verticale, nord in alto', () => {
    const quadrato = [
      { lat: 44, lon: 10 },
      { lat: 44.01, lon: 10 + 0.01 / Math.cos((44.005 * Math.PI) / 180) },
    ];
    const { xy, metriPerUnita } = proiezione(quadrato, { larghezza: 120, altezza: 120, margine: 10 });
    const [x0, y0] = xy(quadrato[0] as { lat: number; lon: number });
    const [x1, y1] = xy(quadrato[1] as { lat: number; lon: number });
    expect(x1 - x0).toBeCloseTo(100, 0);
    // più a nord, più in alto; un grado di latitudine è un po' più corto di uno di longitudine all'equatore
    expect((y0 - y1) / (x1 - x0)).toBeCloseTo(110_574 / 111_320, 3);
    expect(metriPerUnita).toBeCloseTo(11.13, 1);
  });

  it('sceglie una scala tonda', () => {
    expect(scala(10, 80)).toEqual({ unita: 50, testo: '500 m' });
    expect(scala(30, 80)).toEqual({ unita: 2000 / 30, testo: '2 km' });
  });

  it('dirada i punti tenendo primo e ultimo', () => {
    const d = diradare(
      Array.from({ length: 1001 }, (_, i) => i),
      11,
    );
    expect(d).toEqual([0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]);
  });
});

describe('manda la mia posizione', () => {
  it('prepara un SMS con coordinate e link a Maps', () => {
    const t = testoPosizione({ lat: 44.123456, lon: 10.654321 }, 12.4);
    expect(t).toBe(
      'Sono qui: 44.12346, 10.65432 (precisione circa 12 m). https://maps.google.com/?q=44.12346,10.65432',
    );
    expect(linkSms('3331234567', 'a b')).toBe('sms:3331234567?&body=a%20b');
    expect(linkSms(null, 'x')).toBe('sms:?&body=x');
  });
});

describe('coda delle azioni senza rete', () => {
  it('decide cosa fare dalla risposta del server', () => {
    expect(esito(200)).toBe('inviata');
    expect(esito(204)).toBe('inviata');
    expect(esito(401)).toBe('sessione');
    expect(esito(400)).toBe('rifiutata');
    expect(esito(403)).toBe('rifiutata');
    expect(esito(404)).toBe('rifiutata');
    expect(esito(408)).toBe('riprova');
    expect(esito(429)).toBe('riprova');
    expect(esito(500)).toBe('riprova');
    expect(esito(503)).toBe('riprova');
  });
});
