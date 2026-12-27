import { describe, expect, it } from 'vitest';
import {
  annoSociale,
  centesimi,
  dataBreve,
  dataLunga,
  euro,
  importoInLettere,
  nomeFileRicevuta,
  numeroInLettere,
  numeroRicevuta,
  type DatiRicevuta,
} from '../../src/shared/ricevute-doc';
import { modelloRicevuta, testoModello } from '../../src/shared/ricevute-testi';

// Change ricevute-direttivo, spec ricevute. Dati finti: nessun socio vero.

const base: DatiRicevuta = {
  tipo: 'donazione',
  numero: 1,
  emessa: '2027-01-22',
  versamento: '2027-01-15',
  importo_cent: 5000,
  mezzo: 'bonifico',
  nome: 'Mario',
  cognome: 'Rossi',
  codice_fiscale: 'RSSMRA80A01H501U',
  indirizzo: 'Via Roma 1, 55100 Lucca (LU)',
  numero_tessera: null,
  tessera: null,
  anno_sociale: null,
  altri_soci: [],
  delibera: null,
  presidente: 'Presidente di Prova',
  annullata: false,
};

describe('numero e nome del file', () => {
  it('almeno due cifre, anno a due cifre e serie', () => {
    expect(numeroRicevuta(1, 2027, 'donazione')).toBe('01/27-D');
    expect(numeroRicevuta(2, 2027, 'quota')).toBe('02/27-A');
    expect(numeroRicevuta(123, 2030, 'quota')).toBe('123/30-A');
    expect(nomeFileRicevuta('01/27-D')).toBe('Ricevuta 01-27-D.pdf');
  });
});

describe('importi', () => {
  it('in cifre con migliaia e centesimi', () => {
    expect(euro(5000)).toBe('€ 50,00');
    expect(euro(125050)).toBe('€ 1.250,50');
    expect(euro(7)).toBe('€ 0,07');
  });

  it('dal testo del modulo', () => {
    expect(centesimi('50')).toBe(5000);
    expect(centesimi('50,5')).toBe(5050);
    expect(centesimi('1.250,00')).toBe(125000);
    expect(centesimi('12.5')).toBe(1250);
    expect(centesimi('€ 15')).toBe(1500);
    expect(centesimi('abc')).toBeNull();
    expect(centesimi('1,234')).toBeNull();
  });

  it('in lettere, compresi i casi difficili', () => {
    const casi: [number, string][] = [
      [1, 'uno'],
      [3, 'tre'],
      [21, 'ventuno'],
      [23, 'ventitré'],
      [28, 'ventotto'],
      [100, 'cento'],
      [108, 'centootto'],
      [180, 'centottanta'],
      [1000, 'mille'],
      [1001, 'milleuno'],
      [2000, 'duemila'],
      [21000, 'ventunmila'],
      [3003, 'tremilatré'],
      [100000, 'centomila'],
    ];
    for (const [n, s] of casi) expect(numeroInLettere(n)).toBe(s);
    expect(importoInLettere(5000)).toBe('cinquanta/00 euro');
    expect(importoInLettere(1500)).toBe('quindici/00 euro');
    expect(importoInLettere(5050)).toBe('cinquanta/50 euro');
    expect(importoInLettere(99)).toBe('zero/99 euro');
  });
});

describe('date', () => {
  it('breve, lunga e anno sociale', () => {
    expect(dataBreve('2027-01-15')).toBe('15/01/2027');
    expect(dataLunga('2027-01-22')).toBe('22 gennaio 2027');
    expect(annoSociale('2026-12-20')).toBe('2026/27');
    expect(annoSociale('2099-03-01')).toBe('2099/00');
  });
});

describe('testi delle ricevute', () => {
  it('donazione con bonifico: dichiarazione e art. 83', () => {
    const t = testoModello(modelloRicevuta(base));
    expect(t).toContain('Ricevuta per erogazione liberale');
    expect(t).toContain('N. 01/27-D · Lucca, 22 gennaio 2027');
    expect(t).toContain('€ 50,00');
    expect(t).toContain('cinquanta/00 euro');
    expect(t).toContain('15/01/2027');
    expect(t).toContain('Bonifico bancario');
    expect(t).toContain('senza alcuna controprestazione');
    expect(t).toContain('art. 8 D.Lgs. 117/2017');
    expect(t).toContain('30%');
    expect(t).toContain('30.000 €');
    expect(t).toContain('10%');
    expect(t).toContain('art. 82, comma 5');
    expect(t).toContain('Il presidente e legale rappresentante');
    expect(t).not.toContain('35%');
    expect(t).not.toContain('148');
    expect(t).not.toContain('ODV');
  });

  it('donazione in contanti: niente agevolazioni', () => {
    const t = testoModello(modelloRicevuta({ ...base, mezzo: 'contanti', importo_cent: 2000, codice_fiscale: null }));
    expect(t).toContain('non dà diritto alle detrazioni e deduzioni previste dall’art. 83');
    expect(t).not.toContain('30%');
    expect(t).not.toContain('C.F. RSS');
  });

  it('quota di un partecipante', () => {
    const m = modelloRicevuta({
      ...base,
      tipo: 'quota',
      importo_cent: 1500,
      numero_tessera: '123',
      tessera: 'partecipante',
      anno_sociale: '2026/27',
      delibera: '2023-12-21',
      indirizzo: null,
    });
    const t = testoModello(m);
    expect(t).toContain('Ricevuta quota associativa');
    expect(t).toContain('N. 01/27-A');
    expect(t).toContain('€ 15,00');
    expect(t).toContain('quindici/00 euro');
    expect(t).toContain('2026/27');
    expect(t).toContain('socio partecipante');
    expect(t).toContain('Tessera n. 123');
    expect(t).toContain('deliberato dal Consiglio direttivo il 21/12/2023');
    expect(t).toContain('non dà diritto a detrazioni o deduzioni');
    expect(t).toContain('art. 79, comma 6');
    expect(t).not.toContain('148');
    expect(m.firma.etichetta).toBe('Il presidente');
  });

  it('quota per più soci', () => {
    const t = testoModello(
      modelloRicevuta({
        ...base,
        tipo: 'quota',
        importo_cent: 3000,
        numero_tessera: '123',
        tessera: 'partecipante',
        anno_sociale: '2026/27',
        altri_soci: [{ nome: 'Anna Bianchi', tessera: '124' }],
      }),
    );
    expect(t).toContain('Mario Rossi (tessera n. 123), Anna Bianchi (tessera n. 124)');
    expect(t).toContain('€ 30,00');
    expect(t).toContain('2 soci');
  });

  it('un ente senza cognome non lascia spazi doppi', () => {
    for (const tipo of ['donazione', 'quota'] as const)
      expect(testoModello(modelloRicevuta({ ...base, tipo, nome: 'Ditta di Prova', cognome: '' }))).not.toMatch(
        /Ditta di Prova( {2}| ,)/,
      );
  });

  it('anteprima e annullata', () => {
    expect(modelloRicevuta({ ...base, numero: null }).timbro).toBe('ANTEPRIMA');
    expect(modelloRicevuta({ ...base, numero: null }).intestazione).toContain('N. --');
    expect(modelloRicevuta({ ...base, annullata: true }).timbro).toBe('ANNULLATA');
    expect(modelloRicevuta(base).timbro).toBeNull();
  });
});
