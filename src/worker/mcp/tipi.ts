import { z } from 'zod';

// Tipi e piccoli aiuti del catalogo del connettore (change connettore-mcp-direttivo, design decisioni 2 e 4).
// Le voci stanno in letture.ts e scritture.ts; catalogo.ts le mette insieme con le rotte escluse.

/**
 * - lettura: libera, senza effetti;
 * - scrittura: subito, con "Annulla" per 10 minuti;
 * - importante: anteprima in chat e codice da ripassare per eseguirla; con `confermaSito`, conferma nel sito;
 * - irreversibile: solo con il link di conferma aperto nel sito dalla persona.
 */
export type Livello = 'lettura' | 'scrittura' | 'importante' | 'irreversibile';

export type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface Rotta {
  metodo: Metodo;
  /** il percorso come lo registra Hono, regole dei parametri comprese */
  percorso: string;
}

export type Area = 'eventi' | 'soci' | 'sito' | 'statistiche' | 'strumenti';

export interface Chiamata {
  metodo: Metodo;
  percorso: string;
  corpo?: unknown;
}

/**
 * Legge una rotta GET del sito con l'identità della persona collegata. Se la rotta risponde con un errore, lancia
 * `ErroreRotta` con lo stesso messaggio del pannello.
 */
export type Lettore = <T = unknown>(percorso: string) => Promise<T>;

export class ErroreRotta extends Error {
  constructor(
    message: string,
    readonly stato: number,
  ) {
    super(message);
  }
}

/**
 * Come si annulla una scrittura (design decisione 4, "Annulla"):
 * - `leggi` restituisce lo stato della cosa toccata; si legge prima e dopo la modifica;
 * - `inversa` restituisce le chiamate che rimettono lo stato di prima, partendo da prima e dopo.
 * L'annullamento rilegge lo stato: se non è più quello di "dopo", qualcuno l'ha cambiato e si rifiuta.
 */
export interface Annulla<A> {
  leggi: (a: A, l: Lettore) => Promise<unknown>;
  inversa: (prima: unknown, dopo: unknown, a: A, l: Lettore) => Chiamata[] | Promise<Chiamata[]>;
}

export interface Strumento<S extends z.ZodObject = z.ZodObject> {
  nome: string;
  area: Area;
  livello: Livello;
  titolo: string;
  descrizione: string;
  input: S;
  /** rotte del pannello che lo strumento copre */
  rotte: Rotta[];
  /**
   * La chiamata alla rotta per questi argomenti; può leggere lo stato attuale (per esempio per non perdere i campi
   * che l'assistente non ha mandato). Assente: lo strumento è nel catalogo (livello e copertura) ma non è ancora
   * attivo; arriva con la PR del suo livello.
   */
  richiesta?: (a: z.infer<S>, l: Lettore) => Chiamata | Promise<Chiamata>;
  /** trasforma la risposta della rotta prima del filtro dei contatti */
  dopo?: (dati: unknown, a: z.infer<S>) => unknown;
  /** lo strumento restituisce di proposito email e telefoni (solo "contatti") */
  contatti?: boolean;
  /**
   * importante o lettura che la persona conferma nel sito come le irreversibili, perché dà un accesso, muove soldi,
   * manda email o fa uscire contatti (change connettore-conferme-nel-sito). Con una funzione dipende dagli argomenti e
   * dallo stato di adesso: se risponde no, vale l'anteprima con codice. Una lettura ("contatti") resta una lettura: vale
   * anche con "Solo lettura", non conta nei tetti e, dopo la conferma, l'assistente la richiama per avere i dati.
   */
  confermaSito?: true | ((a: z.infer<S>, l: Lettore) => Promise<boolean>);
  /** scrittura: come si annulla, oppure perché non si può (`{ no: motivo }`) */
  annulla?: Annulla<z.infer<S>> | { no: string };
  /**
   * importante e irreversibile: cosa succederà, in parole semplici, con chi riceverà un'email. Per le irreversibili è
   * il testo che la persona rilegge nella pagina di conferma del sito.
   */
  riepilogo?: (a: z.infer<S>, l: Lettore) => Promise<string>;
  /**
   * conferma nel sito: righe in più che vede solo la persona, nella pagina di conferma. Qui stanno i contatti già
   * salvati nel sito, che nel riepilogo per l'assistente non devono comparire (change connettore-conferme-nel-sito).
   */
  soloNelSito?: (a: z.infer<S>, l: Lettore) => Promise<string>;
  /**
   * conferma nel sito: su quale uscita, socio o pagina, in poche parole, per l'email di avviso agli altri del
   * direttivo. Mai contatti né testi scritti dall'assistente. Assente: nessun avviso.
   */
  oggetto?: (a: z.infer<S>, l: Lettore) => Promise<string>;
  /**
   * al posto di `oggetto` nell'email, quando quello contiene un testo scritto da chi non è nel direttivo (il nome in una
   * domanda di adesione, il titolo di una proposta): solo il numero (change limiti-moduli-pubblici).
   */
  nellEmail?: (a: z.infer<S>) => string;
  /**
   * irreversibile con email in coda: rotta POST da richiamare dalla pagina di conferma finché risponde `in_coda` > 0,
   * come fa la finestra del pannello.
   */
  continua?: (a: z.infer<S>) => string;
  /**
   * invio a un gruppo di persone: conta nel tetto di uno ogni 10 minuti. Con una funzione dipende dagli argomenti e
   * dallo stato di adesso, come `confermaSito`.
   */
  gruppo?: true | ((a: z.infer<S>, l: Lettore) => Promise<boolean>);
  /** schema del corpo che la rotta legge (src/shared/schemi.ts): il test controlla che i campi mandati ci siano */
  corpo?: z.ZodObject;
}

export interface Esclusa extends Rotta {
  motivo: string;
}

export const ID = ':id{[0-9]+}';
export const SLUG = ':slug{[a-z0-9-]{1,40}}';
export const A = '/api/admin';

export const r = (metodo: Metodo, percorso: string): Rotta => ({ metodo, percorso: A + percorso });
export const get = (p: string) => r('GET', p);
export const post = (p: string) => r('POST', p);
export const put = (p: string) => r('PUT', p);
export const patch = (p: string) => r('PATCH', p);
export const del = (p: string) => r('DELETE', p);

/** Aiuta TypeScript a legare `richiesta`, `annulla` e `riepilogo` allo schema dell'input di ciascuno strumento. */
export function s<S extends z.ZodObject>(x: Strumento<S>): Strumento {
  return x as unknown as Strumento;
}

export const id = z.number().int().positive();
export const slug = z.string().regex(/^[a-z0-9-]{1,40}$/);
export const nessuno = z.object({});

export const q = (parametri: Record<string, string | number | boolean | undefined>): string => {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(parametri))
    if (v !== undefined && v !== false) u.set(k, String(v === true ? 1 : v));
  const t = u.toString();
  return t ? `?${t}` : '';
};

/** Data ISO (2026-12-20) come la leggono le persone: 20/12/2026. */
export const dataIt = (d: string | null | undefined): string =>
  d && /^\d{4}-\d{2}-\d{2}/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : (d ?? '');
