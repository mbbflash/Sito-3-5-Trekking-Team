## 1. Worker

- [x] 1.1 `ErroreTokenGoogle` con il codice e la descrizione di errore di Google; `dettaglio` nell'esito di `inviaEmail`
- [x] 1.2 Testo dell'email di prova in `src/worker/lib/email.ts`
- [x] 1.3 Rotta `POST /api/admin/email-prova` con limite di 10 prove in 15 minuti e suggerimenti

## 2. Interfaccia

- [x] 2.1 Modulo "Email di prova" nel riquadro Email di primo accesso, campo precompilato con l'email di chi è entrato
- [x] 2.2 Rotta finta nell'anteprima con dati di esempio
- [x] 2.3 Revisione di design con Impeccable sul riquadro toccato

## 3. Test e documentazione

- [x] 3.1 Test API (riuscita, indirizzo scelto, delega mancante, non configurato, limite, socio non direttivo) e test e2e
- [x] 3.2 `docs/email.md` (come provare l'invio), `docs/api.md`, README se serve
- [x] 3.3 `npm run check` e `npm run test:e2e`

## 4. Dopo la prima prova sulla beta

- [x] 4.1 "Codice: rete" anche con una chiave non leggibile: nuovo passo `chiave` con il motivo; chiave accettata anche tra virgolette o come file JSON intero
- [x] 4.2 Prova di Matteo sulla beta, poi archiviazione insieme a `email-con-gmail`
