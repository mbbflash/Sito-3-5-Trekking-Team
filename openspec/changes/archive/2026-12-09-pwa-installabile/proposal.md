# Proposal

## Why

I soci usano il sito quasi solo dal telefono, spesso in montagna con poco segnale, e l'obiettivo dichiarato è che il sito diventi una PWA. Rendere installabile il sito attuale è un lavoro di pochi giorni che porta subito valore (icona sulla home, apertura a schermo intero, calendario e pagine delle uscite leggibili offline) senza aspettare la migrazione allo stack nuovo, che richiederà mesi.

## What Changes

- Aggiunta del manifest dell'applicazione (nome, icone, colori del logo, apertura a schermo intero) e dei metadati per iPhone.
- Aggiunta di un service worker che conserva la struttura del sito e i dati **pubblici** (uscite, archivio, numeri, pagine pubblicate delle uscite, immagini) per consultarli senza rete.
- Avviso visibile quando i dati mostrati vengono dalla copia offline.
- Avviso "Nuova versione disponibile" con pulsante per aggiornare quando esce un deploy nuovo.
- Pulsante "Installa l'app" nel menu dove il browser lo consente, e istruzioni per iPhone nelle FAQ.
- Il Worker marca con un'intestazione le risposte pubbliche che possono essere conservate offline.

Resta fuori da questo cambiamento:
- conservazione offline dei dati dell'area soci e del pannello direttivo;
- invio di iscrizioni, richieste o altri moduli senza rete (coda offline);
- notifiche push;
- qualsiasi cambio di stack o di grafica (vedi la change `migrazione-stack`).

Impatto su dati personali e sicurezza: nessun dato personale viene salvato sul dispositivo. Le risposte che richiedono il login, le bozze delle pagine e tutte le API del direttivo non vengono mai conservate dal service worker. Il service worker è servito dalla stessa origine del sito e non introduce nuove origini nella CSP.

## Capabilities

### New Capabilities
- `pwa`: installazione del sito come app, funzionamento offline dei contenuti pubblici, aggiornamento della versione installata e regole su cosa può essere conservato sul dispositivo.

### Modified Capabilities

Nessuna.

## Impact

- `public/manifest.webmanifest`, `public/sw.js`, nuove icone in `public/img/` (192, 512 e maskable).
- `src/pagina.html`: link al manifest, meta per iOS, registrazione del service worker, avvisi offline e aggiornamento, pulsante di installazione, nuova voce FAQ.
- `src/index.js`: intestazione `X-Offline: si` sulle risposte pubbliche conservabili.
- `anteprima/index.html`: stessi elementi di interfaccia, senza registrare il service worker (l'anteprima si apre da file locale).
- Nessuna nuova dipendenza, nessuna modifica al database, nessun impatto sul piano gratuito di Cloudflare (il service worker riduce le richieste).
