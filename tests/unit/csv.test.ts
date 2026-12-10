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
    expect(cellaCsv('\t=1')).toBe('"\'\t=1"');
  });

  it('lascia stare telefoni e numeri con segno', () => {
    expect(cellaCsv('+39 333 1234567')).toBe('"+39 333 1234567"');
    expect(cellaCsv('-5')).toBe('"-5"');
    expect(cellaCsv('(0583) 123456')).toBe('"(0583) 123456"');
  });
});
