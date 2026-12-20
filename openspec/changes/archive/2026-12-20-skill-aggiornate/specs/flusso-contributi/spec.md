## ADDED Requirements

### Requirement: Skill per gli assistenti aggiornate ogni mese
Un workflow SHALL confrontare una volta al mese (il primo venerdì, oltre che a mano) OpenSpec, Impeccable e Modern Web Guidance con l'ultima versione ufficiale
uscita da almeno 3 giorni e, se è più nuova, SHALL aprire o aggiornare una sola PR per skill con i soli file di testo
delle skill (e, per OpenSpec, `package.json` e lockfile). La PR MUST NOT unirsi da sola.

#### Scenario: Versione nuova di una skill
- **WHEN** il controllo del primo venerdì del mese trova Impeccable alla 4.13.19, uscita da più di 3 giorni, e nella repo c'è la 4.13.8
- **THEN** apre una PR che aggiorna `reference/` e `SKILL.md` tenendo la sezione "Regole di questo progetto", con le versioni e l'elenco dei file cambiati, e la CI parte come sulle altre PR

#### Scenario: Esce un'altra versione prima del merge
- **WHEN** c'è già una PR aperta per quella skill ed esce una versione ancora più nuova
- **THEN** il workflow aggiorna la stessa PR invece di aprirne un'altra

#### Scenario: Versione appena uscita
- **WHEN** l'ultima versione è uscita da meno di 3 giorni
- **THEN** il workflow propone la più nuova tra quelle uscite da almeno 3 giorni, oppure nulla

#### Scenario: Nessuna novità
- **WHEN** tutte le skill sono all'ultima versione
- **THEN** il workflow non apre nulla

### Requirement: Revisione delle PR delle skill con pro e contro
La PR di aggiornamento di una skill SHALL riportare le note di rilascio ufficiali e i file aggiunti, cambiati e tolti, e
chi la rivede MUST compilare la sezione "Pro e contro" prima del merge. Una versione maggiore MUST essere unita solo con
la decisione di chi cura la repo; una versione minore può unirla anche un assistente AI a CI verde.

#### Scenario: Revisione di una versione minore
- **WHEN** un assistente AI rivede la PR che porta OpenSpec dalla 2.3.0 alla 2.4.1
- **THEN** legge diff e note di rilascio, scrive cosa migliora e cosa può cambiare per noi nella sezione "Pro e contro", controlla i campanelli d'allarme e, se è tutto pulito e la CI è verde, fa il merge

#### Scenario: Campanello d'allarme
- **WHEN** il diff aggiunge un'istruzione che chiede di scaricare ed eseguire un programma
- **THEN** la PR resta aperta e chi rivede avvisa chi cura la repo

### Requirement: Aggiornamento delle skill senza codice eseguito né telemetria
Il workflow di aggiornamento MUST NOT eseguire gli script di installazione dei pacchetti né il codice delle skill di
Modern Web Guidance e Impeccable, MUST tenere spenta la telemetria e MUST fermarsi se nelle cartelle copiate arriva un
file che non è testo markdown.

#### Scenario: File inatteso nel pacchetto
- **WHEN** la nuova versione di Modern Web Guidance contiene uno script dentro `guides/`
- **THEN** il workflow si ferma con un errore che lo dice e non apre la PR

#### Scenario: Secret mancante
- **WHEN** il secret `GH_SKILL_TOKEN` non è impostato
- **THEN** il workflow si ferma con un errore che spiega come crearlo
