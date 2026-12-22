// Tipi della partita del quiz (change quiz-annuale). Lo stato completo vive nel Durable Object;
// giocatori, proiettore e regia ricevono solo la loro vista (vedi viste.ts).

export type Fase = 'attesa' | 'domanda' | 'rivelazione' | 'classifica' | 'podio';
export type Modalita = 'diretta' | 'libera';
export type Ruolo = 'giocatore' | 'schermo' | 'regia';

export interface Domanda {
  categoria: string;
  testo: string;
  /** Da 2 a 4 risposte. */
  opzioni: string[];
  /** Indice della risposta giusta. */
  corretta: number;
  /** "Lo sapevi?" mostrato alla rivelazione. */
  nota: string;
}

export interface Giocatore {
  id: string;
  /** Segreto del telefono per riprendere il giocatore: lo riceve solo il suo telefono nel benvenuto, mai le viste. */
  gettone: string;
  /** Identificativo casuale del telefono, dal cookie del codice (change quiz-sicuro): limita i giocatori per
   * telefono e blocca chi è stato tolto anche se rientra con un altro nome. Non esce mai dal server. */
  dispositivo?: string;
  nome: string;
  avatar: string;
  entrato: number;
  meta: string;
  /** Quante volte ha cambiato la meta: ogni cambio è una scrittura (change quiz-robusto). */
  cambiMeta?: number;
  /** Solo modalità libera: domanda a cui è arrivato e quando l'ha aperta. */
  indiceLibero: number;
  apertaLibera: number | null;
}

export interface Risposta {
  scelta: number;
  ms: number;
  giusta: boolean;
  punti: number;
}

export interface StatoPartita {
  partitaId: number;
  titolo: string;
  secondi: number;
  domande: Domanda[];
  fase: Fase;
  modalita: Modalita;
  /** Domanda corrente in diretta, -1 prima della prima. */
  indice: number;
  apertaIl: number | null;
  scadenza: number | null;
  giocatori: Record<string, Giocatore>;
  /** Risposte per indice di domanda e poi per giocatore. */
  risposte: Record<number, Record<string, Risposta>>;
  /** Gettoni dei giocatori tolti e telefoni da cui sono entrati ('disp:<id>', change quiz-sicuro): non rientrano in
   * questa partita. */
  bloccati: string[];
}

export interface Riconoscimento {
  chiave: 'veloce' | 'serie' | 'regolare' | 'terzo-tempo';
  titolo: string;
  descrizione: string;
  giocatore: string;
}

export interface RigaClassifica {
  id: string;
  nome: string;
  avatar: string;
  punti: number;
  corrette: number;
  risposte: number;
  tempoMs: number;
  serie: number;
  posizione: number;
}

export const MAX_GIOCATORI = 100;
/** Giocatori dallo stesso telefono (per esempio due persone che giocano a turno). */
export const MAX_PER_DISPOSITIVO = 2;
export const NOME_MAX = 40;
export const META_MAX = 300;
/** Volte in cui un giocatore può cambiare la meta. */
export const CAMBI_META_MAX = 20;
export const SECONDI_MIN = 10;
export const SECONDI_MAX = 120;
