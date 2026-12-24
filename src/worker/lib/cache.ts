/** Quanto restano in cache le risposte di `dallaCache`, a Cloudflare e nei browser. */
export const CINQUE_MINUTI = 'public, max-age=300';

/**
 * Risposta pubblica, uguale per tutti e cara da preparare, tenuta 5 minuti nella cache di Cloudflare (change
 * rifiniture-backend). Mai per risposte che dipendono da chi chiede. La chiave è il solo percorso: i parametri
 * dell'indirizzo non fanno rifare il lavoro.
 */
export async function dallaCache(
  richiesta: Request,
  attendi: (p: Promise<unknown>) => void,
  prepara: () => Promise<Response>,
): Promise<Response> {
  const u = new URL(richiesta.url);
  const chiave = new Request(u.origin + u.pathname);
  const pronta = await caches.default.match(chiave);
  if (pronta) {
    // all'uscita dalla cache Cloudflare alza la durata per i browser a quella impostata sul dominio (4 ore): si
    // rimette la nostra
    const r = new Response(pronta.body, pronta);
    r.headers.set('cache-control', CINQUE_MINUTI);
    return r;
  }
  const r = await prepara();
  r.headers.set('cache-control', CINQUE_MINUTI);
  // la cache è un aiuto: se non la si può scrivere la risposta parte lo stesso
  if (r.ok) attendi(caches.default.put(chiave, r.clone()).catch(() => undefined));
  return r;
}
