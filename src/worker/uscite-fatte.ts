// Regola unica di "uscita fatta", usata dal direttivo (elenco iscritti, curriculum) e dal socio in "Le mie uscite"
// (spec gestione-direttivo "Uscite fatte di ogni iscritto", spec iscrizioni-uscite "Uscite fatte del socio").

/**
 * Condizione SQL di un'uscita fatta per l'iscrizione (alias `i`) dell'evento (alias `e`): passata, non rimandata né annullata,
 * senza coda né disdetta e, dove il direttivo ha confermato qualcuno, solo con la conferma.
 */
export const uscitaFatta = (i = 'i', e = 'e'): string =>
  `${e}.data < date('now') AND ${e}.stato = '' AND ${i}.in_attesa = 0 AND ${i}.disdetto IS NULL
   AND (${i}.confermato = 1 OR NOT EXISTS (SELECT 1 FROM iscrizioni k WHERE k.evento_id = ${e}.id AND k.confermato = 1))`;
