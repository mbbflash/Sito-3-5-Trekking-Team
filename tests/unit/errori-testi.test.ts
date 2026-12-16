import { describe, expect, it } from 'vitest';
import { pulisciMessaggio } from '../../src/shared/errori';

// Revisione del 16 dicembre (B17): telefoni con spazi o +39 e codici fiscali non finiscono nel registro degli errori.
// Dati inventati.
describe('testi degli errori ripuliti', () => {
  it('toglie telefoni scritti a gruppi e codici fiscali', () => {
    expect(pulisciMessaggio('Errore per +39 333 123 4567 e 0583.123456')).toBe('Errore per <numero> e <numero>');
    expect(pulisciMessaggio('Socio RSSMRA80A01H501U non trovato')).toBe('Socio <codice> non trovato');
  });

  it('lascia numeri corti, righe e versioni', () => {
    expect(pulisciMessaggio('x is undefined at main.js:12:345 (v2.1.3)')).toBe(
      'x is undefined at main.js:12:345 (v2.1.3)',
    );
    expect(pulisciMessaggio('Posti 12 su 30')).toBe('Posti 12 su 30');
  });
});
