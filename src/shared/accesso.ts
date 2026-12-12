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
