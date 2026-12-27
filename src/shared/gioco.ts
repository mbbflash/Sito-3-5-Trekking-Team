// Livelli, badge e sfide dell'anno (change livelli-badge-sfide, spec livelli-e-badge). Funzione pura: si calcola nel
// browser dalla risposta di /api/mie, dai riconoscimenti del direttivo e dai totali del gruppo, anche dalla copia
// offline. Niente classifiche né confronti tra soci: ogni numero è del socio o di tutto il gruppo.

import { eEE, stagioneDi, migliaia, STAGIONI, EVEREST_M, type UscitaStorico, type Stagione } from './traguardi';
import { MESI_ANNO } from './anno';

/** Quanto serve di un'iscrizione di /api/mie. */
export interface UscitaGioco extends UscitaStorico {
  id?: number;
  titolo?: string | null;
  /** ora del ritrovo, HH:MM */
  ora?: string | null;
}

/** Badge speciale o punti dati dal direttivo (GET /api/mie/riconoscimenti). */
export interface Riconoscimento {
  id: number;
  badge_id: number | null;
  nome: string | null;
  descrizione: string | null;
  icona: string | null;
  punti: number | null;
  motivo: string;
  /** AAAA-MM-GG HH:MM:SS (UTC) */
  creato: string;
  /** nome di chi l'ha assegnato */
  da: string | null;
}

/** Totali del gruppo (GET /api/gruppo): solo somme, nessun dato per persona. */
export interface Gruppo {
  anno: number;
  /** metri di salita da fare insieme nell'anno, se il direttivo l'ha impostato */
  obiettivo: number | null;
  salita: number;
  presenze: number;
  /** mesi dell'anno in corso e del precedente, AAAA-MM */
  mesi: { mese: string; presenze: number; obiettivo: number | null }[];
}

/** Totali del gruppo di un anno (GET /api/mie/anno-gruppo, change anno-storia-animata): solo somme. */
export interface AnnoGruppo {
  anno: number;
  /** escursioni fatte (eventi, non presenze) */
  escursioni: number;
  presenze: number;
  /** persone diverse, soci e ospiti */
  persone: number;
  /** km e metri di salita sommati per presenza */
  km: number;
  salita: number;
}

export const PUNTI = { escursione: 10, evento: 5, auto: 3, stagione: 5 } as const;

export const LIVELLI = [
  { nome: 'Fondovalle', quota: 300, soglia: 0 },
  { nome: 'Mulattiera', quota: 600, soglia: 20 },
  { nome: 'Bosco', quota: 900, soglia: 60 },
  { nome: 'Alpeggio', quota: 1400, soglia: 140 },
  { nome: 'Rifugio', quota: 1800, soglia: 280 },
  { nome: 'Forcella', quota: 2200, soglia: 450 },
  { nome: 'Cresta', quota: 2600, soglia: 700 },
  { nome: 'Vetta', quota: 3000, soglia: 1000 },
] as const;
export const PUNTI_STELLA = 250;

/** Icone che il direttivo può scegliere per un badge speciale (set di src/app/componenti/icone-svg.ts). */
export const ICONE_BADGE = [
  'stella',
  'cuore',
  'montagna',
  'sentiero',
  'scarpone',
  'zaino',
  'bussola',
  'segnavia',
  'sole',
  'neve',
  'bosco',
  'persone',
  'auto',
  'foto',
  'cibo',
  'megafono',
  'idea',
  'campanella',
] as const;

export type TipoBadge = 'badge' | 'sfida' | 'mese' | 'speciale';

export interface Badge {
  /** chiave unica, anche per sapere se il socio l'ha già visto */
  chiave: string;
  tipo: TipoBadge;
  famiglia: string;
  nome: string;
  /** cosa serve per prenderlo, o il motivo per un badge speciale */
  regola: string;
  icona: string;
  /** 0 da prendere, poi 1..gradi */
  grado: number;
  gradi: number;
  /** data dell'uscita (o dell'assegnazione) con cui è stato preso il grado attuale */
  preso: string | null;
  /** quanto manca al grado successivo */
  manca: string | null;
  /** la stessa cosa come frase, con il nome del grado successivo (`nome` è quello del grado già preso) */
  obiettivo?: string;
  /** 0..1 verso il grado successivo, per scegliere il prossimo obiettivo */
  avanzamento: number;
  anno?: number;
  sorpresa?: boolean;
  da?: string | null;
}

