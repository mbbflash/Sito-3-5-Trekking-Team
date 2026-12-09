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
export const chiuso = (e: { scadenza: string | null }): boolean => !!e.scadenza && e.scadenza < oggiRoma();
