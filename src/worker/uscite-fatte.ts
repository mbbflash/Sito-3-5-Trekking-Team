import { DATA_ISO, oggiRoma } from '../shared/testo';

// Regola unica di "uscita fatta", usata dal direttivo (elenco iscritti, curriculum) e dal socio in "Le mie uscite"
// (spec gestione-direttivo "Uscite fatte di ogni iscritto", spec iscrizioni-uscite "Uscite fatte del socio").

/**
 * Condizione SQL di un'uscita fatta per l'iscrizione (alias `i`) dell'evento (alias `e`): passata, non rimandata né annullata,
 * senza coda né disdetta e senza essere stato segnato assente nel registro presenze (change registro-presenze).
 */
export const uscitaFatta = (i = 'i', e = 'e', oggi = oggiRoma()): string => {
  // il giorno di Roma, non quello UTC di date('now'): tra mezzanotte e le 2 l'uscita di ieri è già fatta
  // (change date-e-orari). È una data calcolata qui e controllata, mai un valore che arriva da fuori.
  if (!DATA_ISO.test(oggi)) throw new Error('Data non valida');
  return `${e}.data < '${oggi}' AND ${e}.stato = '' AND ${i}.in_attesa = 0 AND ${i}.disdetto IS NULL AND ${i}.assente = 0`;
};

/** Iscrizioni ferme dopo "Partiamo" (change iscrizioni-e-presenze-ferme): non dice la presenza, che il socio non vede. */
export const PRESENZE_CHIUSE =
  'Le presenze di oggi sono già chiuse: per cambiare la tua iscrizione scrivi al direttivo.';

/**
 * Condizione SQL di un'iscrizione che non si può più togliere: il gruppo è partito, oppure è il giorno dell'uscita e il
 * direttivo ha già segnato l'assenza. `partiti` vale solo per il giorno in cui è stato scritto: un'uscita spostata riapre.
 */
export const iscrizioneFerma = (i = 'i', e = 'e', oggi = oggiRoma()): string => {
  if (!DATA_ISO.test(oggi)) throw new Error('Data non valida');
  return `(${e}.partiti = ${e}.data OR (${e}.data = '${oggi}' AND ${i}.assente = 1))`;
};
