import { describe, expect, it } from 'vitest';
import { normalizzaTelefono } from '../../src/shared/telefono';

// Scenari "Numero di telefono italiano" e "Numero non utilizzabile" della spec gestione-direttivo
// (change strumenti-direttivo). Solo numeri inventati.

describe('normalizzaTelefono', () => {
  it('aggiunge 39 ai cellulari italiani di 10 cifre', () => {
    expect(normalizzaTelefono('333 123 4567')).toBe('393331234567');
    expect(normalizzaTelefono('333-1234567')).toBe('393331234567');
  });
  it('tiene il prefisso già scritto con + o 00', () => {
    expect(normalizzaTelefono('+39 333 1234567')).toBe('393331234567');
    expect(normalizzaTelefono('0041 79 123 45 67')).toBe('41791234567');
    expect(normalizzaTelefono('+41 79 123 45 67')).toBe('41791234567');
  });
  it('aggiunge 39 ai fissi italiani', () => {
    expect(normalizzaTelefono('(0583) 123456')).toBe('390583123456');
  });
  it('scarta numeri con meno di 8 cifre o vuoti', () => {
    expect(normalizzaTelefono('12345')).toBeNull();
    expect(normalizzaTelefono('')).toBeNull();
    expect(normalizzaTelefono(null)).toBeNull();
  });
});
