import { describe, expect, it } from 'vitest';
import { calcolaStorico, stagioneDi, type UscitaStorico } from '../../src/shared/traguardi';

// Storico e traguardi di "Le mie uscite" (change area-socio-arricchita, spec iscrizioni-uscite).

const fatta = (data: string, extra: Partial<UscitaStorico> = {}): UscitaStorico => ({
  data,
  tipo: 'escursione',
  fatta: 1,
  ...extra,
});
const traguardo = (x: UscitaStorico[], id: string) => calcolaStorico(x).traguardi.find((t) => t.id === id);

describe('storico', () => {
  it('somma km e salita solo delle escursioni fatte che li indicano', () => {
    const s = calcolaStorico([
      fatta('2025-03-02', { km: 12.4, dislivello: 800 }),
      fatta('2025-05-10', { km: 10.3, dislivello: 650 }),
      fatta('2025-06-01'), // senza km né dislivello: conta come uscita
      fatta('2025-12-20', { tipo: 'evento', km: 3, dislivello: 50 }), // la cena non aggiunge km
      { data: '2025-07-01', tipo: 'escursione', km: 20, dislivello: 1500, fatta: 0 }, // annullata o disdetta
    ]);
    expect(s.fatte).toBe(4);
    expect(s.km).toBe(23);
    expect(s.salita).toBe(1450);
  });

  it('conta le uscite per anno dal più vecchio', () => {
    const s = calcolaStorico([fatta('2026-01-10'), fatta('2024-04-01'), fatta('2026-09-09'), fatta('2025-05-05')]);
    expect(s.perAnno).toEqual([
      { anno: 2024, uscite: 1 },
      { anno: 2025, uscite: 1 },
      { anno: 2026, uscite: 2 },
    ]);
  });

  it("paragona la salita all'Everest con un decimale, per difetto", () => {
    expect(calcolaStorico([fatta('2025-01-01', { dislivello: 18450 })]).everest).toBe(2);
    expect(calcolaStorico([fatta('2025-01-01', { dislivello: 9800 })]).everest).toBe(1.1);
    expect(calcolaStorico([]).everest).toBe(0);
  });

  it('conta guida, posti offerti, passaggi e partenze dirette, solo sulle uscite fatte', () => {
    const s = calcolaStorico([
      fatta('2025-01-01', { auto: 1, posti_auto: 3 }),
      fatta('2025-02-01', { auto: 1, posti_auto: 2, partenza: 1 }),
      fatta('2025-03-01'),
      fatta('2025-04-01', { partenza: 1 }),
      fatta('2025-05-01', { tipo: 'evento' }), // alla cena non si conta il passaggio
      { data: '2025-06-01', tipo: 'escursione', auto: 1, posti_auto: 4, fatta: 0 },
    ]);
    expect(s.auto).toEqual({ guidate: 2, posti: 5, passeggero: 1, partenza: 1 });
  });

  it('senza uscite tutto è a zero e nessun traguardo è raggiunto', () => {
    const s = calcolaStorico([]);
    expect(s).toMatchObject({ fatte: 0, km: 0, salita: 0, perAnno: [] });
    expect(s.traguardi).toHaveLength(8);
    expect(s.traguardi.every((t) => !t.raggiunto)).toBe(true);
  });
});

describe('traguardi', () => {
  const sette = Array.from({ length: 7 }, (_, i) => fatta(`2025-0${i + 1}-01`));

  it('evidenzia 10 eventi al decimo e dice quanto manca prima', () => {
    expect(traguardo(sette, 'dieci')).toMatchObject({ raggiunto: false, manca: 'ancora 3' });
    const dieci = [...sette, fatta('2025-08-01'), fatta('2025-09-01'), fatta('2025-10-01')];
    expect(traguardo(dieci, 'dieci')).toMatchObject({ raggiunto: true, manca: null });
    expect(traguardo(dieci, 'prima')?.raggiunto).toBe(true);
    expect(traguardo(dieci, 'venticinque')?.manca).toBe('ancora 15');
  });

  it('100 km dice i km mancanti', () => {
    expect(traguardo([fatta('2025-01-01', { km: 77.2 })], 'cento-km')?.manca).toBe('ancora 23 km');
    expect(traguardo([fatta('2025-01-01', { km: 60 }), fatta('2025-02-01', { km: 40 })], 'cento-km')?.raggiunto).toBe(
      true,
    );
  });

  it('1.000 m in un giorno guarda la singola escursione, non la somma', () => {
    const due = [fatta('2025-01-01', { dislivello: 700 }), fatta('2025-02-01', { dislivello: 850 })];
    expect(traguardo(due, 'mille')).toMatchObject({ raggiunto: false, manca: 'la più alta: 850 m' });
    expect(traguardo([fatta('2025-01-01', { dislivello: 1000 })], 'mille')?.raggiunto).toBe(true);
  });

  it('Prima EE con una escursione EE fatta', () => {
    expect(traguardo([fatta('2025-01-01', { difficolta: 'E' })], 'ee')?.raggiunto).toBe(false);
    expect(traguardo([fatta('2025-01-01', { difficolta: 'ee' })], 'ee')?.raggiunto).toBe(true);
    // le uscite del sito dicono "Difficile" (change uscite-senza-sorprese)
    expect(traguardo([fatta('2025-01-01', { difficolta: 'Difficile' })], 'ee')?.raggiunto).toBe(true);
    expect(traguardo([fatta('2025-01-01', { difficolta: 'Medio-Difficile' })], 'ee')?.raggiunto).toBe(false);
    expect(traguardo([{ data: '2025-01-01', difficolta: 'EE', fatta: 0 }], 'ee')?.raggiunto).toBe(false);
  });

  it("quattro stagioni: senza escursioni da settembre a novembre manca l'autunno", () => {
    const tre = [fatta('2025-01-15'), fatta('2025-04-15'), fatta('2025-07-15')];
    expect(traguardo(tre, 'stagioni')).toMatchObject({ raggiunto: false, manca: "manca l'autunno" });
    expect(traguardo([fatta('2025-01-15')], 'stagioni')?.manca).toBe("mancano la primavera, l'estate e l'autunno");
    // anche in anni diversi
    expect(traguardo([...tre, fatta('2023-10-01')], 'stagioni')?.raggiunto).toBe(true);
  });

  it("5 volte con l'auto conta le uscite fatte con la propria auto", () => {
    const quattro = Array.from({ length: 4 }, (_, i) => fatta(`2025-0${i + 1}-01`, { auto: 1 }));
    expect(traguardo(quattro, 'auto')?.manca).toBe('ancora 1');
    expect(traguardo([...quattro, fatta('2025-06-01', { auto: 1 })], 'auto')?.raggiunto).toBe(true);
  });

  it('stagione per mese', () => {
    expect(['2025-12-01', '2025-02-28', '2025-03-01', '2025-08-31', '2025-09-01'].map(stagioneDi)).toEqual([
      'inverno',
      'inverno',
      'primavera',
      'estate',
      'autunno',
    ]);
  });
});
