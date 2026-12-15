// Decorazioni di stagione nella testata del sito (change tema-stagionale, spec sito-pubblico e gestione-direttivo).
// Le ricorrenze sono in ordine di priorità: nello stesso giorno vince la prima accesa che comprende la data, così i
// periodi brevi (Capodanno, Giornata della montagna) stanno sopra quelli lunghi (Natale, le stagioni).
// Il calendario salvato (tabella `impostazioni`, chiave `stagioni`) contiene solo ciò che il direttivo ha cambiato.

import { testo } from './testo';

import { type Decorazione } from './decorazioni';

export { DECORAZIONI, eDecorazione, type Decorazione } from './decorazioni';

export interface Ricorrenza {
  chiave: string;
  nome: string;
  /** cosa si vede, in una frase per il direttivo */
  descrizione: string;
  decorazione: Decorazione;
  /** date fisse (MM-GG) modificabili, oppure calcolate ogni anno da Pasqua */
  tipo: 'fissa' | 'pasqua' | 'carnevale';
  dal: string | null;
  al: string | null;
  acceso: boolean;
}

export const RICORRENZE = [
  {
    chiave: 'ricorrenza',
    nome: 'Ricorrenza a scelta',
    descrizione: 'Festone sul crinale per una festa decisa dal direttivo, per esempio la centesima uscita.',
    decorazione: 'festone',
    tipo: 'fissa',
    dal: null,
    al: null,
    acceso: false,
  },
  {
    chiave: 'compleanno',
    nome: 'Compleanno dell’associazione',
    descrizione:
      'Festone sul crinale il 21 aprile: nel 2018 la prima uscita del gruppo, al Monte Corchia da Isola Santa.',
    decorazione: 'festone',
    tipo: 'fissa',
    dal: '04-21',
    al: '04-21',
    acceso: true,
  },
  {
    chiave: 'capodanno',
    nome: 'Capodanno',
    descrizione: 'Tre fuochi d’artificio che si aprono una volta sola.',
    decorazione: 'capodanno',
    tipo: 'fissa',
    dal: '12-31',
    al: '01-01',
    acceso: true,
  },
  {
    chiave: 'montagna',
    nome: 'Giornata della montagna',
    descrizione: 'Bandierina segnavia ferma su una cima, l’11 dicembre (giornata dell’ONU).',
    decorazione: 'montagna',
    tipo: 'fissa',
    dal: '12-11',
    al: '12-11',
    acceso: true,
  },
  {
    chiave: 'sanlorenzo',
    nome: 'Notte di San Lorenzo',
    descrizione: 'Cielo più scuro, luna e qualche stella cadente.',
    decorazione: 'sanlorenzo',
    tipo: 'fissa',
    dal: '08-10',
    al: '08-12',
    acceso: true,
  },
  {
    chiave: 'pasqua',
    nome: 'Pasqua',
    descrizione: 'Uova col segnavia bianco e rosso e un rametto d’ulivo, dalle Palme a Pasquetta.',
    decorazione: 'pasqua',
    tipo: 'pasqua',
    dal: null,
    al: null,
    acceso: true,
  },
  {
    chiave: 'carnevale',
    nome: 'Carnevale',
    descrizione: 'Coriandoli che cadono e si fermano, dal giovedì al martedì grasso.',
    decorazione: 'carnevale',
    tipo: 'carnevale',
    dal: null,
    al: null,
    acceso: true,
  },
  {
    chiave: 'natale',
    nome: 'Natale',
    descrizione: 'Lucine lungo il crinale e la stella sulla vetta.',
    decorazione: 'natale',
    tipo: 'fissa',
    dal: '12-08',
    al: '01-06',
    acceso: true,
  },
  {
    chiave: 'inverno',
    nome: 'Inverno',
    descrizione: 'Neve che scende piano.',
    decorazione: 'inverno',
    tipo: 'fissa',
    dal: '12-21',
    al: '03-20',
    acceso: true,
  },
  {
    chiave: 'primavera',
    nome: 'Primavera',
    descrizione: 'Fiori che spuntano sul crinale.',
    decorazione: 'primavera',
    tipo: 'fissa',
    dal: '03-21',
    al: '06-20',
    acceso: true,
  },
  {
    chiave: 'estate',
    nome: 'Estate',
    descrizione: 'Sole che spunta dietro una cima, con i raggi che girano piano.',
    decorazione: 'estate',
    tipo: 'fissa',
    dal: '06-21',
    al: '09-22',
    acceso: true,
  },
  {
    chiave: 'autunno',
    nome: 'Autunno',
    descrizione: 'Foglie ocra e ruggine che scendono lente.',
    decorazione: 'autunno',
    tipo: 'fissa',
    dal: '09-23',
    al: '12-20',
    acceso: true,
  },
] as const satisfies readonly Ricorrenza[];

export type ChiaveRicorrenza = (typeof RICORRENZE)[number]['chiave'];
export const CHIAVE_STAGIONI = 'stagioni';
export const MAX_NOME = 60;

/** Quello che il direttivo ha cambiato per una ricorrenza; il resto vale il predefinito. */
export interface ModificaRicorrenza {
  acceso?: boolean;
  dal?: string | null;
  al?: string | null;
  nome?: string;
}
export type CalendarioSalvato = Partial<Record<ChiaveRicorrenza, ModificaRicorrenza>>;

export const eRicorrenza = (k: unknown): k is ChiaveRicorrenza => RICORRENZE.some((r) => r.chiave === k);

