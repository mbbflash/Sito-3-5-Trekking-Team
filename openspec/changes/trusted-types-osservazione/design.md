## Context

Guide web moderne lette per intero: `security/trusted-types.md`, `security/sanitize-untrusted-html.md`, la guida
generale `security` e `js`. La CSP del Worker (`src/worker/index.ts`) non ammette script in linea né `eval`. I punti che
scrivono HTML usano testi passati da `esc()`, `formatta()`, `formattaRiga()`, `linkifica()` o HTML scritto nel codice
(icone, informativa).

## Decisions

1. **Solo `Report-Only`**, come chiede la guida per il primo passo: nessun rischio di rompere il sito, nemmeno per
   script di altri (statistiche Cloudflare, Turnstile). Niente direttiva `trusted-types` con l'elenco dei nomi per ora:
   si aggiunge al passaggio al blocco vero, quando si saprà se gli script di Cloudflare creano politiche loro.
2. **Violazioni dal browser, non da un indirizzo di report.** L'evento `securitypolicyviolation` scatta anche senza
   `report-uri` (provato in Chromium). Si riusa `/api/errori`, che ha già il limite per IP, il tetto giornaliero e la
   pulizia del testo: nessuna rotta nuova, nessun corpo da validare, nessun problema col controllo CSRF.
3. **Politica che non ripulisce di nuovo.** I testi arrivano già sicuri; la politica `tq` serve a rendere ogni punto
   esplicito e contabile. Per HTML di altri la strada è `setHTML` (guida `sanitize-untrusted-html`), oggi non serve.
   `createScriptURL` invece controlla davvero l'origine: solo il sito e `challenges.cloudflare.com`.
4. **Stessa stringa, stesso oggetto.** React riscrive `innerHTML` quando cambia l'oggetto `__html`: `htmlFidato`
   ricorda gli ultimi 2000 risultati, così un nuovo disegno non riscrive il contenuto (nell'editor sposterebbe il
   cursore).
5. **Zod `jitless`.** Zod 4 prova `new Function("")` per decidere se compilare gli schemi; la CSP lo blocca già, ma
   Trusted Types lo segnala come scrittura di script. Con `z.config({ jitless: true })` non ci prova; nel Worker Zod lo
   salta comunque (riconosce Cloudflare), quindi la validazione resta la stessa.
6. **Senza Trusted Types** (Safari prima della 26, Firefox prima della 148) le funzioni restituiscono la stringa: nessun
   polyfill.

## Risks / Trade-offs

- Gli script di Cloudflare possono generare segnalazioni non nostre: finiscono nel registro con il loro dominio come
  file, ed è proprio quello che serve sapere prima del blocco vero.
- Il segnalibro AICS gira sul sito di AICS e il quiz ha una sua CSP: restano fuori.
