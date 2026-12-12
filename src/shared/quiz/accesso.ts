// Codice della serata nel link del QR (change quiz-annuale, spec quiz-serata).

/** Codice contenuto nel frammento #accesso=... del link nel QR, se c'è. */
export function codiceDalFrammento(frammento: string): string | null {
  const m = /(?:^#|&)accesso=([^&]*)/.exec(frammento);
  if (!m?.[1]) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return null;
  }
}

/** Codice come lo confronta il server: spazi ai lati tolti, minuscolo. */
export const codiceNormale = (codice: string): string => codice.trim().toLowerCase();

export const CODICE_MIN = 4;
export const CODICE_MAX = 40;
