## MODIFIED Requirements

### Requirement: Intestazioni della pagina
La risposta su `/` SHALL includere una Content-Security-Policy che limita script, stili, font e immagini all'origine del sito (più `data:` e `blob:` per le immagini), senza origini esterne per stili, caratteri e immagini, e `X-Frame-Options: DENY`. Le uniche eccezioni SHALL essere Cloudflare Web Analytics (lo script da `https://static.cloudflareinsights.com` e l'invio dei dati a `https://cloudflareinsights.com`) e Cloudflare Turnstile (script e riquadro da `https://challenges.cloudflare.com`).

#### Scenario: Inserimento in iframe
- **WHEN** un sito terzo prova a incorporare la pagina in un iframe
- **THEN** il browser lo blocca

#### Scenario: Foglio di stile esterno
- **WHEN** la pagina prova a caricare un foglio di stile da un'altra origine
- **THEN** la Content-Security-Policy lo blocca

#### Scenario: Immagine esterna
- **WHEN** la pagina prova a caricare un'immagine da un'altra origine
- **THEN** la Content-Security-Policy la blocca e il browser non contatta quell'origine

#### Scenario: Statistiche di Cloudflare
- **WHEN** Cloudflare aggiunge alla pagina lo script di Web Analytics
- **THEN** il browser lo carica e invia i dati di visita, mentre uno script da qualsiasi altra origine resta bloccato

#### Scenario: Controllo anti-robot
- **WHEN** un modulo pubblico mostra il controllo di Turnstile
- **THEN** il browser carica script e riquadro da `https://challenges.cloudflare.com`, mentre un riquadro da qualsiasi altra origine resta bloccato

## ADDED Requirements

### Requirement: Verifica anti-robot sui moduli pubblici
Con i secret `TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY` impostati, il modulo di adesione e l'iscrizione degli ospiti SHALL mostrare il controllo di Cloudflare Turnstile e il Worker SHALL verificare il token con `siteverify` dopo il controllo dei campi e prima di salvare. Un token mancante o rifiutato MUST bloccare l'invio con 403. Senza i due secret i moduli SHALL funzionare senza controllo.

#### Scenario: Persona vera
- **WHEN** una persona compila il modulo di adesione e Turnstile conferma il token
- **THEN** la richiesta viene salvata come oggi

#### Scenario: Invio senza token
- **WHEN** con Turnstile attivo arriva un'iscrizione da ospite senza token
- **THEN** riceve 403 "Verifica anti-robot non riuscita" e nessuna iscrizione viene salvata

#### Scenario: Errore nei campi
- **WHEN** con Turnstile attivo una richiesta di adesione ha un codice fiscale sbagliato
- **THEN** riceve l'errore sul campo senza che il token venga verificato

#### Scenario: Verifica non raggiungibile
- **WHEN** il servizio `siteverify` risponde con un errore 5xx
- **THEN** l'iscrizione viene salvata e il log del Worker riporta "Turnstile non raggiungibile"

#### Scenario: Secret assenti
- **WHEN** i secret di Turnstile non sono impostati
- **THEN** `/api/me` restituisce `turnstile: null`, i moduli non caricano script esterni e gli invii funzionano come prima

### Requirement: Limite di invii per indirizzo IP
Il Worker SHALL accettare dallo stesso indirizzo IP al massimo 10 richieste di adesione e 20 iscrizioni di ospiti in un'ora, contando ogni invio che supera il campo trappola; oltre il limite SHALL rispondere 429 senza salvare nulla. La pulizia giornaliera SHALL cancellare i contatori fermi da più di un'ora.

#### Scenario: Troppe iscrizioni da ospite
- **WHEN** dallo stesso indirizzo arrivano 21 iscrizioni da ospite nella stessa ora
- **THEN** la ventunesima riceve 429 "Troppi invii da questa rete" e non viene salvata

#### Scenario: Finestra passata
- **WHEN** è passata più di un'ora dal primo invio contato
- **THEN** il contatore riparte da uno
