// Uscita in preparazione salvata sul dispositivo dal percorso "Nuova uscita" (change uscite-guidate).
// File a parte, piccolo, perché lo usa anche "Esci" senza scaricare tutto il percorso.

/** Chiave del lavoro salvato sul dispositivo: solo dati dell'uscita, nessun dato dei soci. */
export const CHIAVE_NUOVA_USCITA = 'tq-nuova-uscita';

/** Cancella dal dispositivo l'uscita in preparazione (pubblicazione, bozza salvata, uscita dall'account). */
export function dimenticaNuovaUscita(): void {
  try {
    localStorage.removeItem(CHIAVE_NUOVA_USCITA);
  } catch {
    // niente da cancellare
  }
}
