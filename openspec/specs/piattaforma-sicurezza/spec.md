# piattaforma-sicurezza Specification

## Purpose
Regole trasversali di infrastruttura e sicurezza: dove gira l'applicazione, intestazioni HTTP, protezioni sulle API e gestione degli errori.

## Requirements

### Requirement: Infrastruttura
L'applicazione SHALL girare come un singolo Cloudflare Worker (`src/index.js`) con database D1 (binding `DB`), bucket R2 (binding `FOTO`) e file statici in `public/` serviti come assets. Il deploy SHALL avvenire con `wrangler deploy`.

#### Scenario: Bucket foto assente
- **WHEN** il binding `FOTO` non è configurato
- **THEN** il caricamento foto risponde con un errore esplicito e il resto del sito funziona

### Requirement: Intestazioni della pagina
La risposta su `/` SHALL includere una Content-Security-Policy che limita script, stili, font e immagini alle origini necessarie e `X-Frame-Options: DENY`.

#### Scenario: Inserimento in iframe
- **WHEN** un sito terzo prova a incorporare la pagina in un iframe
- **THEN** il browser lo blocca

### Requirement: Protezione CSRF
Ogni richiesta API diversa da GET con intestazione `Origin` diversa dall'origine del sito SHALL essere rifiutata con 403. Il cookie di sessione SHALL essere `SameSite=Lax`.

#### Scenario: Richiesta da altro sito
- **WHEN** una pagina esterna invia un POST a `/api/admin/eventi`
- **THEN** la risposta è 403 "Origine non valida"

### Requirement: Accesso ai dati
Tutte le query SHALL usare parametri legati (`prepare().bind()`), tutti gli input SHALL essere tagliati a lunghezze massime, e le risposte API SHALL avere `cache-control: no-store` salvo eccezioni esplicite (`/api/numeri`, `/foto/*`).

#### Scenario: Input troppo lungo
- **WHEN** un campo note supera il limite
- **THEN** viene troncato al limite senza errore

### Requirement: Errori
Un errore non gestito SHALL essere registrato nei log del Worker e restituito al client come 500 "Errore del server." senza dettagli interni.

#### Scenario: Errore del database
- **WHEN** una query fallisce
- **THEN** il client riceve un messaggio generico
