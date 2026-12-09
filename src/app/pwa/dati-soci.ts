// Copia offline dei dati dell'area soci del socio collegato (spec pwa, requisiti "Area soci offline" e
// "Cancellazione dei dati al logout"; change migrazione-stack, task 4.2 e 4.3).
// Sta in IndexedDB, mai nella cache del service worker: si salvano solo le risposte che il codice chiede
// esplicitamente con apiSocio (profilo, avvisi, documenti, le mie uscite), mai quelle del direttivo.
// C'è sempre al massimo un socio: al logout, su 401 e quando la sessione risulta scaduta si cancella tutto.

const DB = 'tq-soci';
const ARCHIVIO = 'copie';

export interface Copia<T> {
  utente: number;
  dati: T;
  salvato: string;
}

const disponibile = () => typeof indexedDB !== 'undefined';

function apri(): Promise<IDBDatabase> {
  return new Promise((ok, ko) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ARCHIVIO);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error ?? new Error('IndexedDB non disponibile'));
  });
}

async function operazione<T>(modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T | undefined> {
  if (!disponibile()) return undefined;
  const db = await apri();
  try {
    return await new Promise<T>((ok, ko) => {
      const r = f(db.transaction(ARCHIVIO, modo).objectStore(ARCHIVIO));
      r.onsuccess = () => ok(r.result as T);
      r.onerror = () => ko(r.error ?? new Error('IndexedDB'));
    });
  } finally {
    db.close();
  }
}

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

/** Cancella dal dispositivo tutti i dati dell'area soci. */
export function cancellaDatiSoci(): Promise<void> {
  if (!disponibile()) return Promise.resolve();
  return new Promise((ok) => {
    const r = indexedDB.deleteDatabase(DB);
    r.onsuccess = r.onerror = r.onblocked = () => ok();
  });
}
