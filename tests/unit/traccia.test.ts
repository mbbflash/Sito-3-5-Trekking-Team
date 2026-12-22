import { describe, expect, it } from 'vitest';
import { pulisciBlocchi } from '../../src/shared/blocchi';
import { controllaPagina } from '../../src/shared/controlli-pagina';
import {
  PUNTI_PROFILO,
  distanzaKm,
  gpxPubblico,
  pulisciProfilo,
  riassumi,
  soloPercorso,
  type PuntoTraccia,
} from '../../src/shared/traccia';

// Calcoli del blocco Traccia GPX (change traccia-gpx, spec pagine-uscite). Coordinate inventate.

/** Traccia verso nord: ogni passo di 0,001° di latitudine è circa 111 m. */
const traccia = (quote: (number | null)[]): PuntoTraccia[] =>
  quote.map((ele, i) => ({ lat: 44 + i * 0.001, lon: 10.5, ele }));

describe('traccia GPX', () => {
  it('il file da pubblicare ha solo punti e quote (change iscrizioni-e-presenze-ferme)', () => {
    const g = gpxPubblico([
      { lat: 44.12345678, lon: 10.5, ele: 501.26 },
      { lat: 44.2, lon: 0.0000001, ele: null },
    ]);
    expect(g).toContain('<trkpt lat="44.123457" lon="10.5"><ele>501.3</ele></trkpt>');
    expect(g).toContain('<trkpt lat="44.2" lon="0"></trkpt>');
    expect(soloPercorso(g)).toBe(true);
    for (const x of ['<time>x</time>', '<extensions/>', '<!-- x -->', '<gpxtpx:hr>90</gpxtpx:hr>', '<?altro ?>'])
      expect(soloPercorso(g.replace('</trkpt>', x + '</trkpt>'))).toBe(false);
  });

  it('calcola la distanza con la formula dell’emisenoverso', () => {
    expect(distanzaKm({ lat: 44, lon: 10, ele: null }, { lat: 45, lon: 10, ele: null })).toBeCloseTo(111.19, 1);
  });

  it('somma salita e discesa ignorando il rumore sotto i 3 metri', () => {
    // sale di 100 m con oscillazioni di 1 m, poi scende di 50
    const quote = [500, 501, 500, 501, 520, 540, 560, 580, 600, 599, 600, 580, 550];
    const r = riassumi(traccia(quote));
    expect(r.salita).toBe(100);
    expect(r.discesa).toBe(50);
    expect(r.quota_max).toBe(600);
    expect(r.quota_min).toBe(500);
    expect(r.km).toBeCloseTo(1.33, 1);
    expect(r.profilo).toHaveLength(quote.length);
    expect(r.profilo[0]).toEqual([0, 500]);
  });

  it('riduce il profilo a 300 punti con primo e ultimo', () => {
    const r = riassumi(traccia(Array.from({ length: 2000 }, (_, i) => 300 + Math.round(Math.sin(i / 50) * 200))));
    expect(r.profilo).toHaveLength(PUNTI_PROFILO);
    expect(r.profilo[0]?.[0]).toBe(0);
    expect(r.profilo[PUNTI_PROFILO - 1]?.[0]).toBe(r.km);
  });

  it('senza quote tiene la distanza e lascia vuoto il profilo', () => {
    const r = riassumi(traccia([null, null, null]));
    expect(r.km).toBeGreaterThan(0.2);
    expect(r).toMatchObject({ salita: null, discesa: null, quota_max: null, profilo: [] });
  });

  it('pulisce profilo e blocco salvati', () => {
    expect(
      pulisciProfilo([
        [0, 100],
        [1, 'x'],
        [0.5, 200],
        [2, 99999],
        [3, 300],
      ]),
    ).toEqual([
      [0, 100],
      [0.5, 200],
      [3, 300],
    ]);
    const [b] = pulisciBlocchi([
      { tipo: 'traccia', file: 'https://altro.example/x.gpx', km: -3, salita: 400, profilo: 'no' },
    ]);
    expect(b).toMatchObject({ tipo: 'traccia', file: '', km: null, salita: 400, profilo: [] });
    // nelle pagine del sito il blocco non è ammesso
    expect(pulisciBlocchi([{ tipo: 'traccia', file: '/tracce/abc.gpx' }], true)).toEqual([]);
  });

  it('un blocco senza file ferma la pubblicazione', () => {
    const blocchi = pulisciBlocchi([{ tipo: 'traccia', file: '' }]);
    expect(controllaPagina(blocchi).errori.map((e) => e.testo)).toContain('Traccia GPX senza file');
  });
});
