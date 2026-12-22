import { describe, expect, it } from 'vitest';
import { esitoUnione, motivoDisattivato, type RigaDaUnire } from '../../src/shared/unione';

// Ruolo e stato della riga che resta dopo un'unione (change disattivazioni-del-direttivo). Solo dati inventati.

const riga = (ruolo: 'socio' | 'direttivo', da?: 'direttivo' | 'foglio' | null): RigaDaUnire => ({
  ruolo,
  attivo: da === undefined ? 1 : 0,
  disattivato_da: da ?? null,
});

describe('Unione di due righe', () => {
  it('il ruolo Direttivo passa da una riga attiva, da qualunque lato', () => {
    const atteso = { ruolo: 'direttivo', attivo: 1, disattivato_da: null };
    expect(esitoUnione(riga('direttivo'), riga('socio'))).toEqual(atteso);
    expect(esitoUnione(riga('socio'), riga('direttivo'))).toEqual(atteso);
    expect(esitoUnione(riga('direttivo'), riga('socio', 'foglio'))).toEqual(atteso);
  });

  it('non passa da una riga disattivata, qualunque sia il motivo', () => {
    for (const da of ['direttivo', 'foglio', null] as const) {
      expect(esitoUnione(riga('direttivo', da), riga('socio')).ruolo).toBe('socio');
      expect(esitoUnione(riga('socio'), riga('direttivo', da)).ruolo).toBe('socio');
      expect(esitoUnione(riga('direttivo', da), riga('direttivo', da)).ruolo).toBe('socio');
    }
  });

  it('due righe disattivate restano disattivate e la scelta del direttivo prevale', () => {
    expect(esitoUnione(riga('socio', 'foglio'), riga('socio', 'direttivo'))).toMatchObject({
      attivo: 0,
      disattivato_da: 'direttivo',
    });
    expect(esitoUnione(riga('socio', null), riga('socio', 'foglio'))).toMatchObject({
      attivo: 0,
      disattivato_da: 'foglio',
    });
  });

  it('il motivo si legge in parole semplici', () => {
    expect(motivoDisattivato(riga('socio'))).toBe('');
    expect(motivoDisattivato(riga('socio', 'direttivo'))).toBe('Disattivato dal direttivo');
    expect(motivoDisattivato(riga('socio', 'foglio'))).toBe('Non è più nel Libro Soci');
    expect(motivoDisattivato(riga('socio', null))).toBe('Disattivato');
  });
});
