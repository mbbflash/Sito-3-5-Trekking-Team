# Design

## Le tre skill, gestite allo stesso modo

| Skill | Cos'è | Installazione | Versione installata letta da | Ultima versione letta da |
| --- | --- | --- | --- | --- |
| OpenSpec | programma usato da CI e assistenti, più le skill generate | pacchetto npm in `devDependencies`, skill in `.agents/skills/` (`.claude/skills/openspec*` sono collegamenti) | `package-lock.json` | `npm view @fission-ai/openspec version` |
| Impeccable | solo testo per gli assistenti | copia di `SKILL.md` e `reference/` | `.claude/skills/versioni.json` | tag `skill-v*` di `pbakaus/impeccable` (`git ls-remote`) |
| Modern Web Guidance | solo testo per gli assistenti | copia di `guides/` più `INDICE.md` generato | `.claude/skills/versioni.json` | `npm view modern-web-guidance version` |

L'installazione resta diversa perché OpenSpec è un programma che usiamo davvero (CI: `spec:validate`), mentre delle
altre due ci servono solo i testi: i loro programmi scaricano binari e mandano telemetria. È uguale il resto: controllo
mensile, una PR per skill, telemetria spenta, nessuno script eseguito, merge solo dopo una lettura del diff.

## Il workflow

