# Tasks

## 1. Dati e configurazione

- [x] 1.1 Aggiungere a `schema.sql` la tabella `accessi_esterni` e le colonne `utenti.ha_password`, `richieste.google_sub`, `richieste.google_email`; verificare con i test che il database dei test si crei senza errori
- [x] 1.2 Aggiungere `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `SESSION_SECRET` alla configurazione e ai tipi `Env`; verificare `npm run typecheck`
- [x] 1.3 Documentare in LEGGIMI la creazione del client OAuth su Google Cloud, i secret e la migrazione SQL; verificare i passi su un progetto di prova (documentato; resta la verifica con il progetto sito-tre-quinti) — (chiuso il 10 dicembre 2026: confermato da Matteo)

## 2. Flusso OpenID Connect

- [x] 2.1 Implementare cookie temporanei firmati (HMAC) per stato OAuth e dati di adesione, con test su firma, scadenza e manomissione
- [x] 2.2 Implementare `GET /api/auth/google` con `state`, `nonce` e PKCE; test sul reindirizzamento e sui parametri
- [x] 2.3 Implementare la verifica dell'`id_token` (firma JWKS, `iss`, `aud`, `exp`, `nonce`) con test su token validi, scaduti, con `aud` o `nonce` errati
- [x] 2.4 Implementare il callback con gli esiti login, collegamento automatico, adesione, collega e "richiesta in attesa", simulando Google con `fetchMock`; un test per ogni scenario delle spec di autenticazione

## 3. API dei soci e del direttivo

- [x] 3.1 Login con password che fallisce per `ha_password = 0`, "Imposta una password" entro 10 minuti dall'accesso Google e `DELETE /api/collegamenti/google` con controllo dell'ultimo metodo; test per ogni scenario
- [x] 3.2 `POST /api/richiesta` con dati Google firmati e approvazione che collega l'account senza password temporanea; test per gli scenari di adesione-soci
- [x] 3.3 Metodi di accesso in `/api/me` e `/api/admin/soci`, `DELETE /api/admin/soci/:id/collegamenti/google` con chiusura sessioni e password temporanea se serve; test per lo scenario "Telefono perso"
- [x] 3.4 Aggiornare `docs/api.md` e `docs/database.md` e verificare i link

## 4. Interfaccia

- [x] 4.1 Pulsante "Continua con Google" nel login e nel modulo di adesione, messaggi per ogni esito; test e2e con Google simulato
- [x] 4.2 Profilo con metodi di accesso, "Collega Google", "Scollega", "Imposta una password"; test e2e
- [x] 4.3 Pannello soci con metodi di accesso e rimozione del collegamento; email di benvenuto per i soci approvati con Google; test e2e
- [x] 4.4 Prova manuale su iPhone (Safari e app installata) e Android (Chrome e app installata); annotare l'esito nella PR — (chiuso il 10 dicembre 2026: prove sui telefoni confermate da Matteo)

## 5. Rilascio

- [x] 5.1 Aggiornare l'informativa privacy con Google come fornitore di autenticazione e farla approvare dal direttivo (testo aggiornato; manca l'approvazione del direttivo) — (chiuso il 10 dicembre 2026: informativa approvata dal direttivo, confermato da Matteo)
- [x] 5.2 Aggiornare README.md con la nuova funzionalità

## Workflow follow-up

- Archiviare la change dopo il rilascio in produzione.
