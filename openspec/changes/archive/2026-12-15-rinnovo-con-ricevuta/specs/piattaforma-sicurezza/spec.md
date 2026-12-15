## MODIFIED Requirements

### Requirement: Freno sui file in R2
Prima di salvare un file nel bucket R2 (ricevuta del modulo di adesione, ricevuta di rinnovo o foto dell'editor) il Worker SHALL controllare i consumi dell'account e SHALL NOT salvare il file se lo spazio R2 o le operazioni di classe A del mese superano il 90% della quota gratuita. Se i consumi non sono disponibili il salvataggio SHALL procedere. Con il freno attivo la richiesta di adesione e il rinnovo SHALL essere registrati comunque, senza ricevuta.

#### Scenario: Ricevuta con freno attivo
- **WHEN** lo spazio R2 dell'account è oltre il 90% di 10 GB e un visitatore invia il modulo di adesione con la ricevuta
- **THEN** la richiesta è registrata senza ricevuta e la risposta contiene `ricevuta_caricata: false`, così il modulo chiede di mandare la ricevuta per email

#### Scenario: Rinnovo con freno attivo
- **WHEN** il freno R2 è attivo e un socio invia la ricevuta di rinnovo
- **THEN** il rinnovo è registrato senza ricevuta e il Profilo chiede di mandarla per email

#### Scenario: Foto con freno attivo
- **WHEN** le operazioni R2 di classe A del mese sono oltre il 90% di 1 milione e il direttivo carica una foto
- **THEN** la risposta è un errore "Caricamento foto sospeso: quota gratuita di Cloudflare quasi esaurita." e il file non viene salvato

#### Scenario: Consumi non disponibili
- **WHEN** i secret delle analitiche non sono impostati
- **THEN** ricevute e foto vengono salvate come prima

## ADDED Requirements

### Requirement: Contenuto delle ricevute controllato
Il Worker SHALL accettare una ricevuta (adesione o rinnovo) solo se il tipo dichiarato è PDF, JPEG, PNG o WebP, se
non supera 5 MB e se i primi byte del file corrispondono a quel tipo. Una ricevuta SHALL essere servita solo al
direttivo, con `cache-control: private, no-store`.

#### Scenario: File travestito
- **WHEN** un socio carica un file HTML dichiarato come `image/png`
- **THEN** la risposta è un errore 400 "La ricevuta deve essere un PDF, JPG, PNG o WebP fino a 5 MB." e nulla viene salvato
