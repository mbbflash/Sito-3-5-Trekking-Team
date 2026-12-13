# Consumi di GitHub Actions

La CI del sito gira su GitHub Actions. Dal 13 dicembre 2026 la repository è pubblica: sui runner standard le
Actions sono gratuite e senza limite di minuti. Prima, da privata su un account GitHub Free, aveva 2.000 minuti al
mese compresi e a metà dicembre erano quasi finiti.

La scheda **Consumi** del direttivo mostra, sotto Cloudflare, la sezione **GitHub Actions** con i minuti usati nel
mese e la spesa in dollari (change `consumi-github-actions`). La spesa deve restare a zero.

## Dove vedere i consumi su GitHub

Dall'account che possiede la repository: **Settings > Billing and licensing > Usage**, filtrando per Actions.
Il mese di GitHub è in UTC e riparte il primo del mese.

## Collegare la scheda

Serve un token GitHub che legge solo i dati di fatturazione.

1. Su GitHub, dall'account che possiede la repository: **Settings > Developer settings > Personal access tokens >
   Fine-grained tokens > Generate new token**.
2. Nome, per esempio `sito-consumi`; scadenza la più lunga proposta (segnarsi la data per rinnovarlo).
3. **Repository access**: *Public repositories* (il token non deve vedere repository private).
4. **Permissions > Account permissions > Plan**: *Read-only*. Nessun altro permesso.
5. **Generate token** e copiare il valore (si vede una volta sola).
6. Su Cloudflare, Worker di produzione > **Settings > Variables and Secrets** > Add, tipo *Secret*:
   - `GH_BILLING_TOKEN` con il token;
   - `GH_BILLING_UTENTE` con il nome dell'account GitHub (quello che compare nell'indirizzo della repository).

   In alternativa dal terminale: `npx wrangler secret put GH_BILLING_TOKEN` e `npx wrangler secret put GH_BILLING_UTENTE`.

Il token resta nei secret di Cloudflare e non arriva mai al browser. Se scade o viene revocato la sezione mostra
"Token non valido, scaduto o senza il permesso Plan": basta crearne uno nuovo e aggiornare il secret.

## Se la repository tornasse privata

Conviene impostare un budget a 0 $ per le Actions (**Settings > Billing and licensing > Budgets and alerts**, con
l'opzione che blocca l'uso al raggiungimento del budget): finiti i minuti compresi, GitHub ferma i job invece di
addebitare.

## Come funziona

Il Worker chiama `GET https://api.github.com/users/{utente}/settings/billing/usage/summary?year=…&month=…` e somma
i minuti (`grossQuantity` delle voci `actions` in `Minutes`) e la spesa (`netAmount` delle voci `actions`). La
risposta resta in cache 15 minuti. Codice in `src/worker/consumi-github.ts`, rotta `GET /api/admin/consumi-github`.
