## ADDED Requirements

### Requirement: File del frontend serviti senza il Worker
I file di `/assets/`, `/img/` e `/fonts/` SHALL essere serviti direttamente da Cloudflare, senza eseguire il Worker, e SHALL avere
`Strict-Transport-Security`, `X-Content-Type-Options` e `Referrer-Policy` uguali a quelle delle risposte del Worker. `/sw.js`,
le pagine e le API SHALL passare dal Worker. Le risposte di `/assets/` MUST NOT avere una cache che faccia ricordare a lungo un
file non trovato.

#### Scenario: File JavaScript del sito
- **WHEN** il browser chiede un file di `/assets/`
- **THEN** lo riceve con le intestazioni di sicurezza e la richiesta non conta tra quelle del Worker

#### Scenario: File chiesto durante una pubblicazione
- **WHEN** il browser chiede un file di `/assets/` che non c'è ancora
- **THEN** riceve 404 e alla richiesta successiva torna a chiederlo al server

## MODIFIED Requirements

### Requirement: Avviso sito in costruzione
Quando l'avviso è acceso il Worker SHALL mostrare, a ogni pagina aperta dal browser senza il cookie `tq_beta`, la
pagina "Vetta in costruzione" con un pulsante OK e nessun campo da compilare. Il pulsante SHALL lasciare il cookie
`tq_beta` (HttpOnly, Secure, SameSite=Lax, 30 giorni) e riportare alla pagina chiesta, solo se è un indirizzo del sito.
API, file e il dominio del quiz MUST rispondere senza avviso. Finché l'avviso è acceso le risposte del Worker SHALL
avere `x-robots-tag: noindex`.

#### Scenario: Avviso spento
- **WHEN** né il foglio né i secret accendono l'avviso
- **THEN** le pagine e le API rispondono come prima

#### Scenario: Prima visita
- **WHEN** l'avviso è acceso e qualcuno apre una pagina senza il cookie `tq_beta`
- **THEN** il Worker risponde con la pagina "Vetta in costruzione", il pulsante OK e nessun campo per una parola

#### Scenario: Pulsante OK
- **WHEN** l'avviso è acceso e qualcuno preme OK
- **THEN** il Worker lascia il cookie `tq_beta` e riporta alla pagina chiesta, oppure a `/` se l'indirizzo non è del sito

#### Scenario: Visita successiva
- **WHEN** l'avviso è acceso e la richiesta porta il cookie `tq_beta`
- **THEN** la pagina si apre normalmente e la risposta ha `x-robots-tag: noindex`

#### Scenario: API e file
- **WHEN** l'avviso è acceso e il browser chiama un'API o chiede un file senza il cookie `tq_beta`
- **THEN** la risposta è quella di sempre, con `x-robots-tag: noindex` se la dà il Worker

#### Scenario: Invio da un altro sito
- **WHEN** la richiesta del pulsante OK arriva con un'intestazione Origin diversa dal sito
- **THEN** il Worker risponde 403 senza cookie
