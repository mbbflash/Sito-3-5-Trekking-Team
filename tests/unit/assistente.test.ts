import { describe, expect, it } from 'vitest';
import { annuncio, classifica, dataPrevista, durataDa, ore, percorsi, type Filtri } from '../../src/shared/assistente';

// Spec assistente-uscite (change strumenti-direttivo, gruppo 4). Dati inventati.
const filtri = (data: string, extra: Partial<Filtri> = {}): Filtri => ({
  data,
  difficolta: 0,
  disl: 0,
  ore: 0,
  ritrovo: '',
  escludiRecenti: false,
  ...extra,
});
const schede = [
  { Anno: '2024', Escursione: 'Monte Alto', Difficoltà: 'Medio', Durata: '5h30', 'Quota max': '1800 m' },
  { Anno: '2025', Escursione: 'Monte Alto', Difficoltà: 'Medio', Durata: '5h30', 'Quota max': '1800 m' },
  { Anno: '2023', Escursione: 'Colle Basso', Difficoltà: 'Facile', Durata: '3 ore', 'Quota max': '600 m' },
  { Anno: '2023', Escursione: 'Cresta Dura', Difficoltà: 'Difficile', Durata: '7 h', 'Quota max': '1400 m' },
];

describe('assistente', () => {
  it('durata con minuti e stesso percorso in più anni una volta sola', () => {
    expect(ore('5h30')).toBe(5.5);
    expect(ore('4,5 h')).toBe(4.5);
    // ore salvate e rilette dal campo Durata senza cambiare (change wrapped-dal-sito)
    for (const n of [4, 4.25, 4.5, 6.75]) expect(ore(durataDa(n))).toBeCloseTo(n, 5);
    expect(durataDa(4.5)).toBe('4,30 h');
    const p = percorsi(schede);
    expect(p).toHaveLength(3);
    expect(p.find((x) => x.nome === 'Monte Alto')?.anni).toEqual([2024, 2025]);
  });

  it('quota alta d inverno: punteggio più basso e motivazione sulla neve', () => {
    const c = classifica(percorsi(schede), [], filtri('2027-01-17'), '2027-01-01');
    const alto = c.find((x) => x.nome === 'Monte Alto');
    expect(alto?.contro.join()).toContain('possibile neve');
    expect(c[0]?.nome).not.toBe('Monte Alto');
  });

  it('difficoltà massima esclude i percorsi più difficili', () => {
    const c = classifica(percorsi(schede), [], filtri('2027-05-16', { difficolta: 3 }), '2027-05-01');
    expect(c.find((x) => x.nome === 'Cresta Dura')?.esclusa).toContain('più difficile del filtro');
  });

  it('annullata da recuperare: +20, ma non sopra 100', () => {
    const uscite = [{ data: '2027-02-14', nome: 'Colle Basso', presenti: null, stato: 'annullata', iscritti: 9 }];
    const senza = classifica(percorsi(schede), [], filtri('2027-05-16'), '2027-05-01');
    const con = classifica(percorsi(schede), uscite, filtri('2027-05-16'), '2027-05-01');
    const a = senza.find((x) => x.nome === 'Colle Basso')?.punteggio ?? 0;
    const b = con.find((x) => x.nome === 'Colle Basso');
    expect(b?.punteggio).toBe(Math.min(100, a + 20));
    expect(b?.pro.join()).toContain('da recuperare');
  });

  it('già in programma', () => {
    const uscite = [{ data: '2027-06-01', nome: 'Monte Alto', presenti: null, stato: null }];
    const c = classifica(percorsi(schede), uscite, filtri('2027-05-16'), '2027-05-01');
    expect(c.find((x) => x.nome === 'Monte Alto')?.esclusa[0]).toBe('già in programma il 01/06/2027');
  });

  it('annuncio con nome, data, difficoltà e durata; data prevista di domenica', () => {
    const p = percorsi(schede)[0];
    const t = p ? annuncio(p, '2027-01-17') : '';
    expect(t).toContain('MONTE ALTO');
    expect(t).toContain('domenica 17 gennaio 2027');
    expect(t).toContain('durata 5h30');
    expect(new Date(`${dataPrevista('2027-01-01')}T12:00:00Z`).getUTCDay()).toBe(0);
  });
});
