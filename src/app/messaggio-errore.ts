/** Testo di un errore per chi usa il sito: quello scritto da noi, mai quello del browser ("Failed to fetch"). */
export const messaggioDi = (e: unknown, altrimenti = 'Errore di rete'): string =>
  e instanceof Error && e.name === 'Error' ? e.message : altrimenti;
