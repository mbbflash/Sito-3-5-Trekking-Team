import { DATA_ISO, emailValida, testo } from './testo';

// Chiavi del sito che scadono e indirizzi che ricevono gli avvisi tecnici (change avvisi-chiavi-in-scadenza), in comune
// tra Worker, pannello e anteprima. Solo nome, data e nota di ogni chiave: il valore non si scrive mai.

export const MAX_CHIAVI = 30;
export const MAX_NOME_CHIAVE = 60;
export const MAX_NOTA_CHIAVE = 200;
export const MAX_DESTINATARI = 10;
/** Giorni prima della scadenza in cui parte un'email. Il primo è anche il limite per dire "in scadenza" nel pannello. */
export const PRIMO_AVVISO = 30;
export const SECONDO_AVVISO = 7;

export interface ChiaveConScadenza {
  nome: string;
  /** AAAA-MM-GG */
  scade: string;
  /** a cosa serve, per le chiavi che il sito non conosce (change spiegazione-chiavi) */
  nota?: string;
}
export interface AvvisiTecnici {
  chiavi: ChiaveConScadenza[];
  destinatari: string[];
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

/** Controlla quello che arriva dal pannello; le chiavi tornano dalla scadenza più vicina. */
export function controllaAvvisiTecnici(v: {
  chiavi?: unknown;
  destinatari?: unknown;
}): { dati: AvvisiTecnici } | { errore: string } {
  if (!Array.isArray(v.chiavi) || !Array.isArray(v.destinatari)) return { errore: 'Dati non validi.' };
  if (v.chiavi.length > MAX_CHIAVI) return { errore: `Al massimo ${MAX_CHIAVI} chiavi.` };
  const chiavi: ChiaveConScadenza[] = [];
  const nomi = new Set<string>();
  for (const k of v.chiavi as ({ nome?: unknown; scade?: unknown; nota?: unknown } | null)[]) {
    const nome = testo(k?.nome, MAX_NOME_CHIAVE).replace(/\s+/g, ' ');
    if (!nome) return { errore: 'Scrivi il nome di ogni chiave.' };
    if (nomi.has(nome.toLowerCase())) return { errore: `La chiave "${nome}" è scritta due volte.` };
    nomi.add(nome.toLowerCase());
    const scade = testo(k?.scade, 10);
    if (!dataVera(scade)) return { errore: `La data di scadenza di "${nome}" non esiste.` };
    const nota = testo(k?.nota, MAX_NOTA_CHIAVE);
    chiavi.push({ nome, scade, ...(nota && { nota }) });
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
  return { dati: { chiavi, destinatari: [...destinatari] } };
}
