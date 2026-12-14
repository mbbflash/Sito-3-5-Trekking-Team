# Design

## Contesto

Il codice usa già l'indirizzo della richiesta per tutto ciò che è assoluto: link delle email (`origineLink` in
`src/worker/inviti.ts`), indirizzo di ritorno del login Google (`indirizzoRitorno` in `src/worker/lib/google.ts`),
feed `/calendario.ics`, controllo dell'origine (CSRF). Il quiz riconosce il suo dominio dal prefisso `quiz.` e il
pulsante del sito porta a `https://quiz.trequintitrekking.it` su ogni host che finisce con `trequintitrekking.it`.
Quindi nessuna di queste parti va cambiata: cambia solo da dove arrivano le richieste.

## Decisioni

1. **Custom domain per radice e www, rimando nel Worker.** Cloudflare non crea un custom domain su un host che ha già
   un record DNS (la radice ha un A verso Aruba, www un CNAME verso Google): i due record si cancellano a mano subito
   prima della pubblicazione, e il workflow li ricrea come custom domain. Il rimando di www si fa nel Worker invece che
   con una Redirect Rule: resta nel codice, con i test, e non serve un record segnaposto.
2. **Rimando con durata limitata.** 301 per GET e HEAD (motori di ricerca e link condivisi), 308 per gli altri metodi
   (un modulo inviato dalla beta non diventa un GET). `cache-control: max-age=86400`: i browser non tengono il rimando
   per sempre, utile se servisse tornare indietro.
3. **Destinazione fissa.** Il rimando va sempre a `https://trequintitrekking.it` + percorso + query: niente host presi
   dall'intestazione della richiesta (nessun open redirect). Gli host alias sono un elenco chiuso (`www.` e `beta.`).
4. **Service worker della beta.** Il service worker della beta guarda prima la rete per le pagine, quindi i visitatori
   seguono il rimando; ma l'aggiornamento di `/sw.js` non può seguire un rimando e resterebbe la copia vecchia per
   l'uso senza rete. Su `beta.` `/sw.js` restituisce uno script che con `skipWaiting` si attiva subito, svuota le
   cache, si cancella e porta le schede aperte sul dominio principale. Su `www.` non c'è mai stato un service worker
   del sito, ma la stessa risposta è innocua.
5. **Vecchi indirizzi di Google Sites.** Rimandi 301 fissi in una tabella (`/home-page` → `/`, `/prossima-escursione`
   → `/uscite`, `/archivio-escursioni` e sottopagine → `/uscite?vista=archivio`, `/cena-fine-anno` → `/uscite`, sottopagine di `/associazione` → `/associazione`), su tutti gli host tranne il quiz. I quattro indirizzi diventano riservati per le pagine nuove dell'editor, così una
   pagina creata dal direttivo non resta nascosta dietro un rimando.
6. **robots.txt statico** in `public/`: `Disallow` per `/area`, `/api/` e `/primo-accesso`. Con l'avviso "Vetta in
   costruzione" acceso il Worker continua a mandare `x-robots-tag: noindex` come oggi.

## Ordine del passaggio (disservizio minimo)

1. Prima, senza effetti sul sito attuale: CNAME `old` → `ghs.googlehosted.com` (solo DNS) e `old.trequintitrekking.it`
   aggiunto ai domini personalizzati del Google Sites (fino a cinque per sito); URI
   `https://trequintitrekking.it/api/auth/google/callback` aggiunto al client OAuth.
2. Merge di questa change (non pubblica nulla).
3. Il passaggio: avviso spento o lasciato acceso dal foglio soci, cancellazione dei CNAME `*` e `ftp` (avanzi di Aruba
   verso www), del CNAME di www e del record A della radice, subito dopo **Pubblica in produzione**. Il buco dura quanto il workflow (meno di un minuto per la
   pubblicazione) più la cache DNS (TTL 300 s, durante la quale alcuni vedono ancora il vecchio sito).
4. Dopo: `www.trequintitrekking.it` tolto dai domini del Google Sites, prove.

Ritorno indietro: rollback della versione del Worker dalla dashboard (i domini restano), oppure togliere i custom
domain e ricreare i due record DNS cancellati (valori in LEGGIMI.md).

## Piano gratuito

Custom domain e certificati sono gratuiti; i rimandi aggiungono poche richieste al giorno, lontane dal limite di
100.000.
