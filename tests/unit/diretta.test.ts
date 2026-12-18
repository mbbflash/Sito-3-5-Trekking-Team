import { describe, expect, it } from 'vitest';
import { applicaTocco, arrivati, elencoNomi, nomeBreve, oraTocco, statoVuoto } from '../../src/shared/diretta';

// Regole della diretta delle presenze (change presenze-in-diretta, spec pwa "Vince il tocco più recente").

const ADESSO = Date.parse('2026-12-19T07:30:00Z');

describe('tocco più recente', () => {
  it('vince il tocco fatto per ultimo, anche se arriva dopo', () => {
    let s = statoVuoto('2026-12-19');
    s = applicaTocco(s, 7, { arrivato: true, da: 'Anna D.', quando: ADESSO - 10 * 60_000 }, ADESSO);
    const vecchio = applicaTocco(s, 7, { arrivato: false, da: 'Luca B.', quando: ADESSO - 20 * 60_000 }, ADESSO);
    expect(vecchio).toBe(s);
    const nuovo = applicaTocco(s, 7, { arrivato: false, da: 'Luca B.', quando: ADESSO - 60_000 }, ADESSO);
    expect(nuovo.arrivi[7]).toEqual({ arrivato: false, da: 'Luca B.', quando: ADESSO - 60_000 });
  });

  it("un'ora nel futuro vale come adesso, un tocco uguale non cambia nulla", () => {
    expect(oraTocco(ADESSO + 3_600_000, ADESSO)).toBe(ADESSO);
    expect(oraTocco(Number.NaN, ADESSO)).toBe(ADESSO);
    expect(oraTocco(0, ADESSO)).toBe(ADESSO - 2 * 86_400_000);
    const s = applicaTocco(statoVuoto('d'), 1, { arrivato: true, da: 'A', quando: ADESSO }, ADESSO);
    expect(applicaTocco(s, 1, { arrivato: true, da: 'B', quando: ADESSO }, ADESSO)).toBe(s);
  });
});

describe('conteggi e nomi', () => {
  it('conta solo gli arrivati tra gli iscritti indicati', () => {
    const arrivi = {
      1: { arrivato: true, da: 'A', quando: 1 },
      2: { arrivato: false, da: 'A', quando: 1 },
      9: { arrivato: true, da: 'A', quando: 1 },
    };
    expect(arrivati(arrivi, [1, 2, 3])).toBe(1);
  });

  it('elenco e nome breve', () => {
    expect(elencoNomi([])).toBe('');
    expect(elencoNomi(['Anna D.'])).toBe('Anna D.');
    expect(elencoNomi(['Anna D.', 'Luca B.', 'Eva C.'])).toBe('Anna D., Luca B. e Eva C.');
    expect(nomeBreve(' Anna Maria ', 'del Prete')).toBe('Anna D.');
    expect(nomeBreve('', '')).toBe('Direttivo');
    expect(nomeBreve('Anna')).toBe('Anna');
  });
});
