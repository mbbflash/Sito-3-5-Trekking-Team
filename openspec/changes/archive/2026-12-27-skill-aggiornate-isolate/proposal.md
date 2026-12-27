# Proposal

## Why

Le automazioni di GitHub scaricano programmi esterni e in alcuni casi lavorano con chiavi importanti. Conviene tenere le
due cose separate, così un pacchetto difettoso non arriva mai vicino a una chiave.

## What Changes

- **Aggiorna le skill** diventa in due passaggi su macchine diverse. Il primo scarica le versioni nuove ed esegue
  `openspec update` senza segreti; il secondo ha il token, non installa nulla, accetta solo i file previsti e apre la PR.
- Il secondo passaggio controlla `package.json`, lockfile, `versioni.json` e l'intestazione dei `SKILL.md`, e scrive lui il
  testo della PR. I testi del progetto originale stanno in fondo, come dati.
- Per le skill copiate da una repo git la PR indica la data prima della quale non va unita.
- `GH_SKILL_TOKEN` si legge dall'ambiente GitHub `skill`, da limitare a `main`.
- Pubblica in produzione, Copia del database e Importa vecchio sito non usano più la cache delle Actions.
- La copia settimanale del database usa gli strumenti dell'ultima versione pubblicata.
- Le guide dicono quali chiavi cambiare quando un collaboratore lascia e dove salvare le copie a mano del database, che
  `.gitignore` ora esclude.

Resta fuori: lo spostamento delle anteprime su un altro account Cloudflare; qualsiasi modifica al sito.

Dati personali: nessun dato nuovo. Piano gratuito: nessun effetto, qualche minuto di Actions in più al mese.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `flusso-contributi`: aggiornamento delle skill in due passaggi e chiavi da cambiare quando un collaboratore lascia.
- `piattaforma-sicurezza`: niente cache nei workflow di produzione, strumenti della copia settimanale.

## Impact

`.github/workflows/` (`aggiorna-skill.yml`, `copia-database.yml`, `produzione.yml`, `importa-vecchio-sito.yml`),
`scripts/aggiorna-skill/`, `tests/unit/`, `.gitignore`, `docs/`. Nessuna dipendenza nuova.
