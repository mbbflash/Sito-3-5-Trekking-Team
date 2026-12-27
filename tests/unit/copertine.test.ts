import { describe, expect, it } from 'vitest';
import {
  dataLunga,
  etichette,
  nomeFile,
  riga,
  testoTelegram,
  type DatiCopertina,
} from '../../src/app/componenti/copertine-dati';

const uscita: DatiCopertina = {
  titolo: 'Camaiore Antiqua',
  data: '2026-12-19',
  ora: '09:30',
  ritrovo: 'Stadio di Camaiore',
  scadenza: '2026-12-17',
  difficolta: 'Medio-Facile',
  km: 6,
  dislivello: 270,
  aperto_non_soci: 0,
};

describe('copertine social', () => {
  it('uscita con tutti i dati', () => {
    expect(etichette(uscita).map((e) => e.testo)).toEqual(['MEDIO-FACILE', '6 KM', '270 M D+', 'SOLO SOCI']);
    expect(riga(uscita)).toBe('SABATO, ORE 9:30');
    expect(dataLunga('2026-12-17')).toBe('giovedì 17 dicembre');
  });
  it('dati mancanti non diventano etichette', () => {
    const e = { ...uscita, dislivello: null, difficolta: ' ', aperto_non_soci: 1, ora: null };
    expect(etichette(e).map((x) => x.testo)).toEqual(['6 KM']);
    expect(riga(e)).toBe('SABATO');
  });
  it('nomi dei file', () => {
    expect(nomeFile('Camaiore Antiqua', 'storia')).toBe('copertina-camaiore-antiqua-storia.png');
    expect(nomeFile("Più su, all'Alpe!", 'post')).toBe('copertina-piu-su-all-alpe-post.png');
  });
});

describe('testo per Telegram', () => {
  it('senza date già passate (change uscite-modificate-bene)', () => {
    const t = testoTelegram(uscita, 'https://esempio.it/uscite/7', '2026-12-18');
    expect(t).not.toContain('Iscrizioni entro');
    expect(t).toContain('Solo soci.');
    expect(t).not.toContain('15 dicembre');
  });

  it('uscita solo soci con tutti i dati', () => {
    const t = testoTelegram(
      { ...uscita, descrizione: 'Una passeggiata tra antichi borghi.' },
      'https://esempio.it/uscite/7',
      '2026-12-01',
    );
    expect(t.split('\n')[0]).toBe('Camaiore Antiqua - Sabato 19 dicembre');
    expect(t).toContain('Percorso: 6 km, 270 m di dislivello, difficoltà medio-facile');
    expect(t).toContain('Ritrovo: Stadio di Camaiore');
    expect(t).not.toContain('09:30');
    expect(t).not.toContain('antichi borghi');
    expect(t).toContain('Iscrizioni entro giovedì 17 dicembre');
    expect(t).toContain('https://esempio.it/uscite/7');
    expect(t).toContain('entro martedì 15 dicembre');
  });
  it('uscita aperta a tutti senza dati facoltativi', () => {
    const t = testoTelegram(
      {
        ...uscita,
        aperto_non_soci: 1,
        km: null,
        dislivello: null,
        difficolta: null,
        ritrovo: null,
        ora: null,
        scadenza: null,
      },
      'https://esempio.it/uscite/7',
      '2026-12-01',
    );
    expect(t).not.toContain('Percorso');
    expect(t).not.toContain('tessera');
    expect(t).not.toContain('undefined');
  });
});
