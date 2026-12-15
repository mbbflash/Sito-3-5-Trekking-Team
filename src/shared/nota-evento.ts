// Nota nella pagina dell'evento sul prossimo badge di presenze (change livelli-badge-sfide). Sta fuori da gioco.ts
// così la pagina pubblica dell'evento non porta nel primo caricamento il catalogo di livelli e badge
// (change primo-caricamento-170).
import type { UscitaStorico } from './traguardi';

/** Uscite fatte che servono per il prossimo badge di presenze, per la nota nella pagina dell'evento. */
export function notaEvento(iscrizioni: UscitaStorico[]): string | null {
  const n = iscrizioni.filter((x) => x.fatta === 1).length + 1;
  if (n === 1) return 'Con questa prendi il badge “Primo passo”.';
  if ([10, 25, 50, 100].includes(n)) return `Con questa arrivi a ${n} uscite e prendi un badge.`;
  return null;
}
