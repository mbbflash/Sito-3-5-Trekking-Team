## ADDED Requirements

### Requirement: Skill di Cloudflare per il backend
La repo SHALL includere le skill `workers-best-practices` e `durable-objects` di Cloudflare in `.claude/skills/`, con una
sezione "Regole di questo progetto", la licenza e una nota di provenienza, senza script. Ogni modifica al codice in
`src/worker/` o a `wrangler.jsonc` MUST passare dalla lettura di `workers-best-practices` prima di scrivere il codice, e ogni
modifica a un Durable Object MUST passare anche da `durable-objects`, salvo i refusi. L'esito SHALL stare nel modello della PR.

#### Scenario: Modifica a una rotta del Worker
- **WHEN** un assistente AI cambia una rotta in `src/worker/`
- **THEN** prima legge le parti pertinenti di `workers-best-practices`, poi scrive il codice e nella sezione "Skill Cloudflare (backend)" della PR indica le guide usate

#### Scenario: Modifica al quiz o alle presenze in diretta
- **WHEN** una modifica tocca `PartitaQuiz` o `PresenzeUscita`
- **THEN** l'assistente legge anche `durable-objects`

#### Scenario: PR senza backend
- **WHEN** una PR cambia solo pagine, test o documenti
- **THEN** le due skill non servono e la sezione della PR lo dice

#### Scenario: Collaboratore senza plugin
- **WHEN** una persona senza il plugin Cloudflare, o con un assistente diverso da Claude Code, scarica la repo
- **THEN** trova le due skill già pronte in `.claude/skills/`, senza installare niente

#### Scenario: Consiglio in contrasto con le regole della repo
- **WHEN** una skill di Cloudflare consiglia di cambiare `wrangler.jsonc`, di aggiungere un servizio o di pubblicare da riga di comando
- **THEN** prevale `AGENTS.md` e la modifica si fa solo se una change la prevede

### Requirement: Aggiornamento delle skill di Cloudflare
Il workflow mensile delle skill SHALL controllare anche `workers-best-practices` e `durable-objects`, usando la data del
commit come versione e la quarantena di 3 giorni. SHALL copiare solo `SKILL.md`, le guide in `references/` e la licenza,
tenendo la sezione "Regole di questo progetto", e MUST fermarsi se arriva un file non previsto.

#### Scenario: Guida cambiata
- **WHEN** un commit di più di 3 giorni fa cambia una guida di `durable-objects`
- **THEN** il workflow apre una PR solo per quella skill, con il commit copiato e la data prima della quale non va unita

#### Scenario: Script inatteso
- **WHEN** nella cartella di una delle due skill compare uno script
- **THEN** il workflow si ferma con un errore e non apre la PR
