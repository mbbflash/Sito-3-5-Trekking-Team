## ADDED Requirements

### Requirement: Controllo mensile delle skill per gli assistenti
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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Testi naturali con Humanizer
**Reason**: la skill non serve più e viene tolta dalla repo.
**Migration**: nessuna. I testi nuovi si scrivono senza una skill dedicata; quelli già online non cambiano.

### Requirement: Skill per gli assistenti aggiornate ogni mese
**Reason**: aveva uno scenario dedicato a Humanizer.
**Migration**: sostituito da "Controllo mensile delle skill per gli assistenti", con le stesse regole per le altre skill.