export interface Sfida {
  id: string;
  nome: string;
  regola: string;
  icona: string;
  valore: number;
  soglia: number;
  /** testo dell'avanzamento: "9 su 12", "manca l'autunno" */
  testo: string;
  preso: string | null;
}

export interface Livello {
  indice: number;
  nome: string;
  quota: number;
  stelle: number;
  /** prossimo traguardo: livello successivo o stella */
  prossimo: { nome: string; punti: number; escursioni: number } | null;
  /** 0..1 dalla soglia attuale alla prossima */
  avanzamento: number;
}

export interface Gioco {
  punti: number;
  livello: Livello;
  /** collezione per sempre: badge a gradi, sorprese prese, sfide degli anni passati, badge del mese, speciali */
  badge: Badge[];
  anno: number;
  sfide: Sfida[];
  /** un elemento per mese dell'anno in corso */
  passaporto: { mese: number; nome: string; uscita: { id?: number; titolo: string; data: string } | null }[];
  /** punti dati dal direttivo */
  puntiDirettivo: Riconoscimento[];
  /** metri di salita del socio nell'anno in corso */
  contributo: number;
  /** sfida del mese in corso, se il direttivo l'ha impostata */
  meseInCorso: { nome: string; presenze: number; obiettivo: number } | null;
  /** il prossimo obiettivo più vicino, per la Bacheca */
  prossimo: string | null;
}

export interface DatiGioco {
  iscrizioni: UscitaGioco[];
  riconoscimenti?: Riconoscimento[];
  gruppo?: Gruppo | null;
  /** soci diversi con cui il socio ha viaggiato in auto (GET /api/mie/compagni) */
  compagniDiversi?: number | null;
  /** AAAA-MM-GG, ora italiana */
  oggi: string;
  /**
   * date in cui gli amici portati dal socio sono diventati soci (GET /api/mie/amici); assente = "Porta un amico"
   * spenta, e il badge Cicerone non compare (change area-soci-nuove-funzioni)
   */
  amiciSoci?: string[] | null;
  /** date in cui le idee del socio sono diventate eventi (GET /api/idee); assente = "Idee dei soci" spenta */
  ideeRealizzate?: string[] | null;
}

const eEscursione = (x: UscitaStorico) => (x.tipo ?? 'escursione') === 'escursione';
const conAuto = (x: UscitaStorico) => !!x.auto && (x.posti_auto ?? 0) > 0;
const salitaDi = (x: UscitaStorico) => (eEscursione(x) && x.dislivello && x.dislivello > 0 ? x.dislivello : 0);
const kmDi = (x: UscitaStorico) => (eEscursione(x) && x.km && x.km > 0 ? x.km : 0);
const plurale = (n: number, uno: string, tanti: string) => `${migliaia(n)} ${n === 1 ? uno : tanti}`;

const NOME_STAGIONE: Record<Stagione, string> = {
  inverno: "l'inverno",
  primavera: 'la primavera',
  estate: "l'estate",
  autunno: "l'autunno",
};
function mancano(mancanti: Stagione[]): string {
  const nomi = mancanti.map((s) => NOME_STAGIONE[s]);
  if (nomi.length === 1) return `manca ${nomi[0]}`;
  return `mancano ${nomi.slice(0, -1).join(', ')} e ${nomi[nomi.length - 1]}`;
}

/** Punti di una lista di uscite fatte, già in ordine di data. */
export function puntiUscite(fatte: UscitaStorico[]): number {
  const stagioni = new Set<string>();
  let p = 0;
  for (const x of fatte) {
    p += eEscursione(x) ? PUNTI.escursione : PUNTI.evento;
    if (conAuto(x)) p += PUNTI.auto;
    const k = `${x.data.slice(0, 4)}-${stagioneDi(x.data)}`;
    if (!stagioni.has(k)) {
      stagioni.add(k);
      p += PUNTI.stagione;
    }
  }
  return p;
}

