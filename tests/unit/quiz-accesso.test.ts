import { describe, expect, it } from 'vitest';
import { codiceDalFrammento, codiceNormale, domandaNonValida } from '../../src/shared/quiz';
import { domandeDaRighe, righeDaDomande } from '../../src/worker/quiz/foglio';

// Spec quiz-serata, "Codice della serata" (change quiz-annuale).
describe('codice nel link del QR', () => {
  it('legge #accesso=... anche con caratteri speciali', () => {
    expect(codiceDalFrammento('#accesso=cena%202026%21')).toBe('cena 2026!');
  });

  it('senza frammento o con frammento rotto non dà nulla', () => {
    expect(codiceDalFrammento('')).toBeNull();
    expect(codiceDalFrammento('#altro=1')).toBeNull();
    expect(codiceDalFrammento('#accesso=')).toBeNull();
    expect(codiceDalFrammento('#accesso=%E0%A4%A')).toBeNull();
  });

  it('maiuscole e spazi ai lati non contano', () => {
    expect(codiceNormale('  Sentiero ')).toBe('sentiero');
  });
});

// change quiz-sicuro: una lettera della risposta giusta non valida non diventa la A
describe('domande dal foglio', () => {
  it('lettera vuota o sbagliata: errore chiaro invece della A', () => {
    const [d] = domandeDaRighe([['Sentieri', 'Quanto è alta la Pania?', '1859 m', '1500 m', '', '', 'B)', '']]);
    if (!d) throw new Error('domanda mancante');
    expect(d.corretta).toBe(-1);
    expect(domandaNonValida(d, 3)).toBe('Domanda 3: la lettera della risposta giusta non è valida (A, B, C o D).');
    expect(domandeDaRighe([['', 'Ok?', 'Sì', 'No', '', '', 'b', '']])[0]?.corretta).toBe(1);
    // e tornando nel foglio la cella resta vuota
    expect(righeDaDomande([d])[0]?.[6]).toBe('');
  });
});
