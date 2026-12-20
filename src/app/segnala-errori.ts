// Segnalazione degli errori del browser al registro del sito (change errori-e-riepilogo).
// Si manda solo il messaggio ripulito e il percorso della pagina: niente dati dei soci, niente indirizzi completi.

import { daIgnorare, pulisciMessaggio, pulisciPagina } from '../shared/errori';

/** Al massimo 5 segnalazioni per ogni caricamento della pagina. */
const MASSIMO = 5;

export function avviaSegnalazioneErrori(): void {
  let inviate = 0;
  const visti = new Set<string>();

  const segnala = (grezzo: unknown) => {
    const messaggio = pulisciMessaggio(grezzo);
    if (!messaggio || daIgnorare(messaggio) || visti.has(messaggio) || inviate >= MASSIMO) return;
    visti.add(messaggio);
    inviate++;
    void fetch('/api/errori', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messaggio, pagina: pulisciPagina(location.pathname) }),
      keepalive: true,
    }).catch(() => undefined);
  };

  window.addEventListener('error', (e) => {
    // gli script di altri siti (estensioni, statistiche) non sono errori del sito
    if (e.filename && !e.filename.startsWith(location.origin)) return;
    segnala(e.error instanceof Error ? e.error.message : e.message);
  });
  // Trusted Types in sola osservazione (change trusted-types-osservazione): una scrittura di HTML o di un indirizzo di
  // script senza passare da fidato.ts. Si manda solo il tipo di scrittura e il file: mai il testo, che può avere dati.
  document.addEventListener('securitypolicyviolation', (e) => {
    if (!e.effectiveDirective.includes('trusted-types')) return;
    const scrittura = e.sample.split('|')[0] || e.effectiveDirective;
    let file = '';
    try {
      const u = new URL(e.sourceFile);
      file = u.origin === location.origin ? u.pathname : u.host;
    } catch {
      // senza file (scrittura da un'estensione o dalla console)
    }
    segnala(`Trusted Types: ${scrittura}${file ? ` in ${file}:${e.lineNumber}` : ''}`);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r: unknown = e.reason;
    segnala(r instanceof Error ? r.message : r);
  });
}
