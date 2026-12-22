// Cosa resta sul dispositivo di chi è entrato, e quando si toglie (change dispositivo-pulito, spec pwa "Cancellazione dei
// dati al logout"). Le chiavi legate alla persona stanno tutte qui: una nuova va aggiunta all'elenco, così sparisce con
// "Esci" dall'area soci, dalla gestione del quiz e alla fine della sessione. Restano tema, aspetto, suoni, invito di un
// amico e gettone di gioco del quiz, che non dicono chi era entrato.
import { cancellaDatiSoci } from './dati-soci';
import { testoValido, type ConProprietario } from './durata';

/** Istante dell'ultimo controllo delle novità del direttivo (Campanella). */
export const CHIAVE_NOVITA = 'tq-novita-dal';
/** Domande di gradimento rimandate con "Non ora". */
export const CHIAVE_NON_ORA = 'tq-gradimento-non-ora';
/** Uscita in preparazione dal percorso "Nuova uscita". */
export const CHIAVE_NUOVA_USCITA = 'tq-nuova-uscita';
/** Spunte dello zaino, una chiave per uscita. */
export const PREFISSO_ZAINO = 'zaino:';
/** Quando un'uscita è stata preparata per l'uso senza rete, una chiave per uscita. */
export const PREFISSO_PRONTA = 'pronta:';
/** Badge già visti, una chiave per socio. */
export const PREFISSO_BADGE = 'tq-badge-visti:';
/** Riserva dell'editor quando il salvataggio non riesce, una chiave per pagina. */
export const PREFISSO_BOZZA = 'tq-bozza:';

const DELLA_PERSONA = [CHIAVE_NOVITA, CHIAVE_NON_ORA, PREFISSO_ZAINO, PREFISSO_PRONTA, PREFISSO_BADGE];
const IN_PREPARAZIONE = [CHIAVE_NUOVA_USCITA, PREFISSO_BOZZA];

const conPrefisso = (chiave: string, elenco: string[]) => elenco.some((p) => chiave.startsWith(p));

/** Chiavi di localStorage che iniziano con uno dei prefissi; nessuna se lo spazio del browser non è disponibile. */
function chiavi(elenco: string[]): string[] {
  try {
    return Object.keys(localStorage).filter((k) => conPrefisso(k, elenco));
  } catch {
    return [];
  }
}

export function togliDalDispositivo(chiave: string): void {
  try {
    localStorage.removeItem(chiave);
  } catch {
    // niente da cancellare
  }
}

/**
 * Toglie dal dispositivo i dati della persona. Con `bozze: false` (sessione finita) restano i testi in preparazione, che
 * rivede solo chi li ha scritti; con `bozze: true` ("Esci", oppure un'altra persona) si toglie tutto.
 */
export async function pulisciDispositivo({ bozze }: { bozze: boolean }): Promise<void> {
  for (const k of chiavi(bozze ? [...DELLA_PERSONA, ...IN_PREPARAZIONE] : DELLA_PERSONA)) togliDalDispositivo(k);
  await cancellaDatiSoci();
}

// ---------- testi in preparazione ----------

function leggi(chiave: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(chiave) ?? 'null');
  } catch {
    return null;
  }
}

/** Salva un testo in preparazione; senza nessuno collegato non scrive niente (per esempio dopo "Esci" in un'altra scheda). */
export function salvaTesto(chiave: string, utente: number | null, dati: object): void {
  if (utente === null) return;
  try {
    localStorage.setItem(chiave, JSON.stringify({ ...dati, utente, quando: Date.now() }));
  } catch {
    // spazio pieno o navigazione privata: si continua senza copia
  }
}

export const leggiTesto = <T extends object>(chiave: string, utente: number | null): ConProprietario<T> | null =>
  utente === null ? null : testoValido<T>(leggi(chiave), utente);

/** Quanti testi in preparazione ci sono sul dispositivo: "Esci" lo dice prima di cancellarli. */
export const quantiTesti = (): number => chiavi(IN_PREPARAZIONE).length;

/** Al momento dell'accesso: via i testi di altri, quelli scaduti e quelli senza proprietario. */
export function togliTestiAltrui(utente: number): void {
  for (const k of chiavi(IN_PREPARAZIONE)) if (!leggiTesto(k, utente)) togliDalDispositivo(k);
}

// ---------- uscita in sospeso ----------

const IN_SOSPESO = 'tq-uscita-in-sospeso';
/** Solo se lo spazio del browser non è disponibile: altrimenti vale il segno comune a tutte le schede. */
let sospesaQui = false;

function segna(si: boolean): void {
  try {
    if (si) localStorage.setItem(IN_SOSPESO, '1');
    else localStorage.removeItem(IN_SOSPESO);
    sospesaQui = false;
  } catch {
    sospesaQui = si;
  }
}

/** "Esci" premuto, ma il sito non ha ancora confermato la chiusura dell'accesso. */
export function uscitaInSospeso(): boolean {
  try {
    return localStorage.getItem(IN_SOSPESO) === '1' || sospesaQui;
  } catch {
    return sospesaQui;
  }
}

/** Un nuovo accesso riuscito annulla la chiusura in sospeso, che altrimenti chiuderebbe quello. */
export const annullaUscitaSospesa = (): void => segna(false);

/**
 * Chiude l'accesso sul sito. Il segno si scrive prima della chiamata: se non riesce (senza rete, errore del server, pagina
 * chiusa a metà) si riprova alla prossima apertura, prima di chiedere chi è collegato.
 */
export async function chiudiSessione(): Promise<boolean> {
  segna(true);
  try {
    const r = await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
    if (!r.ok) return false;
  } catch {
    return false;
  }
  segna(false);
  return true;
}
