import { describe, expect, it } from 'vitest';
import { testoVersione, testoVersioneQuiz } from '../../src/shared/versione';

describe('testo della versione nel piè di pagina', () => {
  it('versione e data di pubblicazione', () => {
    expect(testoVersione('1.19.0', '2027-01-09')).toBe('Versione 1.19.0, aggiornato il 9 gennaio 2027');
  });
  it('senza data mostra solo la versione', () => {
    expect(testoVersione('1.19.0')).toBe('Versione 1.19.0');
  });
  it('in sviluppo', () => {
    expect(testoVersione()).toBe('Versione di sviluppo');
  });
});

describe('testo della versione nel quiz', () => {
  it('numero del quiz e data del suo ultimo cambiamento', () => {
    expect(testoVersioneQuiz('1.1.0', '9 gennaio 2027')).toBe('Quiz 1.1.0, aggiornato il 9 gennaio 2027');
  });
  it('in sviluppo', () => {
    expect(testoVersioneQuiz('', '')).toBe('Quiz, versione di sviluppo');
  });
});
