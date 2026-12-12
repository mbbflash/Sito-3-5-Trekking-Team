import { describe, expect, it } from 'vitest';
import { codiceDalFrammento } from '../../src/shared/quiz';

// Spec quiz-serata, scenario "Accesso dal QR" (change quiz-annuale).
describe('password nel link del QR', () => {
  it('legge #accesso=... anche con caratteri speciali', () => {
    expect(codiceDalFrammento('#accesso=cena%202026%21')).toBe('cena 2026!');
  });

  it('senza frammento o con frammento rotto non dà nulla', () => {
    expect(codiceDalFrammento('')).toBeNull();
    expect(codiceDalFrammento('#altro=1')).toBeNull();
    expect(codiceDalFrammento('#accesso=')).toBeNull();
    expect(codiceDalFrammento('#accesso=%E0%A4%A')).toBeNull();
  });
});
