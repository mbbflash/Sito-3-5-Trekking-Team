// Assistente "Prossima uscita" (change strumenti-direttivo, spec assistente-uscite): stesse regole fisse della vecchia
// app direttivo, senza servizi di intelligenza artificiale. Funzioni pure: le usano il pannello e i test.

import { paroleNome } from './statistiche';

/** Parole che non distinguono un percorso dall'altro. */
const PAROLE_VUOTE = new Set(
  (
    'il lo la i gli le l di del della dello dei degli delle dell e ed a al alla ai alle da dal in nel nella sul sulla ' +
    'su con per tra fra monte m s lm lu pt ms pi li mo'
  ).split(' '),
);
export const NOMI_DIFFICOLTA: Record<number, string> = {
  1: 'Facile',
  2: 'Medio-Facile',
  3: 'Medio',
  3.5: 'Medio+',
  4: 'Medio-Difficile',
  5: 'Difficile',
};

/** Punti di ritrovo abituali (come ritrovoAlias della vecchia app). */
export const RITROVI: { parole: string[]; nome: string }[] = [
  { parole: ['penny'], nome: 'Penny Market Borgo a Mozzano' },
  { parole: ['mc', 'lammari'], nome: "McDonald's Lammari" },
  { parole: ['mc', 'lucca'], nome: "McDonald's Lucca" },
  { parole: ['camaiore'], nome: 'Stadio di Camaiore' },
  { parole: ['diecimo'], nome: 'Stazione di Diecimo' },
  { parole: ['millibar'], nome: 'Bar Millibar' },
];

export const parolePercorsoDi = (nome: string): string[] => [
  ...new Set(paroleNome(nome).filter((t) => !PAROLE_VUOTE.has(t) && !/^\d+$/.test(t))),
];

/** Stesso percorso: parole in comune per almeno il 60%, oppure il nome più corto tutto contenuto nell'altro. */
export function stessoPercorso(a: string[], nomeB: string): boolean {
  const b = parolePercorsoDi(nomeB);
  if (!a.length || !b.length) return false;
  const setB = new Set(b);
  const comuni = a.filter((t) => setB.has(t)).length;
  if (!comuni) return false;
  if (comuni / (a.length + b.length - comuni) >= 0.6) return true;
  const corto = Math.min(a.length, b.length);
  const lungo = Math.max(a.length, b.length);
  return comuni === corto && (corto >= 2 || lungo <= 2);
}