/** Livello, stelle e prossimo traguardo dai punti. */
export function livelloDi(punti: number): Livello {
  let i = 0;
  while (i + 1 < LIVELLI.length && punti >= (LIVELLI[i + 1]?.soglia ?? Infinity)) i++;
  const l = LIVELLI[i] ?? LIVELLI[0];
  const vetta = 1000;
  const stelle = punti >= vetta ? Math.floor((punti - vetta) / PUNTI_STELLA) : 0;
  let da: number;
  let a: number;
  let nome: string;
  if (i + 1 < LIVELLI.length) {
    da = l.soglia;
    const dopo = LIVELLI[i + 1] ?? l;
    a = dopo.soglia;
    nome = dopo.nome;
  } else {
    da = vetta + stelle * PUNTI_STELLA;
    a = da + PUNTI_STELLA;
    nome = stelle ? `la stella numero ${stelle + 1}` : 'la prima stella';
  }
  const mancanoPunti = a - punti;
  return {
    indice: i,
    nome: l.nome,
    quota: l.quota,
    stelle,
    prossimo: { nome, punti: mancanoPunti, escursioni: Math.ceil(mancanoPunti / PUNTI.escursione) },
    avanzamento: Math.min(1, Math.max(0, (punti - da) / (a - da))),
  };
}

/** Prima data in cui il valore cumulato delle uscite arriva alla soglia. */
function dataSoglia(fatte: UscitaGioco[], valore: (x: UscitaGioco) => number, soglia: number): string | null {
  let t = 0;
  for (const x of fatte) {
    t += valore(x);
    if (t >= soglia) return x.data;
  }
  return null;
}

/** Prima data in cui un insieme di chiavi raggiunge la dimensione voluta. */
function dataInsieme(fatte: UscitaGioco[], chiave: (x: UscitaGioco) => string | null, quante: number): string | null {
  const s = new Set<string>();
  for (const x of fatte) {
    const k = chiave(x);
    if (k === null) continue;
    s.add(k);
    if (s.size >= quante) return x.data;
  }
  return null;
}

interface Famiglia {
  id: string;
  famiglia: string;
  icona: string;
  soglie: number[];
  nome: (grado: number) => string;
  regola: string;
  valore: number;
  unita?: string;
  /** data di presa del grado g (1..n) */
  data: (soglia: number) => string | null;
  /** quanto manca scritto a mano (stagioni) */
  manca?: string | null;
  /** cosa serve, quando "quanto manca" non sta in una frase */
  serve?: string;
}

function aGradi(f: Famiglia): Badge {
  const grado = f.soglie.filter((s) => f.valore >= s).length;
  const prossima = f.soglie[grado];
  const precedente = grado ? (f.soglie[grado - 1] ?? 0) : 0;
  const manca =
    prossima === undefined ? null : (f.manca ?? `ancora ${migliaia(Math.ceil(prossima - f.valore))}${f.unita ?? ''}`);
  return {
    chiave: `${f.id}:${grado}`,
    tipo: 'badge',
    famiglia: f.famiglia,
    nome: f.nome(grado),
    regola: f.regola,
    icona: f.icona,
    grado,
    gradi: f.soglie.length,
    preso: grado ? f.data(f.soglie[grado - 1] ?? 0) : null,
    manca,
    obiettivo: `${f.serve ?? manca} per il badge “${f.nome(grado + 1)}”`,
    avanzamento: prossima === undefined ? 1 : Math.max(0, (f.valore - precedente) / (prossima - precedente)),
  };
}

/** Lunedì della settimana della data, come numero di giorni dal 1970. */
function settimana(data: string): number {
  const g = Math.floor(Date.UTC(+data.slice(0, 4), +data.slice(5, 7) - 1, +data.slice(8, 10)) / 86400000);
  return Math.floor((g + 3) / 7); // il 1° gennaio 1970 era giovedì
}

