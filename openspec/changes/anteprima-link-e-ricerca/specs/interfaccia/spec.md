## ADDED Requirements

### Requirement: Titolo della scheda per ogni pagina
Ogni pagina SHALL dare alla scheda del browser il titolo "Nome della pagina | Tre Quinti Trekking" (la home
"Tre Quinti Trekking | Escursioni e trekking in compagnia", uguale a quello mandato dal Worker), con il titolo dell'evento o della pagina appena arrivano i dati.

#### Scenario: Apertura di un evento
- **WHEN** un visitatore apre la pagina di un evento
- **THEN** la scheda del browser mostra il titolo dell'evento seguito da "| Tre Quinti Trekking"

### Requirement: Salto al contenuto e focus dopo la navigazione
Il primo elemento raggiungibile con il tasto Tab SHALL essere il link "Vai al contenuto", visibile solo quando ha il
focus, che porta il focus al contenuto principale. Dopo ogni cambio di pagina il focus SHALL andare al contenuto
principale senza far scorrere la pagina.

#### Scenario: Tastiera
- **WHEN** un visitatore apre la home e preme Tab
- **THEN** compare "Vai al contenuto" e con Invio il focus passa al contenuto, saltando il menu

#### Scenario: Cambio di pagina
- **WHEN** un visitatore passa da una pagina all'altra dal menu
- **THEN** il focus è sul contenuto principale della nuova pagina
