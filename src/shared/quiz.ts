// Quiz della serata (change quiz-annuale, spec quiz-serata): parti comuni a schermata di accesso e test.

/** Password contenuta nel frammento #accesso=... del link nel QR, se c'è. */
export function passwordDalFrammento(frammento: string): string | null {
  const m = /(?:^#|&)accesso=([^&]*)/.exec(frammento);
  if (!m?.[1]) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return null;
  }
}
