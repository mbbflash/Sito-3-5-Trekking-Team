import { describe, expect, it } from 'vitest';
import { cifreTelefono, possibiliDoppioni } from '../../src/shared/persone';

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
    expect(g.map((x) => x.map((y) => y.id))).toEqual([[1, 3]]);
  });
  it('stesso telefono anche con prefisso e spazi', () => {
    const g = possibiliDoppioni([p(1, 'Anna', 'Verdi', '+39 333 1234567'), p(2, 'A.', 'Verdi', '3331234567')]);
    expect(g.map((x) => x.map((y) => y.id))).toEqual([[1, 2]]);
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
