import { describe, expect, it } from 'vitest';
import { testoVersione } from '../../src/shared/versione';

describe('testo della versione nel piè di pagina', () => {
  it('versione e data di pubblicazione', () => {
    expect(testoVersione('2026.12.09-a1b2c3d', '2026-12-09')).toBe(
      'Versione 2026.12.09-a1b2c3d, aggiornato il 9 dicembre 2026',
    );
  });
  it('senza data mostra solo la versione', () => {
    expect(testoVersione('2026.12.09-a1b2c3d')).toBe('Versione 2026.12.09-a1b2c3d');
  });
  it('in sviluppo', () => {
    expect(testoVersione()).toBe('Versione di sviluppo');
  });
});
