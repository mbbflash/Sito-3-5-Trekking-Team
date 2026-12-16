// Punti di una risposta (spec quiz-serata, "Partita in diretta calcolata dal server").

/**
 * Margine per la rete: una risposta arrivata fino a 1 secondo dopo la scadenza vale ancora. In diretta conta poco,
 * perché la domanda si chiude con l'allarme alla scadenza; in libera la soluzione si mostra solo dopo questo margine
 * (change quiz-sicuro).
 */
export const TOLLERANZA_MS = 1000;
export const PUNTI_BASE = 1000;
export const PUNTI_VELOCITA = 500;

/** Risposta ancora valida dopo `trascorsiMs` dall'apertura di una domanda da `secondi`. */
export const inTempo = (trascorsiMs: number, secondi: number): boolean =>
  trascorsiMs >= 0 && trascorsiMs <= secondi * 1000 + TOLLERANZA_MS;

/** Giusta: 1000 + 500 × tempo rimasto / tempo della domanda. Sbagliata: 0. */
export function punti(giusta: boolean, trascorsiMs: number, secondi: number): number {
  if (!giusta) return 0;
  const limite = secondi * 1000;
  const rimasto = Math.max(0, limite - Math.max(0, trascorsiMs));
  return PUNTI_BASE + Math.round((PUNTI_VELOCITA * rimasto) / limite);
}