/** Badge per sempre dalle uscite fatte (in ordine di data). */
export function badgeUscite(fatte: UscitaGioco[], compagniDiversi: number | null = null): Badge[] {
  const escursioni = fatte.filter(eEscursione);
  const km = escursioni.reduce((t, x) => t + kmDi(x), 0);
  const salita = escursioni.reduce((t, x) => t + salitaDi(x), 0);
  const maxSalita = escursioni.reduce((m, x) => Math.max(m, salitaDi(x)), 0);
  const stagioni = new Set(escursioni.map((x) => stagioneDi(x.data)));
  const inverno = escursioni.filter((x) => stagioneDi(x.data) === 'inverno').length;
  const mesi = new Set(fatte.map((x) => x.data.slice(5, 7)));
  const auto = fatte.filter(conAuto);
  const posti = auto.reduce((t, x) => t + Math.max(0, x.posti_auto ?? 0), 0);
  const eventi = fatte.filter((x) => !eEscursione(x)).length;
  const ee = escursioni.filter(eEE).length;
  const anni = [...new Set(fatte.map((x) => Number(x.data.slice(0, 4))))].sort((a, b) => a - b);
  let fila = 0;
  let piuFila = 0;
  const dataFila: Record<number, string> = {};
  for (let i = 0; i < anni.length; i++) {
    fila = i && anni[i] === (anni[i - 1] ?? 0) + 1 ? fila + 1 : 1;
    if (fila > piuFila) piuFila = fila;
    const prima = fatte.find((x) => x.data.startsWith(String(anni[i])))?.data;
    if (!dataFila[fila] && prima) dataFila[fila] = prima;
  }

  const famiglie: Famiglia[] = [
    {
      id: 'primo-passo',
      famiglia: 'Presenze',
      icona: 'scarpone',
      soglie: [1],
      nome: () => 'Primo passo',
      regola: 'La prima uscita con noi',
      valore: fatte.length,
      data: (s) => fatte[s - 1]?.data ?? null,
    },
    {
      id: 'habitue',
      famiglia: 'Presenze',
      icona: 'sentiero',
      soglie: [10, 25, 50],
      nome: (g) => (g ? `${[10, 25, 50][g - 1]} uscite` : '10 uscite'),
      regola: '10, 25 e 50 uscite fatte',
      valore: fatte.length,
      data: (s) => fatte[s - 1]?.data ?? null,
    },
    {
      id: 'cento',
      famiglia: 'Presenze',
      icona: 'stella',
      soglie: [100],
      nome: () => 'Cento',
      regola: '100 uscite fatte',
      valore: fatte.length,
      data: (s) => fatte[s - 1]?.data ?? null,
    },
    {
      id: 'km',
      famiglia: 'Chilometri',
      icona: 'bussola',
      soglie: [100, 500, 1000],
      nome: (g) => `${migliaia([100, 500, 1000][Math.max(0, g - 1)] ?? 100)} km`,
      regola: '100, 500 e 1.000 km a piedi',
      valore: Math.round(km),
      unita: ' km',
      data: (s) => dataSoglia(escursioni, kmDi, s),
    },
    {
      id: 'mille',
      famiglia: 'Salita',
      icona: 'montagna',
      soglie: [1000],
      nome: () => '1.000 m in un giorno',
      regola: "Un'escursione con almeno 1.000 m di salita",
      valore: maxSalita,
      data: (s) => escursioni.find((x) => salitaDi(x) >= s)?.data ?? null,
      manca: maxSalita > 0 && maxSalita < 1000 ? `la più alta: ${migliaia(maxSalita)} m` : null,
      serve: 'un’escursione con almeno 1.000 m di salita',
    },
    {
      id: 'everest',
      famiglia: 'Salita',
      icona: 'montagne',
      soglie: [EVEREST_M, EVEREST_M * 2, EVEREST_M * 5],
      nome: (g) => ['Everest', 'Everest', 'Due Everest', 'Cinque Everest'][g] ?? 'Everest',
      regola: "8.849 m di salita in tutto, poi due e cinque volte l'Everest",
      valore: salita,
      unita: ' m',
      data: (s) => dataSoglia(escursioni, salitaDi, s),
    },
    {
      id: 'stagioni',
      famiglia: 'Stagioni e calendario',
      icona: 'sole',
      soglie: [4],
      nome: () => 'Quattro stagioni',
      regola: 'Escursioni in inverno, primavera, estate e autunno',
      valore: stagioni.size,
      data: (s) => dataInsieme(escursioni, (x) => stagioneDi(x.data), s),
      manca: stagioni.size < 4 ? mancano(STAGIONI.filter((s) => !stagioni.has(s))) : null,
    },
    {
      id: 'inverno',
      famiglia: 'Stagioni e calendario',
      icona: 'neve',
      soglie: [3, 6, 10],
      nome: () => 'Inverno',
      regola: "3, 6 e 10 escursioni d'inverno",
      valore: inverno,
      data: (s) => dataSoglia(escursioni, (x) => (stagioneDi(x.data) === 'inverno' ? 1 : 0), s),
    },
    {
      id: 'dodici-mesi',
      famiglia: 'Stagioni e calendario',
      icona: 'calendario',
      soglie: [12],
      nome: () => 'Dodici mesi',
      regola: 'Almeno un’uscita in ogni mese dell’anno, anche in anni diversi',
      valore: mesi.size,
      unita: mesi.size === 11 ? ' mese' : ' mesi',
      data: (s) => dataInsieme(fatte, (x) => x.data.slice(5, 7), s),
    },
    {
      id: 'autista',
      famiglia: 'Strada condivisa',
      icona: 'auto',
      soglie: [5, 15, 30],
      nome: () => 'Autista',
      regola: "5, 15 e 30 uscite con l'auto e posti per altri",
      valore: auto.length,
      data: (s) => auto[s - 1]?.data ?? null,
    },
    {
      id: 'posti',
      famiglia: 'Strada condivisa',
      icona: 'zaino',
      soglie: [20],
      nome: () => 'Venti posti',
      regola: '20 posti offerti in auto agli altri',
      valore: posti,
      data: (s) => dataSoglia(auto, (x) => Math.max(0, x.posti_auto ?? 0), s),
    },
    ...(compagniDiversi !== null
      ? [
          {
            id: 'compagni',
            famiglia: 'Strada condivisa',
            icona: 'persone',
            soglie: [10],
            nome: () => 'Compagni',
            regola: 'In auto con 10 persone diverse',
            valore: compagniDiversi,
            data: () => null,
          },
        ]
      : []),
    {
      id: 'anni',
      famiglia: 'Fedeltà e gruppo',
      icona: 'cuore',
      soglie: [3, 5, 10],
      nome: (g) => `${[3, 5, 10][Math.max(0, g - 1)]} anni di fila`,
      regola: 'Uscite in 3, 5 e 10 anni di fila',
      valore: piuFila,
      unita: piuFila === 2 ? ' anno' : ' anni',
      data: (s) => dataFila[s] ?? null,
    },
    {
      id: 'convivio',
      famiglia: 'Fedeltà e gruppo',
      icona: 'cibo',
      soglie: [3, 10],
      nome: () => 'Convivio',
      regola: '3 e 10 eventi insieme (cene, feste, serate)',
      valore: eventi,
      data: (s) => dataSoglia(fatte, (x) => (eEscursione(x) ? 0 : 1), s),
    },
    {
      id: 'ee',
      famiglia: 'Difficoltà',
      icona: 'segnavia',
      soglie: [1, 5, 10],
      nome: (g) => (g <= 1 ? 'Prima EE' : `${[1, 5, 10][g - 1]} EE`),
      regola: 'Escursioni difficili, per escursionisti esperti (EE): 1, 5 e 10',
      valore: ee,
      data: (s) => dataSoglia(escursioni, (x) => (eEE(x) ? 1 : 0), s),
    },
  ];
  const badge = famiglie.map(aGradi);

  // a sorpresa: si vedono solo una volta presi
  const sorpresa = (id: string, nome: string, regola: string, icona: string, data: string | null) => {
    if (data)
      badge.push({
        chiave: `${id}:1`,
        tipo: 'badge',
        famiglia: 'A sorpresa',
        nome,
        regola,
        icona,
        grado: 1,
        gradi: 1,
        preso: data,
        manca: null,
        avanzamento: 1,
        sorpresa: true,
      });
  };
  sorpresa(
    'capodanno',
    'Capodanno',
    'Un’uscita il primo giorno dell’anno',
    'campanella',
    fatte.find((x) => x.data.slice(5) === '01-01')?.data ?? null,
  );
  let fila3: string | null = null;
  const sett = [...new Map(fatte.map((x) => [settimana(x.data), x.data])).entries()];
  for (let i = 2; i < sett.length && !fila3; i++) {
    const [a, b, c] = [sett[i - 2], sett[i - 1], sett[i]];
    if (a && b && c && c[0] === b[0] + 1 && b[0] === a[0] + 1) fila3 = c[1];
  }
  sorpresa('tre-settimane', 'Tre settimane di fila', 'Uscite in tre settimane una dopo l’altra', 'scarpone', fila3);
  sorpresa(
    'mattiniero',
    'Mattiniero',
    'Un ritrovo prima delle 7',
    'sole',
    fatte.find((x) => !!x.ora && /^\d\d:\d\d/.test(x.ora) && x.ora < '07:00')?.data ?? null,
  );
  return badge;
}

