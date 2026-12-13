## ADDED Requirements

### Requirement: Consumi di GitHub Actions
`GET /api/admin/consumi-github` SHALL restituire, per l'account GitHub indicato in `GH_BILLING_UTENTE`, i minuti di GitHub Actions usati nel mese (UTC) rispetto ai minuti compresi nel piano, lo spazio medio di artifact e cache rispetto alla quota e la spesa del mese in dollari. I dati SHALL arrivare dalla REST API di fatturazione di GitHub con il secret `GH_BILLING_TOKEN` e SHALL essere riusati per 15 minuti. Il token SHALL NOT arrivare al browser. La rotta SHALL essere riservata al direttivo.

#### Scenario: Secret GitHub mancanti
- **WHEN** il direttivo apre la scheda Consumi e `GH_BILLING_TOKEN` o `GH_BILLING_UTENTE` non sono impostati
- **THEN** la rotta risponde `{ "configurato": false }`, la sezione GitHub spiega come configurarli e la sezione Cloudflare resta visibile

#### Scenario: Minuti letti
- **WHEN** i secret sono impostati e GitHub riporta 1.500 minuti di Actions nel mese con 2.000 compresi nel piano
- **THEN** la sezione GitHub mostra "1.500 su 2.000" minuti con il 75% e la spesa del mese

#### Scenario: Token scaduto
- **WHEN** GitHub risponde 401 o 403
- **THEN** la rotta risponde con `configurato: true` e il messaggio "Token non valido, scaduto o senza il permesso Plan", e la sezione lo mostra

#### Scenario: Socio semplice chiede i consumi GitHub
- **WHEN** un socio con ruolo `socio` chiama `/api/admin/consumi-github`
- **THEN** la risposta è 403 "Riservato al direttivo."

## MODIFIED Requirements

### Requirement: Scheda Consumi
La scheda Consumi del direttivo SHALL mostrare ogni voce di `/api/admin/consumi` e, in una sezione separata "GitHub Actions", ogni voce di `/api/admin/consumi-github`, con una barra e la percentuale, SHALL evidenziare le voci oltre l'80% e SHALL indicare l'ora dell'ultimo aggiornamento. Un errore di una delle due sezioni SHALL NOT nascondere l'altra.

#### Scenario: Voce oltre l'80%
- **WHEN** le righe D1 lette oggi sono 4,5 milioni su 5
- **THEN** la voce è evidenziata come vicina al limite

#### Scenario: Minuti di Actions quasi finiti
- **WHEN** i minuti di Actions del mese sono 1.800 su 2.000
- **THEN** la voce GitHub è evidenziata come vicina al limite
