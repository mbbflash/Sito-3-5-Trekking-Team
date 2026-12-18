## ADDED Requirements

### Requirement: File dell'interfaccia di lunghezza gestibile
Nessun file di `src/app` e `src/quiz` SHALL superare 1.100 righe, escluso il server finto dell'anteprima. Una schermata
che si avvicina al limite SHALL essere divisa in una cartella con un file per scheda o per passo, invece di alzare il
limite.

#### Scenario: Schermata troppo lunga
- **WHEN** una modifica porta un file dell'interfaccia oltre 1.100 righe
- **THEN** i test falliscono e indicano il file

#### Scenario: Pannello del direttivo diviso
- **WHEN** si apre il pannello del direttivo dopo la divisione in `direttivo/`
- **THEN** le schede si vedono e funzionano come prima, e si scaricano ancora in un solo pezzo a parte
