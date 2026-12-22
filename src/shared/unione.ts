// Unione di due righe della stessa persona: ruolo e stato della riga che resta (change disattivazioni-del-direttivo).
// La stessa regola vale per il Worker, per la finestra "Unisci" e per il server finto dell'anteprima.

export interface RigaDaUnire {
  ruolo: string;
  attivo: number;
  disattivato_da?: string | null;
}

/** Perché una persona non può entrare, in parole semplici; vuoto se è attiva. */
export const motivoDisattivato = (x: Pick<RigaDaUnire, 'attivo' | 'disattivato_da'>): string =>
  x.attivo
    ? ''
    : x.disattivato_da === 'direttivo'
      ? 'Disattivato dal direttivo'
      : x.disattivato_da === 'foglio'
        ? 'Non è più nel Libro Soci'
        : 'Disattivato';

/** Il ruolo Direttivo passa solo da una riga attiva: unire due righe non ridà un permesso tolto disattivando. */
export function esitoUnione(p: RigaDaUnire, a: RigaDaUnire) {
  const attivo = p.attivo || a.attivo ? 1 : 0;
  const direttivo = [p, a].some((x) => x.ruolo === 'direttivo' && !!x.attivo);
  const daDirettivo = [p, a].some((x) => x.disattivato_da === 'direttivo');
  return {
    ruolo: direttivo ? ('direttivo' as const) : ('socio' as const),
    attivo,
    disattivato_da: attivo
      ? null
      : daDirettivo
        ? ('direttivo' as const)
        : (p.disattivato_da ?? a.disattivato_da ?? null),
  };
}
