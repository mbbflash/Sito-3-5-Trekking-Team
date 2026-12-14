## ADDED Requirements

### Requirement: Skill di design per gli assistenti AI
La repo SHALL includere una sola skill di design per gli assistenti AI, Impeccable, in `.claude/skills/impeccable/`,
con il testo della sua licenza e una nota di provenienza, e AGENTS.md SHALL dire quando usarla. La skill MUST far
prevalere `DESIGN.md` sulle proprie indicazioni e MUST lavorare solo come rifinitura dell'identità attuale.

#### Scenario: Revisione grafica di una pagina
- **WHEN** una persona chiede all'assistente di rivedere la grafica di una pagina
- **THEN** l'assistente usa la skill (`critique` o `audit`), legge `DESIGN.md` e restituisce un elenco di miglioramenti senza modificare il codice

#### Scenario: Consiglio della skill in contrasto con DESIGN.md
- **WHEN** la skill suggerisce qualcosa che `DESIGN.md` esclude, per esempio una modalità scura o un'animazione d'ingresso
- **THEN** l'assistente segue `DESIGN.md` e lo segnala alla persona

### Requirement: Skill di design senza codice eseguibile
La skill di design MUST NOT contenere script eseguibili o hook che partono da soli. Ogni modifica grafica proposta con
la skill SHALL seguire le stesse regole delle altre modifiche (change OpenSpec, branch, PR).

#### Scenario: Ritocco grafico approvato
- **WHEN** la persona approva uno dei miglioramenti proposti
- **THEN** l'assistente apre una change OpenSpec, lavora su un branch e porta la PR al merge con `npm run check` verde

#### Scenario: Aggiornamento della skill
- **WHEN** qualcuno aggiorna la skill da una versione nuova del progetto originale
- **THEN** ricopia solo `SKILL.md` e `reference/`, rimette la sezione "Regole di questo progetto" e lascia fuori script e hook
