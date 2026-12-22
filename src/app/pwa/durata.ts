// Quanto valgono i dati salvati sul dispositivo e di chi sono (change dispositivo-pulito). Solo calcoli, senza DOM né
// IndexedDB, così si provano da soli (tests/unit/dispositivo.test.ts).

/** La copia vale quanto una sessione sul sito senza aprirlo: 30 giorni, 7 per il direttivo. */
const GIORNI_COPIA = { socio: 30, direttivo: 7 } as const;

export const copiaScaduta = (salvato: string, ruolo: 'socio' | 'direttivo', ora = Date.now()): boolean =>
  !(ora - Date.parse(salvato) <= GIORNI_COPIA[ruolo] * 864e5);

/** I testi in preparazione valgono 30 giorni. */
const DURATA_TESTO_MS = 30 * 864e5;

/** Testo salvato con chi l'ha scritto e quando. */
export type ConProprietario<T> = T & { utente: number; quando: number };

/** Il testo salvato, solo se è di `utente` e non è scaduto. */
export function testoValido<T extends object>(v: unknown, utente: number, ora = Date.now()): ConProprietario<T> | null {
  if (!v || typeof v !== 'object') return null;
  const t = v as Partial<ConProprietario<T>>;
  if (t.utente !== utente || typeof t.quando !== 'number' || ora - t.quando > DURATA_TESTO_MS) return null;
  return v as ConProprietario<T>;
}
