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

/** Gruppo di possibili doppioni: cosa hanno in comune le righe e quali sono. */
export interface GruppoDoppioni<T> {
  motivo: 'nome' | 'telefono';
  /** Il telefono come scritto nella prima riga del gruppo, solo per motivo 'telefono'. */
  telefono?: string;
  righe: T[];
}

/** Chiave di una coppia di persone, uguale in qualunque ordine: "idPiccolo-idGrande". */
export const chiaveCoppia = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`);

/** true se ogni coppia di righe del gruppo è tra quelle scartate (change doppioni-scartati). */
const tuttoScartato = (righe: PersonaElenco[], scartati: ReadonlySet<string>): boolean =>
  righe.every((x, i) => righe.slice(i + 1).every((y) => scartati.has(chiaveCoppia(x.id, y.id))));

/**
 * Gruppi di almeno due righe con lo stesso nome e cognome (senza badare a maiuscole e accenti) oppure con lo stesso
 * telefono. Una riga sta in un solo gruppo mostrato; i gruppi seguono l'ordine dell'elenco. Un gruppo in cui ogni
 * coppia è in `scartati` (chiavi di `chiaveCoppia`) non compare, e le sue righe possono stare in un altro gruppo.
 */
export function possibiliDoppioni<T extends PersonaElenco>(
  lista: T[],
  scartati: ReadonlySet<string> = new Set(),
): GruppoDoppioni<T>[] {
  const gruppi = new Map<string, GruppoDoppioni<T>>();
  const aggiungi = (k: string, x: T, motivo: GruppoDoppioni<T>['motivo']) => {
    const g = gruppi.get(k);
    if (g) g.righe.push(x);
    else gruppi.set(k, { motivo, ...(motivo === 'telefono' ? { telefono: x.telefono ?? '' } : {}), righe: [x] });
  };
  for (const x of lista) {
    aggiungi('n:' + pulisci(`${x.nome} ${x.cognome}`), x, 'nome');
    const t = cifreTelefono(x.telefono);
    if (t) aggiungi('t:' + t, x, 'telefono');
  }
  const preso = new Set<number>();
  const out: GruppoDoppioni<T>[] = [];
  for (const g of gruppi.values()) {
    const righe = g.righe.filter((x) => !preso.has(x.id));
    if (righe.length < 2 || tuttoScartato(righe, scartati)) continue;
    for (const x of righe) preso.add(x.id);
    out.push({ ...g, righe });
  }
  return out;
}
