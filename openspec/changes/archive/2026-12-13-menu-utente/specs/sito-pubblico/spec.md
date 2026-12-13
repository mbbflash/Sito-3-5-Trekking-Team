## MODIFIED Requirements

### Requirement: Menu principale
Il menu del sito SHALL contenere le voci Uscite, Associazione, Convenzioni, FAQ, Contatti, il pulsante "Installa l'app" quando il dispositivo lo permette, il pulsante "Diventa socio" e, ultima a destra, la voce Area soci. Il logo SHALL portare alla home; il menu SHALL NOT contenere una voce Home separata.

#### Scenario: Ritorno alla home
- **WHEN** un visitatore clicca il logo
- **THEN** viene mostrata la home

## ADDED Requirements

### Requirement: Pulsante profilo nella barra
All'estremità destra della barra, accanto ad Area soci, SHALL esserci un pulsante tondo stile immagine di profilo, visibile su ogni pagina e anche da telefono a menu chiuso. Mostra le iniziali del socio se ha fatto l'accesso, la sagoma di una persona altrimenti, e apre un piccolo menu: nome, email, stato della quota, "Profilo" ed "Esci" per chi è entrato; "Accedi" per chi non lo è.

#### Scenario: Visitatore senza accesso
- **WHEN** un visitatore che non ha fatto l'accesso apre il pulsante tondo
- **THEN** vede "Accedi", che porta alla pagina di accesso dell'area soci

#### Scenario: Socio che ha fatto l'accesso
- **WHEN** un socio entrato apre il pulsante tondo, che mostra le sue iniziali
- **THEN** vede nome, email, stato della quota, "Profilo" ed "Esci"; "Esci" chiude la sessione e riporta alla pagina di accesso
