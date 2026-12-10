## 1. Contenuti

- [x] 1.1 Scrivere la bozza dell'informativa e farla approvare dal direttivo — (chiuso il 10 dicembre 2026: informativa approvata dal direttivo, confermato da Matteo)
  - bozza scritta: `INFORMATIVA` in `src/app/dati.ts` e in `src/pagina.html`; manca l'approvazione del direttivo prima del deploy
- [x] 1.2 Inserire nell'informativa i dati anagrafici del modulo di adesione, la ricevuta e il foglio Google con l'account di servizio
- [x] 1.3 Verificare che statuto e regolamento escursioni su Google Docs siano aperti a chiunque abbia il link

## 2. Pagine e link

- [x] 2.1 Pagine `#privacy` e `#statuto` in `src/pagina.html`, con data di aggiornamento dell'informativa
  - anche nel nuovo frontend: `/nuovo/privacy` e `/nuovo/statuto` (`src/app/pagine/Statiche.tsx`); test in `tests/e2e/privacy.spec.ts`
- [x] 2.2 Link "Privacy" e "Statuto" nel piè di pagina
- [x] 2.3 Link nelle caselle del consenso dei moduli di adesione e iscrizione ospite, che si aprono senza perdere i dati del modulo
- [x] 2.4 Stesse modifiche in `anteprima/index.html`

## 3. Caratteri locali

- [x] 3.1 Scaricare i woff2 latini di Barlow e Barlow Semi Condensed in `public/fonts/` con la licenza OFL
- [x] 3.2 Sostituire il link a Google Fonts con `@font-face` locali
- [x] 3.3 Aggiornare la CSP in `src/worker/` e la cache dei caratteri in `public/sw.js`
- [x] 3.4 Test e2e: la home non fa richieste a domini Google

## 4. Pulizia pianificata

- [x] 4.1 `triggers.crons` in `wrangler.jsonc` e gestore `scheduled` in `src/worker/` con le cancellazioni di ospiti e richieste rifiutate e lo svuotamento delle richieste approvate, ricevute in R2 comprese
- [x] 4.2 Test in `tests/api/` con dati a 11 e 13 mesi: ospiti e soci, richieste rifiutate, approvate con foglio `ok` e con foglio in errore

## 5. Rilascio

- [x] 5.0 Verificare che gli `ALTER TABLE` di `modulo-iscrizione-integrato` siano stati eseguiti su anteprima e produzione (export prima) — (chiuso il 10 dicembre 2026: chiuso su decisione di Matteo, non verificabile da qui)

- [x] 5.1 Cambiare `VERSIONE` in `public/sw.js` — (chiuso il 10 dicembre 2026: non più necessario, il service worker si genera dal build)
- [x] 5.2 Aggiornare `README.md`, `docs/api.md`, `docs/database.md` e `LEGGIMI.md` (export prima del primo cron) — (chiuso il 10 dicembre 2026: README e docs già allineati)
