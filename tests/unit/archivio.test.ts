import { describe, expect, it } from 'vitest';
import { blocchiPagina, dataItaliana, nomeFoto, riduci, sqlVoce } from '../../src/shared/archivio';
import { pulisciBlocchi } from '../../src/shared/blocchi';
import archivio from '../../import/vecchio-sito/archivio.json';

describe('import archivio del vecchio sito', () => {
  it('riduce i titoli: accenti, apostrofi, punteggiatura', () => {
    expect(riduci("L'osservatorio Astronomico del Monte Agliale")).toBe('l-osservatorio-astronomico-del-monte-agliale');
    expect(riduci('Il sentiero della Libertà al tramonto')).toBe('il-sentiero-della-liberta-al-tramonto');
    expect(riduci('Buon compleanno Tre Quinti!')).toBe('buon-compleanno-tre-quinti');
    expect(riduci('x'.repeat(80)).length).toBe(60);
  });

  it('nomi delle foto validi per /foto/ e tutti diversi', () => {
    const nomi = archivio.map((v) => nomeFoto(v as never, 'jpg'));
    for (const n of nomi) expect(n).toMatch(/^[a-z0-9-]+\.(jpg|png|webp)$/);
    expect(new Set(nomi).size).toBe(nomi.length);
  });

  it('date: un giorno e più giorni', () => {
    expect(dataItaliana({ data: '2024-12-14', titolo: 'Cena di Natale', foto: 'x' })).toBe('14 dicembre 2024');
    expect(dataItaliana({ data: '2026-09-05', titolo: 'x', foto: 'x', giorni: '5-6/9/2026' })).toBe(
      '5-6 settembre 2026',
    );
  });

  it("l'elenco ha 70 voci con date valide e foto distinte", () => {
    expect(archivio).toHaveLength(70);
    for (const v of archivio) expect(v.data).toMatch(/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
    expect(new Set(archivio.map((v) => v.foto)).size).toBe(70);
    expect(archivio.find((v) => v.foto === 'archivio-escursioni-32')?.titolo).toBe('Cena di Natale');
    expect(archivio.find((v) => v.foto === 'archivio-escursioni-50')?.titolo).toBe('Buon compleanno Tre Quinti!');
  });

  it('i blocchi passano la pulizia del sito senza perdere nulla', () => {
    const v = { data: '2024-12-14', titolo: 'Cena di Natale', foto: 'x', tipo: 'evento' as const };
    const b = blocchiPagina(v, 'vs-2024-12-14-cena-di-natale.png');
    expect(pulisciBlocchi(b)).toEqual(b);
  });

  it('SQL idempotente con apici raddoppiati', () => {
    const s = sqlVoce({ data: '2024-11-10', titolo: "L'acquedotto Leopoldino", foto: 'x' }, 'f.jpg');
    expect(s).toContain("'L''acquedotto Leopoldino'");
    expect(s).toContain('WHERE NOT EXISTS');
  });
});
