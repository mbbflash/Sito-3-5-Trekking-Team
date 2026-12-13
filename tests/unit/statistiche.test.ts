import { describe, expect, it } from 'vitest';
import {
  grafiaNelFoglio,
  numeroLibero,
  presenzeDi,
  riepilogo,
  usciteMancanti,
  type Presenza,
} from '../../src/shared/statistiche';

// Spec statistiche-uscite (change strumenti-direttivo, gruppo 4). Dati inventati.
const r = (socio: string, data: string, nome: string, km = 10): Presenza => ({
  anno: Number(data.slice(0, 4)),
  socio,
  data,
  nome,
  ore: 5,
  km,
  disl: 800,
});

describe('statistiche', () => {
  it('numeri con la virgola e con i punti delle migliaia', () => {
    expect(numeroLibero('12,5')).toBe(12.5);
    expect(numeroLibero('1.300')).toBe(1300);
    expect(numeroLibero('')).toBe(0);
  });

  it('riepilogo per anno, righe annullate escluse, km per uscita', () => {
    const righe = [
      r('Anna Prova', '2025-01-12', 'Pania'),
      r('Luca Test', '2025-01-12', 'Pania'),
      r('Anna Prova', '2025-02-09', 'Pania [ANNULLATA]'),
      r('Anna Prova', '2026-03-01', 'Procinto'),
    ];
    const s = riepilogo(righe, 2025);
    expect(s.presenze).toBe(2);
    expect(s.uscite).toHaveLength(1);
    expect(s.km).toBe(10);
    expect(riepilogo(righe).persone[0]).toMatchObject({ nome: 'Anna Prova', uscite: 2 });
    expect(riepilogo(righe, 0, 'luca').presenze).toBe(1);
  });

  it('presenze di un socio anche con nome invertito e accenti', () => {
    const righe = [r('Rossi Nicolò', '2025-01-12', 'Pania'), r('Altro', '2025-01-12', 'Pania')];
    expect(presenzeDi(righe, 'nicolo rossi')).toHaveLength(1);
  });

  it('grafia già usata nel foglio', () => {
    expect(grafiaNelFoglio('mario rossi', ['Mario Rossi', 'Anna'])).toBe('Mario Rossi');
    expect(grafiaNelFoglio('Nuovo Nome', ['Mario Rossi'])).toBe('Nuovo Nome');
  });

  it('uscite mancanti: passate, escursioni, non annullate, senza righe con la stessa data', () => {
    const ev = [
      { id: 1, titolo: 'Fatta', data: '2026-01-10', tipo: 'escursione', stato: '' },
      { id: 2, titolo: 'Già nel foglio', data: '2025-01-12', tipo: 'escursione', stato: '' },
      { id: 3, titolo: 'Futura', data: '2026-12-31', tipo: 'escursione', stato: '' },
      { id: 4, titolo: 'Annullata', data: '2026-01-11', tipo: 'escursione', stato: 'annullata' },
      { id: 5, titolo: 'Cena', data: '2026-01-09', tipo: 'evento', stato: '' },
    ];
    expect(usciteMancanti(ev, [r('A', '2025-01-12', 'Pania')], '2026-06-01').map((e) => e.id)).toEqual([1]);
  });
});
