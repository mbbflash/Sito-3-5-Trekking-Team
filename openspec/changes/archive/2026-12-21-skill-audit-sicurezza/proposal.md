# Proposal

## Why

Il sito gestisce dati personali dei soci e gli assistenti AI ci lavorano ogni giorno, ma la repo non ha un metodo
condiviso per cercare falle di sicurezza. Cloudflare pubblica la skill
[security-audit](https://github.com/cloudflare/security-audit-skill) (MIT), adatta a un progetto su Workers, D1 e R2:
rivede una singola modifica, oppure tutta la repo quando qualcuno lo chiede.

## What Changes

- Copia della skill in `.claude/skills/security-audit/`, fissata al commit
  `ff8913ca900023b4b50b7d0db54fb9c321d7d29f` (17 dicembre 2026): i testi, lo schema JSON e i 18 script Node, senza
  dipendenze npm. Restano fuori i test, i benchmark, i contenitori, gli esempi e i file Python per Oh My Pi.
  Testi e script sono stati letti per intero prima della copia, senza trovare nulla di sospetto.
- Sezione "Regole di questo progetto" in testa a `SKILL.md`, che prevale sul resto della skill.
- **Niente risultati nella repo, che è pubblica**: rapporti, baseline, pacchetti, modello di minaccia e file di contesto
  stanno fuori dalla repo. `.gitignore` esclude i nomi usati dalla skill come seconda protezione. In PR, commit, issue e
  commenti si scrive solo che la revisione è stata fatta; una falla già presente si comunica in privato.
- **Revisione di sicurezza obbligatoria** (un solo agente, sola lettura, sulla singola modifica) per le PR che toccano
  login, sessioni, permessi, database, dati dei soci o intestazioni di sicurezza. Nuova sezione nel template della PR.
- **Audit completo solo su richiesta esplicita della persona**, dopo averle mostrato numero di agenti, tempo e costo
  stimati. Mai in una sessione che contiene segreti di produzione, mai contro il sito online.
- L'invio a OSV di nomi e versioni dei pacchetti e lo scaricamento dei loro sorgenti richiedono ogni volta il sì della
  persona.
- La skill entra nel controllo mensile "Aggiorna le skill". Non avendo versioni, si segue la data del commit, con la
  stessa quarantena di 3 giorni. Contiene codice, quindi il merge di questi aggiornamenti lo decide sempre chi cura la repo.

Resta fuori: l'esecuzione di un audit, la revisione automatica in CI (servirebbe una chiave API come secret), qualsiasi
modifica al sito.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: revisione di sicurezza delle PR sensibili, riservatezza dei risultati, aggiornamento mensile della skill.

## Impact

`.claude/skills/security-audit/`, `.claude/skills/versioni.json`, `.gitignore`, `.github/workflows/aggiorna-skill.yml`
(zona sensibile, prevista da questa change: solo una voce in più nell'elenco delle skill e i commenti),
`.github/pull_request_template.md`, `scripts/aggiorna-skill/`, `tests/unit/aggiorna-skill.test.ts`, `AGENTS.md`,
`CLAUDE.md`, `README.md`, `docs/skill-agenti.md`. Nessuna dipendenza nuova, nessun cambiamento al sito pubblicato.
