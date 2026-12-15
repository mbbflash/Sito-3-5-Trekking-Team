// "Porta un amico" (change area-soci-nuove-funzioni, spec porta-un-amico): forma del codice personale del link.
// Il codice non contiene dati del socio: 8 caratteri casuali senza lettere e cifre che si confondono (0/O, 1/I/L).

export const ALFABETO_AMICO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const LUNGHEZZA_AMICO = 8;
const FORMA = new RegExp(`^[${ALFABETO_AMICO}]{${LUNGHEZZA_AMICO}}$`);

/** Codice ripulito (maiuscolo, senza spazi) se ha la forma giusta, altrimenti null. */
export function codiceAmico(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const c = v.trim().toUpperCase();
  return FORMA.test(c) ? c : null;
}

/** Parametro dell'indirizzo che porta il codice: /eventi?amico=CODICE */
export const PARAMETRO_AMICO = 'amico';
/** Giorni per cui il browser dell'amico ricorda il codice. */
export const GIORNI_AMICO = 90;
