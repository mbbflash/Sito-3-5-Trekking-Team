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
