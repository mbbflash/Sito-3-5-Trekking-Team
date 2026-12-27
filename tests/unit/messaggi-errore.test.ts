import { expect, it } from 'vitest';
import { messaggioDi } from '../../src/app/messaggio-errore';

// change un-solo-messaggio-errore: chi usa il sito legge i nostri testi, mai quelli del browser
it('messaggioDi: i nostri errori così come sono, quelli del browser con il testo di riserva', () => {
  class ErroreNostro extends Error {}
  expect(messaggioDi(new ErroreNostro('Uscita non trovata.'))).toBe('Uscita non trovata.');
  expect(messaggioDi(new Error('Foto non leggibile'))).toBe('Foto non leggibile');
  expect(messaggioDi(new TypeError('Failed to fetch'))).toBe('Errore di rete');
  expect(messaggioDi('boh', 'Riprova.')).toBe('Riprova.');
});
