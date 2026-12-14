## ADDED Requirements

### Requirement: Vecchi indirizzi di Google Sites
Gli indirizzi del vecchio sito su Google Sites che non esistono nel sito nuovo SHALL rimandare con 301 alla pagina
nuova corrispondente: `/home-page` alla home, `/prossima-escursione` e `/cena-fine-anno` a `/uscite`,
`/archivio-escursioni` e le sue sottopagine a `/uscite?vista=archivio`, le sottopagine di `/associazione`
(`/comitato-direttivo`, `/storia`) a `/associazione`. Il dominio del quiz SHALL NOT applicarli.
Quegli indirizzi SHALL essere riservati: l'editor SHALL NOT accettarli per una pagina nuova.

#### Scenario: Link alla vecchia home
- **WHEN** qualcuno apre `/home-page` da un vecchio link
- **THEN** riceve 301 verso `/`

#### Scenario: Pagina dell'archivio di Google Sites
- **WHEN** qualcuno apre `/archivio-escursioni/monte-corchia`
- **THEN** riceve 301 verso `/uscite?vista=archivio`

#### Scenario: Sottopagina dell'associazione
- **WHEN** qualcuno apre `/associazione/comitato-direttivo` da un preferito
- **THEN** riceve 301 verso `/associazione`

#### Scenario: Indirizzo uguale nei due siti
- **WHEN** qualcuno apre `/associazione`, `/convenzioni`, `/contatti` o `/faq`
- **THEN** vede la pagina del sito nuovo senza rimando

#### Scenario: Pagina nuova con un vecchio indirizzo
- **WHEN** il direttivo prova a creare una pagina nuova con indirizzo `home-page`
- **THEN** l'indirizzo non è accettato

### Requirement: Indicazioni per i motori di ricerca
Il sito SHALL pubblicare `/robots.txt` che permette tutte le pagine pubbliche e SHALL escludere `/area`, `/api/` e
`/primo-accesso`.

#### Scenario: Lettura di robots.txt
- **WHEN** un motore di ricerca chiede `/robots.txt`
- **THEN** riceve un testo con `Disallow: /area`, `Disallow: /api/` e `Disallow: /primo-accesso`
