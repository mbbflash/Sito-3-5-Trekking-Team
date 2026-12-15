// Codice del link "Porta un amico" (change area-soci-nuove-funzioni, spec porta-un-amico). Chi apre il sito da
// /eventi?amico=CODICE se lo porta dietro per 90 giorni, e i moduli ospite e adesione lo mandano al server.
// Solo il codice: nessun dato di chi invita o di chi è invitato resta sul dispositivo.

import { GIORNI_AMICO, PARAMETRO_AMICO, codiceAmico } from '../shared/amici';

const CHIAVE = 'tq-amico';

/** Da chiamare all'avvio: salva il codice dell'indirizzo, se c'è. */
export function ricordaAmico(cerca = location.search): void {
  try {
    const c = codiceAmico(new URLSearchParams(cerca).get(PARAMETRO_AMICO));
    if (c) localStorage.setItem(CHIAVE, JSON.stringify({ c, fino: Date.now() + GIORNI_AMICO * 864e5 }));
  } catch {
    // archivio del browser non disponibile: il legame si recupera dall'email, se l'amico si è già iscritto
  }
}

/** Codice salvato e non scaduto, oppure '' (valore pronto per il campo `amico` dei moduli). */
export function amicoSalvato(): string {
  try {
    const v = JSON.parse(localStorage.getItem(CHIAVE) ?? 'null') as { c?: unknown; fino?: unknown } | null;
    if (!v || typeof v.fino !== 'number' || v.fino < Date.now()) {
      localStorage.removeItem(CHIAVE);
      return '';
    }
    return codiceAmico(v.c) ?? '';
  } catch {
    return '';
  }
}
