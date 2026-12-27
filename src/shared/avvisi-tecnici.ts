import { DATA_ISO, emailValida, testo } from './testo';

// Chiavi del sito che scadono e indirizzi che ricevono gli avvisi tecnici (change avvisi-chiavi-in-scadenza), in comune
// tra Worker, pannello e anteprima. Solo nome, data e spiegazione di ogni voce: il valore non si scrive mai.

/** per ognuno dei tre elenchi */
export const MAX_CHIAVI = 30;
export const MAX_NOME_CHIAVE = 100;
export const MAX_TESTO_CHIAVE = 300;
export const MAX_DESTINATARI = 10;
/** Giorni prima della scadenza in cui parte un'email. Il primo è anche il limite per dire "in scadenza" nel pannello. */
export const PRIMO_AVVISO = 30;
export const SECONDO_AVVISO = 7;

/** La spiegazione di una voce; `rinnovo` può essere un indirizzo https. */
export interface TestiChiave {
  serve: string;
  dove: string;
  /** cosa succede se scade, manca o è sbagliata */
  senza: string;
  rinnovo: string;
}
export interface VoceSegreta {
  nome: string;
  /** solo se scritti dal pannello: senza, valgono quelli di partenza di src/app/chiavi-sito.ts */
  testi?: TestiChiave;
}
export interface ChiaveConScadenza extends VoceSegreta {
  /** AAAA-MM-GG */
  scade: string;
}
/** Elenco senza date (change secret-modificabili). Una voce di partenza che non è né qui né tra le tolte si mostra lo stesso. */
export interface ElencoSegreti {
  voci: VoceSegreta[];
  /** nomi di partenza tolti dal direttivo */
  tolte: string[];
}
export interface AvvisiTecnici {
  chiavi: ChiaveConScadenza[];
  destinatari: string[];
  /** chiavi senza scadenza; assente finché nessuno salva dal pannello */
  fisse?: ElencoSegreti;
  /** impostazioni salvate come secret */
  impostazioni?: ElencoSegreti;
}
/** Risposta di GET e PUT /api/admin/avvisi-tecnici. */
export interface StatoAvvisiTecnici extends AvvisiTecnici {
  /** oggi in ora italiana */
  oggi: string;
  /** chi riceve gli avvisi finché `destinatari` è vuoto */
  riserva: string[];
}

const dataVera = (s: string): boolean => {
  const t = Date.parse(s);
  return DATA_ISO.test(s) && !Number.isNaN(t) && new Date(t).toISOString().startsWith(s);
};

/** Giorni da oggi alla scadenza: 0 oggi, sotto zero già scaduta. */
export const giorniA = (scade: string, oggi: string): number => (Date.parse(scade) - Date.parse(oggi)) / 864e5;

export const inScadenza = (d: { chiavi: ChiaveConScadenza[]; oggi: string }): number =>
  d.chiavi.filter((k) => giorniA(k.scade, d.oggi) <= PRIMO_AVVISO).length;

/** "2 chiavi in scadenza" */
export const quanteInScadenza = (n: number): string => `${n} ${n === 1 ? 'chiave' : 'chiavi'} in scadenza`;

/** "scade tra 12 giorni", "scade oggi", "scaduta da 3 giorni". */
export function quandoScade(giorni: number): string {
  if (giorni === 0) return 'scade oggi';
  const n = Math.abs(giorni);
  return `${giorni < 0 ? 'scaduta da' : 'scade tra'} ${n} ${n === 1 ? 'giorno' : 'giorni'}`;
}

/**
 * Freno per chi incolla il valore di una chiave al posto della spiegazione: inizi dei token di GitHub e Google, chiavi
 * private, parole lunghe con lettere e cifre mischiate.
 * shortcut: una password corta o una frase non si riconoscono, per quelle c'è solo la scritta nel pannello.
 */
export const sembraValore = (s: string): boolean =>
  /PRIVATE KEY|\b(gh[a-z]_|github_pat_|GOCSPX-|AIza)\w/.test(s) ||
  s
    .split(/[^\w-]+/)
    .some((p) => /\d/.test(p) && ((p.length >= 24 && /[a-z]/.test(p) && /[A-Z]/.test(p)) || /^[a-z\d]{32,}$/i.test(p)));

