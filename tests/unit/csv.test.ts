import { describe, expect, it } from 'vitest';
import { cellaCsv } from '../../src/shared/csv';

// Spec gestione-direttivo "CSV senza formule" (change rinforzi-sicurezza). Solo dati inventati.

describe('cellaCsv', () => {
  it('mette tra virgolette e raddoppia le virgolette interne', () => {
    expect(cellaCsv('Mario "il veloce"')).toBe('"Mario ""il veloce"""');
    expect(cellaCsv(null)).toBe('""');
    expect(cellaCsv(3)).toBe('"3"');
  });

  it('neutralizza le celle che sembrano formule', () => {
    expect(cellaCsv('=HYPERLINK("http://esempio.it")')).toBe('"\'=HYPERLINK(""http://esempio.it"")"');
    expect(cellaCsv('+1+1')).toBe('"\'+1+1"');
    expect(cellaCsv('-2+3')).toBe('"\'-2+3"');
    expect(cellaCsv('@SUM(A1)')).toBe('"\'@SUM(A1)"');
    expect(cellaCsv('\t=1')).toBe(`"'\t'=1"`);
  });

  it('lascia stare telefoni e numeri con segno', () => {
    expect(cellaCsv('+39 333 1234567')).toBe('"+39 333 1234567"');
    expect(cellaCsv('-5')).toBe('"-5"');
    expect(cellaCsv('(0583) 123456')).toBe('"(0583) 123456"');
  });
});

// Spec gestione-direttivo "Iscritti a un'uscita" (change area-socio-arricchita): zona e contatto di emergenza.
describe('csvIscritti', () => {
  const base = {
    id: 1,
    email: 'socio@esempio.it',
    telefono: '333',
    auto: 0,
    posti_auto: 0,
    note: '',
    in_attesa: 0,
    posizione: null,
    subentrato: null,
    conferma_entro: null,
    utente_id: 7,
    uscite_fatte: 2,
  };
  it('aggiunge Parto da, Contatto di emergenza e Telefono emergenza, vuote per gli ospiti', async () => {
    const { csvIscritti } = await import('../../src/app/pagine/area/iscritti-csv');
    const righe = csvIscritti([
      {
        ...base,
        nome: 'Mario Socio',
        ospite: 0,
        zona_partenza: 'Lucca centro',
        emergenza_nome: 'Anna Familiare',
        emergenza_telefono: '333 1234567',
      },
      { ...base, id: 2, nome: 'Ospite Prova', ospite: 1, utente_id: null },
    ] as never).split('\n');
    const titoli = righe[0]?.split(';') ?? [];
    expect(titoli.slice(9, 12)).toEqual(['Parto da', 'Contatto di emergenza', 'Telefono emergenza']);
    expect(righe[1]?.split(';').slice(9, 12)).toEqual(['"Lucca centro"', '"Anna Familiare"', '"333 1234567"']);
    expect(righe[2]?.split(';').slice(9, 12)).toEqual(['""', '""', '""']);
  });

  it('neutralizza anche le formule dopo un altro separatore (change iscrizioni-e-presenze-ferme)', () => {
    expect(cellaCsv('ciao,=1+1,x')).toBe(`"ciao,'=1+1,x"`);
    expect(cellaCsv('ciao; @SUM(A1)')).toBe(`"ciao; '@SUM(A1)"`);
    expect(cellaCsv('ciao\n=1\t+A1')).toBe(`"ciao\n'=1\t'+A1"`);
    expect(cellaCsv('ciao,"=1+1"')).toBe(`"ciao,""'=1+1"""`);
    // i numeri restano come sono
    expect(cellaCsv('casa, +39 0583 123456, ufficio')).toBe('"casa, +39 0583 123456, ufficio"');
    expect(cellaCsv('zaino, scarponi - acqua')).toBe('"zaino, scarponi - acqua"');
  });
});
