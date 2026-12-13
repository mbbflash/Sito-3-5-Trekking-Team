## ADDED Requirements

### Requirement: Controlli prima della pubblicazione
Prima di toccare database e Worker di produzione, il workflow **Pubblica in produzione** SHALL eseguire
`npm run check`, salvo quando il commit di `main` da pubblicare arriva da una PR unita il cui ultimo commit ha il
controllo "Esito CI" verde: in quel caso SHALL saltarlo e scriverlo nel riepilogo della run.

#### Scenario: Commit da una PR verde
- **WHEN** si pubblica un commit di `main` prodotto da una PR con "Esito CI" verde
- **THEN** il workflow non rilancia `npm run check` e passa a migrazioni e pubblicazione

#### Scenario: Commit senza PR verde
- **WHEN** il commit di `main` non arriva da una PR, oppure la sua CI non è verde o non si trova
- **THEN** il workflow esegue `npm run check` e si ferma se fallisce
