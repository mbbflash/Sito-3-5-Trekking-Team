// Copia offline dei dati dell'area soci del socio collegato (spec pwa, requisiti "Area soci offline" e
// "Cancellazione dei dati al logout"; change migrazione-stack, task 4.2 e 4.3).
// Sta in IndexedDB, mai nella cache del service worker: si salvano solo le risposte che il codice chiede
// esplicitamente con apiSocio (profilo, avvisi, documenti, le mie uscite), mai quelle del direttivo.
// C'è sempre al massimo un socio: al logout e quando la sessione risulta finita si cancella tutto (dispositivo.ts).
// Nello stesso database c'è la coda delle azioni fatte senza rete (coda.ts, change uscita-senza-rete), così si
// cancella insieme al resto. Il modulo non usa il DOM: lo importa anche il service worker.

const DB = 'tq-soci';
const VERSIONE = 2;
const ARCHIVIO = 'copie';
/** La copia di chi è collegato: c'è solo finché quella persona è entrata, e le altre copie si salvano solo se c'è. */
export const COPIA_ME = '/api/me';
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

/**
 * Salva l'ultima risposta di un indirizzo dell'area soci per il socio indicato, solo se è ancora lui quello collegato: una
 * scheda rimasta aperta non rimette i dati dopo "Esci" (change dispositivo-pulito). Controllo e scrittura stanno nella
 * stessa transazione.
 */
export async function salvaCopia(url: string, utente: number, dati: unknown): Promise<void> {
  if (!disponibile()) return;
  const copia: Copia<unknown> = { utente, dati, salvato: new Date().toISOString() };
  const db = await apri().catch(() => null);
  if (!db) return;
  await new Promise<void>((ok) => {
    const t = db.transaction(ARCHIVIO, 'readwrite');
    t.oncomplete = t.onerror = t.onabort = () => ok();
    const s = t.objectStore(ARCHIVIO);
    if (url === COPIA_ME) {
      s.put(copia, url);
      return;
    }
    const me = s.get(COPIA_ME);
    me.onsuccess = () => {
      if ((me.result as Copia<unknown> | undefined)?.utente === utente) s.put(copia, url);
    };
  }).catch(() => undefined);
  db.close();
}

/** L'ultima copia di un indirizzo, solo se è del socio indicato (o di chiunque per il profilo). */
export async function leggiCopia<T>(url: string, utente?: number): Promise<Copia<T> | null> {
  const c = await operazione<Copia<T>>('readonly', (s) => s.get(url)).catch(() => undefined);
  if (!c || (utente !== undefined && c.utente !== utente)) return null;
  return c;
}

let verifica: Promise<boolean> | null = null;

/**
 * Dopo un 401: true solo se il sito conferma che non c'è più nessuno collegato. Alcune rotte rispondono 401 per motivi loro,
 * e senza risposta non si cancella niente. Una domanda sola anche con più 401 insieme.
 */
export function sessioneFinita(): Promise<boolean> {
  verifica ??= fetch(COPIA_ME, { credentials: 'same-origin' })
    .then(async (r) => r.ok && ((await r.json()) as { utente?: unknown }).utente === null)
    .catch(() => false)
    .finally(() => {
      verifica = null;
    });
  return verifica;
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
