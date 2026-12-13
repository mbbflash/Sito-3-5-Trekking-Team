// Possibili doppioni nell'elenco soci (change persone-email-ruoli, spec gestione-direttivo): righe che potrebbero
// essere la stessa persona. Calcolo nel browser sull'elenco già caricato, nessuna query in più.

export interface PersonaElenco {
  id: number;
  nome: string;
  cognome: string;
  telefono: string | null;
}

/** Minuscole, senza accenti e senza spazi doppi. */
const pulisci = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Solo le cifre del telefono, senza prefisso +39 / 0039; '' se ne restano meno di 6. */
export const cifreTelefono = (t: string | null): string => {
  const c = (t ?? '').replace(/\D/g, '').replace(/^(0039|39)(?=\d{9,10}$)/, '');
  return c.length >= 6 ? c : '';
};

/**
 * Gruppi di almeno due righe con lo stesso nome e cognome (senza badare a maiuscole e accenti) oppure con lo stesso
 * telefono. Una riga sta in un solo gruppo; i gruppi seguono l'ordine dell'elenco.
 */
export function possibiliDoppioni<T extends PersonaElenco>(lista: T[]): T[][] {
  const chiavi = (x: T): string[] => {
    const k = ['n:' + pulisci(`${x.nome} ${x.cognome}`)];
    const t = cifreTelefono(x.telefono);
    if (t) k.push('t:' + t);
    return k;
  };
  const conta = new Map<string, number>();
  for (const x of lista) for (const k of chiavi(x)) conta.set(k, (conta.get(k) ?? 0) + 1);
  const gruppi = new Map<string, T[]>();
  const preso = new Set<number>();
  for (const x of lista) {
    const k = chiavi(x).find((c) => (conta.get(c) ?? 0) > 1);
    if (!k || preso.has(x.id)) continue;
    preso.add(x.id);
    gruppi.set(k, [...(gruppi.get(k) ?? []), x]);
  }
  return [...gruppi.values()].filter((g) => g.length > 1);
}
