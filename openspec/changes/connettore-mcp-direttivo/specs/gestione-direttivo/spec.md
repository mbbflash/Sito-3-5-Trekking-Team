## MODIFIED Requirements

### Requirement: Consumi rispetto ai limiti gratuiti
`GET /api/admin/consumi` SHALL restituire, per l'intero account Cloudflare, uso, quota gratuita e percentuale di: richieste Workers e righe D1 lette e scritte di oggi (UTC), spazio D1 e R2, operazioni R2 di classe A e B del mese (UTC), letture, scritture, cancellazioni ed elenchi KV di oggi (UTC) e spazio KV. I dati SHALL arrivare dalla GraphQL Analytics API con i secret `CF_ANALYTICS_TOKEN` e `CF_ACCOUNT_ID` e SHALL essere riusati per 15 minuti. Il token SHALL NOT arrivare al browser.

#### Scenario: Secret mancanti
- **WHEN** il direttivo apre la scheda Consumi e `CF_ANALYTICS_TOKEN` o `CF_ACCOUNT_ID` non sono impostati
- **THEN** la rotta risponde `{ "configurato": false }` e la scheda spiega dove impostarli, senza errori nel resto del pannello

#### Scenario: Consumi letti
- **WHEN** i secret sono impostati e Cloudflare risponde
- **THEN** la scheda mostra per ogni voce uso, quota gratuita e percentuale, con l'ora dell'ultimo aggiornamento

#### Scenario: Scritture KV del connettore
- **WHEN** oggi i collegamenti del connettore hanno scritto 850 chiavi KV
- **THEN** la voce "Scritture KV (oggi)" mostra 850 su 1.000, evidenziata come vicina al limite

#### Scenario: Cloudflare non risponde
- **WHEN** la GraphQL Analytics API restituisce un errore
- **THEN** la rotta risponde con `configurato: true` e un messaggio d'errore leggibile, e la scheda lo mostra

#### Scenario: Socio semplice
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/consumi`
- **THEN** la risposta è 403 "Riservato al direttivo."
