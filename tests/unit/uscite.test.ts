import { describe, expect, it } from 'vitest';
import {
  avvisiUscita,
  ferma,
  inEvidenza,
  modelliComunicazione,
  parlaDiAnnullamento,
  testoDisdetta,
  type IscrittoAvvisi,
} from '../../src/shared/uscite';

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

// change annullamento-che-annulla: proposta di cambiare lo stato quando il testo parla di annullamento o rinvio
describe('parlaDiAnnullamento', () => {
  it('riconosce annullamento e rinvio', () => {
    expect(parlaDiAnnullamento('Annullata: Camaiore Antiqua del 19/12')).toBe('annullata');
    expect(parlaDiAnnullamento("purtroppo l'escursione di domani è cancellata per il meteo")).toBe('annullata');
    expect(parlaDiAnnullamento("L'uscita è rimandata a data da destinarsi")).toBe('rimandata');
    expect(parlaDiAnnullamento('Causa neve rinviamo a domenica prossima')).toBe('rimandata');
    // con tutte e due le parole vince l'annullamento
    expect(parlaDiAnnullamento('Annullata, forse rimandata in primavera')).toBe('annullata');
  });

  it('non scatta per frasi normali', () => {
    expect(parlaDiAnnullamento('Ritrovo alle 8, portate acqua e pranzo al sacco')).toBeNull();
    expect(parlaDiAnnullamento("Chi non può venire può annullare l'iscrizione dal sito")).toBeNull();
  });
});

describe('inEvidenza (change uscite-annullate-chiare)', () => {
  const e = (id: number, stato = '') => ({ id, stato });
  it('salta le uscite ferme in testa e le restituisce a parte', () => {
    const r = inEvidenza([e(1, 'annullata'), e(2, 'rimandata'), e(3), e(4, 'annullata')]);
    expect(r.prossima?.id).toBe(3);
    expect(r.ferme.map((x) => x.id)).toEqual([1, 2]);
  });
  it('senza ferme in testa il primo è la prossima', () => {
    expect(inEvidenza([e(1), e(2, 'annullata')])).toEqual({ prossima: e(1), ferme: [] });
  });
  it('tutte ferme: nessuna prossima', () => {
    expect(inEvidenza([e(1, 'rimandata'), e(2, 'annullata')])).toEqual({
      ferme: [e(1, 'rimandata'), e(2, 'annullata')],
    });
    expect(inEvidenza([])).toEqual({ ferme: [] });
  });
  it('ferma: solo annullata e rimandata', () => {
    expect([ferma({ stato: 'annullata' }), ferma({ stato: 'rimandata' }), ferma({ stato: '' }), ferma({})]).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});
