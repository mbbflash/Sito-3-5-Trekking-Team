/**
 * Risposta pubblica, uguale per tutti e cara da preparare, tenuta nella cache di Cloudflare per il tempo del suo
 * `cache-control` (change rifiniture-backend). Mai per risposte che dipendono da chi chiede. La chiave è il solo
 * percorso: i parametri dell'indirizzo non fanno rifare il lavoro.
 */
export async function dallaCache(
  richiesta: Request,
  attendi: (p: Promise<unknown>) => void,
  prepara: () => Promise<Response>,
): Promise<Response> {
  const u = new URL(richiesta.url);
  const chiave = new Request(u.origin + u.pathname);
  const pronta = await caches.default.match(chiave);
  if (pronta) return pronta;
  const r = await prepara();
  // la cache è un aiuto: se non la si può scrivere la risposta parte lo stesso
  if (r.ok) attendi(caches.default.put(chiave, r.clone()).catch(() => undefined));
  return r;
}
