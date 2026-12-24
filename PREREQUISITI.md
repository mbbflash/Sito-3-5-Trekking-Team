# Prerequisiti

Da leggere **prima di lavorare alla repo**, per persone e assistenti AI. Serve a far sì che tutti usino gli stessi
strumenti, così i file generati (soprattutto `package-lock.json`) non cambiano da un computer all'altro.

Un assistente AI che inizia una sessione esegue i controlli della sezione [Verifica](#verifica) e, se qualcosa
non torna, lo sistema o lo segnala prima di modificare qualsiasi file.

## Versioni

| Strumento | Versione | Dove è fissata |
|---|---|---|
| Node.js | **24** (LTS) | `.nvmrc`, `engines` in `package.json`, CI, devcontainer |
| npm | **11** (incluso in Node 24) | `engines` in `package.json` |
| Git | qualsiasi recente | |

`.npmrc` contiene `engine-strict=true`: con una versione sbagliata `npm install` e `npm ci` si fermano con
l'errore `EBADENGINE` / `notsup`. È voluto, non va aggirato né disattivato.

**Non usare** yarn, pnpm o bun: il progetto usa solo npm e un solo lockfile, `package-lock.json`.

## Installazione

**Il modo più semplice**: GitHub Codespaces (Code > Codespaces > Create codespace on main) oppure Claude Code
sul web. L'ambiente ha già le versioni giuste e le dipendenze installate.

**Sul proprio computer**:
```bash
nvm install && nvm use          # legge .nvmrc e installa Node 24 (con nvm, fnm o volta)
node -v                         # v24.x
npm -v                          # 11.x
npm ci                          # installa esattamente le versioni del lockfile
npm run db:local                # database D1 locale con schema e dati di prova
echo 'SETUP_CODE="prova-locale"' > .dev.vars
npm run dev                     # http://localhost:5173
```

Se non si può cambiare la versione di Node, almeno npm va portato alla 11: `npm install -g npm@11`.

## Lockfile

- Per installare si usa **`npm ci`**, che non modifica `package-lock.json`. `npm install` senza argomenti va
  usato solo quando si cambia `package.json`.
- `package-lock.json` cambia **solo** in una PR che aggiunge, toglie o aggiorna dipendenze (e quella PR richiede
  una change OpenSpec, vedi [AGENTS.md](AGENTS.md)).
- Se `git status` mostra `package-lock.json` modificato senza che tu abbia toccato le dipendenze, non va
  committato: `git checkout -- package-lock.json` e poi controlla di avere Node 24 e npm 11.
- `overrides` in `package.json` porta a versioni corrette due pacchetti usati solo dagli strumenti di sviluppo
  (`skills` dentro OpenSpec, `glob` dentro `workbox-build`), finché i loro progetti non si aggiornano da soli. Quando
  succede, la riga si toglie e `npm audit` deve restare a zero.
- La CI ricalcola il lockfile con npm 11 e fallisce con "Lockfile coerente" se non coincide. Per correggerlo:
  con Node 24 lancia `npm install --package-lock-only` e committa il risultato, oppure ripristina il file da main
  con `git checkout origin/main -- package-lock.json`.

## Regole di lavoro

Le regole complete sono in [AGENTS.md](AGENTS.md). In breve:
- branch nuovo da `main` aggiornato, mai lavorare su `main`;
- change OpenSpec prima del codice per ogni nuova feature, partendo sempre da `/openspec-explore` e poi `/openspec-propose`, approvata da chi la scrive;
- zone sensibili (database, login, segreti, workflow, configurazione Cloudflare, dipendenze) solo se la change lo dice;
- skill obbligatorie già nella repo, in `.claude/skills/`, senza niente da installare: guide web moderne e Impeccable per
  le pagine, `workers-best-practices` e `durable-objects` per il backend, `security-audit` per le PR sensibili;
- `README.md` aggiornato nella stessa PR se cambiano comportamento, architettura, comandi o pubblicazione;
- `npm run check` verde prima della PR, poi merge in autonomia a CI verde (sotto);
- mai segreti o dati reali dei soci nel codice.

## Chiudere una PR

Chi apre la PR fa anche il merge, senza aspettare nessuno. Serve la GitHub CLI (`gh`, già presente in Codespaces
e in Claude Code sul web; altrimenti <https://cli.github.com>, poi `gh auth login`).

```bash
gh pr checks --watch --fail-fast           # aspetta i controlli; se uno è rosso, correggere e ripetere
git fetch origin main
if git diff --name-only "$(git merge-base origin/main HEAD)" origin/main | grep -qvE '\.md$|^docs/|^openspec/'; then
  git merge origin/main                    # main ha codice nuovo: aggiornare il branch
  npm ci && npm run check                  # riverificare
  git push                                 # la CI riparte: tornare al primo comando
fi                                         # se main ha cambiato solo documenti non serve
gh pr merge --squash --delete-branch       # squash merge e branch cancellato
git switch main && git pull                # pronti per la modifica successiva
```

## Verifica

Da eseguire all'inizio di ogni sessione di lavoro:

```bash
node -v                          # deve iniziare con v24
npm -v                           # deve iniziare con 11
git fetch origin && git status   # branch giusto, nessuna modifica inattesa
npm ci                           # se fallisce con EBADENGINE, sistemare le versioni
npm run check                    # tipi, lint, test API, spec: verde prima di iniziare
gh auth status                   # gh collegato, serve per aprire e chiudere le PR
```

Se `npm run check` è rosso già su `main` appena aggiornato, il problema non è tuo: segnalalo con una issue
invece di correggerlo dentro un'altra modifica.
