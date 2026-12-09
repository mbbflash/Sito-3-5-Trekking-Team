## ADDED Requirements

### Requirement: Informativa privacy pubblica
Il sito SHALL avere una pagina pubblica `#privacy` con l'informativa ai sensi dell'art. 13 GDPR: titolare (Tre Quinti Trekking APS, codice fiscale e contatti), dati trattati per adesione, iscrizione degli ospiti, area soci e proposte, finalità e basi giuridiche, tempi di conservazione, fornitori che trattano i dati, diritti dell'interessato e modo per esercitarli, uso del solo cookie tecnico di sessione.

#### Scenario: Visitatore apre l'informativa
- **WHEN** un visitatore senza login apre `#privacy`
- **THEN** vede l'informativa completa con la data dell'ultimo aggiornamento

#### Scenario: Informativa offline
- **WHEN** l'app installata è senza rete e la pagina è già stata visitata
- **THEN** l'informativa si apre lo stesso, perché è un contenuto fisso della pagina

### Requirement: Statuto consultabile
Il sito SHALL avere una pagina pubblica `#statuto` con una sintesi dello scopo dell'associazione e i link ai documenti Google dello statuto e del regolamento escursioni, gli stessi usati dal modulo di tesseramento.

#### Scenario: Apertura dello statuto
- **WHEN** un visitatore preme "Leggi lo statuto" nella pagina `#statuto`
- **THEN** si apre in una nuova scheda il documento Google dello statuto

### Requirement: Caratteri senza servizi terzi
Le pagine del sito MUST caricare i caratteri tipografici solo dall'origine del sito (`/fonts/`) e MUST NOT contattare Google Fonts o altri servizi esterni per stili o caratteri.

#### Scenario: Prima visita
- **WHEN** un visitatore apre la home per la prima volta
- **THEN** il browser non fa richieste a `fonts.googleapis.com` né a `fonts.gstatic.com`

### Requirement: Cancellazione automatica dei dati scaduti
Una volta al giorno il Worker SHALL cancellare le iscrizioni degli ospiti a uscite terminate da più di 12 mesi e le richieste di adesione rifiutate da più di 12 mesi. Le iscrizioni dei soci e i conteggi dei numeri della comunità non vengono toccati.

#### Scenario: Ospite di un'uscita vecchia
- **WHEN** un ospite si è iscritto a un'uscita avvenuta 13 mesi fa
- **THEN** alla pulizia giornaliera la sua iscrizione con nome, email e telefono viene cancellata

#### Scenario: Socio di un'uscita vecchia
- **WHEN** un socio ha partecipato a un'uscita avvenuta 13 mesi fa
- **THEN** la sua iscrizione resta e compare ancora in "Le mie uscite"
