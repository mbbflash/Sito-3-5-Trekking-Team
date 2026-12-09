/** Risposta JSON con le intestazioni del Worker storico (niente cache salvo diversa indicazione). */
export const json = (dati: unknown, status = 200, extra: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(dati), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });

export const errore = (msg: string, status = 400): Response => json({ errore: msg }, status);

/** Risposte pubbliche che il service worker può conservare per l'uso offline (mai dati personali). */
export const OFFLINE = { 'x-offline': 'si' } as const;
