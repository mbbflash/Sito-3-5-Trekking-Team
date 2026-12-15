// Regola unica di "uscita fatta", usata dal direttivo (elenco iscritti, curriculum) e dal socio in "Le mie uscite"
// (spec gestione-direttivo "Uscite fatte di ogni iscritto", spec iscrizioni-uscite "Uscite fatte del socio").

/**
 * Condizione SQL di un'uscita fatta per l'iscrizione (alias `i`) dell'evento (alias `e`): passata, non rimandata né annullata,
 * senza coda né disdetta e senza essere stato segnato assente nel registro presenze (change registro-presenze).
 */
export const uscitaFatta = (i = 'i', e = 'e'): string =>
  `${e}.data < date('now') AND ${e}.stato = '' AND ${i}.in_attesa = 0 AND ${i}.disdetto IS NULL AND ${i}.assente = 0`;
