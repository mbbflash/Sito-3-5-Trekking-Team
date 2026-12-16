// Metodo di accesso di un socio come lo vede il direttivo (change accessi-soci-direttivo).
// Calcolato dai dati che il sito già tiene: password attiva, password temporanea da cambiare, Google collegato.

export const METODI_ACCESSO = [
  'Solo password',
  'Solo Google',
  'Google + password',
  'Google, password temporanea',
  'Mai entrato',
  'Nessun accesso',
] as const;

export type MetodoAccesso = (typeof METODI_ACCESSO)[number];

export interface DatiAccesso {
  ha_password?: number | null;
  cambio_password: number;
  google?: number | boolean | null;
}

export function metodoAccesso(s: DatiAccesso): MetodoAccesso {
  // ha_password assente (dati vecchi) vale come password attiva, come nel resto del pannello
  const password = s.ha_password !== 0;
  const temporanea = password && !!s.cambio_password;
  if (s.google) {
    if (!password) return 'Solo Google';
    return temporanea ? 'Google, password temporanea' : 'Google + password';
  }
  if (!password) return 'Nessun accesso';
  return temporanea ? 'Mai entrato' : 'Solo password';
}

/** Data dell'ultimo accesso (UTC da SQLite, "AAAA-MM-GG HH:MM:SS") in ora italiana gg/mm/aaaa, o null. */
export function dataAccesso(utc: string | null | undefined): string | null {
  if (!utc) return null;
  const d = new Date(utc.replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', year: 'numeric' });
}

/** Soci a cui il direttivo può mandare l'email di primo accesso (change email-primo-accesso). */
export const puoRicevereInvito = (s: DatiAccesso & { attivo: number }): boolean =>
  !!s.attivo && (metodoAccesso(s) === 'Mai entrato' || metodoAccesso(s) === 'Nessun accesso');

/** Stato dell'ultimo invito di primo accesso, in parole, oppure null se non c'è nulla da dire. */
export function etichettaInvito(stato: string | null | undefined, data: string | null | undefined): string | null {
  const quando = dataAccesso(data);
  const il = quando ? ` il ${quando}` : '';
  switch (stato) {
    case 'in_coda':
      return 'Email in coda';
    case 'inviato':
      return `Email inviata${il}`;
    case 'scaduto':
      return `Link scaduto (inviato${il})`;
    case 'usato':
      return `Link usato${il}`;
    case 'errore':
      return 'Email non partita';
    default:
      return null;
  }
}

/** Lunghezza minima della password: più lunga per chi è nel direttivo, che vede i dati di tutti i soci (change sessioni-protette). */
export const PASSWORD_MINIMA = { socio: 10, direttivo: 14 } as const;
/** Lunghezza massima di una password: oltre si rifiuta prima di calcolare l'hash (change accessi-robusti). */
export const PASSWORD_MASSIMA = 200;

export const passwordMinima = (ruolo: string | null | undefined): number =>
  ruolo === 'direttivo' ? PASSWORD_MINIMA.direttivo : PASSWORD_MINIMA.socio;