const GIORNI_MESE = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** "MM-GG" di un giorno che esiste (il 29 febbraio vale: negli anni normali semplicemente non arriva). */
export function giornoMese(v: unknown): v is string {
  if (typeof v !== 'string' || !/^\d{2}-\d{2}$/.test(v)) return false;
  const m = Number(v.slice(0, 2));
  const g = Number(v.slice(3));
  return m >= 1 && m <= 12 && g >= 1 && g <= (GIORNI_MESE[m - 1] ?? 0);
}

/** Domenica di Pasqua (algoritmo anonimo gregoriano, Meeus/Jones/Butcher), come AAAA-MM-GG. */
export function pasqua(anno: number): string {
  const a = anno % 19;
  const b = Math.floor(anno / 100);
  const c = anno % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mese = Math.floor((h + l - 7 * m + 114) / 31);
  const giorno = ((h + l - 7 * m + 114) % 31) + 1;
  return `${anno}-${String(mese).padStart(2, '0')}-${String(giorno).padStart(2, '0')}`;
}

/** Giorno spostato di n giorni (AAAA-MM-GG, in UTC per non sbagliare col cambio d'ora). */
export function spostaGiorni(giorno: string, n: number): string {
  const d = new Date(giorno + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Inizio e fine di una ricorrenza calcolata nell'anno dato. */
export function periodoCalcolato(tipo: 'pasqua' | 'carnevale', anno: number): { dal: string; al: string } {
  const p = pasqua(anno);
  // Palme: 7 giorni prima; Pasquetta: il giorno dopo. Giovedì grasso: 52 giorni prima; martedì grasso: 47.
  return tipo === 'pasqua'
    ? { dal: spostaGiorni(p, -7), al: spostaGiorni(p, 1) }
    : { dal: spostaGiorni(p, -52), al: spostaGiorni(p, -47) };
}

/** Calendario completo: predefiniti più le modifiche salvate. */
export function calendario(salvato: CalendarioSalvato = {}): Ricorrenza[] {
  return RICORRENZE.map((r) => {
    const m = salvato[r.chiave] ?? {};
    const fissa = r.tipo === 'fissa';
    return {
      ...r,
      nome: r.chiave === 'ricorrenza' && m.nome ? m.nome : r.nome,
      acceso: m.acceso ?? r.acceso,
      dal: fissa && m.dal !== undefined ? m.dal : r.dal,
      al: fissa && m.al !== undefined ? m.al : r.al,
    };
  });
}

/** La data (MM-GG) cade nel periodo? Se la fine è prima dell'inizio il periodo continua nell'anno dopo. */
const nelPeriodo = (mg: string, dal: string, al: string): boolean =>
  dal <= al ? mg >= dal && mg <= al : mg >= dal || mg <= al;

/** Ricorrenza attiva nel giorno (AAAA-MM-GG), la prima in ordine di priorità, oppure null. */
export function ricorrenzaDelGiorno(giorno: string, cal: Ricorrenza[]): Ricorrenza | null {
  const mg = giorno.slice(5);
  const anno = Number(giorno.slice(0, 4));
  for (const r of cal) {
    if (!r.acceso) continue;
    if (r.tipo === 'fissa') {
      if (r.dal && r.al && nelPeriodo(mg, r.dal, r.al)) return r;
    } else {
      const p = periodoCalcolato(r.tipo, anno);
      if (giorno >= p.dal && giorno <= p.al) return r;
    }
  }
  return null;
}

/** Il calendario salvato letto dal database, ignorando tutto ciò che non torna. */
export function leggiCalendario(json: string | null | undefined): CalendarioSalvato {
  if (!json) return {};
  try {
    const r = controllaCalendario(JSON.parse(json));
    return 'errore' in r ? {} : r.calendario;
  } catch {
    return {};
  }
}

/**
 * Controlla il calendario inviato dal direttivo: solo ricorrenze conosciute, date esistenti (MM-GG) o null, nome
 * limitato. Le date valgono solo per le ricorrenze a date fisse e vanno messe insieme, inizio e fine.
 */
export function controllaCalendario(v: unknown): { calendario: CalendarioSalvato } | { errore: string } {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { errore: 'Calendario non valido.' };
  const fuori: CalendarioSalvato = {};
  for (const [chiave, m] of Object.entries(v as Record<string, unknown>)) {
    if (!eRicorrenza(chiave)) return { errore: 'Ricorrenza sconosciuta.' };
    if (!m || typeof m !== 'object' || Array.isArray(m)) return { errore: 'Ricorrenza non valida.' };
    const r = RICORRENZE.find((x) => x.chiave === chiave);
    if (!r) return { errore: 'Ricorrenza sconosciuta.' };
    const x = m as Record<string, unknown>;
    const pulita: ModificaRicorrenza = {};
    if ('acceso' in x) {
      if (typeof x.acceso !== 'boolean') return { errore: 'Valore non valido.' };
      pulita.acceso = x.acceso;
    }
    if ('dal' in x || 'al' in x) {
      if (r.tipo !== 'fissa') return { errore: `${r.nome}: le date si calcolano da sole.` };
      const dal = x.dal ?? null;
      const al = x.al ?? null;
      if ((dal === null) !== (al === null)) return { errore: `${r.nome}: servono inizio e fine.` };
      if (dal !== null && (!giornoMese(dal) || !giornoMese(al))) return { errore: `${r.nome}: data non valida.` };
      pulita.dal = dal as string | null;
      pulita.al = al as string | null;
    }
    if ('nome' in x) {
      if (chiave !== 'ricorrenza') return { errore: 'Solo la ricorrenza a scelta ha un nome.' };
      if (typeof x.nome !== 'string' || x.nome.trim().length > MAX_NOME)
        return { errore: `Il nome può avere al massimo ${MAX_NOME} caratteri.` };
      pulita.nome = testo(x.nome, MAX_NOME);
    }
    fuori[chiave] = pulita;
  }
  return { calendario: fuori };
}
