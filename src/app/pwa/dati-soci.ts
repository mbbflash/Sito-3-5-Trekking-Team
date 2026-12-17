// Copia offline dei dati dell'area soci del socio collegato (spec pwa, requisiti "Area soci offline" e
// "Cancellazione dei dati al logout"; change migrazione-stack, task 4.2 e 4.3).
// Sta in IndexedDB, mai nella cache del service worker: si salvano solo le risposte che il codice chiede
// esplicitamente con apiSocio (profilo, avvisi, documenti, le mie uscite), mai quelle del direttivo.
// C'è sempre al massimo un socio: al logout, su 401 e quando la sessione risulta scaduta si cancella tutto.
// Nello stesso database c'è la coda delle azioni fatte senza rete (coda.ts, change uscita-senza-rete), così si
// cancella insieme al resto. Il modulo non usa il DOM: lo importa anche il service worker.

const DB = 'tq-soci';
const VERSIONE = 2;
const ARCHIVIO = 'copie';
/** Azioni fatte senza rete, una per chiave (coda.ts). */
export const CODA = 'coda';

export interface Copia<T> {
  utente: number;
  dati: T;
  salvato: string;
}

const disponibile = () => typeof indexedDB !== 'undefined';

function apri(): Promise<IDBDatabase> {
  return new Promise((ok, ko) => {
    const r = indexedDB.open(DB, VERSIONE);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains(ARCHIVIO)) db.createObjectStore(ARCHIVIO);
      if (!db.objectStoreNames.contains(CODA)) db.createObjectStore(CODA, { keyPath: 'chiave' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error ?? new Error('IndexedDB non disponibile'));
  });
}

/** Una richiesta su un archivio del database dei soci; undefined senza IndexedDB. */
export async function operazioneSu<T>(
  archivio: string,
  modo: IDBTransactionMode,
  f: (s: IDBObjectStore) => IDBRequest,
): Promise<T | undefined> {
  if (!disponibile()) return undefined;
  const db = await apri();
  try {
    return await new Promise<T>((ok, ko) => {
      const r = f(db.transaction(archivio, modo).objectStore(archivio));
      r.onsuccess = () => ok(r.result as T);
      r.onerror = () => ko(r.error ?? new Error('IndexedDB'));
    });
  } finally {
    db.close();
  }
}

const operazione = <T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest) =>
  operazioneSu<T>(ARCHIVIO, modo, f);

/** Salva l'ultima risposta di un indirizzo dell'area soci per il socio indicato. */
export async function salvaCopia(url: string, utente: number, dati: unknown): Promise<void> {
  const copia: Copia<unknown> = { utente, dati, salvato: new Date().toISOString() };
  await operazione('readwrite', (s) => s.put(copia, url)).catch(() => undefined);
}

/** L'ultima copia di un indirizzo, solo se è del socio indicato (o di chiunque per il profilo). */
export async function leggiCopia<T>(url: string, utente?: number): Promise<Copia<T> | null> {
  const c = await operazione<Copia<T>>('readonly', (s) => s.get(url)).catch(() => undefined);
  if (!c || (utente !== undefined && c.utente !== utente)) return null;
  return c;
}

/** Toglie la copia di un indirizzo (per esempio le presenze di un giorno passato). */
export async function togliCopia(url: string): Promise<void> {
  await operazione('readwrite', (s) => s.delete(url)).catch(() => undefined);
}

/** Cancella dal dispositivo tutti i dati dell'area soci, coda delle azioni senza rete compresa. */
export function cancellaDatiSoci(): Promise<void> {
  if (!disponibile()) return Promise.resolve();
  return new Promise((ok) => {
    const r = indexedDB.deleteDatabase(DB);
    r.onsuccess = r.onerror = r.onblocked = () => ok();
  });
}