/**
 * Badge di chi porta amici e idee (change area-soci-nuove-funzioni, spec porta-un-amico e idee-soci): "Cicerone" e
 * "Idea in cammino", ciascuno a uno e tre. Compaiono solo se la funzione relativa è accesa (dato presente).
 */
export function badgeVoce(d: Pick<DatiGioco, 'amiciSoci' | 'ideeRealizzate'>): Badge[] {
  const famiglie: Famiglia[] = [];
  const conta = (date: string[]) => date.toSorted();
  const unita = (valore: number, prossima: number, uno: string, tanti: string) =>
    prossima - valore === 1 ? ` ${uno}` : ` ${tanti}`;
  if (d.amiciSoci) {
    const date = conta(d.amiciSoci);
    const n = date.length;
    famiglie.push({
      id: 'cicerone',
      famiglia: 'Fedeltà e gruppo',
      icona: 'persone',
      soglie: [1, 3],
      nome: (g) => (g >= 2 ? 'Cicerone di gruppo' : 'Cicerone'),
      regola: 'Un amico portato con il tuo link diventa socio, poi tre',
      valore: n,
      unita: unita(n, n < 1 ? 1 : 3, 'amico', 'amici'),
      data: (s) => date[s - 1] ?? null,
    });
  }
  if (d.ideeRealizzate) {
    const date = conta(d.ideeRealizzate);
    const n = date.length;
    famiglie.push({
      id: 'idea',
      famiglia: 'Fedeltà e gruppo',
      icona: 'idea',
      soglie: [1, 3],
      nome: (g) => (g >= 2 ? 'Tre idee in cammino' : 'Idea in cammino'),
      regola: 'Una tua proposta diventa un evento, poi tre',
      valore: n,
      unita: unita(n, n < 1 ? 1 : 3, 'idea', 'idee'),
      data: (s) => date[s - 1] ?? null,
    });
  }
  return famiglie.map(aGradi);
}

