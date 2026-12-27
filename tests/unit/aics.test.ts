import { describe, expect, it } from 'vitest';
import {
  cellulareAics,
  datiAics,
  decodificaCf,
  PREFISSO_AICS,
  provinciaDaCatastale,
  testoAppuntiAics,
} from '../../src/shared/aics';

// Spec aics, "Dati nel formato del modulo AICS" e "Controllo della data di nascita"
// (change attivazione-assicurazione-aics). Solo dati inventati: i codici fiscali non sono di persone reali.

const TABELLA = { LU: 'A241E715', PI: 'G702' };

const richiesta = (campi: Partial<Parameters<typeof datiAics>[0]> = {}) => ({
  nome: ' Laura ',
  cognome: 'Bianchi',
  email: 'laura@esempio.it',
  telefono: '+39 377 123 4567',
  data_nascita: '1990-01-01',
  indirizzo: 'Via Roma 1',
  cap: '55100',
  comune: 'Lucca',
  provincia: 'lu',
  codice_fiscale: 'bnclra90a41e715k',
  ...campi,
});

describe('decodificaCf', () => {
  it('ricava sesso, data e codice catastale', () => {
    expect(decodificaCf('RSSMRA85T10A562S')).toEqual({ sesso: 'M', giorno: 10, mese: 12, anno: 85, catastale: 'A562' });
    expect(decodificaCf('BNCLRA90A41E715K')).toEqual({ sesso: 'F', giorno: 1, mese: 1, anno: 90, catastale: 'E715' });
  });
  it("legge le lettere dell'omocodia al posto delle cifre", () => {
    expect(decodificaCf('RSSMRAURTMLARSNL')).toEqual({ sesso: 'M', giorno: 10, mese: 12, anno: 85, catastale: 'A562' });
  });
  it('scarta i formati sbagliati', () => {
    expect(decodificaCf('RSSMRA85T10A56')).toBeNull();
    expect(decodificaCf('RSSMRA85T99A562S')).toBeNull();
  });
});

describe('cellulareAics', () => {
  it('tiene solo le cifre e toglie il prefisso italiano', () => {
    expect(cellulareAics('+39 377 123 4567')).toBe('3771234567');
    expect(cellulareAics('0039 377-1234567')).toBe('3771234567');
    expect(cellulareAics('377 123 4567')).toBe('3771234567');
    expect(cellulareAics('39 377 123 4567')).toBe('3771234567');
    expect(cellulareAics('391 123 4567')).toBe('3911234567');
  });
  it('un prefisso estero diventa 00', () => {
    expect(cellulareAics('+41 79 123 45 67')).toBe('0041791234567');
  });
  it('vuoto se non c’è il numero', () => {
    expect(cellulareAics(null)).toBe('');
  });
});

describe('provinciaDaCatastale', () => {
  it('trova la provincia del comune e mette EE per i nati all’estero', () => {
    expect(provinciaDaCatastale('E715', TABELLA)).toBe('LU');
    expect(provinciaDaCatastale('G702', TABELLA)).toBe('PI');
    expect(provinciaDaCatastale('Z129', TABELLA)).toBe('EE');
    expect(provinciaDaCatastale('X999', TABELLA)).toBeNull();
  });
});

describe('datiAics', () => {
  it('socia nata a Lucca: sesso F, giorno 01, luogo E715 e valori fissi del circolo', () => {
    const e = datiAics(richiesta(), TABELLA);
    expect(e.ok).toBe(true);
    if (!e.ok) return;
    expect(e.avvisi).toEqual([]);
    expect(e.dati).toEqual({
      v: 1,
      cognome: 'Bianchi',
      nome: 'Laura',
      sesso: 'F',
      nascita: '01/01/1990',
      catastale: 'E715',
      provinciaNascita: 'LU',
      cf: 'BNCLRA90A41E715K',
      indirizzo: 'Via Roma 1',
      cap: '55100',
      provincia: 'LU',
      comune: 'Lucca',
      email: 'laura@esempio.it',
      cellulare: '3771234567',
      qualifica: 'SO',
      attivita: 'T0005',
      daStampare: true,
    });
    expect(testoAppuntiAics(e.dati).startsWith(PREFISSO_AICS)).toBe(true);
  });

  it('avvisa se la data della richiesta non coincide con il codice fiscale', () => {
    const e = datiAics(richiesta({ data_nascita: '1990-01-02' }), TABELLA);
    expect(e.ok && e.avvisi[0]).toBe(
      'La data di nascita della richiesta (02/01/1990) non coincide con quella del codice fiscale (01/01/1990).',
    );
  });

  it('avvisa se il comune di nascita non è in tabella', () => {
    const e = datiAics(richiesta({ codice_fiscale: 'BNCLRA90A41X999K' }), TABELLA);
    expect(e.ok && e.dati.provinciaNascita).toBeNull();
    expect(e.ok && e.avvisi[0]).toContain('X999');
  });

  it('rifiuta una richiesta senza codice fiscale o senza data', () => {
    expect(datiAics(richiesta({ codice_fiscale: null }), TABELLA).ok).toBe(false);
    expect(datiAics(richiesta({ data_nascita: null }), TABELLA).ok).toBe(false);
  });
});
