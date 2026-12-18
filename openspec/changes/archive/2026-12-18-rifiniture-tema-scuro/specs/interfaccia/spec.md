## ADDED Requirements

### Requirement: Segni del marchio nel tema scuro
Nel tema scuro il segnavia delle schede e del cartello, gli scudi dei badge e le grafiche dei blocchi SHALL usare un
bordeaux (`--segnavia`) e SHALL NOT usare il rosa riservato ai testi.

#### Scenario: Scheda di un'uscita al buio
- **WHEN** un visitatore con il tema scuro apre l'elenco degli eventi
- **THEN** il segnavia sul bordo di ogni scheda è bordeaux e bianco

### Requirement: Pulsanti leggibili in ogni tema
Ogni pulsante principale SHALL avere una forma riconoscibile rispetto al fondo su cui sta, in tema chiaro e scuro: sulle
fasce bordeaux il pulsante SHALL essere bianco con testo bordeaux. Un pulsante spento SHALL essere grigio e SHALL NOT
essere un bordeaux sbiadito.

#### Scenario: Fascia "Cammina con noi" al buio
- **WHEN** un visitatore con il tema scuro arriva in fondo alla home
- **THEN** "Diventa socio" è un pulsante bianco con il testo bordeaux

#### Scenario: Pulsante spento
- **WHEN** nel direttivo un pulsante non si può ancora usare
- **THEN** è grigio con il testo grigio, in tema chiaro e scuro

### Requirement: Scelta attiva visibile nei selettori
Nei selettori a segmenti (Area soci e Direttivo, gruppi del direttivo, tipi di post) la scelta attiva SHALL essere
distinguibile dalle altre anche nel tema scuro, con fondo bordeaux pieno e testo bianco. Testi bianchi su fondo
colorato (numeri dei passi, contatori) SHALL avere un contrasto di almeno 4,5:1.

#### Scenario: Gruppi del direttivo al buio
- **WHEN** un membro del direttivo con il tema scuro apre il gruppo Soci
- **THEN** "Soci" ha il fondo bordeaux e il testo bianco, gli altri gruppi no

### Requirement: Un solo colore forte nella home
La card "Quiz della serata" nella home SHALL usare le superfici del sito con il titolo bordeaux; il verde bosco del quiz
SHALL restare dentro il quiz. Radio e caselle native SHALL usare il colore del sito.

#### Scenario: Quiz aperto
- **WHEN** il quiz della serata è aperto e un visitatore apre la home
- **THEN** la card del quiz è chiara (scura nel tema scuro) con il titolo bordeaux, senza verde
