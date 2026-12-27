import { describe, expect, it } from 'vitest';
import {
  filtra,
  filtriAttivi,
  leggiFiltri,
  meteVisitate,
  normalizza,
  opzioniDifficolta,
  scriviFiltri,
} from '../../src/shared/filtri-eventi';

// Scenari della change filtri-eventi (spec sito-pubblico "Filtri nella pagina Eventi"). Dati inventati.
const ev = (titolo: string, campi: Partial<Parameters<typeof filtra>[0][number]> = {}) => ({
  titolo,
  tipo: 'escursione',
  difficolta: 'Facile',
  dislivello: 300,
  posti: null as number | null,
  iscritti: 0,
  ...campi,
});
const eventi = [
  ev('Monte Prana'),
  ev('Pania della Croce', { difficolta: 'Difficile', dislivello: 1300, posti: 10, iscritti: 10 }),
  ev('Cena sociale', { tipo: 'evento', difficolta: null, dislivello: null }),
  ev('Procinto', { difficolta: 'Media', dislivello: 700, posti: 20, iscritti: 5 }),
];
const titoli = (x: { titolo: string }[]) => x.map((e) => e.titolo);
const da = (q: string) => leggiFiltri(new URLSearchParams(q));

describe('filtri della pagina Eventi', () => {
  it('per difficoltà, tipo e dislivello', () => {
    expect(titoli(filtra(eventi, da('diff=Facile')))).toEqual(['Monte Prana']);
    expect(titoli(filtra(eventi, da('tipo=evento')))).toEqual(['Cena sociale']);
    expect(titoli(filtra(eventi, da('dsl=500-1000')))).toEqual(['Procinto']);
    expect(titoli(filtra(eventi, da('dsl=1000%2B')))).toEqual(['Pania della Croce']);
  });

  it('con posti liberi: senza limite o non pieni; nell’archivio non conta', () => {
    expect(titoli(filtra(eventi, da('tipo=escursione&posti=1')))).toEqual(['Monte Prana', 'Procinto']);
    expect(filtra(eventi, da('posti=1'), { conPosti: false })).toHaveLength(4);
  });

  it('con posti liberi: niente uscite annullate o rimandate (change uscite-annullate-chiare)', () => {
    const ferme = [
      ev('Monte Annullato', { posti: 20, iscritti: 3, stato: 'annullata' }),
      ev('Monte Rimandato', { stato: 'rimandata' }),
      ev('Monte Valido', { stato: '' }),
    ];
    expect(titoli(filtra(ferme, da('posti=1')))).toEqual(['Monte Valido']);
    expect(filtra(ferme, da(''))).toHaveLength(3);
  });

  it('cerca senza maiuscole né accenti', () => {
    expect(titoli(filtra(eventi, da('q=PANIA')))).toEqual(['Pania della Croce']);
    expect(normalizza('  Città-di   Lucca! ')).toBe('citta di lucca');
  });

  it('mete nuove: via i titoli delle uscite passate non disdette', () => {
    const visitate = meteVisitate(
      [
        { titolo: 'monte  prana!', data: '2026-01-10' },
        { titolo: 'Procinto', data: '2026-02-10', disdetto: '2026-02-01' },
        { titolo: 'Pania della Croce', data: '2027-03-01' },
      ],
      '2026-12-15',
    );
    expect(titoli(filtra(eventi, da('nuove=1'), { visitate }))).toEqual([
      'Pania della Croce',
      'Cena sociale',
      'Procinto',
    ]);
    // senza le proprie uscite (chi non è entrato) non filtra
    expect(filtra(eventi, da('nuove=1'))).toHaveLength(4);
  });

  it('indirizzo: valori sconosciuti ignorati, gli altri parametri restano', () => {
    expect(da('tipo=boh&dsl=9&posti=si')).toEqual({ q: '', tipo: '', diff: '', dsl: '', posti: false, nuove: false });
    const p = scriviFiltri(new URLSearchParams('vista=archivio&diff=Media'), { ...da(''), tipo: 'escursione' });
    expect(p.toString()).toBe('vista=archivio&tipo=escursione');
    expect(filtriAttivi(da('q=a&posti=1&nuove=1'), false, false)).toBe(1);
  });

  it('difficoltà offerte in ordine, poi le altre', () => {
    expect(
      opzioniDifficolta([
        { difficolta: 'Difficile' },
        { difficolta: 'EE' },
        { difficolta: 'Facile' },
        { difficolta: null },
        { difficolta: 'Media' },
        { difficolta: 'Facile' },
      ]),
    ).toEqual(['Facile', 'Media', 'Difficile', 'EE']);
    // i nomi usati da "Nuova uscita" (change uscite-senza-sorprese)
    const delSito = ['Facile', 'Medio-Facile', 'Medio', 'Medio+', 'Medio-Difficile', 'Difficile'];
    expect(opzioniDifficolta(delSito.toReversed().map((difficolta) => ({ difficolta })))).toEqual(delSito);
  });
});
