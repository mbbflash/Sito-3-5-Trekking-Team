## ADDED Requirements

### Requirement: Rinnovo della tessera con ricevuta
Con il rinnovo dal sito acceso, il Profilo di un socio SHALL mostrare la sezione "Quota e rinnovo" con scadenza della tessera, dati per il bonifico
(IBAN e causale), link PayPal se attivo, scelta tra partecipante e sostenitore e caricamento della ricevuta (PDF, JPG,
PNG o WebP fino a 5 MB), obbligatoria per inviare. Dopo l'invio SHALL mostrare la data e lo stato del rinnovo. La
sezione SHALL NOT comparire a chi non è socio.

#### Scenario: Invio della ricevuta di rinnovo
- **WHEN** un socio con tessera in scadenza sceglie partecipante, carica un PDF valido e preme "Invia la ricevuta"
- **THEN** la sezione mostra "Ricevuta inviata" con la data di oggi e "il direttivo la sta controllando"

#### Scenario: Tessera ancora valida
- **WHEN** un socio con tessera attiva apre il Profilo
- **THEN** la sezione mostra la scadenza e permette di rinnovare in anticipo

#### Scenario: Rinnovo senza ricevuta
- **WHEN** un socio preme "Invia la ricevuta" senza aver scelto un file
- **THEN** il sito chiede di caricare la ricevuta e non invia nulla

### Requirement: Un solo rinnovo da controllare per socio
Un nuovo invio SHALL sostituire il rinnovo dello stesso socio ancora da controllare, ricevuta compresa.

#### Scenario: Secondo invio prima del controllo
- **WHEN** un socio invia una nuova ricevuta mentre la precedente è ancora da controllare
- **THEN** il direttivo vede un solo rinnovo da controllare, con la ricevuta nuova

### Requirement: Invito a rinnovare in Bacheca
Con il rinnovo dal sito acceso, quando la tessera del socio è in scadenza o scaduta la Bacheca SHALL mostrare in alto il riquadro "Rinnova la tessera"
con la scadenza e il link alla sezione "Quota e rinnovo" del Profilo; se c'è un rinnovo da controllare il riquadro
SHALL dire che la ricevuta è stata inviata e che il direttivo la sta controllando. Il bollino "quota in scadenza" o
"quota da rinnovare" SHALL portare alla stessa sezione.

#### Scenario: Tessera scaduta
- **WHEN** un socio con tessera scaduta apre la Bacheca
- **THEN** in alto compare "Rinnova la tessera" con il pulsante che apre la sezione "Quota e rinnovo" del Profilo

#### Scenario: Ricevuta già inviata
- **WHEN** un socio con tessera scaduta ha già inviato la ricevuta, non ancora controllata
- **THEN** il riquadro dice che la ricevuta è arrivata e il direttivo la sta controllando
