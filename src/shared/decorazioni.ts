// Nomi dei disegni delle decorazioni di stagione (change tema-stagionale), a parte dal calendario: il frontend li usa
// nel primo caricamento senza portarsi dietro l'elenco delle ricorrenze.

/** Disegni disponibili; compleanno e ricorrenza a scelta usano il festone. */
export const DECORAZIONI = [
  'natale',
  'capodanno',
  'inverno',
  'carnevale',
  'pasqua',
  'primavera',
  'estate',
  'sanlorenzo',
  'autunno',
  'montagna',
  'festone',
] as const;
export type Decorazione = (typeof DECORAZIONI)[number];

export const eDecorazione = (k: unknown): k is Decorazione => DECORAZIONI.includes(k as Decorazione);