const primoNumero = (s: string): number | null => {
  const m = /(\d+(?:[.,]\d+)?)/.exec(s);
  return m?.[1] ? parseFloat(m[1].replace(',', '.')) : null;
};
const metri = (s: string): number | null => {
  const m = /(\d[\d.]*)\s*m\b/i.exec(s) ?? /(\d[\d.]*)/.exec(s);
  return m?.[1] ? parseInt(m[1].replace(/\./g, ''), 10) : null;
};
/** "5.30 h" = 5 ore e 30 minuti; "5h30" uguale; "4,5 h" = 4 ore e mezza; "7 h con pause" = 7. */
export function ore(s: string): number | null {
  const m = /(\d+)(?:\s*[.,:h]\s*(\d{1,2}))?\s*(?:h|ore)?/i.exec(s);
  if (!m?.[1]) return primoNumero(s);
  const h = Number(m[1]);
  if (!m[2]) return h;
  return m[2].length === 2 ? h + Number(m[2]) / 60 : h + Number(m[2]) / 10;
}
/** Ore salvate nella forma che il campo Durata rilegge uguale: 4,5 diventa "4,30 h" (ore e minuti). */
export function durataDa(ore: number): string {
  let h = Math.floor(ore);
  let min = Math.round((ore - h) * 60);
  if (min === 60) [h, min] = [h + 1, 0];
  return min ? `${h},${String(min).padStart(2, '0')} h` : `${h} h`;
}
export function livelloDifficolta(s: string): number | null {
  const t = (s.toLowerCase().split('(')[0] ?? '').trim();
  if (/medio\s*[-/]\s*difficile/.test(t)) return 4;
  if (/medio\s*[-/]\s*facile/.test(t)) return 2;
  if (/medio\s*\+/.test(t)) return 3.5;
  if (/difficile/.test(t)) return 5;
  if (/facile/.test(t)) return 1;
  if (/medio/.test(t)) return 3;
  return null;
}
export function nomeRitrovo(s: string): string {
  const grezzo = s.trim();
  if (!grezzo) return '';
  const basso = grezzo.toLowerCase();
  const alias = RITROVI.find((a) => a.parole.every((w) => basso.includes(w)));
  if (alias) return alias.nome;
  return (
    grezzo
      .replace(/^(il|la|lo|l'|i|gli|le|direttamente(\s+(a|in|nel))?)\s+/i, '')
      .split(/\s+(?:alle?|per le)\s+ore\b|\s+ore\s+\d|[.(]/i)[0]
      ?.trim()
      .slice(0, 48) ?? ''
  );
}

export interface Percorso {
  nome: string;
  anno: number | null;
  anni: number[];
  difficolta: string;
  lunghezza: string;
  durata: string;
  dislivello: string;
  quotaMaxTesto: string;
  partenza: string;
  ritrovo: string;
  descrizione: string;
  parole: string[];
  livello: number | null;
  km: number | null;
  ore: number | null;
  disl: number | null;
  quotaMax: number | null;
  ritrovoNome: string;
}

const campo = (riga: Record<string, string>, re: RegExp): string => {
  const k = Object.keys(riga).find((h) => re.test(h));
  return k ? String(riga[k] ?? '').trim() : '';
};

/** Righe del foglio delle schede (intestazione -> valore) in percorsi unici: stesso nome in più anni = uno solo. */
export function percorsi(righe: Record<string, string>[]): Percorso[] {
  const mappa = new Map<string, Percorso>();
  for (const r of righe) {
    const nome = campo(r, /^escursione|^nome|percorso/i);
    if (!nome) continue;
    const anno = Number(campo(r, /^anno/i)) || null;
    const durata = campo(r, /durata/i);
    const p: Percorso = {
      nome,
      anno,
      anni: anno ? [anno] : [],
      difficolta: campo(r, /difficolt/i),
      lunghezza: campo(r, /lunghezza|km/i),
      durata,
      dislivello: campo(r, /dislivello/i),
      quotaMaxTesto: campo(r, /quota\s*max/i),
      partenza: campo(r, /partenza/i),
      ritrovo: campo(r, /ritrovo/i),
      descrizione: campo(r, /descrizione/i),
      parole: parolePercorsoDi(nome),
      livello: null,
      km: null,
      ore: null,
      disl: null,
      quotaMax: null,
      ritrovoNome: '',
    };
    p.livello = livelloDifficolta(p.difficolta);
    p.km = primoNumero(p.lunghezza);
    p.ore = durata ? ore(durata) : null;
    p.disl = p.dislivello ? metri(p.dislivello) : null;
    p.quotaMax = p.quotaMaxTesto ? metri(p.quotaMaxTesto) : null;
    p.ritrovoNome = nomeRitrovo(p.ritrovo);
    const chiave = [...p.parole].sort().join(' ') || nome.toLowerCase();
    const prima = mappa.get(chiave);
    if (!prima) mappa.set(chiave, p);
    else {
      const anni = [...new Set([...prima.anni, ...p.anni])].sort((a, b) => a - b);
      if ((anno ?? 0) > (prima.anno ?? 0)) mappa.set(chiave, { ...p, anni });
      else prima.anni = anni;
    }
  }
  return [...mappa.values()];
}

/** Un'uscita passata o futura: dal sito (eventi) o dal foglio statistiche. */
export interface UscitaNota {
  /** AAAA-MM-GG */
  data: string;
  nome: string;
  presenti: number | null;
  /** rimandata o annullata, null se si è svolta o è in programma */
  stato: string | null;
  iscritti?: number;
}

export interface Filtri {
  /** data prevista AAAA-MM-GG */
  data: string;
  /** difficoltà massima (livello 1-5), 0 = qualsiasi */
  difficolta: number;
  /** dislivello massimo in metri, 0 = qualsiasi */
  disl: number;
  /** durata massima in ore, 0 = qualsiasi */
  ore: number;
  ritrovo: string;
  escludiRecenti: boolean;
}

export interface Proposta extends Percorso {
  punteggio: number;
  pro: string[];
  contro: string[];
  esclusa: string[];
  ultimaData: string | null;
  mediaPresenti: number | null;
  inProgramma: string | null;
  storia: UscitaNota[];
}

const mesiTra = (a: string, b: string): number => {
  const [ya, ma, da] = a.split('-').map(Number) as [number, number, number];
  const [yb, mb, db] = b.split('-').map(Number) as [number, number, number];
  return (yb - ya) * 12 + (mb - ma) - (db < da ? 1 : 0);
};
const dataIt = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const num = (n: number) => (Math.round(n * 10) / 10).toLocaleString('it-IT');

/** Punteggio 0-100 e motivazioni di ogni percorso, dal migliore. */
export function classifica(lista: Percorso[], uscite: UscitaNota[], f: Filtri, oggi: string): Proposta[] {
  const mese = Number(f.data.slice(5, 7)) - 1;
  const inverno = [11, 0, 1, 2].includes(mese);
  const estate = [5, 6, 7].includes(mese);
  const ordinate = [...uscite].sort((a, b) => a.data.localeCompare(b.data));
  const valide = ordinate.filter((e) => !e.stato);
  const saltate = ordinate.filter((e) => e.stato);
  const passate = valide.filter((e) => e.data < oggi);
  const conPresenti = passate.filter((e) => e.presenti);
  const mediaGenerale = conPresenti.length
    ? conPresenti.reduce((s, e) => s + (e.presenti ?? 0), 0) / conPresenti.length
    : null;
  // difficoltà delle ultime due uscite fatte, per proporre un po' di varietà
  const ultimiLivelli: number[] = [];
  for (let i = passate.length - 1; i >= 0 && ultimiLivelli.length < 2; i--) {
    const p = lista.find((x) => stessoPercorso(x.parole, passate[i]?.nome ?? ''));
    if (p?.livello) ultimiLivelli.push(p.livello);
  }
  return lista
    .map((r): Proposta => {
      const mie = valide.filter((e) => stessoPercorso(r.parole, e.nome));
      const fatte = mie.filter((e) => e.data < oggi);
      const programmata = mie.find((e) => e.data >= oggi);
      const ultima = fatte.length ? (fatte[fatte.length - 1]?.data ?? null) : null;
      const conP = fatte.filter((e) => e.presenti);
      const media = conP.length ? conP.reduce((s, e) => s + (e.presenti ?? 0), 0) / conP.length : null;
      const ultimoAnno = r.anni.length ? (r.anni[r.anni.length - 1] ?? null) : null;
      // senza una data registrata si stima a metà dell'anno della scheda
      const mesi = ultima
        ? mesiTra(ultima, f.data)
        : ultimoAnno
          ? (Number(f.data.slice(0, 4)) - ultimoAnno) * 12 + (mese - 6)
          : null;
      let p = 50;
      const pro: string[] = [];
      const contro: string[] = [];
      const esclusa: string[] = [];
      if (r.quotaMax) {
        if (inverno && r.quotaMax > 1500) {
          p -= 30;
          contro.push(`quota alta d'inverno (${r.quotaMax} m): possibile neve`);
        } else if (inverno && r.quotaMax > 1200) {
          p -= 10;
          contro.push(`${r.quotaMax} m d'inverno: controllare neve e ghiaccio`);
        } else if (inverno && r.quotaMax < 1000) {
          p += 5;
          pro.push(`bassa quota (${r.quotaMax} m), adatta all'inverno`);
        }
        if (estate && r.quotaMax < 700) {
          p -= 20;
          contro.push(`bassa quota d'estate (${r.quotaMax} m): caldo`);
        } else if (estate && r.quotaMax > 1300) {
          p += 10;
          pro.push(`in quota d'estate (${r.quotaMax} m): più fresco`);
        }
      }
      if (ultima && mesi !== null) {
        if (mesi < 12) {
          p -= 25;
          contro.push(mesi < 1 ? 'fatta meno di un mese prima' : `fatta solo ${mesi} mesi prima`);
        } else if (mesi >= 24) {
          p += 15;
          pro.push(`non si fa da ${Math.floor(mesi / 12)} anni`);
        } else {
          p += 5;
          pro.push(`ultima volta ${mesi} mesi prima`);
        }
      } else if (ultimoAnno && mesi !== null) {
        if (mesi < 12) {
          p -= 15;
          contro.push(`già proposta nel ${ultimoAnno}`);
        } else if (mesi >= 24) {
          p += 10;
          pro.push(`proposta l'ultima volta nel ${ultimoAnno}`);
        } else {
          p += 3;
          pro.push(`proposta nel ${ultimoAnno}`);
        }
      } else {
        p += 10;
        pro.push('mai registrata: una novità');
      }
      if (media !== null && mediaGenerale) {
        const delta = Math.round(Math.max(-10, Math.min(15, (media / mediaGenerale - 1) * 30)));
        p += delta;
        if (delta >= 3)
          pro.push(`molto partecipata: in media ${num(media)} presenti (media generale ${num(mediaGenerale)})`);
        else if (delta <= -3)
          contro.push(`poco partecipata: in media ${num(media)} presenti (media generale ${num(mediaGenerale)})`);
      }
      // rimandata o annullata e non ancora recuperata (entro 18 mesi); stagione e quota continuano a pesare
      const daRecuperare =
        saltate.filter((e) => stessoPercorso(r.parole, e.nome) && (!ultima || e.data > ultima)).pop() ?? null;
      if (daRecuperare && !programmata && mesiTra(daRecuperare.data, f.data) <= 18) {
        p += 20;
        pro.push(
          `${daRecuperare.stato} il ${dataIt(daRecuperare.data)}: da recuperare` +
            (daRecuperare.iscritti ? ` (${daRecuperare.iscritti} iscritti)` : ''),
        );
      }
      if (r.livello && ultimiLivelli.length) {
        if (ultimiLivelli.length >= 2 && ultimiLivelli.every((l) => l === r.livello)) {
          p -= 5;
          contro.push('stessa difficoltà delle ultime due uscite');
        } else if (ultimiLivelli[0] !== r.livello) {
          p += 5;
          pro.push(`difficoltà diversa dall'ultima uscita (${NOMI_DIFFICOLTA[ultimiLivelli[0] ?? 0] ?? ''})`);
        }
      }
      const punteggio = Math.max(0, Math.min(100, Math.round(p)));
      if (programmata) esclusa.push(`già in programma il ${dataIt(programmata.data)}`);
      if (f.difficolta && r.livello && r.livello > f.difficolta) esclusa.push('più difficile del filtro');
      if (f.disl && r.disl !== null && r.disl > f.disl) esclusa.push(`dislivello ${r.disl} m`);
      if (f.ore && r.ore !== null && r.ore > f.ore) esclusa.push(`durata ${num(r.ore)} h`);
      if (f.ritrovo && r.ritrovoNome !== f.ritrovo) esclusa.push('altro ritrovo');
      if (f.escludiRecenti && mesi !== null && mesi < 12)
        esclusa.push(ultima ? 'fatta negli ultimi 12 mesi' : `già proposta nel ${ultimoAnno ?? ''}`);
      return {
        ...r,
        punteggio,
        pro,
        contro,
        esclusa,
        ultimaData: ultima,
        mediaPresenti: media,
        inProgramma: programmata?.data ?? null,
        storia: fatte,
      };
    })
    .sort((a, b) => b.punteggio - a.punteggio || a.nome.localeCompare(b.nome, 'it'));
}

/** Testo pronto per Telegram, WhatsApp o email, senza emoji. */
export function annuncio(r: Percorso, data: string): string {
  const giorno = new Date(`${data}T12:00:00Z`).toLocaleDateString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Rome',
  });
  const righe = [r.nome.toUpperCase(), giorno, ''];
  if (r.difficolta) righe.push(`Difficoltà ${r.difficolta}`);
  const tecnici = [r.lunghezza, r.dislivello && `dislivello ${r.dislivello}`, r.durata && `durata ${r.durata}`].filter(
    Boolean,
  );
  if (tecnici.length) righe.push(tecnici.join(' · '));
  if (r.quotaMaxTesto) righe.push(`Quota massima ${r.quotaMaxTesto}`);
  if (r.partenza) righe.push(`Partenza ${r.partenza}`);
  if (r.ritrovo) righe.push(`Ritrovo ${r.ritrovo}`);
  if (r.descrizione) righe.push('', r.descrizione);
  return righe.join('\n');
}

/** Data prevista di partenza: la domenica dopo due settimane. */
export function dataPrevista(oggi: string): string {
  const d = new Date(`${oggi}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 14);
  d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7));
  return d.toISOString().slice(0, 10);
}
