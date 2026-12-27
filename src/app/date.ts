import { giornoRomaDi, oggiRoma } from '../shared/testo';

export { oggiRoma, giornoRomaDi as giornoRoma };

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
/** Iscrizioni chiuse: scadenza passata, oppure uscita rimandata o annullata (change strumenti-direttivo). */
export const chiuso = (e: { scadenza: string | null; stato?: string }): boolean =>
  !!e.stato || (!!e.scadenza && e.scadenza < oggiRoma());

/** Data e ora UTC salvata da SQLite ("2026-12-10 18:00:00") mostrata in ora di Roma: "gio 10 dic, ore 19:00". */
export const quandoRoma = (utc: string): string => {
  const d = new Date(utc.replace(' ', 'T') + 'Z');
  const f = (o: Intl.DateTimeFormatOptions) => d.toLocaleString('it-IT', { timeZone: 'Europe/Rome', ...o });
  return `${f({ weekday: 'short' })} ${f({ day: 'numeric' })} ${f({ month: 'short' })}, ore ${f({ hour: '2-digit', minute: '2-digit' })}`;
};
