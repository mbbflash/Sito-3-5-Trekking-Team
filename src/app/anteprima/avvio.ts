// Avvio dell'anteprima nel browser (change migrazione-stack, task 3.2; spec anteprima): sostituisce fetch per le
// chiamate a /api/* con il server finto di server.ts. Separato da server.ts perché quello lo usano anche i test, che
// girano senza browser (change manutenzione-codice).

import { EMAIL_DEMO, PASSWORD_DEMO, rispondi, type Corpo } from './server';
import { htmlFidato } from '../fidato';

/** Sostituisce fetch per le chiamate a /api/* e mostra l'avviso permanente dei dati di esempio. */
export function avviaAnteprima() {
  const originale = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = new URL(input instanceof Request ? input.url : String(input), location.href);
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return originale(input, init);
    const m = (init.method ?? 'GET').toUpperCase();
    let b: Corpo = {};
    if (typeof init.body === 'string')
      try {
        b = JSON.parse(init.body) as Corpo;
      } catch {
        // corpo non JSON
      }
    await new Promise((r) => setTimeout(r, 120));
    // ?passate=1 del pannello (change uscite-guidate): tutte le uscite, come eventi-tutti
    const percorso =
      url.pathname === '/api/admin/eventi' && m === 'GET' && url.searchParams.get('passate')
        ? '/api/admin/eventi-tutti'
        : url.pathname;
    // il link per cancellare l'iscrizione dell'ospite porta il suo valore nella query (change email-conferme-iscrizioni)
    if (url.pathname === '/api/ospite/iscrizione') b = { t: url.searchParams.get('t') ?? '' };
    // connettore per assistenti AI (change connettore-mcp-direttivo): handle e collegamento da scollegare nella query
    if (/^\/api\/(collega|collegamenti|admin\/connettore\/collegamenti)$/.test(url.pathname))
      b = { ...b, ...Object.fromEntries(url.searchParams) };
    // anno scelto nell'elenco delle ricevute (change ricevute-direttivo)
    if (url.pathname === '/api/admin/ricevute' && m === 'GET') b = { anno: url.searchParams.get('anno') ?? '' };
    if (url.pathname === '/api/mie/anno-gruppo') b = { anno: url.searchParams.get('anno') ?? '' };
    return rispondi(percorso, m, b, init.body);
  };
  const avviso = document.createElement('div');
  avviso.className = 'avviso-anteprima';
  avviso.setAttribute('role', 'note');
  avviso.innerHTML = htmlFidato(
    `Anteprima con dati di esempio: nulla viene salvato. Area soci: <b>${EMAIL_DEMO}</b> / <b>${PASSWORD_DEMO}</b> (account del direttivo)`,
  ) as string;
  document.body.append(avviso);
}
