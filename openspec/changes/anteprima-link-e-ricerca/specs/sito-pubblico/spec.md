## ADDED Requirements

### Requirement: Titolo e anteprima dei link per ogni pagina
Il Worker SHALL scrivere in `index.html`, per ogni indirizzo pubblico, titolo e descrizione della pagina, l'indirizzo
canonico su `https://trequintitrekking.it` e i dati per l'anteprima dei link (`og:title`, `og:description`,
`og:image`, `og:url`, `twitter:card`). La foto SHALL essere la prima della pagina o dell'evento, altrimenti quella
della home. Area soci e primo accesso SHALL avere `noindex`.

#### Scenario: Evento condiviso su WhatsApp
- **WHEN** qualcuno incolla il link di un evento con pagina pubblicata
- **THEN** l'anteprima mostra titolo e data dell'evento, una descrizione con difficoltà e chilometri e la foto della sua intestazione

#### Scenario: Pagina del sito
- **WHEN** un motore di ricerca apre `/associazione`
- **THEN** il titolo è "Associazione | Tre Quinti Trekking" e il canonico è `https://trequintitrekking.it/associazione`

#### Scenario: Area soci
- **WHEN** un motore di ricerca apre `/area`
- **THEN** la pagina ha `<meta name="robots" content="noindex">`

#### Scenario: Anteprima di una PR
- **WHEN** la pagina è aperta da un indirizzo diverso da `trequintitrekking.it`
- **THEN** canonico e anteprima usano l'indirizzo da cui è stata aperta

### Requirement: Pagine che non esistono
Un indirizzo del frontend che non corrisponde a nessuna pagina (pagina sconosciuta, evento inesistente, in bozza o
senza pagina pubblicata) SHALL rispondere con stato 404, sempre con l'applicazione che mostra "Pagina non trovata".
Se il database non risponde il Worker SHALL mandare l'applicazione senza metadati con stato 200.

#### Scenario: Indirizzo inesistente
- **WHEN** qualcuno apre `/pagina-che-non-esiste`
- **THEN** riceve stato 404 e vede "Pagina non trovata" con il link alla home

#### Scenario: Evento in bozza
- **WHEN** qualcuno apre `/eventi/<id>` di un evento in bozza o senza pagina pubblicata
- **THEN** riceve stato 404

### Requirement: Dati strutturati per i motori di ricerca
La pagina di un evento SHALL contenere i dati schema.org `Event` (nome, inizio con il fuso di Roma, stato, luogo di
ritrovo, foto, quota in euro, posti esauriti) e la home i dati `SportsOrganization` dell'associazione, in un blocco
`application/ld+json` dove `<` è scritto `<`.

#### Scenario: Evento annullato
- **WHEN** un motore di ricerca apre la pagina di un evento annullato
- **THEN** i dati strutturati hanno `eventStatus` `https://schema.org/EventCancelled`

#### Scenario: Ora d'estate
- **WHEN** un evento è il 12 luglio 2027 alle 08:00
- **THEN** l'inizio nei dati strutturati è `2027-07-12T08:00:00+02:00`

### Requirement: Mappa del sito
Il sito SHALL pubblicare `/sitemap.xml` con home, eventi, archivio, pagine del sito pubblicate, privacy, statuto e le
pagine pubblicate degli eventi non in bozza, con gli indirizzi su `https://trequintitrekking.it`.

#### Scenario: Lettura della mappa
- **WHEN** un motore di ricerca chiede `/sitemap.xml`
- **THEN** riceve un XML con `https://trequintitrekking.it/eventi` e le pagine pubblicate, senza pagine in bozza né l'area soci

## MODIFIED Requirements

### Requirement: Indicazioni per i motori di ricerca
Il sito SHALL pubblicare `/robots.txt` che permette tutte le pagine pubbliche, SHALL escludere `/area`, `/api/` e
`/primo-accesso` e SHALL indicare la mappa del sito con `Sitemap: https://trequintitrekking.it/sitemap.xml`.

#### Scenario: Lettura di robots.txt
- **WHEN** un motore di ricerca chiede `/robots.txt`
- **THEN** riceve un testo con `Disallow: /area`, `Disallow: /api/`, `Disallow: /primo-accesso` e la riga `Sitemap:`
