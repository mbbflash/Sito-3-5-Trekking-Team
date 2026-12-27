// Memoria del telefono per il quiz. Se il browser la blocca o è piena i valori valgono finché la pagina resta aperta.
const qui = new Map<string, string>();

export function leggi(chiave: string): string | null {
  try {
    return localStorage.getItem(chiave) ?? qui.get(chiave) ?? null;
  } catch {
    return qui.get(chiave) ?? null;
  }
}

/** `null` toglie il valore. */
export function scrivi(chiave: string, valore: string | null): void {
  if (valore === null) qui.delete(chiave);
  else qui.set(chiave, valore);
  try {
    if (valore === null) localStorage.removeItem(chiave);
    else localStorage.setItem(chiave, valore);
  } catch {
    // resta in `qui`
  }
}
