## ADDED Requirements

### Requirement: Dove sono sul percorso
Con le funzioni "Traccia GPX" e "Uscita senza rete" accese, il blocco Traccia GPX SHALL avere il pulsante "Dove
sono?" che, letto il file GPX anche dalla copia offline, segue il GPS e mostra la traccia disegnata senza mappe
esterne con partenza, arrivo, il proprio punto e la precisione, "Sei qui" sul profilo, km fatti, km e salita che
mancano, e la distanza dalla traccia oltre 200 m. La posizione SHALL NOT lasciare il dispositivo.

#### Scenario: Sul sentiero senza segnale
- **WHEN** un socio a metà percorso, senza rete, preme "Dove sono?" nella pagina dell'evento salvata
- **THEN** vede il suo punto sulla traccia, "Sei qui" sul profilo e quanti km e metri di salita mancano

#### Scenario: Fuori traccia
- **WHEN** il socio è a 350 m dal percorso
- **THEN** il testo dice che è a 350 m dalla traccia

#### Scenario: Smetti
- **WHEN** il socio preme "Smetti" o lascia la pagina
- **THEN** il GPS si ferma

#### Scenario: Posizione negata
- **WHEN** il socio nega l'accesso alla posizione
- **THEN** il sito spiega come consentirlo e la traccia resta disegnata

### Requirement: Dove sono caricato a richiesta
Il codice di "Dove sono?" SHALL essere caricato solo al primo tocco del pulsante, così il primo caricamento del sito
non cresce.

#### Scenario: Pagina dell'evento aperta
- **WHEN** un visitatore apre la pagina di un evento con la traccia senza toccare "Dove sono?"
- **THEN** il browser non scarica il codice della mappa
