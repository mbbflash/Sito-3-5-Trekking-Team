import { describe, expect, it } from 'vitest';
import {
  RICORRENZE,
  calendario,
  controllaCalendario,
  giornoMese,
  leggiCalendario,
  pasqua,
  periodoCalcolato,
  ricorrenzaDelGiorno,
} from '../../src/shared/stagioni';

// Calendario delle decorazioni di stagione (change tema-stagionale, spec sito-pubblico e gestione-direttivo).

const del = (giorno: string, salvato = {}) => ricorrenzaDelGiorno(giorno, calendario(salvato))?.chiave ?? null;

describe('Pasqua e Carnevale', () => {
  it('calcola la domenica di Pasqua', () => {
    expect(pasqua(2024)).toBe('2024-03-31');
    expect(pasqua(2025)).toBe('2025-04-20');
    expect(pasqua(2026)).toBe('2026-04-05');
    expect(pasqua(2027)).toBe('2027-03-28');
    expect(pasqua(2038)).toBe('2038-04-25');
  });
  it('Pasqua va dalle Palme a Pasquetta, Carnevale dal giovedì al martedì grasso', () => {
    expect(periodoCalcolato('pasqua', 2027)).toEqual({ dal: '2027-03-21', al: '2027-03-29' });
    expect(periodoCalcolato('carnevale', 2027)).toEqual({ dal: '2027-02-04', al: '2027-02-09' });
  });
});

describe('Ricorrenza del giorno', () => {
  it('con i predefiniti', () => {
    expect(del('2026-12-20')).toBe('natale');
    expect(del('2026-12-31')).toBe('capodanno');
    expect(del('2027-01-01')).toBe('capodanno');
    expect(del('2027-01-06')).toBe('natale');
    expect(del('2027-01-07')).toBe('inverno');
    expect(del('2026-12-11')).toBe('montagna');
    expect(del('2027-02-08')).toBe('carnevale');
    expect(del('2027-03-25')).toBe('pasqua');
    expect(del('2027-03-20')).toBe('inverno');
    expect(del('2027-05-01')).toBe('primavera');
    expect(del('2027-07-15')).toBe('estate');
    expect(del('2027-08-11')).toBe('sanlorenzo');
    expect(del('2027-10-10')).toBe('autunno');
    expect(del('2026-12-07')).toBe('autunno');
  });
  it('spenta una ricorrenza vale quella dopo', () => {
    expect(del('2026-12-20', { natale: { acceso: false } })).toBe('autunno');
    expect(del('2026-12-31', { capodanno: { acceso: false } })).toBe('natale');
  });
  it('compleanno il 21 aprile, ricorrenza a scelta solo accesa e con le date', () => {
    expect(del('2027-04-21')).toBe('compleanno');
    expect(del('2027-04-21', { compleanno: { acceso: false } })).toBe('primavera');
    expect(del('2027-05-10', { ricorrenza: { acceso: true } })).toBe('primavera');
    expect(del('2027-05-10', { ricorrenza: { acceso: true, dal: '05-09', al: '05-11', nome: 'Festa' } })).toBe(
      'ricorrenza',
    );
  });
  it('le date cambiate dal direttivo contano', () => {
    expect(del('2026-12-02', { natale: { dal: '12-01', al: '01-06' } })).toBe('natale');
  });
  it('tutte le ricorrenze tranne quella a scelta sono accese', () => {
    expect(RICORRENZE.filter((r) => !r.acceso).map((r) => r.chiave)).toEqual(['ricorrenza']);
  });
});

describe('Controllo del calendario', () => {
  it('accetta date esistenti e rifiuta le altre', () => {
    expect(giornoMese('02-29')).toBe(true);
    expect(giornoMese('02-30')).toBe(false);
    expect(giornoMese('13-01')).toBe(false);
    expect('errore' in controllaCalendario({ natale: { dal: '02-30', al: '03-01' } })).toBe(true);
    expect('errore' in controllaCalendario({ natale: { dal: '12-01', al: '01-06' } })).toBe(false);
  });
  it('rifiuta ricorrenze sconosciute, date sulle calcolate, inizio senza fine e nomi lunghi', () => {
    expect('errore' in controllaCalendario({ halloween: { acceso: true } })).toBe(true);
    expect('errore' in controllaCalendario({ pasqua: { dal: '04-01', al: '04-02' } })).toBe(true);
    expect('errore' in controllaCalendario({ natale: { dal: '12-01', al: null } })).toBe(true);
    expect('errore' in controllaCalendario({ ricorrenza: { nome: 'x'.repeat(61) } })).toBe(true);
    expect('errore' in controllaCalendario({ natale: { nome: 'Altro' } })).toBe(true);
    expect('errore' in controllaCalendario([])).toBe(true);
  });
  it('dal database ignora quello che non torna', () => {
    expect(leggiCalendario('non json')).toEqual({});
    expect(leggiCalendario(JSON.stringify({ natale: { acceso: false } }))).toEqual({ natale: { acceso: false } });
  });
});
