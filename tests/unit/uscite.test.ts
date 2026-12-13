import { describe, expect, it } from 'vitest';
import { avvisiUscita, modelliComunicazione, testoDisdetta, type IscrittoAvvisi } from '../../src/shared/uscite';

// Avvisi dell'uscita e testi per i partecipanti (change strumenti-direttivo).

const base: IscrittoAvvisi = {
  id: 1,
  nome: 'Mario Rossi',
  utente_id: 1,
  email: 'm@esempio.it',
  socio: 1,
  scadenza: '2027-12-31',
  quota_anno: 2027,
  tessera_consegnata: 1,
  email_di_socio: null,
};

describe('avvisiUscita', () => {
  const oggi = '2027-03-01';
  it('nessun avviso per un socio in regola', () => {
    expect(avvisiUscita([base], '2027-04-01', oggi)).toEqual([]);
  });
  it('tessera che scade prima dell uscita', () => {
    const a = avvisiUscita([{ ...base, scadenza: '2027-03-20' }], '2027-04-01', oggi);
    expect(a.map((x) => x.testo)).toEqual(["la tessera scade prima dell'uscita (20/03/2027)"]);
  });
  it('ex socio iscritto come ospite', () => {
    const a = avvisiUscita([{ ...base, utente_id: null, email_di_socio: 0 }], '2027-04-01', oggi);
    expect(a.map((x) => x.testo)).toEqual(['ex socio, iscritto come ospite']);
  });
  it('persona fuori dal Libro Soci', () => {
    expect(avvisiUscita([{ ...base, socio: 0 }], '2027-04-01', oggi)[0]?.testo).toBe('non risulta nel Libro Soci');
  });
});

describe('testi', () => {
  const e = { titolo: 'Pania', data: '2027-01-12', ora: '07:30', ritrovo: 'Lucca', km: 12 };
  it('modelli con titolo, data e ritrovo', () => {
    const [ann, info] = modelliComunicazione(e);
    expect(ann?.testo).toContain('"Pania" del 12/01/2027 è annullata');
    expect(info?.testo).toContain('Ritrovo Lucca alle 07:30.');
    expect(info?.testo).toContain('12 km');
  });
  it('disdetta con il nome', () => {
    expect(testoDisdetta('Anna Bianchi', e).testo.startsWith('Ciao Anna,')).toBe(true);
  });
});