/** Sfide di un anno solare, dalle uscite fatte di quell'anno (in ordine di data). */
export function sfideAnno(fatte: UscitaGioco[], anno: number): Sfida[] {
  const a = fatte.filter((x) => x.data.startsWith(String(anno)));
  const stagioni = new Set(a.map((x) => stagioneDi(x.data)));
  const salita = a.reduce((t, x) => t + salitaDi(x), 0);
  const mesi = new Set(a.map((x) => x.data.slice(5, 7)));
  const conta = (id: string, nome: string, icona: string, soglia: number): Sfida => ({
    id,
    nome,
    regola: `${soglia} uscite nell'anno`,
    icona,
    valore: a.length,
    soglia,
    testo: `${Math.min(a.length, soglia)} su ${soglia}`,
    preso: a[soglia - 1]?.data ?? null,
  });
  return [
    conta('presente', 'Presente', 'scarpone', 6),
    conta('dodici', 'Dodici', 'stella', 12),
    conta('instancabile', 'Instancabile', 'sentiero', 20),
    {
      id: 'stagioni',
      nome: `Quattro stagioni ${anno}`,
      regola: 'Un’uscita in ogni stagione dell’anno',
      icona: 'sole',
      valore: stagioni.size,
      soglia: 4,
      testo: stagioni.size >= 4 ? 'fatta' : mancano(STAGIONI.filter((s) => !stagioni.has(s))),
      preso: dataInsieme(a, (x) => stagioneDi(x.data), 4),
    },
    {
      id: 'salita',
      nome: '5.000 m',
      regola: "5.000 m di salita nell'anno",
      icona: 'montagna',
      valore: salita,
      soglia: 5000,
      testo: `${migliaia(Math.min(salita, 5000))} su 5.000 m`,
      preso: dataSoglia(a, salitaDi, 5000),
    },
    {
      id: 'mesi',
      nome: 'Mese dopo mese',
      regola: 'Uscite in 10 mesi diversi',
      icona: 'calendario',
      valore: mesi.size,
      soglia: 10,
      testo: `${Math.min(mesi.size, 10)} su 10 mesi`,
      preso: dataInsieme(a, (x) => x.data.slice(5, 7), 10),
    },
    {
      id: 'passaporto',
      nome: 'Passaporto pieno',
      regola: 'Un timbro in tutti i 12 mesi',
      icona: 'segnavia',
      valore: mesi.size,
      soglia: 12,
      testo: `${mesi.size} timbri su 12`,
      preso: dataInsieme(a, (x) => x.data.slice(5, 7), 12),
    },
  ];
}

