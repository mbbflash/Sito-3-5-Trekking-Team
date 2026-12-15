// Tema chiaro, scuro o automatico (change strumenti-direttivo, spec sito-pubblico). La scelta resta sul dispositivo
// (localStorage); con "automatico" segue l'impostazione del dispositivo anche se cambia mentre il sito è aperto.

import { applicaAspetto } from './aspetto';

export type Tema = 'automatico' | 'chiaro' | 'scuro';
export const NOME_TEMA: Record<Tema, string> = { automatico: 'Automatico', chiaro: 'Chiaro', scuro: 'Scuro' };
const CHIAVE = 'tq-tema';
const ORDINE: Tema[] = ['automatico', 'chiaro', 'scuro'];

export function temaScelto(): Tema {
  try {
    const t = localStorage.getItem(CHIAVE);
    return t === 'chiaro' || t === 'scuro' ? t : 'automatico';
  } catch {
    return 'automatico';
  }
}

const scuroDelDispositivo = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;

/** Mette sulla radice data-tema="scuro" o "chiaro" secondo la scelta e il dispositivo. */
export function applicaTema(t: Tema = temaScelto()): void {
  const scuro = t === 'scuro' || (t === 'automatico' && scuroDelDispositivo());
  document.documentElement.dataset.tema = scuro ? 'scuro' : 'chiaro';
}

export function scegliTema(t: Tema): void {
  try {
    if (t === 'automatico') localStorage.removeItem(CHIAVE);
    else localStorage.setItem(CHIAVE, t);
  } catch {
    // senza localStorage la scelta vale fino alla chiusura della pagina
  }
  applicaTema(t);
}

export const temaSuccessivo = (t: Tema): Tema => ORDINE[(ORDINE.indexOf(t) + 1) % ORDINE.length] ?? 'automatico';

/** Applica il tema all'avvio e lo aggiorna quando il dispositivo passa da chiaro a scuro. */
export function avviaTema(): void {
  applicaTema();
  applicaAspetto();
  if (typeof matchMedia === 'function')
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applicaTema());
}
