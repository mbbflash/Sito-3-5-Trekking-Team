import { describe, expect, it } from 'vitest';
import { annoDaMostrare, paragoneEverest, riepilogoAnno, type UscitaAnno } from '../../src/shared/anno';

// change anno-con-tre-quinti, spec iscrizioni-uscite "Il tuo anno con 3/5"
const u = (data: string, km: number, dislivello: number, extra: Partial<UscitaAnno> = {}): UscitaAnno => ({
  data,
  km,
  dislivello,
  tipo: 'escursione',
  fatta: 1,
  titolo: 'Giro ' + data,
  ...extra,
});

describe('anno da mostrare', () => {
  it('dicembre mostra l anno in corso, gennaio quello prima, gli altri mesi niente', () => {
    expect(annoDaMostrare('2026-12-01')).toBe(2026);
    expect(annoDaMostrare('2027-01-31')).toBe(2026);
    expect(annoDaMostrare('2027-02-01')).toBeNull();
    expect(annoDaMostrare('2026-11-30')).toBeNull();
  });
});

describe('riepilogo dell anno', () => {
  it('conta solo le uscite fatte dell anno', () => {
    const r = riepilogoAnno(
      [
        u('2025-05-01', 50, 900),
        u('2025-06-01', 40, 800),
        u('2026-03-01', 10, 500),
        u('2026-03-15', 12, 700),
        u('2026-09-01', 8, 700),
        u('2026-10-01', 30, 2000, { fatta: 0 }),
      ],
      2026,
    );
    expect(r).not.toBeNull();
    expect(r?.fatte).toBe(3);
    expect(r?.km).toBe(30);
    expect(r?.salita).toBe(1900);
  });

  it('escursione con più salita, a parità la più recente', () => {
    const r = riepilogoAnno([u('2026-03-15', 12, 700), u('2026-09-01', 8, 700), u('2026-02-01', 5, 300)], 2026);
    expect(r?.piuSalita).toEqual({ titolo: 'Giro 2026-09-01', data: '2026-09-01', dislivello: 700 });
  });

  it('mese più attivo solo con almeno due eventi in quel mese', () => {
    expect(riepilogoAnno([u('2026-03-15', 12, 700)], 2026)?.mese).toBeNull();
    expect(riepilogoAnno([u('2026-03-15', 1, 1), u('2026-05-15', 1, 1)], 2026)?.mese).toBeNull();
    const r = riepilogoAnno([u('2026-03-01', 1, 1), u('2026-03-15', 1, 1), u('2026-09-01', 1, 1)], 2026);
    expect(r?.mese).toEqual({ mese: 3, nome: 'marzo', uscite: 2 });
  });

  it('traguardi raggiunti proprio in quell anno', () => {
    const r = riepilogoAnno([u('2025-05-01', 60, 900), u('2026-03-01', 50, 400)], 2026);
    const ids = r?.traguardi.map((t) => t.id);
    expect(ids).toContain('cento-km');
    expect(ids).not.toContain('prima');
  });

  it('nessun evento fatto nell anno: niente riepilogo', () => {
    expect(riepilogoAnno([u('2025-05-01', 60, 900), u('2026-03-01', 5, 5, { fatta: 0 })], 2026)).toBeNull();
  });
});

// change anno-storia-animata, spec iscrizioni-uscite "Storia animata del proprio anno"
describe('storia dell anno', () => {
  it('conta gli eventi fatti mese per mese, solo dell anno', () => {
    const r = riepilogoAnno(
      [
        u('2025-03-01', 5, 100),
        u('2026-03-01', 5, 100),
        u('2026-03-20', 5, 100),
        u('2026-10-12', 14, 1250),
        u('2026-11-01', 5, 100, { fatta: 0 }),
      ],
      2026,
    );
    expect(r?.mesi).toEqual([0, 0, 2, 0, 0, 0, 0, 0, 0, 1, 0, 0]);
  });

  it('paragone con l Everest solo da 1.000 m', () => {
    expect(paragoneEverest(999)).toBeNull();
    expect(paragoneEverest(3540)?.frase).toBe("il 40% dell'Everest, partendo dal mare");
    expect(paragoneEverest(8849)?.frase).toBe("l'Everest intero, partendo dal mare");
    expect(paragoneEverest(11430)?.frase).toBe("1,3 volte l'Everest, partendo dal mare");
  });
});
