## MODIFIED Requirements

### Requirement: Area soci scaricata a parte
Le pagine pubbliche SHALL NOT scaricare al primo caricamento il codice dell'area soci, del pannello del direttivo,
della pagina di primo accesso e del modulo "Diventa socio": questi pezzi SHALL essere scaricati solo quando servono.
Il primo caricamento del frontend SHALL restare sotto i 170 KB gzip (`npm run bundle:check`). Dopo la prima visita
i pezzi scaricati a parte SHALL restare disponibili senza rete come il resto dell'app.

#### Scenario: Visitatore sulla home
- **WHEN** un visitatore apre la home senza essere entrato nell'area soci
- **THEN** il browser non scarica i file dell'area soci né del pannello del direttivo

#### Scenario: Socio che entra nell'area
- **WHEN** un socio apre "Area soci"
- **THEN** l'area si scarica e funziona come prima, anche aprendo direttamente un indirizzo come `/area/profilo`

#### Scenario: Pagina con il modulo Diventa socio
- **WHEN** un visitatore apre la pagina che contiene il modulo "Diventa socio"
- **THEN** il modulo compare dopo un breve caricamento e funziona come prima

## ADDED Requirements

### Requirement: Pezzi di singole pagine scaricati a parte
Gli stili dell'editor, il catalogo di livelli e badge, il blocco Traccia GPX, il disegno dell'avatar e i testi di
informativa privacy e statuto SHALL NOT far parte del primo caricamento e SHALL essere scaricati solo nelle pagine
che li usano.

#### Scenario: Socio con avatar
- **WHEN** un socio con avatar apre il sito
- **THEN** nel menu utente compaiono per un attimo le sue iniziali e poi l'avatar, senza che il disegno sia nel primo caricamento

#### Scenario: Pagina con traccia GPX
- **WHEN** un visitatore apre un evento la cui pagina contiene il blocco Traccia GPX
- **THEN** numeri del percorso e profilo altimetrico compaiono come prima, scaricati solo in quella pagina
