import { describe, expect, it } from 'vitest';
import { chiaveCoppia, cifreTelefono, possibiliDoppioni } from '../../src/shared/persone';

// Change persone-email-ruoli, requisito "Possibili doppioni". Dati inventati.
const p = (id: number, nome: string, cognome: string, telefono: string | null = null) => ({
  id,
  nome,
  cognome,
  telefono,
});

describe('possibiliDoppioni', () => {
  it('stesso nome e cognome, senza badare a maiuscole e accenti', () => {
    const g = possibiliDoppioni([p(1, 'Niccolò', 'Rossi'), p(2, 'Anna', 'Verdi'), p(3, 'NICCOLO', 'rossi')]);
    expect(g.map((x) => x.righe.map((y) => y.id))).toEqual([[1, 3]]);
    expect(g[0]?.motivo).toBe('nome');
  });
  it('stesso telefono anche con prefisso e spazi', () => {
    const g = possibiliDoppioni([p(1, 'Anna', 'Verdi', '+39 333 1234567'), p(2, 'A.', 'Verdi', '3331234567')]);
    expect(g.map((x) => x.righe.map((y) => y.id))).toEqual([[1, 2]]);
    expect(g[0]).toMatchObject({ motivo: 'telefono', telefono: '+39 333 1234567' });
  });
  it('nessun doppione', () => {
    expect(possibiliDoppioni([p(1, 'Anna', 'Verdi', '12'), p(2, 'Luca', 'Bianchi', '12')])).toEqual([]);
  });
  it('cifre del telefono', () => {
    expect(cifreTelefono('0039 333-1234567')).toBe('3331234567');
    expect(cifreTelefono('123')).toBe('');
    expect(cifreTelefono(null)).toBe('');
  });
});

// Change doppioni-scartati, requisiti "Doppioni scartati" e "Motivo dei possibili doppioni". Dati inventati.
describe('possibiliDoppioni con le coppie scartate', () => {
  const famiglia = [
    p(1, 'Anna', 'Verdi', '333 1234567'),
    p(2, 'Bruno', 'Verdi', '3331234567'),
    p(3, 'Carla', 'Neri', '333-1234567'),
  ];
  it('un gruppo con tutte le coppie scartate non compare', () => {
    const s = new Set([chiaveCoppia(2, 1), chiaveCoppia(1, 3), chiaveCoppia(3, 2)]);
    expect(possibiliDoppioni(famiglia, s)).toEqual([]);
  });
  it('torna se manca anche una sola coppia, per esempio con una persona nuova', () => {
    const s = new Set([chiaveCoppia(1, 2)]);
    expect(possibiliDoppioni(famiglia, s).map((g) => g.righe.map((x) => x.id))).toEqual([[1, 2, 3]]);
  });
  it('una riga di un gruppo scartato può stare in un altro gruppo', () => {
    const lista = [p(1, 'Anna', 'Verdi', '3331234567'), p(2, 'Anna', 'Verdi'), p(3, 'Luca', 'Neri', '3331234567')];
    const g = possibiliDoppioni(lista, new Set([chiaveCoppia(1, 2)]));
    expect(g.map((x) => [x.motivo, x.righe.map((y) => y.id)])).toEqual([['telefono', [1, 3]]]);
  });
  it('le email con il più non contano: si guardano solo nome e telefono', () => {
    expect(possibiliDoppioni([p(1, 'Noemi', 'Bianchi'), p(2, 'Sara', 'Rossi')])).toEqual([]);
  });
  it('chiave della coppia uguale in qualunque ordine', () => {
    expect(chiaveCoppia(7, 3)).toBe('3-7');
    expect(chiaveCoppia(3, 7)).toBe('3-7');
  });
});
