## MODIFIED Requirements

### Requirement: Tema chiaro e scuro
Il sito SHALL offrire un pulsante per scegliere il tema Chiaro, Scuro o Automatico (che segue l'impostazione del dispositivo, predefinito). La scelta SHALL essere ricordata sul dispositivo e SHALL valere per sito pubblico, area soci e pannello direttivo, mantenendo i colori del marchio di `DESIGN.md` con un contrasto leggibile.

#### Scenario: Tema automatico
- **WHEN** il dispositivo è impostato in modalità scura e il visitatore non ha scelto un tema
- **THEN** il sito si apre con il tema scuro

#### Scenario: Blocco in alto nel tema scuro
- **WHEN** il sito è in tema scuro
- **THEN** il profilo delle montagne in fondo al blocco in alto ha il colore della pagina, senza fasce bianche, e testi ed etichette restano sopra 4,5:1 di contrasto

#### Scenario: Editor e testo evidenziato nel tema scuro
- **WHEN** il direttivo modifica una pagina con il tema scuro
- **THEN** i pulsanti dei formati, le scelte e gli avvisi restano sopra 4,5:1 di contrasto, come il testo evidenziato nella pagina
