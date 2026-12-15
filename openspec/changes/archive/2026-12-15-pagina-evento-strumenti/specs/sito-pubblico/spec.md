## ADDED Requirements

### Requirement: Condividere la pagina dell'evento
Se la funzione `evento_strumenti` è accesa (change `funzioni-attivabili`), la pagina di un evento (`/eventi/<id>`) SHALL offrire un pulsante "Condividi" che usa la condivisione del dispositivo (`navigator.share`) oppure, dove non esiste, copia il link della pagina e lo conferma con "Link copiato".

#### Scenario: Condivisione senza condivisione di sistema
- **WHEN** il browser non ha `navigator.share` e il visitatore preme "Condividi"
- **THEN** il link della pagina finisce negli appunti e il pulsante dice "Link copiato"

### Requirement: Calendario e ritrovo nella pagina dell'evento
Con la stessa funzione accesa, per un evento futuro non annullato la pagina SHALL offrire "Aggiungi al calendario", con la scelta tra Google Calendar (link precompilato, fuso `Europe/Rome`) e il file `.ics` del solo evento, e, se il ritrovo è scritto, "Ritrovo su Maps", che apre Google Maps sulla ricerca del ritrovo. I link esterni SHALL aprirsi in una scheda nuova.

#### Scenario: Evento futuro con ritrovo
- **WHEN** un visitatore apre la pagina di un evento futuro con ritrovo "Piazzale Don Baroni"
- **THEN** vede "Aggiungi al calendario", "Ritrovo su Maps" con link a `https://www.google.com/maps/search/?api=1&query=Piazzale%20Don%20Baroni` e "Condividi"

#### Scenario: Scelta del calendario
- **WHEN** il visitatore preme "Aggiungi al calendario"
- **THEN** sceglie tra "Google Calendar" e "Apple, Outlook e altri (.ics)", che scarica `/eventi/<id>.ics`

#### Scenario: Evento passato o annullato
- **WHEN** l'evento è passato o annullato
- **THEN** la pagina mostra solo "Condividi"


#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne la funzione `evento_strumenti`
- **THEN** la pagina dell'evento non mostra nessuno dei tre pulsanti
