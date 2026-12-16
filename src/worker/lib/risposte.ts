/** Risposta JSON con le intestazioni del Worker storico (niente cache salvo diversa indicazione). */
export const json = (dati: unknown, status = 200, extra: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(dati), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

export const errore = (msg: string, status = 400): Response => json({ errore: msg }, status);

/**
 * Testo di un errore da mostrare al direttivo: i messaggi scritti dal sito sì, quelli tecnici di database, rete o
 * librerie no (finiscono solo nel log). Revisione del 16 dicembre.
 */
export function testoErrore(e: unknown, generico: string): string {
  console.error(e);
  if (!(e instanceof Error) || e.constructor.name === 'TypeError') return generico;
  return /D1_|SQLITE|fetch failed|Unexpected token|JSON/i.test(e.message) ? generico : e.message;
}

/** Risposte pubbliche che il service worker può conservare per l'uso offline (mai dati personali). */
export const OFFLINE = { 'x-offline': 'si' } as const;
