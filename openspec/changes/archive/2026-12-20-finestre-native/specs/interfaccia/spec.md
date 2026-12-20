## MODIFIED Requirements

### Requirement: Finestre accessibili
Ogni finestra sopra la pagina SHALL avere come nome accessibile il suo titolo, SHALL portare il focus al suo interno
all'apertura e SHALL rimetterlo sull'elemento che l'aveva aperta alla chiusura. Finché è aperta, la pagina sotto MUST
NOT essere raggiungibile con il tasto Tab né dai lettori di schermo, e gli avvisi della pagina SHALL restare visibili e
chiudibili sopra la finestra.

#### Scenario: Editor dell'avatar
- **WHEN** un socio preme "Cambia avatar" con la tastiera
- **THEN** il lettore di schermo annuncia la finestra "Il tuo escursionista", il focus è dentro la finestra e, chiusa la
  finestra, torna su "Cambia avatar"

#### Scenario: Tab dentro la finestra
- **WHEN** una finestra è aperta e chi usa la tastiera preme Tab più volte
- **THEN** il focus passa solo tra i comandi della finestra e mai sui link della pagina sotto

#### Scenario: Errore con una finestra aperta
- **WHEN** un'azione dentro una finestra non riesce e compare un avviso
- **THEN** l'avviso si vede sopra la finestra e si chiude con la sua X

## ADDED Requirements

### Requirement: Riempimento automatico dei moduli
I campi che chiedono dati della persona che compila (nome, email, telefono, password nuova) SHALL dire al browser che
dato contengono, così il telefono propone quelli salvati. I campi con dati di un'altra persona o con codici MUST NOT
ricevere proposte.

#### Scenario: Ospite che si iscrive
- **WHEN** un ospite apre il modulo di iscrizione a un evento dal telefono
- **THEN** il telefono propone nome, email e numero salvati

#### Scenario: Contatto di emergenza
- **WHEN** un socio compila il contatto di emergenza nel profilo
- **THEN** il browser non propone il suo stesso nome e numero