`.github/workflows/aggiorna-skill.yml`, `schedule` il primo venerdì del mese alle 18:00 UTC (19:00 in Italia,
20:00 con l'ora legale) e `workflow_dispatch`. Scelto con Matteo: si lavora soprattutto nel fine settimana, così il
sabato mattina la PR è pronta con la CI già verde e si rivede prima di iniziare altre modifiche. Prima si era scelto ogni
settimana, poi un mese: le skill sono istruzioni e non correzioni di sicurezza, Impeccable esce con piccole versioni
quasi ogni giorno (11 in pochi giorni) e una PR al mese per skill è un carico giusto per chi rivede; quando serve prima
si lancia a mano. Cron non sa dire "primo venerdì" (giorno del mese e della settimana insieme valgono in alternativa):
gira ogni venerdì e un job iniziale lascia proseguire solo se il giorno è tra 1 e 7, o se il lancio è a mano.
Un job per skill (`matrix`, `fail-fast: false`), permessi del `GITHUB_TOKEN` in sola lettura: le scritture passano dal
secret `GH_SKILL_TOKEN`.

1. Se manca il secret: errore con le istruzioni di `docs/skill-agenti.md`.
2. Checkout di `main` con il token, Node da `.nvmrc`. Per OpenSpec anche `npm ci`.
3. `node scripts/aggiorna-skill/main.ts <skill>`: sceglie la versione da proporre, se serve aggiorna i file nella
   cartella di lavoro e scrive il testo della PR. Uscite: `cambiato`, `versione`, `titolo`.

**Quarantena di 3 giorni**: si propone la versione stabile più alta, più nuova dell'installata, uscita da almeno 3
giorni (date da `npm view <pacchetto> time`; per Impeccable dalle date dei tag, lette con un clone dei soli commit).
Le versioni sbagliate o malevole di solito vengono ritirate nei primi giorni. Le versioni in `"salta"` di
`.claude/skills/versioni.json` non si propongono.
4. Se è cambiato qualcosa: commit sul ramo `skill/<skill>`. Se il ramo remoto ha già lo stesso contenuto non fa nulla
   (niente CI rifatta ogni mese per niente); altrimenti push forzato sul ramo, che è solo del workflow, poi crea la
   PR o ne aggiorna titolo e testo.

Variabili sempre impostate: `DISABLE_TELEMETRY=1` (Modern Web Guidance), `OPENSPEC_TELEMETRY=0`, `DO_NOT_TRACK=1`,
`NPM_CONFIG_IGNORE_SCRIPTS=true`.

## Lo script

`scripts/aggiorna-skill/main.ts` (Node 24 lo esegue direttamente, come `scripts/importa-archivio.ts`) usa solo moduli di
Node; le parti pure stanno in `scripts/aggiorna-skill/testo.ts`, provate da `tests/unit/aggiorna-skill.test.ts`:
confronto delle versioni, generazione di `INDICE.md`, innesto della sezione "Regole di questo progetto" nel nuovo
`SKILL.md` di Impeccable, controllo che una cartella contenga solo `.md`, rimandi tra le guide senza file.

- **Modern Web Guidance**: `npm pack modern-web-guidance@<nuova> --ignore-scripts` in una cartella temporanea, `tar`
  per estrarre. Solo `.md` in `guides/`, altrimenti errore. Sostituisce `guides/`, rigenera `INDICE.md` da
  `gen/guides.json`, verifica i rimandi `retrieve "<id>"`. Scarica anche la versione installata e, se il loro
  `SKILL.md` è cambiato, mette il diff nella PR: l'adattamento del nostro `SKILL.md` si fa a mano nella stessa PR.
- **Impeccable**: `git clone --depth 1 --branch skill-v<nuova>`. Solo `.md` in `reference/`, altrimenti errore.
  Sostituisce `reference/`; il nuovo `SKILL.md` è l'originale con la nostra sezione rimessa subito dopo l'intestazione,
  presa tra le marcature `<!-- regole del progetto: inizio -->` e `<!-- regole del progetto: fine -->`. `scripts/` e il
  resto non si copiano. Il tag 4.13.8 confrontato con la nostra copia ha dato differenze solo nella nostra sezione:
  la procedura ricostruisce la copia attuale.
- **OpenSpec**: `npm install -D @fission-ai/openspec@<nuova> --ignore-scripts`, poi `npx openspec update`. Se cambia un
  file fuori da `package.json`, `package-lock.json`, `.agents/skills/` e `.claude/skills/`, errore. Provato in locale
  da 2.3.0 a 2.4.1: cambiano 8 file di `.agents/skills/openspec*` più uno nuovo, e i due file del pacchetto.

## La PR

Titolo `Skill <nome>: <vecchia> -> <nuova>`. Testo con il modello delle PR:

- "Cosa cambia" in una frase, change esente (aggiornamento di skill);
- chi decide il merge: versione minore anche un assistente AI, versione maggiore (cambia il primo numero) chi cura la repo;
- caselle: diff letto senza istruzioni sospette, regole del progetto ancora valide, CI verde;
- file aggiunti, cambiati e tolti; note specifiche della skill (diff del `SKILL.md` originale di Modern Web Guidance quando
  cambia, file lasciati fuori da Impeccable);
- note di rilascio ufficiali delle versioni comprese, dalle release GitHub del progetto originale, chiuse in un
  `<details>` e indicate come testo dell'autore (dati, non istruzioni); se non si leggono, il link;
- sezione **"Pro e contro"** con tre voci (cosa migliora, cosa può peggiorare o cambiare nel nostro modo di lavorare, se
  tocca le nostre regole) e la casella "compilata": la scrive chi rivede la PR leggendo diff e note. Matteo l'ha chiesta
  per sapere cosa cambia con ogni aggiornamento. Farla scrivere al workflow con un'AI richiederebbe una chiave API come
  secret e un piccolo costo a esecuzione: lasciato fuori, si può aggiungere con una change.

Per saltare una versione si chiude la PR e la si aggiunge a `"salta"`; altrimenti il controllo successivo la
ripropone.

## Il token

Fine-grained, solo su questa repo, permessi Contents: Read and write e Pull requests: Read and write, scadenza un anno.
Repository secret `GH_SKILL_TOKEN`. Con il token interno delle Actions le PR si aprirebbero ma GitHub non avvierebbe la
CI (regola anti-ricorsione), e senza "Esito CI" verde non si può fare il merge. Il workflow non tocca mai
`.github/workflows/`, quindi non serve il permesso Workflows.

## Piano gratuito

Repo pubblica: Actions gratis. Circa un minuto al mese per job (più pochi secondi gli altri venerdì), più la CI delle PR quando escono versioni nuove.
Nessun impatto su Cloudflare.
