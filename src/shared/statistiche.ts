// Statistiche delle uscite dal foglio "Tre Quinti Wrapped" (change strumenti-direttivo, spec statistiche-uscite).
// Funzioni pure sulle righe già lette dal Worker (src/worker/statistiche.ts): le usano il pannello e i test.

/** Una presenza del foglio: riga Socio | =UPPER(A) | Data | NomeEscursione | Ore | Km | Dislivello. */
export interface Presenza {
  anno: number;
  socio: string;
  /** AAAA-MM-GG, '' se la data del foglio non si legge */
  data: string;
  nome: string;
  ore: number;
  km: number;
  disl: number;
}

export interface FoglioStatistiche {
  configurato: boolean;
  /** cosa manca quando non è configurato o la lettura non riesce */
  messaggio?: string;
  righe: Presenza[];
  anni: number[];
}

/** "5,2", "8.5", "1.300" o 5.2 diventano un numero; il resto 0 (come looseNumber della vecchia app). */
export function numeroLibero(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  let s = String(v ?? '')
    .trim()
    .replace(/\s+/g, '');
  if (!s) return 0;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');
  const n = parseFloat(s);
  return Number.isNaN(n) ? 0 : n;
}

/** "rimandata" o "annullata" se il nome dell'escursione lo dice ("Pania [ANNULLATA]"), altrimenti null. */
export function statoNelNome(testo: string): 'rimandata' | 'annullata' | null {
  const m = /\b(rimandat|annullat|cancellat)[aoie]\b/i.exec(testo);
  if (!m) return null;
  return m[1]?.toLowerCase() === 'rimandat' ? 'rimandata' : 'annullata';
}

/** Parole di un nome senza maiuscole, accenti e simboli. */
export const paroleNome = (s: string): string[] =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

/** Chiave di una persona: stesse parole in qualsiasi ordine ("Rossi Mario" = "mario rossi"). */
export const chiaveNome = (s: string): string => paroleNome(s).sort().join(' ');

/** Grafia già usata nel foglio per la stessa persona, altrimenti il nome com'è. */
export function grafiaNelFoglio(nome: string, nomiFoglio: string[]): string {
  const k = chiaveNome(nome);
  return nomiFoglio.find((x) => chiaveNome(x) === k) ?? nome.trim();
}

export interface UscitaStatistica {
  anno: number;
  data: string;
  nome: string;
  ore: number;
  km: number;
  disl: number;
  presenti: string[];
}

export interface PersonaStatistica {
  chiave: string;
  nome: string;
  uscite: number;
  ore: number;
  km: number;
  disl: number;
}

export interface Riepilogo {
  uscite: UscitaStatistica[];
  persone: PersonaStatistica[];
  presenze: number;
  km: number;
  disl: number;
  ore: number;
}

/**
 * Riepilogo dell'anno (0 = tutti) con ricerca per escursionista o uscita. Le righe di uscite rimandate o annullate
 * non contano. Km, dislivello e ore totali sono per uscita (non per presenza).
 */
export function riepilogo(righe: Presenza[], anno = 0, cerca = ''): Riepilogo {
  const q = paroleNome(cerca).join(' ');
  const uscite = new Map<string, UscitaStatistica>();
  const persone = new Map<string, PersonaStatistica>();
  let presenze = 0;
  for (const r of righe) {
    if (anno && r.anno !== anno) continue;
    if (statoNelNome(r.nome)) continue;
    if (q && !paroleNome(r.socio).join(' ').includes(q) && !paroleNome(r.nome).join(' ').includes(q)) continue;
    presenze++;
    const ku = `${r.data}|${r.nome.toLowerCase()}`;
    let u = uscite.get(ku);
    if (!u) {
      u = { anno: r.anno, data: r.data, nome: r.nome, ore: r.ore, km: r.km, disl: r.disl, presenti: [] };
      uscite.set(ku, u);
    }
    u.presenti.push(r.socio);
    const kp = chiaveNome(r.socio);
    if (!kp) continue;
    let p = persone.get(kp);
    if (!p) {
      p = { chiave: kp, nome: r.socio, uscite: 0, ore: 0, km: 0, disl: 0 };
      persone.set(kp, p);
    }
    p.uscite++;
    p.ore += r.ore;
    p.km += r.km;
    p.disl += r.disl;
  }
  const lista = [...uscite.values()].sort((a, b) => a.data.localeCompare(b.data));
  return {
    uscite: lista,
    persone: [...persone.values()].sort((a, b) => b.uscite - a.uscite || a.nome.localeCompare(b.nome, 'it')),
    presenze,
    km: lista.reduce((s, u) => s + u.km, 0),
    disl: lista.reduce((s, u) => s + u.disl, 0),
    ore: lista.reduce((s, u) => s + u.ore, 0),
  };
}

/** Presenze di una persona (per nome, in qualsiasi ordine e senza accenti), escluse le uscite annullate. */
export function presenzeDi(righe: Presenza[], nome: string): Presenza[] {
  const k = chiaveNome(nome);
  if (!k) return [];
  return righe
    .filter((r) => chiaveNome(r.socio) === k && !statoNelNome(r.nome))
    .sort((a, b) => b.data.localeCompare(a.data));
}

export interface EventoPerFoglio {
  id: number;
  titolo: string;
  data: string;
  tipo: string;
  stato: string;
}

/** Escursioni del sito già passate, non rimandate né annullate, senza righe del foglio con la stessa data. */
export function usciteMancanti<E extends EventoPerFoglio>(eventi: E[], righe: Presenza[], oggi: string): E[] {
  const date = new Set(righe.map((r) => r.data));
  return eventi.filter((e) => e.tipo === 'escursione' && !e.stato && e.data < oggi && !date.has(e.data));
}
