import { describe, expect, it } from 'vitest';
import type { Blocco } from '../../src/shared/blocchi';
import { confronta, riassunto } from '../../src/shared/confronto-blocchi';

// Confronto tra versioni (change storico-pagine, spec pagine-sito "Confronto e ripristino").

const t = (testo: string): Blocco => ({ tipo: 'testo', testo }) as Blocco;
const tit = (testo: string): Blocco => ({ tipo: 'titolo', testo }) as Blocco;
const domande = (...d: [string, string][]): Blocco =>
  ({ tipo: 'domande', titolo: '', domande: d.map(([q, r]) => ({ d: q, r })) }) as unknown as Blocco;
const stati = (prima: Blocco[], dopo: Blocco[]) => confronta(prima, dopo).map((r) => r.stato);

describe('confronto tra versioni', () => {
  it('versioni uguali', () => {
    expect(stati([t('a'), t('b')], [t('a'), t('b')])).toEqual(['uguale', 'uguale']);
  });

  it('blocchi aggiunti e tolti', () => {
    expect(stati([t('a'), tit('x')], [t('a'), t('c')])).toEqual(['uguale', 'tolto', 'aggiunto']);
    expect(riassunto(confronta([t('a'), tit('x')], [t('a'), t('c')]))).toEqual(['1 blocco aggiunto', '1 blocco tolto']);
  });

  it('una domanda diversa è segnata come cambiata con il testo prima e dopo', () => {
    const prima = [tit('FAQ'), domande(['Costa?', 'No'], ['Dove?', 'In piazza'])];
    const dopo = [tit('FAQ'), domande(['Costa?', 'No'], ['Dove?', 'Alla chiesa'])];
    const righe = confronta(prima, dopo);
    expect(righe.map((r) => r.stato)).toEqual(['uguale', 'cambiato']);
    expect(righe[1]?.cambi).toEqual([{ prima: 'In piazza', dopo: 'Alla chiesa' }]);
  });

  it('un blocco identico finito altrove è spostato', () => {
    expect(stati([t('a'), t('b'), t('c')], [t('b'), t('c'), t('a')])).toEqual(['uguale', 'uguale', 'spostato']);
  });
});
