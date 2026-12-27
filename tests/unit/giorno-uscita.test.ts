import { describe, expect, it } from 'vitest';
import { conIlPosto, quandoScheda, telefonoIn } from '../../src/shared/giorno-uscita';
import { listeDa, pulisciLista, stagioneDi, ZAINO_PREDEFINITO } from '../../src/shared/zaino';

// Scenari dalla spec area-soci "Il giorno dell'uscita in Bacheca" e "Lista dello zaino" (change giorno-uscita-zaino).

// 20 dicembre 2026: a Roma è UTC+1
const roma = (giorno: string, ora: number) => new Date(`${giorno}T${String(ora - 1).padStart(2, '0')}:30:00Z`);

describe("Quando compare la scheda del giorno dell'uscita", () => {
  it('dalle 14 del giorno prima', () => {
    expect(quandoScheda('2026-12-21', roma('2026-12-20', 15))).toBe('domani');
    expect(quandoScheda('2026-12-21', roma('2026-12-20', 11))).toBeNull();
  });
  it('per tutto il giorno dell’uscita, poi sparisce', () => {
    expect(quandoScheda('2026-12-21', roma('2026-12-21', 7))).toBe('oggi');
    expect(quandoScheda('2026-12-21', roma('2026-12-21', 23))).toBe('oggi');
    expect(quandoScheda('2026-12-21', roma('2026-12-22', 1))).toBeNull();
  });
  it('vale l’ora italiana e non quella UTC', () => {
    // 23:30 UTC del 20 = 00:30 del 21 a Roma
    expect(quandoScheda('2026-12-21', new Date('2026-12-20T23:30:00Z'))).toBe('oggi');
  });
  it('solo con il posto e con l’uscita in programma', () => {
    expect(conIlPosto({ in_attesa: 0, disdetto: 0, stato: '' })).toBe(true);
    expect(conIlPosto({ in_attesa: 1, disdetto: 0, stato: '' })).toBe(false);
    expect(conIlPosto({ in_attesa: 0, disdetto: 1, stato: '' })).toBe(false);
    expect(conIlPosto({ in_attesa: 0, disdetto: 0, stato: 'annullata' })).toBe(false);
  });
});

describe('Telefono nel contatto del giorno', () => {
  it('trova il numero', () => {
    expect(telefonoIn('Marco 333 000 0000')).toBe('3330000000');
    expect(telefonoIn('Anna +39 347.000.0000')).toBe('+393470000000');
    expect(telefonoIn('Mario 333 1234567 / 338 7654321')).toBe('3331234567');
    expect(telefonoIn('+39 333 123 4567 - 338 7654321')).toBe('+393331234567');
    expect(telefonoIn('0583/123456')).toBe('0583123456');
    expect(telefonoIn('Chiedi a Marco in chat')).toBeNull();
    expect(telefonoIn('Ritrovo 8:30')).toBeNull();
  });
});

describe('Lista dello zaino', () => {
  it('stagione dalla data', () => {
    expect(stagioneDi('2027-01-10')).toBe('inverno');
    expect(stagioneDi('2026-12-01')).toBe('inverno');
    expect(stagioneDi('2027-03-01')).toBe('primavera');
    expect(stagioneDi('2027-08-31')).toBe('estate');
    expect(stagioneDi('2027-11-30')).toBe('autunno');
  });
  it('liste pulite e stagioni mancanti da quelle di partenza', () => {
    expect(pulisciLista('Acqua\n\n acqua \nFrontale')).toEqual(['Acqua', 'Frontale']);
    expect(pulisciLista(Array.from({ length: 50 }, (_, i) => `Voce ${i}`))).toHaveLength(40);
    expect(listeDa('non json')).toEqual(ZAINO_PREDEFINITO);
    expect(listeDa({ estate: [] }).estate).toEqual([]);
    expect(listeDa({ estate: [] }).inverno).toEqual(ZAINO_PREDEFINITO.inverno);
  });
});
