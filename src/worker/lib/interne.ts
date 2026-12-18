// Richieste interne del connettore per assistenti AI (change connettore-mcp-direttivo, design punto 1).
// Uno strumento del connettore chiama la stessa rotta del pannello dentro il Worker, con la persona collegata.
// La persona arriva con questa mappa, non con un'intestazione: dall'esterno nessuno può mettere una richiesta qui
// dentro, quindi non c'è niente da falsificare. Se un middleware ricrea la richiesta, la persona si perde e la rotta
// risponde "Accesso richiesto": l'errore va dalla parte sicura.

const interne = new WeakMap<Request, number>();

/** Segna una richiesta creata dal connettore come fatta dall'utente `utenteId`. */
export function segnaInterna(req: Request, utenteId: number): Request {
  interne.set(req, utenteId);
  return req;
}

/** Utente per cui il connettore ha creato questa richiesta, oppure undefined per le richieste dall'esterno. */
export const utenteInterno = (req: Request): number | undefined => interne.get(req);
