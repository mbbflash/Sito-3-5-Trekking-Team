import { describe, expect, it } from 'vitest';
import { notificaNovita, righeNovita, type Novita } from '../../src/shared/novita';

// Testo delle notifiche della campanella (change strumenti-direttivo, spec registro-direttivo).

const base: Novita = { adesso: '2026-12-13 10:00:00', iscrizioni: [], richieste: 0, proposte: 0 };

describe('notifiche della campanella', () => {
  it('nessuna novità, nessuna notifica', () => {
    expect(notificaNovita(base)).toBeNull();
  });

  it('una iscrizione: titolo dell uscita e nuovo totale', () => {
    const n = notificaNovita({ ...base, iscrizioni: [{ titolo: 'Pania', nome: 'Mario R.', in_attesa: 0, totale: 7 }] });
    expect(n).toEqual({ titolo: 'Pania', corpo: 'Mario R. si è iscritto, 7 iscritti' });
  });

  it('più novità in una sola notifica di riepilogo', () => {
    const d: Novita = {
      ...base,
      iscrizioni: [
        { titolo: 'Pania', nome: 'Mario R.', in_attesa: 0, totale: 1 },
        { titolo: 'Pania', nome: 'Anna B.', in_attesa: 1, totale: 1 },
      ],
      richieste: 1,
      proposte: 2,
    };
    expect(righeNovita(d)).toEqual([
      'Pania: Mario R. si è iscritto, 1 iscritto',
      "Pania: Anna B. in lista d'attesa",
      '1 nuova richiesta di adesione',
      '2 nuove proposte di uscita',
    ]);
    expect(notificaNovita(d)?.titolo).toBe('Tre Quinti: 4 novità');
  });

  it('richieste sui dati personali: solo il conteggio, senza nomi né testo', () => {
    expect(righeNovita({ ...base, dati: 1 })).toEqual(['1 nuova richiesta sui dati personali']);
    expect(righeNovita({ ...base, dati: 3 })).toEqual(['3 nuove richieste sui dati personali']);
    expect(notificaNovita({ ...base, dati: 1 })).toEqual({
      titolo: 'Tre Quinti, direttivo',
      corpo: '1 nuova richiesta sui dati personali',
    });
  });
});
