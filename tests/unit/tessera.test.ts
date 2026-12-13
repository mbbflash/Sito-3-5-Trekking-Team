import { describe, expect, it } from 'vitest';
import { daSollecitare, giorniTra, statoTessera } from '../../src/shared/tessera';

// Scenari dalla spec solleciti-rinnovo e sincronizzazione-soci (change strumenti-direttivo). Solo dati inventati.

const OGGI = '2026-12-13';

describe('statoTessera', () => {
  it('in scadenza con 10 giorni alla scadenza', () => {
    expect(statoTessera({ scadenza: '2026-12-23', quota_anno: 2026 }, OGGI)).toEqual({
      stato: 'in_scadenza',
      scadenza: '2026-12-23',
      provvisoria: false,
      giorni: 10,
    });
  });

  it('scaduta se la scadenza era ieri', () => {
    expect(statoTessera({ scadenza: '2026-12-12', quota_anno: 2026 }, OGGI).stato).toBe('scaduta');
  });

  it('confini di 0, 30 e 31 giorni', () => {
    expect(statoTessera({ scadenza: OGGI, quota_anno: null }, OGGI).stato).toBe('in_scadenza');
    expect(statoTessera({ scadenza: '2027-01-12', quota_anno: null }, OGGI).stato).toBe('in_scadenza');
    expect(statoTessera({ scadenza: '2027-01-13', quota_anno: null }, OGGI).stato).toBe('attiva');
  });

  it('senza scadenza usa il 31 dicembre della quota, segnato come provvisorio', () => {
    expect(statoTessera({ scadenza: null, quota_anno: 2027 }, OGGI)).toEqual({
      stato: 'attiva',
      scadenza: '2027-12-31',
      provvisoria: true,
      giorni: 383,
    });
  });

  it('senza scadenza né quota è scaduta', () => {
    expect(statoTessera({ scadenza: null, quota_anno: null }, OGGI)).toEqual({
      stato: 'scaduta',
      scadenza: null,
      provvisoria: false,
      giorni: null,
    });
  });
});

describe('daSollecitare', () => {
  const scaduto = { scadenza: '2026-11-30', quota_anno: 2025 };
  it('un socio scaduto mai sollecitato è da sollecitare', () => {
    expect(daSollecitare(scaduto, null, OGGI)).toBe(true);
  });
  it('sollecitato 5 giorni fa: no; 20 giorni fa: sì', () => {
    expect(daSollecitare(scaduto, '2026-12-08 10:00:00', OGGI)).toBe(false);
    expect(daSollecitare({ scadenza: '2026-12-20', quota_anno: 2026 }, '2026-11-23 18:00:00', OGGI)).toBe(true);
  });
  it('confine di 13 e 14 giorni', () => {
    expect(daSollecitare(scaduto, '2026-11-30', OGGI)).toBe(false);
    expect(daSollecitare(scaduto, '2026-11-29', OGGI)).toBe(true);
  });
  it('una tessera attiva non è mai da sollecitare', () => {
    expect(daSollecitare({ scadenza: '2027-06-01', quota_anno: 2026 }, null, OGGI)).toBe(false);
  });
});

describe('giorniTra', () => {
  it('conta i giorni di calendario anche con il cambio dell’ora', () => {
    expect(giorniTra('2026-03-28', '2026-03-30')).toBe(2);
    expect(giorniTra('2026-10-24 23:00:00', '2026-10-26')).toBe(2);
  });
});
