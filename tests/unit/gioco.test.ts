import { describe, expect, it } from 'vitest';
import {
  badgeUscite,
  badgeVoce,
  calcolaGioco,
  livelloDi,
  notaEvento,
  puntiUscite,
  sfideAnno,
  type Riconoscimento,
  type UscitaGioco,
} from '../../src/shared/gioco';

// Livelli, badge e sfide (change livelli-badge-sfide, spec livelli-e-badge).

const fatta = (data: string, extra: Partial<UscitaGioco> = {}): UscitaGioco => ({
  data,
  tipo: 'escursione',
  fatta: 1,
  ...extra,
});
/** n escursioni a partire da una data, un giorno dopo l'altro */
const serie = (n: number, da = '2025-03-01', extra: Partial<UscitaGioco> = {}) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(+da.slice(0, 4), +da.slice(5, 7) - 1, +da.slice(8, 10) + i));
    return fatta(d.toISOString().slice(0, 10), extra);
  });
const badge = (x: UscitaGioco[], id: string) => badgeUscite(x).find((b) => b.chiave.startsWith(`${id}:`));

describe('punti e livelli', () => {
  it('fa 267 punti con 23 escursioni, 2 eventi, 4 auto e tre stagioni di un anno (scenario della spec)', () => {
    const x = [
      ...serie(10, '2026-03-01'), // primavera
      ...serie(10, '2026-07-01'), // estate
      ...serie(3, '2026-10-01'), // autunno
      fatta('2026-03-20', { tipo: 'evento' }),
      fatta('2026-07-20', { tipo: 'evento' }),
    ];
    for (const u of x.slice(0, 4)) Object.assign(u, { auto: 1, posti_auto: 3 });
    const p = puntiUscite(x.sort((a, b) => a.data.localeCompare(b.data)));
    expect(p).toBe(230 + 10 + 12 + 15);
    const l = livelloDi(p);
    expect(l.nome).toBe('Alpeggio');
    expect(l.prossimo).toMatchObject({ nome: 'Rifugio', punti: 13, escursioni: 2 });
  });

  it("l'auto senza posti non dà punti in più", () => {
    expect(puntiUscite([fatta('2026-03-01', { auto: 1, posti_auto: 0 })])).toBe(15);
  });

  it('dopo la Vetta conta le stelle (1.520 punti = due stelle)', () => {
    const l = livelloDi(1520);
    expect(l.nome).toBe('Vetta');
    expect(l.stelle).toBe(2);
    expect(l.prossimo?.punti).toBe(1750 - 1520);
  });

  it('parte da Fondovalle', () => {
    expect(livelloDi(0)).toMatchObject({ indice: 0, nome: 'Fondovalle', stelle: 0 });
  });

  it('non conta le uscite non fatte (assente, disdetta, annullata)', () => {
    const g = calcolaGioco({
      iscrizioni: [fatta('2026-03-01'), { ...fatta('2026-03-08'), fatta: 0 }],
      oggi: '2026-12-15',
    });
    expect(g.punti).toBe(15);
  });

  it('somma i punti del direttivo', () => {
    const r: Riconoscimento = {
      id: 1,
      badge_id: null,
      nome: null,
      descrizione: null,
      icona: null,
      punti: 20,
      motivo: 'Apripista',
      creato: '2026-12-01 10:00:00',
      da: 'Mario R.',
    };
    const g = calcolaGioco({ iscrizioni: [], riconoscimenti: [r], oggi: '2026-12-15' });
    expect(g.punti).toBe(20);
    expect(g.livello.nome).toBe('Mulattiera');
    expect(g.puntiDirettivo).toHaveLength(1);
  });
});

