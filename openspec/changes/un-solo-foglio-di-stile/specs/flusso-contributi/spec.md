## ADDED Requirements

### Requirement: Fogli di stile senza regole morte
La grafica del sito SHALL stare in un solo foglio, `src/app/stili.css`, insieme a Tailwind; il tema scuro, l'editor
delle pagine e le schermate caricate a parte MAY avere un foglio loro. Ogni classe e ogni id usati nei selettori dei
fogli di `src/app` e `src/quiz` MUST comparire nel codice, oppure cominciare con un prefisso che il codice compone a
runtime. I test SHALL fallire indicando foglio, riga e selettore quando trovano una regola morta.

#### Scenario: Classe non più usata
- **WHEN** una PR toglie da un componente l'ultima `className` che usava una classe e lascia la sua regola nel foglio
- **THEN** i test falliscono e indicano la regola da togliere

#### Scenario: Classe composta a runtime
- **WHEN** un componente scrive `` `riq-${stile}` `` e il foglio ha la regola `.riq-attenzione`
- **THEN** la regola è considerata viva e i test passano

#### Scenario: Unione senza cambiamenti visibili
- **WHEN** si apre una qualsiasi schermata dell'anteprima dopo l'unione dei fogli
- **THEN** ogni elemento ha gli stessi stili calcolati di prima, in tema chiaro e scuro, da telefono e da computer
