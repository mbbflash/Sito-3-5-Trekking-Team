## ADDED Requirements

### Requirement: Tema chiaro e scuro
Il sito SHALL offrire un pulsante per scegliere il tema Chiaro, Scuro o Automatico (che segue l'impostazione del dispositivo, predefinito). La scelta SHALL essere ricordata sul dispositivo e SHALL valere per sito pubblico, area soci e pannello direttivo, mantenendo i colori del marchio di `DESIGN.md` con un contrasto leggibile.

#### Scenario: Tema automatico
- **WHEN** il dispositivo è impostato in modalità scura e il visitatore non ha scelto un tema
- **THEN** il sito si apre con il tema scuro

### Requirement: Scorciatoie da tastiera
Fuori da un campo di testo il tasto "/" SHALL portare il cursore nella casella di ricerca della pagina o scheda aperta, se ce n'è una, e il tasto Esc SHALL chiudere la finestra aperta.

#### Scenario: Scorciatoia di ricerca
- **WHEN** il direttivo è nella scheda Soci e preme "/"
- **THEN** il cursore va nella casella di ricerca dei soci
