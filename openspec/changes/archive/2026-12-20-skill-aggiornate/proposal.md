# Proposal

## Why

Le tre guide che gli assistenti AI devono seguire (OpenSpec, Impeccable, Modern Web Guidance) restano ferme alla
versione installata: Impeccable è alla 4.13.8 mentre l'originale è alla 4.13.19, OpenSpec alla 2.3.0 mentre è uscita la
2.4.1. Matteo vuole un controllo periodico (scelto **mensile**, il primo venerdì del mese) che le confronti con le versioni ufficiali e proponga l'aggiornamento,
gestendo le tre allo stesso modo.

## What Changes

- Nuovo workflow `.github/workflows/aggiorna-skill.yml` ("Aggiorna le skill"), il primo venerdì del mese la sera e a mano: per ogni
  skill guarda l'ultima versione ufficiale uscita da almeno 3 giorni (quarantena) e, se è più nuova, apre una PR con i
  soli file di testo aggiornati. Una sola PR aperta per skill, aggiornata se esce un'altra versione prima del merge.
  Versioni da saltare in `.claude/skills/versioni.json`.
  - Modern Web Guidance: scarica il pacchetto npm senza eseguirlo, sostituisce `guides/` e rigenera `INDICE.md`.
  - Impeccable: scarica il tag ufficiale `skill-v*`, sostituisce `reference/` e `SKILL.md` tenendo la nostra sezione
    "Regole di questo progetto".
  - OpenSpec: aggiorna il pacchetto in `package.json` e nel lockfile e rigenera le skill con `openspec update`.
  - Telemetria sempre spenta, nessuno script di installazione eseguito, mai file che non siano testo nelle cartelle
    delle skill: se ne arrivano il workflow si ferma.
- **La PR non si unisce mai da sola**: le skill sono istruzioni che gli assistenti seguono alla lettera, quindi qualcuno
  legge il diff prima del merge. La PR riporta le note di rilascio ufficiali e i file aggiunti, cambiati e tolti, e ha una
  sezione **"Pro e contro"** che chi la rivede compila prima del merge. Versione minore: il merge lo può fare anche un
  assistente AI; versione maggiore: decide chi cura la repo.
- Nuovo secret `GH_SKILL_TOKEN` (token fine-grained solo su questa repo, Contents e Pull requests in scrittura), perché
  GitHub non avvia la CI sulle PR aperte dal token interno delle Actions. Senza secret il workflow si ferma e lo dice.
- Script `scripts/aggiorna-skill/` (Node, nessuna dipendenza nuova) con le parti pure provate da test unitari.
- `.claude/skills/versioni.json`: versione installata di Modern Web Guidance e Impeccable, letta dal workflow.
- `docs/skill-agenti.md`: tabella unica delle tre skill (cosa sono, da dove vengono, come sono installate, come si
  aggiornano, come si rivede la PR). `AGENTS.md`, `README.md`, `docs/contributi-e-segreti.md` e le due `PROVENIENZA.md`
  la richiamano. Gli aggiornamenti delle skill sono esenti da change OpenSpec come gli aggiornamenti di dipendenze.
- Le marcature `<!-- regole del progetto -->` intorno alla nostra sezione in `.claude/skills/impeccable/SKILL.md`, per
  poterla rimettere in automatico.

Resta fuori: il merge automatico; l'aggiornamento di altre dipendenze (niente Dependabot); qualsiasi modifica al sito.

Dati personali e sicurezza: nessun dato dei soci. Il nuovo token ha permessi solo su questa repo e scade; il workflow
gira solo da `main`, su orario o a mano, mai sulle PR. Riduce il rischio di guide vecchie e rende visibile ogni cambio
delle istruzioni per gli assistenti.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: aggiunto il requisito sull'aggiornamento mensile delle skill per gli assistenti AI.

## Impact

`.github/workflows/aggiorna-skill.yml` (zona sensibile, prevista da questa change), `scripts/aggiorna-skill/`,
`tests/unit/aggiorna-skill.test.ts`, `.claude/skills/versioni.json`, `.claude/skills/impeccable/SKILL.md` (solo le
marcature), `.claude/skills/*/PROVENIENZA.md`, `docs/skill-agenti.md`, `docs/contributi-e-segreti.md`, `AGENTS.md`,
`README.md`. Nessun cambiamento al sito pubblicato.
