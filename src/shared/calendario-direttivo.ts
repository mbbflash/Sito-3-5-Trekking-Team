import { controllaIndirizzi, emailValida, testo } from './testo';

// Google Calendar del direttivo (change calendario-direttivo), in comune tra Worker, pannello e anteprima. ID e indirizzi
// stanno solo nel database: la repo è pubblica.

export const MAX_INVITATI = 20;

export interface CalendarioDirettivo {
  /** ID del Google Calendar, vuoto = funzione non configurata */
  calendario: string;
  invitati: string[];
}
/** Risposta di GET e PUT /api/admin/calendario-direttivo. */
export interface StatoCalendarioDirettivo extends CalendarioDirettivo {
  /** l'account di Google del sito c'è (lo stesso delle email) */
  configurato: boolean;
  /** uscite pubblicate da oggi in poi, annullate escluse */
  uscite: number;
  /** quante di queste sono in calendario */
  in_calendario: number;
  /** ultimo errore di Google su un'uscita ancora da allineare */
  errore: string | null;
}

export function controllaCalendarioDirettivo(v: {
  calendario?: unknown;
  invitati?: unknown;
}): { dati: CalendarioDirettivo } | { errore: string } {
  if (!Array.isArray(v.invitati)) return { errore: 'Dati non validi.' };
  const calendario = testo(v.calendario, 200);
  if (calendario && !emailValida(calendario))
    return {
      errore:
        "L'ID del calendario non è valido. Somiglia a un indirizzo email, con @group.calendar.google.com alla fine.",
    };
  const r = controllaIndirizzi(v.invitati, MAX_INVITATI);
  if ('errore' in r) return r;
  return { dati: { calendario, invitati: r.indirizzi } };
}
