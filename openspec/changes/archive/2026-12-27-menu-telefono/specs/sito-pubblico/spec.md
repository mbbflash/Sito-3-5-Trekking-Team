## MODIFIED Requirements

### Requirement: Menu principale
Sul computer il menu del sito SHALL contenere le voci Eventi, Associazione, Convenzioni, FAQ, Contatti, il pulsante "Installa l'app" quando il dispositivo lo permette, il pulsante "Diventa socio" e, ultima a destra, la voce Area soci. Il logo SHALL portare alla home; il menu da computer SHALL NOT contenere una voce Home separata. Da telefono il menu SHALL seguire il requisito "Menu da telefono".

#### Scenario: Ritorno alla home
- **WHEN** un visitatore clicca il logo
- **THEN** viene mostrata la home

#### Scenario: Voce Eventi
- **WHEN** un visitatore clicca la voce Eventi del menu
- **THEN** arriva su `/eventi`

#### Scenario: Computer
- **WHEN** un visitatore apre il sito da un computer
- **THEN** il menu è quello in alto di sempre e la barra in basso non c'è

## ADDED Requirements

### Requirement: Menu da telefono
Su uno schermo largo al massimo 760 px, sia nel sito aperto dal browser sia nell'app installata, il menu SHALL essere
una barra fissa in basso con cinque voci con icona ed etichetta: Home, Eventi, Area soci, Associazione e Altro, al
posto del pulsante ☰. La voce della pagina aperta SHALL avere `aria-current="page"` ed essere evidenziata non solo dal
colore. Nessun contenuto, avviso o pulsante della pagina SHALL restare coperto dalla barra.

#### Scenario: Barra in basso da telefono
- **WHEN** un visitatore apre il sito da telefono
- **THEN** vede in fondo allo schermo la barra con Home, Eventi, Area soci, Associazione e Altro, e nessun pulsante ☰ in alto

#### Scenario: Pagina attiva da telefono
- **WHEN** un socio è in una pagina dell'area soci da telefono
- **THEN** la voce Area soci della barra ha `aria-current="page"` ed è evidenziata

### Requirement: Pannello Altro
La voce Altro della barra da telefono SHALL aprire dal basso un pannello a elenco con Convenzioni, FAQ, Quiz (se
acceso), Contatti, le pagine aggiunte al menu dal direttivo, "Diventa socio" per chi non ha fatto l'accesso e
"Installa l'app" quando il dispositivo lo permette, così da telefono si raggiungono le stesse pagine del computer.
Il pannello SHALL chiudersi toccando fuori, con Esc o il gesto indietro e cambiando pagina.

#### Scenario: Da Altro a FAQ
- **WHEN** un visitatore da telefono tocca Altro e poi FAQ
- **THEN** il pannello mostra Convenzioni, FAQ, Contatti e "Diventa socio", e il tocco su FAQ porta a `/faq` chiudendo il pannello

#### Scenario: Chiusura con un tocco fuori
- **WHEN** un visitatore apre Altro e tocca la pagina fuori dal pannello
- **THEN** il pannello si chiude e la pagina resta quella di prima
