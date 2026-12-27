import { describe, expect, it } from 'vitest';
import { romaInUtc } from '../../src/shared/apertura';
import { intervalloEvento, oraValida } from '../../src/shared/orari-evento';
import { eventoZ } from '../../src/shared/schemi';
import { daSollecitare } from '../../src/shared/tessera';
import { giornoRomaDi, oggiRoma } from '../../src/shared/testo';
import type { RigaEvento } from '../../src/shared/tipi';
import { ics, piega } from '../../src/worker/lib/ics';
import { oraRomaInUtc } from '../../src/worker/lista-attesa';
import { uscitaFatta } from '../../src/worker/uscite-fatte';

// Change date-e-orari: ore di Roma vicino al cambio dell'ora, ore scritte a mano, calendario .ics.

describe('oggi a Roma', () => {
  it('dopo mezzanotte è già il giorno nuovo, anche se in UTC è ancora ieri', () => {
    expect(oggiRoma(new Date('2027-07-01T22:30:00Z'))).toBe('2027-07-02');
    expect(oggiRoma(new Date('2027-12-31T22:59:00Z'))).toBe('2027-12-31');
    expect(oggiRoma(new Date('2027-12-31T23:00:00Z'))).toBe('2028-01-01');
  });
});

describe('ora di Roma in UTC', () => {
  it('nelle notti del cambio dell’ora', () => {
    // 28 marzo 2027: alle 2 si passa alle 3; all'1:30 vale ancora l'ora solare
    expect(romaInUtc('2027-03-28T01:30')).toBe('2027-03-28 00:30:00');
    expect(romaInUtc('2027-03-28T04:00')).toBe('2027-03-28 02:00:00');
    // 31 ottobre 2027: alle 3 si torna alle 2; a mezzanotte e mezza vale ancora l'ora legale
    expect(romaInUtc('2027-10-31T00:30')).toBe('2027-10-30 22:30:00');
    expect(romaInUtc('2027-10-31T04:00')).toBe('2027-10-31 03:00:00');
    expect(oraRomaInUtc('2027-10-31', 0).toISOString()).toBe('2027-10-30T22:00:00.000Z');
    expect(oraRomaInUtc('2026-12-18', 20).toISOString()).toBe('2026-12-18T19:00:00.000Z');
  });

  it('giorno di Roma di un istante UTC', () => {
    expect(giornoRomaDi('2026-12-15 23:30:00')).toBe('2026-12-16');
    expect(giornoRomaDi('2026-12-15 12:00:00')).toBe('2026-12-15');
    expect(giornoRomaDi('2026-12-15')).toBe('2026-12-15');
  });

  it('sollecito contato dal giorno di Roma', () => {
    const scaduta = { scadenza: '2026-11-30', quota_anno: 2026 };
    // sollecito alle 00:30 del 2 dicembre a Roma, salvato come 1 dicembre in UTC
    expect(daSollecitare(scaduta, '2026-12-01 23:30:00', '2026-12-31')).toBe(true);
    expect(daSollecitare(scaduta, '2026-12-01 23:30:00', '2026-12-15')).toBe(false);
  });

  it('uscita fatta col giorno di Roma', () => {
    expect(uscitaFatta('i', 'e', '2026-12-16')).toContain("e.data < '2026-12-16'");
    expect(() => uscitaFatta('i', 'e', "2026-12-16' OR 1=1")).toThrow();
  });
});

describe('ora dell’uscita', () => {
  it('scritta in modi diversi', () => {
    expect(oraValida('8.30')).toBe('08:30');
    expect(oraValida('8:30')).toBe('08:30');
    expect(oraValida(' 07,05 ')).toBe('07:05');
    expect(oraValida('9')).toBe('09:00');
    expect(oraValida('24:00')).toBeNull();
    expect(oraValida('8:75')).toBeNull();
    expect(oraValida('mattina')).toBeNull();
    expect(oraValida(null)).toBeNull();
  });

  it('intervallo nel calendario', () => {
    expect(intervalloEvento('2026-12-20', '8.30')).toEqual({
      tipo: 'ore',
      inizio: '20261220T083000',
      fine: '20261220T163000',
    });
    // tardi: la fine resta nel giorno e non coincide con l'inizio
    expect(intervalloEvento('2026-12-20', '23:30')).toEqual({
      tipo: 'ore',
      inizio: '20261220T233000',
      fine: '20261220T235900',
    });
    expect(intervalloEvento('2026-12-20', '23:59').fine).toBe('20261220T235959');
    expect(intervalloEvento('2026-12-20', 'boh').tipo).toBe('giorno');
  });

  it('salvataggio: ora normalizzata, numeri con la virgola', () => {
    const e = eventoZ.parse({ titolo: 'Prova', data: '2026-12-20', ora: '8.30', km: '12,5', prezzo: '15,50' });
    expect(e.ora).toBe('08:30');
    expect(e.km).toBe(12.5);
    expect(e.prezzo).toBe(15.5);
    // "1.200" sono milleduecento metri
    expect(eventoZ.parse({ titolo: 'Prova', data: '2026-12-20', dislivello: '1.200' }).dislivello).toBe(1200);
    const sbagliata = eventoZ.parse({ titolo: 'Prova', data: '2026-12-20', ora: '25', km: 'tanti' });
    expect(sbagliata.ora).toBeNull();
    expect(sbagliata.km).toBeNull();
  });
});

describe('calendario .ics', () => {
  const evento = {
    id: 7,
    titolo: 'Giro\r\ndel lago',
    tipo: 'escursione',
    data: '2026-12-20',
    ora: '08:30',
    ritrovo: 'Piazza à '.repeat(20),
    stato: '',
    descrizione: 'Prima riga\rseconda',
  } as unknown as RigaEvento;

  it('righe piegate, a capo normalizzati, fuso e SEQUENCE', () => {
    const testo = ics([evento], 'https://esempio.it');
    expect(testo).toContain('BEGIN:VTIMEZONE\r\nTZID:Europe/Rome');
    expect(testo).toMatch(/\r\nSEQUENCE:\d+\r\n/);
    expect(testo).toContain('SUMMARY:Giro\\ndel lago');
    // nessun \r fuori dalle fine riga e nessuna riga oltre 75 byte
    for (const riga of testo.split('\r\n')) {
      expect(riga).not.toContain('\r');
      expect(new TextEncoder().encode(riga).length).toBeLessThanOrEqual(75);
    }
    // ricucendo le righe piegate torna il testo intero
    expect(testo.replace(/\r\n /g, '')).toContain(`LOCATION:${'Piazza à '.repeat(20)}`);
  });

  it('non spezza le lettere accentate', () => {
    const riga = 'DESCRIPTION:' + 'è'.repeat(80);
    const pezzi = piega(riga).split('\r\n ');
    expect(pezzi.length).toBeGreaterThan(1);
    expect(pezzi.join('')).toBe(riga);
    for (const p of pezzi) expect(new TextEncoder().encode(p).length).toBeLessThanOrEqual(75);
  });
});
