## ADDED Requirements

### Requirement: Freno sui file in R2
Prima di salvare un file nel bucket R2 (ricevuta del modulo di adesione o foto dell'editor) il Worker SHALL controllare i consumi dell'account e SHALL NOT salvare il file se lo spazio R2 o le operazioni di classe A del mese superano il 90% della quota gratuita. Se i consumi non sono disponibili il salvataggio SHALL procedere. Con il freno attivo la richiesta di adesione SHALL essere registrata comunque, senza ricevuta.

#### Scenario: Ricevuta con freno attivo
- **WHEN** lo spazio R2 dell'account è oltre il 90% di 10 GB e un visitatore invia il modulo di adesione con la ricevuta
- **THEN** la richiesta è registrata senza ricevuta e la risposta contiene `ricevuta_caricata: false`, così il modulo chiede di mandare la ricevuta per email

#### Scenario: Foto con freno attivo
- **WHEN** le operazioni R2 di classe A del mese sono oltre il 90% di 1 milione e il direttivo carica una foto
- **THEN** la risposta è un errore "Caricamento foto sospeso: quota gratuita di Cloudflare quasi esaurita." e il file non viene salvato

#### Scenario: Consumi non disponibili
- **WHEN** i secret delle analitiche non sono impostati
- **THEN** ricevute e foto vengono salvate come prima
