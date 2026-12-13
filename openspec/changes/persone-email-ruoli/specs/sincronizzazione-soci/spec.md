## MODIFIED Requirements

### Requirement: Soci tolti dal foglio
Un utente con ruolo `socio` nessuna delle cui email (principale o secondarie) compare più nel foglio SHALL essere disattivato, non cancellato. Un utente del direttivo MUST NOT essere disattivato dalla sincronizzazione.

#### Scenario: Riga cancellata
- **WHEN** la riga di un socio sparisce dal foglio
- **THEN** il socio non può più entrare, ma le sue iscrizioni passate restano

#### Scenario: Nel foglio con l'email secondaria
- **WHEN** nel foglio c'è solo l'email secondaria di una persona
- **THEN** la persona resta attiva e i dati del foglio aggiornano la sua riga

### Requirement: Volontari dalla scheda dedicata
Quando il secret `FOGLIO_VOLONTARI_SCHEDA` è impostato, ogni sincronizzazione SHALL leggere quella scheda dello stesso foglio e SHALL segnare come volontari le persone con una delle loro email, togliendo il segno a chi non c'è più tra quelli segnati dal foglio. I volontari spuntati dal sito SHALL restare tali finché il direttivo non toglie la spunta. Il sito MUST NOT scrivere nella scheda dei volontari né creare account da essa.

#### Scenario: Volontario aggiunto nel foglio
- **WHEN** il direttivo aggiunge l'email di un socio nella scheda dei volontari
- **THEN** dopo la sincronizzazione il pannello Soci mostra quel socio come volontario

#### Scenario: Volontario spuntato dal sito
- **WHEN** il direttivo spunta Volontario su una persona che non è nella scheda dei volontari
- **THEN** dopo la sincronizzazione la persona resta volontaria

#### Scenario: Volontario che non è socio
- **WHEN** nella scheda dei volontari c'è un'email che non corrisponde a nessun socio
- **THEN** la riga viene segnalata nel riepilogo e nessun account viene creato

### Requirement: Righe con la stessa email
Se più righe del foglio soci portano alla stessa persona (stessa email con lo stesso nome e cognome, oppure email diverse della stessa persona), la sincronizzazione SHALL usare la riga con la quota più recente senza segnalarla. Se la stessa email compare per persone diverse, SHALL valere la prima riga e le altre SHALL comparire tra le righe non lette con il motivo.

#### Scenario: Rinnovo con un nuovo numero di tessera
- **WHEN** un socio compare in due righe con la stessa email, tesserato nel 2024 e di nuovo nel 2026
- **THEN** sul sito risulta la quota 2026 e nessuna delle due righe è segnalata

#### Scenario: Due email della stessa persona
- **WHEN** una persona compare in una riga con l'email principale (quota 2025) e in un'altra con la secondaria (quota 2026)
- **THEN** sul sito risulta la quota 2026 e non nasce un secondo account

#### Scenario: Email condivisa da due familiari
- **WHEN** due persone diverse hanno la stessa email nel foglio
- **THEN** l'account del sito resta della prima e la seconda riga compare tra quelle non lette, con "email già usata da un'altra persona"

## ADDED Requirements

### Requirement: Socio dal Libro Soci
La sincronizzazione SHALL segnare con la casella Socio ogni persona che ha almeno una email nel foglio soci. Le scritture verso il foglio SHALL cercare la riga della persona con tutte le sue email; una riga nuova SHALL usare l'email principale.

#### Scenario: Direttivo iscritto
- **WHEN** un membro del direttivo senza la casella Socio compare nel foglio soci
- **THEN** dopo la sincronizzazione ha anche la casella Socio