/** Quanto manca a una sfida, detto come i badge: "ancora 1 uscita", "ancora 1.950 m", "manca l'autunno". */
function mancaSfida(s: Sfida): string {
  const resto = Math.max(0, s.soglia - s.valore);
  if (s.id === 'stagioni') return s.testo;
  if (s.id === 'salita') return `ancora ${migliaia(resto)} m`;
  if (s.id === 'mesi' || s.id === 'passaporto') return `ancora ${plurale(resto, 'mese', 'mesi')}`;
  return `ancora ${plurale(resto, 'uscita', 'uscite')}`;
}

const sfidaABadge = (s: Sfida, anno: number): Badge => ({
  chiave: `sfida:${s.id}:${anno}`,
  tipo: 'sfida',
  famiglia: `Sfide ${anno}`,
  nome: s.nome,
  regola: s.regola,
  icona: s.icona,
  grado: s.preso ? 1 : 0,
  gradi: 1,
  preso: s.preso,
  manca: s.preso ? null : mancaSfida(s),
  avanzamento: Math.min(1, s.valore / s.soglia),
  anno,
});

/** Nome del mese con la maiuscola: "Gennaio". */
const nomeMese = (m: number) => {
  const n = MESI_ANNO[m - 1] ?? '';
  return n.charAt(0).toUpperCase() + n.slice(1);
};