describe('badge', () => {
  it('Habitué al secondo grado con 27 uscite, ancora 23 per il terzo (scenario della spec)', () => {
    const x = serie(27);
    const b = badge(x, 'habitue');
    expect(b).toMatchObject({ grado: 2, gradi: 3, manca: 'ancora 23', preso: x[24]?.data, nome: '25 uscite' });
  });

  it('i vecchi traguardi restano presi come badge', () => {
    const x = [
      fatta('2025-01-10', { km: 60, dislivello: 1100, difficolta: 'EE' }),
      fatta('2025-04-10', { km: 50 }),
      fatta('2025-07-10'),
      fatta('2025-10-10'),
    ];
    expect(badge(x, 'primo-passo')?.grado).toBe(1);
    expect(badge(x, 'km')?.grado).toBe(1);
    expect(badge(x, 'mille')?.grado).toBe(1);
    expect(badge(x, 'ee')?.nome).toBe('Prima EE');
    expect(badge(x, 'stagioni')).toMatchObject({ grado: 1, preso: '2025-10-10' });
  });

  it('dice quali stagioni mancano', () => {
    expect(badge([fatta('2025-04-10'), fatta('2025-07-10')], 'stagioni')?.manca).toBe("mancano l'inverno e l'autunno");
  });

  it('il badge a sorpresa non compare finché non è preso', () => {
    expect(badge([fatta('2026-01-02')], 'capodanno')).toBeUndefined();
    expect(badge([fatta('2026-01-01')], 'capodanno')).toMatchObject({ grado: 1, sorpresa: true });
  });

  it('tre settimane di fila e mattiniero', () => {
    const x = [fatta('2026-03-02'), fatta('2026-03-14'), fatta('2026-03-17', { ora: '06:45' })];
    expect(badge(x, 'tre-settimane')?.preso).toBe('2026-03-17');
    expect(badge(x, 'mattiniero')?.preso).toBe('2026-03-17');
    expect(badge([fatta('2026-03-02'), fatta('2026-03-23')], 'tre-settimane')).toBeUndefined();
  });

  it('anni di fila', () => {
    const x = [fatta('2023-05-01'), fatta('2024-05-01'), fatta('2025-05-01')];
    expect(badge(x, 'anni')).toMatchObject({ grado: 1, preso: '2025-05-01' });
    expect(badge([fatta('2022-05-01'), fatta('2024-05-01')], 'anni')?.grado).toBe(0);
  });
});

describe('sfide e passaporto', () => {
  it('le sfide guardano solo l’anno e ripartono il 1° gennaio (scenario della spec)', () => {
    const x = serie(12, '2026-05-01');
    const s2026 = sfideAnno(x, 2026);
    expect(s2026.find((s) => s.id === 'dodici')?.preso).toBe('2026-05-12');
    const s2027 = sfideAnno(x, 2027);
    expect(s2027.every((s) => !s.preso && s.valore === 0)).toBe(true);
    const g = calcolaGioco({ iscrizioni: x, oggi: '2027-01-01' });
    expect(g.badge.find((b) => b.chiave === 'sfida:dodici:2026')).toMatchObject({ anno: 2026, grado: 1 });
  });

  it('il passaporto ha un timbro per mese con l’ultima uscita', () => {
    const g = calcolaGioco({
      iscrizioni: [fatta('2026-02-01', { titolo: 'A' }), fatta('2026-02-20', { titolo: 'B' })],
      oggi: '2026-12-15',
    });
    expect(g.passaporto[1]?.uscita).toMatchObject({ titolo: 'B', data: '2026-02-20' });
    expect(g.passaporto[2]?.uscita).toBeNull();
  });
});

describe('obiettivo di gruppo', () => {
  const gruppo = {
    anno: 2027,
    obiettivo: 177000,
    salita: 10000,
    presenze: 100,
    mesi: [
      { mese: '2027-01', presenze: 64, obiettivo: 60 },
      { mese: '2027-02', presenze: 20, obiettivo: 80 },
    ],
  };

  it('dà il badge del mese a chi era presente quando il gruppo ha raggiunto l’obiettivo (scenario della spec)', () => {
    const g = calcolaGioco({
      iscrizioni: [fatta('2027-01-10', { dislivello: 700 })],
      gruppo,
      oggi: '2027-02-01',
    });
    expect(g.badge.find((b) => b.chiave === 'mese:2027-01')).toMatchObject({ nome: 'Gennaio insieme', anno: 2027 });
    expect(g.contributo).toBe(700);
    expect(g.meseInCorso).toEqual({ nome: 'febbraio', presenze: 20, obiettivo: 80 });
  });

  it('niente badge del mese a mese aperto o per chi non c’era', () => {
    expect(
      calcolaGioco({ iscrizioni: [fatta('2027-01-10')], gruppo, oggi: '2027-01-31' }).badge.some(
        (b) => b.tipo === 'mese',
      ),
    ).toBe(false);
    expect(
      calcolaGioco({ iscrizioni: [fatta('2027-02-10')], gruppo, oggi: '2027-03-01' }).badge.some(
        (b) => b.tipo === 'mese',
      ),
    ).toBe(false);
  });
});

