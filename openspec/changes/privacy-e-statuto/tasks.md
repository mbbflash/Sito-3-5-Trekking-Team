## 1. Contenuti

- [ ] 1.1 Scrivere la bozza dell'informativa e farla approvare dal direttivo
- [ ] 1.2 Inserire nell'informativa i dati anagrafici del modulo di adesione, la ricevuta e il foglio Google con l'account di servizio
- [ ] 1.3 Verificare che statuto e regolamento escursioni su Google Docs siano aperti a chiunque abbia il link

## 2. Pagine e link

- [ ] 2.1 Pagine `#privacy` e `#statuto` in `src/pagina.html`, con data di aggiornamento dell'informativa
- [ ] 2.2 Link "Privacy" e "Statuto" nel piè di pagina
- [ ] 2.3 Link nelle caselle del consenso dei moduli di adesione e iscrizione ospite, che si aprono senza perdere i dati del modulo
- [ ] 2.4 Stesse modifiche in `anteprima/index.html`

## 3. Caratteri locali

- [ ] 3.1 Scaricare i woff2 latini di Barlow e Barlow Semi Condensed in `public/fonts/` con la licenza OFL
- [ ] 3.2 Sostituire il link a Google Fonts con `@font-face` locali
- [ ] 3.3 Aggiornare la CSP in `src/worker/` e la cache dei caratteri in `public/sw.js`
- [ ] 3.4 Test e2e: la home non fa richieste a domini Google

## 4. Pulizia pianificata

- [ ] 4.1 `triggers.crons` in `wrangler.jsonc` e gestore `scheduled` in `src/worker/` con le cancellazioni di ospiti e richieste rifiutate e lo svuotamento delle richieste approvate, ricevute in R2 comprese
- [ ] 4.2 Test in `tests/api/` con dati a 11 e 13 mesi: ospiti e soci, richieste rifiutate, approvate con foglio `ok` e con foglio in errore

## 5. Rilascio

- [ ] 5.0 Verificare che gli `ALTER TABLE` di `modulo-iscrizione-integrato` siano stati eseguiti su anteprima e produzione (export prima)

- [ ] 5.1 Cambiare `VERSIONE` in `public/sw.js`
- [ ] 5.2 Aggiornare `README.md`, `docs/api.md`, `docs/database.md` e `LEGGIMI.md` (export prima del primo cron)
