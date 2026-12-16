# Proposal

## Why

Le email di primo accesso ai soci (change `email-primo-accesso`, archiviata) sono state scritte per Resend, che però
non è mai stato configurato. Il 14 dicembre 2026 Matteo ha deciso di fare tutto con Gmail: l'associazione ha già un
Google Workspace sul dominio `trequintitrekking.it` e un account di servizio Google usato dal sito per i fogli.
Così non serve un fornitore in più, né un account o una verifica del dominio su un altro servizio, e le email partono
dai server di Google con SPF e DKIM del dominio già in ordine.

## What Changes

- **Invio con l'API Gmail** al posto di Resend. Il Worker firma un JWT con la chiave dell'account di servizio
  (Web Crypto, nessuna libreria), ottiene un token con **delega a livello di dominio** per un utente Workspace e
  chiama `users.messages.send`. Lo scope chiesto è solo `https://www.googleapis.com/auth/gmail.send`: il sito può
  spedire ma non leggere né cancellare la posta.
- **Mittente** `Tre Quinti Trekking <noreply@trequintitrekking.it>`, risposte a `trequintitrekking@gmail.com` come
  prima. L'utente Workspace da cui partono le email si indica con il secret `GMAIL_UTENTE`; senza quel secret l'invio
  resta spento e il pannello lo dice, come oggi senza `RESEND_API_KEY`.
- **Account di servizio**: si può usare quello dei fogli (`GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY`) oppure, consigliato,
  uno dedicato solo alle email (`GMAIL_SA_EMAIL`, `GMAIL_SA_KEY`), così la chiave dei fogli non può spedire posta.
- **Limite giornaliero** portato da 90 a **400 email in 24 ore**: Google Workspace consente 2.000 messaggi al giorno
  per utente (500 durante la prova gratuita), il margine resta per gli invii a mano dalla stessa casella. Restano
  25 email per giro, il ritento fino a 3 volte e la coda che parte con il cron orario.
- **Resend tolto** da codice, documentazione e informativa privacy: `RESEND_API_KEY` non serve più. L'informativa
  indica Google come servizio che recapita l'email.
- Guida `docs/email.md` riscritta con i passi in console Google Cloud, admin Workspace e Cloudflare.

## Decisioni di Matteo (14 dicembre 2026)

- "Facciamo tutto con Gmail": niente Resend, nemmeno come alternativa.
- Mittente `noreply@trequintitrekking.it`, un account (o un alias) sul Workspace del dominio.

## Impact

- Zone sensibili: **segreti** (nuovi secret `GMAIL_UTENTE`, facoltativi `GMAIL_SA_EMAIL` e `GMAIL_SA_KEY`; via
  `RESEND_API_KEY`). Nessun cambio a schema del database, login, permessi, CSP, workflow o `wrangler.jsonc`.
- Codice: `src/worker/lib/email.ts`, `src/worker/foglio.ts` (`tokenGoogle` accetta scope e utente da impersonare),
  `src/worker/inviti.ts`, `src/worker/rotte/inviti.ts`, `src/worker/segreti.d.ts`, testo del pannello in
  `src/app/pagine/area/Direttivo.tsx`, informativa in `src/app/dati.ts`, test API ed e2e.
- Costi: l'API Gmail è gratuita; si resta nel piano gratuito di Cloudflare (una sottorichiesta in più per il token).
- Sicurezza: con la delega a livello di dominio la chiave dell'account di servizio può spedire come qualsiasi utente
  del dominio. Per questo lo scope è solo `gmail.send`, la chiave sta solo nei secret di Cloudflare e la guida
  consiglia un account di servizio dedicato.
