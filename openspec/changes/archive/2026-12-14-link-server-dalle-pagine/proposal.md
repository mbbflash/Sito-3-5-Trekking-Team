## Why

In produzione (versione del 14 dicembre 2026) il pulsante "Compila con Google" del modulo "Diventa socio" in
`/associazione#adesione` non porta a Google: l'indirizzo diventa `/api/auth/google?scopo=adesione` e compare
"Pagina non trovata". Il motivo è nelle pagine del sito (`VistaPagina` in `src/app/componenti/BlocchiSito.tsx`): per
non ricaricare il sito, ogni clic su un link che inizia con `/` viene aperto dal router di React. Il modulo di adesione
sta dentro la pagina, quindi anche il suo link verso l'API finisce al router, che non conosce quell'indirizzo. "Continua
con Google" della pagina di login funziona perché non è dentro una pagina del sito.

Lo stesso succederebbe a qualunque link scritto in una pagina verso un'API, una foto, un file (`/calendario.ics`) o il
quiz. Il comportamento atteso è già nella spec `adesione-soci` ("Continua con Google" precompila il modulo dopo la
conferma su Google): questa change lo ripristina e lo rende esplicito.

Explore: segnalazione di Matteo del 14 dicembre 2026 con le due schermate; causa trovata leggendo il codice del clic
nelle pagine, del service worker e del Worker (che per `/api/` sconosciute risponde 404 JSON, non con la pagina React).

## What Changes

- Nelle pagine del sito i link verso `/api/`, `/foto/`, `/quiz` e i file con estensione fanno una navigazione completa
  verso il server; gli altri link interni restano dentro l'app come oggi.
- Il service worker lascia andare in rete, senza passare dalla copia offline, le navigazioni verso `/api/` (avvio
  dell'accesso con Google e link simili), così i rimandi del server arrivano al browser invariati.
- Test end-to-end: clic su "Compila con Google" nel modulo di adesione che arriva all'indirizzo del server.

Resta fuori: nessun cambiamento all'accesso con Google lato server (rotte, cookie, stato OAuth), al modulo di adesione
o alla grafica.

## Capabilities

### New Capabilities

### Modified Capabilities
- `sito-pubblico`: i link delle pagine verso API, foto, file e quiz caricano l'indirizzo dal server.
- `pwa`: le navigazioni verso `/api/` vanno in rete senza la copia offline.

## Impact

- Frontend: `src/app/componenti/BlocchiSito.tsx`, `src/app/pwa/sw.ts`; test in `tests/e2e/google.spec.ts`.
- Nessun cambiamento a Worker, database, login lato server, permessi, workflow o configurazione; nessuna dipendenza.
- Dati personali e sicurezza: nessun dato nuovo. L'accesso con Google torna a seguire il percorso del server (stato,
  nonce e PKCE nel cookie firmato) come previsto dalla change accesso-google.
- Piano gratuito Cloudflare: invariato.