/** Tutto il gioco del socio. */
export function calcolaGioco(d: DatiGioco): Gioco {
  const fatte = d.iscrizioni.filter((x) => x.fatta === 1).sort((a, b) => a.data.localeCompare(b.data));
  const ric = d.riconoscimenti ?? [];
  const puntiDirettivo = ric.filter((r) => r.punti !== null);
  const punti = puntiUscite(fatte) + puntiDirettivo.reduce((t, r) => t + (r.punti ?? 0), 0);
  const anno = Number(d.oggi.slice(0, 4));
  const meseOggi = d.oggi.slice(0, 7);

  const badge = [...badgeUscite(fatte, d.compagniDiversi ?? null), ...badgeVoce(d)];

  // sfide completate negli anni passati: restano nella collezione con il loro anno
  const anniPassati = [...new Set(fatte.map((x) => Number(x.data.slice(0, 4))))].filter((a) => a < anno).sort();
  for (const a of anniPassati) for (const s of sfideAnno(fatte, a)) if (s.preso) badge.push(sfidaABadge(s, a));

  // badge del mese: mese chiuso, obiettivo raggiunto dal gruppo, socio presente in quel mese
  for (const m of d.gruppo?.mesi ?? []) {
    if (m.mese >= meseOggi || !m.obiettivo || m.presenze < m.obiettivo) continue;
    const mie = fatte.filter((x) => x.data.startsWith(m.mese));
    if (!mie.length) continue;
    const mm = Number(m.mese.slice(5, 7));
    badge.push({
      chiave: `mese:${m.mese}`,
      tipo: 'mese',
      famiglia: 'Insieme',
      nome: `${nomeMese(mm)} insieme`,
      regola: `Il gruppo ha fatto ${m.presenze} presenze su ${m.obiettivo} e tu c'eri`,
      icona: 'persone',
      grado: 1,
      gradi: 1,
      preso: mie[mie.length - 1]?.data ?? null,
      manca: null,
      avanzamento: 1,
      anno: Number(m.mese.slice(0, 4)),
    });
  }

  // badge speciali del direttivo
  for (const r of ric)
    if (r.badge_id !== null)
      badge.push({
        chiave: `speciale:${r.id}`,
        tipo: 'speciale',
        famiglia: 'Dal direttivo',
        nome: r.nome ?? 'Badge speciale',
        regola: r.motivo,
        icona: r.icona ?? 'stella',
        grado: 1,
        gradi: 1,
        preso: r.creato.slice(0, 10),
        manca: null,
        avanzamento: 1,
        da: r.da,
      });

  const sfide = sfideAnno(fatte, anno);
  const passaporto = MESI_ANNO.map((nome, i) => {
    const mese = `${anno}-${String(i + 1).padStart(2, '0')}`;
    const ultima = fatte.filter((x) => x.data.startsWith(mese)).pop();
    return {
      mese: i + 1,
      nome,
      uscita: ultima ? { id: ultima.id, titolo: ultima.titolo ?? 'Uscita', data: ultima.data } : null,
    };
  });
  const contributo = fatte.filter((x) => x.data.startsWith(String(anno))).reduce((t, x) => t + salitaDi(x), 0);
  const corrente = d.gruppo?.mesi.find((m) => m.mese === meseOggi && m.obiettivo);
  const meseInCorso = corrente?.obiettivo
    ? {
        nome: MESI_ANNO[Number(meseOggi.slice(5, 7)) - 1] ?? '',
        presenze: corrente.presenze,
        obiettivo: corrente.obiettivo,
      }
    : null;
  const livello = livelloDi(punti);

  // prossimo obiettivo: il badge o la sfida più vicini, altrimenti il livello
  const candidati = [
    ...badge.filter((b) => b.tipo === 'badge' && b.manca && b.avanzamento > 0 && b.avanzamento < 1),
    ...sfide.filter((s) => !s.preso && s.valore > 0).map((s) => sfidaABadge(s, anno)),
  ].sort((a, b) => b.avanzamento - a.avanzamento);
  const c = candidati[0];
  const prossimo =
    c && c.avanzamento >= 0.5
      ? (c.obiettivo ?? `${c.manca} per ${c.tipo === 'sfida' ? 'la sfida' : 'il badge'} “${c.nome}”`)
      : livello.prossimo
        ? `${plurale(livello.prossimo.escursioni, 'escursione', 'escursioni')} per ${
            livello.indice + 1 < LIVELLI.length ? `arrivare al livello ${livello.prossimo.nome}` : livello.prossimo.nome
          }`
        : null;

  return {
    punti,
    livello,
    badge,
    anno,
    sfide,
    passaporto,
    puntiDirettivo,
    contributo,
    meseInCorso,
    prossimo,
  };
}

// notaEvento sta in un file a parte perché la pagina dell'evento la usa senza scaricare tutto il catalogo del gioco
// (change primo-caricamento-170).
export { notaEvento } from './nota-evento';
