# Design

## Fonte dei dati

`GET https://api.github.com/users/{utente}/settings/billing/usage/summary?year=AAAA&month=M` (REST API
"Billing usage", fatturazione avanzata, oggi in public preview). Risponde con `usageItems`, ognuno con
`product`, `sku`, `unitType`, `grossQuantity`, `discountQuantity`, `netQuantity`, `netAmount`.

- **Minuti**: somma di `grossQuantity` delle voci con `product = "actions"` e `unitType = "Minutes"`. I minuti
  di macOS e Windows contano già col moltiplicatore nel calcolo di GitHub; la CI usa solo Linux.
- **Spazio**: voci `actions` con `unitType` in GigabyteHours; si mostra la media del mese (GB-ora diviso le ore
  passate dall'inizio del mese) rispetto a 0,5 GB.
- **Spesa**: somma di `netAmount` di tutte le voci `actions`.

Alternativa scartata: sommare la durata dei run dalla API delle repository (`actions/runs/{id}/timing`). Serve
una chiamata per ogni run, conta solo questa repository e non dice quanto è compreso nel piano.

Header obbligatori verso GitHub: `Authorization: Bearer`, `Accept: application/vnd.github+json`,
`X-GitHub-Api-Version` e `User-Agent` (GitHub rifiuta le richieste senza).

## Quota compresa

La risposta non dice quanti minuti comprende il piano. Si usa `GH_MINUTI_INCLUSI` (predefinito 2000, GitHub
Free; 3000 con Pro) e 0,5 GB per lo spazio (Free; 1 GB con Pro, impostabile con `GH_SPAZIO_INCLUSO_GB`).
Il mese è quello UTC, come fa GitHub: i minuti ripartono dal primo del mese.

## Token

Fine-grained personal access token dell'account che paga, con **Account permissions > Plan: Read** e
**Repository access: Public repositories** (nessuna repository privata). Scadenza: la più lunga che GitHub
consente; la guida ricorda di rinnovarlo. Un 401/403 diventa "Token non valido, scaduto o senza il permesso Plan".

## Codice

- `src/worker/consumi-github.ts`, sullo stile di `consumi.ts`: `vociGithubDa(risposta, adesso, quote)` pura e
  testabile, `leggiConsumiGithub(env, origine)` con Cache API (chiave `/__interno/consumi-github`).
- Tipi: `VoceConsumo.chiave` si allarga con `gh_minuti`, `gh_spazio`; la risposta riusa la forma di `Consumi`
  più un campo `spesa` (dollari).
- Scheda: `Consumi.tsx` diventa due sezioni, ognuna con la sua query; il componente `Voce` si riusa.
- Anteprima: dati finti in `src/app/anteprima/server.ts`.
