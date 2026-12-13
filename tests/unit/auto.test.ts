import { describe, expect, it } from 'vitest';
import { formaEquipaggi, nomeBreve, testoPerGruppo, type PersonaAuto } from '../../src/shared/auto';

// Scenari "Equipaggi automatici" e "Ritrovo e passaggio abituali" (change strumenti-direttivo).

let n = 0;
const p = (nome: string, extra: Partial<PersonaAuto> = {}): PersonaAuto => ({
  id: ++n,
  nome,
  utente_id: n,
  auto: 0,
  posti_auto: 0,
  partenza: 0,
  passaggio_id: null,
  passaggio_abituale: null,
  ...extra,
});

describe('formaEquipaggi', () => {
  it('auto equilibrate: due autisti da 4 posti e 6 passeggeri fanno 3 e 3', () => {
    const l = [p('A Uno', { auto: 1, posti_auto: 4 }), p('B Due', { auto: 1, posti_auto: 4 })];
    for (let i = 0; i < 6; i++) l.push(p(`P ${i}`));
    const eq = formaEquipaggi(l);
    expect(eq.auto.map((a) => a.passeggeri.length)).toEqual([3, 3]);
    expect(eq.senza).toEqual([]);
  });

  it('passaggio abituale verso un autista iscritto con posto', () => {
    const a = p('A Uno', { auto: 1, posti_auto: 3 });
    const b = p('B Due', { auto: 1, posti_auto: 3 });
    const c = p('C Tre', { passaggio_abituale: b.utente_id });
    const eq = formaEquipaggi([a, b, c]);
    expect(eq.auto[1]?.passeggeri.map((x) => x.nome)).toEqual(['C Tre']);
  });

  it('il passaggio dell uscita vince su quello abituale', () => {
    const a = p('A Uno', { auto: 1, posti_auto: 3 });
    const b = p('B Due', { auto: 1, posti_auto: 3 });
    const c = p('C Tre', { passaggio_abituale: b.utente_id, passaggio_id: a.id });
    expect(formaEquipaggi([a, b, c]).auto[0]?.passeggeri.map((x) => x.nome)).toEqual(['C Tre']);
  });

  it('posti insufficienti: chi resta è senza passaggio; massimo 4 passeggeri anche se dichiara di più', () => {
    const a = p('A Uno', { auto: 1, posti_auto: 7 });
    const l = [a, p('P1'), p('P2'), p('P3'), p('P4'), p('P5')];
    const eq = formaEquipaggi(l);
    expect(eq.auto[0]?.passeggeri.length).toBe(4);
    expect(eq.senza.map((x) => x.nome)).toEqual(['P5']);
  });

  it('chi va alla partenza non entra nelle auto e, se guida, la sua auto non parte dal ritrovo', () => {
    const a = p('A Uno', { auto: 1, posti_auto: 3, partenza: 1 });
    const b = p('B Due', { partenza: 1 });
    const c = p('C Tre');
    const eq = formaEquipaggi([a, b, c]);
    expect(eq.partenza.map((x) => x.nome)).toEqual(['A Uno', 'B Due']);
    expect(eq.auto).toEqual([]);
    expect(eq.senza.map((x) => x.nome)).toEqual(['C Tre']);
  });
});

describe('testo per il gruppo', () => {
  it('ritrovo, ora e auto senza telefoni', () => {
    const a = p('Mario Rossi', { auto: 1, posti_auto: 3 });
    const eq = formaEquipaggi([a, p('Anna Bianchi'), p('Luca Verdi', { partenza: 1 })]);
    const t = testoPerGruppo({ titolo: 'Pania', data: '2027-01-12', ora: '07:30', ritrovo: 'Lucca stadio' }, eq);
    expect(t).toBe(
      'Pania, 12/01\nRitrovo Lucca stadio alle 07:30\n\nAuto 1 di Mario R.; con Anna B.\nDirettamente alla partenza; Luca V.',
    );
    expect(nomeBreve('Anna')).toBe('Anna');
  });
});