describe('nota nella pagina dell’evento', () => {
  it('con 24 uscite fatte annuncia le 25 (scenario della spec)', () => {
    expect(notaEvento(serie(24))).toBe('Con questa arrivi a 25 uscite e prendi un badge.');
    expect(notaEvento(serie(5))).toBeNull();
  });
});

describe('prossimo obiettivo', () => {
  it('dice quanto manca alla sfida più vicina', () => {
    const g = calcolaGioco({ iscrizioni: serie(5, '2026-05-01'), oggi: '2026-06-15' });
    expect(g.prossimo).toBe('ancora 1 uscita per la sfida “Presente”');
  });

  // change dettagli-interfaccia
  it('di un badge a gradi dice il nome di quello che manca', () => {
    expect(calcolaGioco({ iscrizioni: serie(22, '2024-04-01'), oggi: '2026-06-15' }).prossimo).toBe(
      'ancora 3 per il badge “25 uscite”',
    );
  });

  it('per i 1.000 metri in un giorno dice che escursione serve', () => {
    const una = serie(1, '2024-05-04', { dislivello: 990 });
    expect(calcolaGioco({ iscrizioni: una, oggi: '2026-06-15' }).prossimo).toBe(
      'un’escursione con almeno 1.000 m di salita per il badge “1.000 m in un giorno”',
    );
  });
});

// change area-soci-nuove-funzioni: badge "Cicerone" e "Idea in cammino" (spec porta-un-amico e idee-soci)
describe('badge di chi porta amici e idee', () => {
  it('Cicerone al primo amico diventato socio, secondo grado a tre', () => {
    expect(badgeVoce({})).toEqual([]);
    const zero = badgeVoce({ amiciSoci: [] });
    expect(zero[0]).toMatchObject({ nome: 'Cicerone', grado: 0, manca: 'ancora 1 amico' });
    const uno = badgeVoce({ amiciSoci: ['2027-03-12'] });
    expect(uno[0]).toMatchObject({ nome: 'Cicerone', grado: 1, preso: '2027-03-12', manca: 'ancora 2 amici' });
    const tre = badgeVoce({ amiciSoci: ['2027-05-01', '2027-03-12', '2027-04-02'] });
    expect(tre[0]).toMatchObject({ nome: 'Cicerone di gruppo', grado: 2, preso: '2027-05-01', manca: null });
  });

  it('Idea in cammino solo con le idee accese', () => {
    const b = badgeVoce({ ideeRealizzate: ['2027-02-01'] });
    expect(b.map((x) => x.nome)).toEqual(['Idea in cammino']);
    expect(b[0]).toMatchObject({ grado: 1, preso: '2027-02-01', famiglia: 'Fedeltà e gruppo' });
  });

  it('entrano nella collezione del gioco', () => {
    const g = calcolaGioco({ iscrizioni: [], oggi: '2027-06-01', amiciSoci: ['2027-03-12'], ideeRealizzate: [] });
    expect(g.badge.find((x) => x.chiave.startsWith('cicerone:'))?.grado).toBe(1);
    expect(g.badge.find((x) => x.chiave.startsWith('idea:'))?.grado).toBe(0);
    expect(
      calcolaGioco({ iscrizioni: [], oggi: '2027-06-01' }).badge.some((x) => x.chiave.startsWith('cicerone:')),
    ).toBe(false);
  });
});