/** Nomi e spiegazioni di un elenco, nello stesso ordine. */
function controllaVoci(elenco: unknown): { voci: VoceSegreta[] } | { errore: string } {
  if (!Array.isArray(elenco)) return { errore: 'Dati non validi.' };
  if (elenco.length > MAX_CHIAVI) return { errore: `Al massimo ${MAX_CHIAVI} voci per elenco.` };
  const voci: VoceSegreta[] = [];
  const nomi = new Set<string>();
  for (const k of elenco as (Record<string, unknown> | null)[]) {
    const nome = testo(k?.nome, MAX_NOME_CHIAVE).replace(/\s+/g, ' ');
    if (!k || !nome) return { errore: 'Scrivi il nome di ogni voce.' };
    if (sembraValore(nome)) return { errore: 'Un nome somiglia al valore di una chiave. Scrivi solo il nome.' };
    if (nomi.has(nome.toLowerCase())) return { errore: `"${nome}" è scritto due volte.` };
    nomi.add(nome.toLowerCase());
    const voce: VoceSegreta = { nome };
    if (k.testi && typeof k.testi === 'object') {
      const t = k.testi as Record<string, unknown>;
      const leggi = (x: unknown) => testo(x, MAX_TESTO_CHIAVE);
      voce.testi = { serve: leggi(t.serve), dove: leggi(t.dove), senza: leggi(t.senza), rinnovo: leggi(t.rinnovo) };
      if (sembraValore(Object.values(voce.testi).join('\n')))
        return {
          errore: `La spiegazione di "${nome}" contiene qualcosa che somiglia al valore di una chiave. Toglilo.`,
        };
    }
    voci.push(voce);
  }
  return { voci };
}

function controllaElenco(v: unknown): ElencoSegreti | { errore: string } {
  const { voci, tolte } = (v ?? {}) as Record<string, unknown>;
  const r = controllaVoci(voci);
  if ('errore' in r) return r;
  if (!Array.isArray(tolte) || tolte.length > MAX_CHIAVI) return { errore: 'Dati non validi.' };
  return { voci: r.voci, tolte: tolte.map((t) => testo(t, MAX_NOME_CHIAVE)).filter(Boolean) };
}

/** Controlla quello che arriva dal pannello; le chiavi tornano dalla scadenza più vicina. */
export function controllaAvvisiTecnici(v: {
  chiavi?: unknown;
  destinatari?: unknown;
  fisse?: unknown;
  impostazioni?: unknown;
}): { dati: AvvisiTecnici } | { errore: string } {
  if (!Array.isArray(v.chiavi) || !Array.isArray(v.destinatari)) return { errore: 'Dati non validi.' };
  const r = controllaVoci(v.chiavi);
  if ('errore' in r) return r;
  const scadenze = v.chiavi as { scade?: unknown }[];
  const chiavi = r.voci.map((voce, i) => ({ ...voce, scade: testo(scadenze[i]?.scade, 10) }));
  const senzaData = chiavi.find((k) => !dataVera(k.scade));
  if (senzaData) return { errore: `La data di scadenza di "${senzaData.nome}" non esiste.` };
  const elenchi: Pick<AvvisiTecnici, 'fisse' | 'impostazioni'> = {};
  for (const quale of ['fisse', 'impostazioni'] as const) {
    if (v[quale] === undefined) continue;
    const e = controllaElenco(v[quale]);
    if ('errore' in e) return e;
    elenchi[quale] = e;
  }
  chiavi.sort((a, b) => a.scade.localeCompare(b.scade) || a.nome.localeCompare(b.nome));
  const destinatari = new Set<string>();
  for (const d of v.destinatari) {
    const email = testo(d, 200).toLowerCase();
    if (!email) continue;
    if (!emailValida(email)) return { errore: `L'indirizzo "${email}" non è valido.` };
    destinatari.add(email);
  }
  if (destinatari.size > MAX_DESTINATARI) return { errore: `Al massimo ${MAX_DESTINATARI} indirizzi.` };
  return { dati: { chiavi, destinatari: [...destinatari], ...elenchi } };
}
