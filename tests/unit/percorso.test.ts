import { describe, expect, it } from 'vitest';
import { leggiPercorso, testoDescrizione, testoRitrovo } from '../../src/shared/percorso';

describe('testi del percorso (change uscita-dalle-box)', () => {
  it('senza dati facoltativi non lascia «…» da completare', () => {
    const p = leggiPercorso(null);
    expect(testoDescrizione('Giro ad anello.', p)).toBe('Giro ad anello.');
    const r = testoRitrovo('Stadio di Camaiore', '09:30', p);
    expect(r).toContain(
      '[Stadio di Camaiore](https://www.google.com/maps/search/?api=1&query=Stadio%20di%20Camaiore), ore 09:30',
    );
    expect(r).not.toContain('…');
    expect(r).not.toContain('Rientro');
  });
  it('legge male formati senza errori', () => {
    expect(leggiPercorso('non json').partenza).toBe('');
  });
});
