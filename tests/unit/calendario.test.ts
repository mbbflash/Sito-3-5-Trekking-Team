import { describe, expect, it } from 'vitest';
import {
  meseProssimo,
  nomeMese,
  righe,
  testoTelegramCalendario,
  tutteSoloSoci,
  usciteDelMese,
  type UscitaCalendario,
} from '../../src/app/componenti/calendario-dati';

const u = (id: number, data: string, extra: Partial<UscitaCalendario> = {}): UscitaCalendario => ({
  id,
  titolo: `Uscita ${id}`,
  data,
  difficolta: 'Medio-Facile',
  aperto_non_soci: 0,
  ...extra,
});

describe('calendario del mese (change calendario-social)', () => {
  it('prende le uscite pubblicate del mese in ordine, senza bozze', () => {
    const lista = [u(1, '2027-01-24'), u(2, '2027-01-10'), u(3, '2027-01-18', { bozza: 1 }), u(4, '2027-02-01')];
    expect(usciteDelMese(lista, '2027-01').map((e) => e.id)).toEqual([2, 1]);
  });
  it('righe con giorno, numero e località dalle box', () => {
    const [r] = righe([u(1, '2027-01-10', { percorso_dati: '{"partenza":"Stazzema (LU)"}' })]);
    expect(r).toEqual({
      giorno: 'DOM',
      numero: '10',
      titolo: 'Uscita 1',
      luogo: 'Stazzema (LU)',
      difficolta: 'Medio-Facile',
    });
  });
  it('mese prossimo, nome e testo per Telegram', () => {
    expect(meseProssimo(new Date(2026, 11, 16))).toBe('2027-01');
    expect(nomeMese('2027-01')).toBe('Gennaio 2027');
    const lista = [u(1, '2027-01-10')];
    expect(tutteSoloSoci(lista)).toBe(true);
    const t = testoTelegramCalendario(lista, '2027-01', 'https://esempio.it/eventi');
    expect(t).toContain('Le uscite di gennaio 2027');
    expect(t).toContain('- Dom 10: Uscita 1 (medio-facile)');
    expect(t).toContain('https://esempio.it/eventi');
  });
});
