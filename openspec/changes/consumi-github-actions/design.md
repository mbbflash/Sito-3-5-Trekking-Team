# Design

## Fonte dei dati

`GET https://api.github.com/users/{utente}/settings/billing/usage/summary?year=AAAA&month=M` (REST API
"Billing usage", fatturazione avanzata, oggi in public preview). Risponde con `usageItems`, ognuno con
`product`, `sku`, `unitType`, `grossQuantity`, `discountQuantity`, `netQuantity`, `netAmount`.

- **Minuti**: somma di `grossQuantity` delle voci con `product = "actions"` e `unitType = "Minutes"`.
- **Spesa**: somma di `netAmount` delle voci `actions`.

Da verificare in fase di implementazione, con il token vero: che il riepilogo riporti anche i minuti delle
repository pubbliche (gratuiti, quindi con sconto pari all'importo). Se non li riporta, i minuti si leggono invece
dalla API della repository (`GET /repos/{owner}/{repo}/actions/runs` del mese, campo `run_started_at` e
`updated_at`), che con la repository pubblica non richiede token; in quel caso la change va aggiornata prima del
codice.

Alternativa scartata come prima scelta: sommare la durata dei run con `actions/runs/{id}/timing`. Serve una
chiamata per ogni run e conta solo questa repository.

Header obbligatori verso GitHub: `Authorization: Bearer`, `Accept: application/vnd.github+json`,
`X-GitHub-Api-Version` e `User-Agent` (GitHub rifiuta le richieste senza). Il mese è quello UTC, come fa GitHub.

## Token

Fine-grained personal access token dell'account che paga, con **Account permissions > Plan: Read** e
**Repository access: Public repositories**. Scadenza: la più lunga che GitHub consente; la guida ricorda di
rinnovarlo. Un 401/403 diventa "Token non valido, scaduto o senza il permesso Plan".

## Codice

- `src/worker/consumi-github.ts`, sullo stile di `consumi.ts`: `datiGithubDa(risposta)` pura e testabile,
  `leggiConsumiGithub(env, origine)` con Cache API (chiave `/__interno/consumi-github`).
- Tipo nuovo in `src/shared/tipi.ts`: `ConsumiGithub` = `{ configurato: false }` |
  `{ configurato: true; errore }` | `{ configurato: true; aggiornato; minuti; spesa }`.
- Scheda: `Consumi.tsx` diventa due sezioni, ognuna con la sua query.
- Anteprima: dati finti in `src/app/anteprima/server.ts`.
