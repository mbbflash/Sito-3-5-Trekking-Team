## ADDED Requirements

### Requirement: Testi naturali con Humanizer
La repo SHALL includere la skill Humanizer in `.claude/skills/humanizer/` con il testo originale, una sezione "Regole di
questo progetto" che la adatta all'italiano, la licenza e una nota di provenienza, senza script. Gli assistenti AI SHOULD
usarla sui testi nuovi o riscritti che leggono le persone e MUST NOT usarla per cambiare fatti, citazioni o testi legali
né per riscrivere testi già online senza una richiesta. L'uso della skill MUST NOT essere una condizione per il merge.

#### Scenario: Testo nuovo per una pagina
- **WHEN** un assistente AI scrive il testo di una nuova sezione del sito
- **THEN** lo rilegge con Humanizer in italiano, senza trattini lunghi e senza aggiungere fatti che la persona non ha dato

#### Scenario: Testo legale
- **WHEN** la persona chiede di rendere più naturale l'informativa privacy
- **THEN** l'assistente segnala i punti poco chiari e non riscrive il testo da solo

#### Scenario: Contrasto con le regole della repo
- **WHEN** un consiglio della skill va contro `AGENTS.md` o `DESIGN.md`
- **THEN** prevalgono le regole della repo

## MODIFIED Requirements

### Requirement: Skill per gli assistenti aggiornate ogni mese
Un workflow SHALL confrontare una volta al mese (il primo venerdì, oltre che a mano) OpenSpec, Impeccable, Modern Web Guidance e Humanizer con l'ultima versione ufficiale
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

#### Scenario: Versione nuova di Humanizer
- **WHEN** il controllo mensile trova una versione di Humanizer più nuova di quella installata e uscita da almeno 3 giorni
- **THEN** apre una PR che aggiorna `SKILL.md` e `LICENSE` tenendo la sezione "Regole di questo progetto"

### Requirement: Aggiornamento delle skill senza codice eseguito né telemetria
Il workflow di aggiornamento MUST NOT eseguire gli script di installazione dei pacchetti né il codice delle skill di
Modern Web Guidance, Impeccable e Humanizer, MUST tenere spenta la telemetria e MUST fermarsi se nelle cartelle copiate arriva un
file che non è testo markdown.

#### Scenario: File inatteso nel pacchetto
- **WHEN** la nuova versione di Modern Web Guidance contiene uno script dentro `guides/`
- **THEN** il workflow si ferma con un errore che lo dice e non apre la PR

#### Scenario: Secret mancante
- **WHEN** il secret `GH_SKILL_TOKEN` non è impostato
- **THEN** il workflow si ferma con un errore che spiega come crearlo
