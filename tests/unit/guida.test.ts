import { describe, expect, it } from 'vitest';
import {
  GUIDA_PARTENZA,
  aGiornoMese,
  daGiornoMese,
  guidaDa,
  leggiGuida,
  versioneDellaGuida,
  type ImpostazioniGuida,
} from '../../src/shared/guida';
import { PAGINE_BASE, blocchiPredefiniti, indirizzoValido } from '../../src/shared/pagine-predefinite';

// Scenari della spec guida-prima-uscita (change guida-prima-uscita): scelta della versione mostrata.

const con = (cambi: Partial<ImpostazioniGuida>, stagioni: Partial<ImpostazioniGuida['stagioni']> = {}) => ({
  ...GUIDA_PARTENZA,
  ...cambi,
  stagioni: { ...GUIDA_PARTENZA.stagioni, ...stagioni },
});

describe('versione della guida', () => {
  it('di partenza: accesa, con la stagione, tutte spente, online la generale', () => {
    expect(GUIDA_PARTENZA.attiva).toBe(true);
    expect(versioneDellaGuida(GUIDA_PARTENZA, '2027-07-10')).toBe('generale');
  });

  it('stagione accesa nel suo periodo', () => {
    const g = con({}, { estate: { attiva: true, dal: '06-21', al: '09-22' } });
    expect(versioneDellaGuida(g, '2027-07-10')).toBe('estate');
    expect(versioneDellaGuida(g, '2027-06-21')).toBe('estate');
    expect(versioneDellaGuida(g, '2027-09-22')).toBe('estate');
  });

  it('nessuna stagione accesa per oggi: la generale', () => {
    const g = con({}, { estate: { attiva: true, dal: '06-21', al: '09-22' } });
    expect(versioneDellaGuida(g, '2027-11-10')).toBe('generale');
  });

  it("l'inverno passa il capodanno", () => {
    const g = con({}, { inverno: { attiva: true, dal: '12-21', al: '03-20' } });
    expect(versioneDellaGuida(g, '2027-01-05')).toBe('inverno');
    expect(versioneDellaGuida(g, '2027-12-25')).toBe('inverno');
    expect(versioneDellaGuida(g, '2027-04-01')).toBe('generale');
  });

  it('periodi sovrapposti: vince la prima stagione in ordine', () => {
    const g = con(
      {},
      {
        primavera: { attiva: true, dal: '03-01', al: '07-31' },
        estate: { attiva: true, dal: '06-01', al: '09-30' },
      },
    );
    expect(versioneDellaGuida(g, '2027-07-10')).toBe('primavera');
  });

  it('versione fissa in qualsiasi giorno', () => {
    const g = con({ modo: 'fissa', fissa: 'autunno' }, { estate: { attiva: true, dal: '01-01', al: '12-31' } });
    for (const d of ['2027-01-01', '2027-07-10', '2027-12-31']) expect(versioneDellaGuida(g, d)).toBe('autunno');
  });
});

describe('impostazioni della guida', () => {
  it('date scritte dal direttivo', () => {
    expect(daGiornoMese('21/6')).toBe('06-21');
    expect(daGiornoMese(' 1/03 ')).toBe('03-01');
    expect(daGiornoMese('29/02')).toBe('02-29');
    expect(daGiornoMese('31/02')).toBeNull();
    expect(daGiornoMese('32/01')).toBeNull();
    expect(daGiornoMese('giugno')).toBeNull();
    expect(aGiornoMese('06-21')).toBe('21/06');
  });

  it('salvataggio: periodo non valido rifiutato', () => {
    const r = leggiGuida(con({}, { estate: { attiva: true, dal: '02-31', al: '09-22' } }), true);
    expect(r).toBe('Il periodo di estate non è una data valida.');
    expect(leggiGuida({ ...GUIDA_PARTENZA, modo: 'boh' }, true)).toBe('Scegli quale versione mostrare.');
  });

  it('lettura: valori rovinati tornano a quelli di partenza', () => {
    expect(guidaDa(null)).toEqual(GUIDA_PARTENZA);
    expect(guidaDa('non json')).toEqual(GUIDA_PARTENZA);
    const g = guidaDa(
      JSON.stringify({ attiva: false, modo: 'fissa', fissa: 'estate', stagioni: { estate: { dal: 'x' } } }),
    );
    expect(g.attiva).toBe(false);
    expect(g.fissa).toBe('estate');
    expect(g.stagioni.estate.dal).toBe('06-21');
  });
});

describe('pagine della guida', () => {
  it('cinque pagine di base con contenuto di partenza e indirizzi riservati', () => {
    const guida = PAGINE_BASE.filter((s) => s.startsWith('prima-uscita'));
    expect(guida).toHaveLength(5);
    for (const s of guida) {
      const b = blocchiPredefiniti(s);
      expect(b[0]).toMatchObject({ tipo: 'intestazione', titolo: 'La tua prima uscita' });
      expect(indirizzoValido(s)).toBe(false);
    }
    const estate = blocchiPredefiniti('prima-uscita-estate');
    expect(estate.length).toBe(blocchiPredefiniti('prima-uscita').length + 1);
    expect(JSON.stringify(estate)).toContain('In estate');
  });
});
