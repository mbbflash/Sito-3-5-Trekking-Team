export const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
export const MESI_L = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
];
const GIORNI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];

export const giorno = (s: string): Date => new Date(s + 'T12:00');
/** "sab 12 dic 2026" */
export const dataIt = (s: string): string => {
  const d = giorno(s);
  return `${GIORNI[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()]} ${d.getFullYear()}`;
};
export const oggiRoma = (): string => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
/** Iscrizioni chiuse: scadenza passata, oppure uscita rimandata o annullata (change strumenti-direttivo). */
export const chiuso = (e: { scadenza: string | null; stato?: string }): boolean =>
  !!e.stato || (!!e.scadenza && e.scadenza < oggiRoma());

/** Giorno di Roma (AAAA-MM-GG) di una data e ora UTC salvata da SQLite: un avviso delle 00:30 è di quel giorno, non
 * del precedente come con slice(0, 10). Una data senza ora resta com'è. */
export const giornoRoma = (utc: string): string =>
  utc.length <= 10
    ? utc
    : new Date(utc.replace(' ', 'T') + (/[zZ]|[+-]\d\d:?\d\d$/.test(utc) ? '' : 'Z')).toLocaleDateString('sv-SE', {
        timeZone: 'Europe/Rome',
      });

/** Data e ora UTC salvata da SQLite ("2026-12-10 18:00:00") mostrata in ora di Roma: "gio 10 dic, ore 19:00". */
export const quandoRoma = (utc: string): string => {
  const d = new Date(utc.replace(' ', 'T') + 'Z');
  const f = (o: Intl.DateTimeFormatOptions) => d.toLocaleString('it-IT', { timeZone: 'Europe/Rome', ...o });
  return `${f({ weekday: 'short' })} ${f({ day: 'numeric' })} ${f({ month: 'short' })}, ore ${f({ hour: '2-digit', minute: '2-digit' })}`;
};
