# Design

## Cosa cambia nelle serie nuove e perché qui non rompe nulla

- **checkout** 5 passa a Node 24. La 6 salva le credenziali in un file a parte e non in `.git/config`; `git push` nello
  stesso job continua a funzionare, e lo usa solo il registro. La 7 rifiuta il codice delle PR da fork con
  `pull_request_target` e `workflow_run`, che qui non si usano.
- **setup-node** 5 e 6 accendono da sole la cache se `package.json` dichiara npm in `packageManager` o `devEngines`. Non lo
  dichiara, quindi la cache resta solo dove è chiesta (`cache: npm`) e non entra nella pubblicazione. La 7 cambia il
  comportamento di `registry-url`, che non usiamo.
- **github-script** 9 non permette più `require('@actions/github')` e riserva il nome `getOctokit`. I nostri script usano
  solo `github`, `context`, `core` e moduli di Node.
- **cache** e **upload-artifact** cambiano motore e librerie. Le opzioni usate restano uguali, e l'archivio caricato è
  ancora uno zip che `gh run download` legge.

Tutte chiedono un runner recente (2.327.1 o successivo); usiamo solo quelli di GitHub, sempre aggiornati.

## Commit esatto

Un'etichetta come `v7` può essere spostata su un altro commit, l'impronta no. Le impronte sono state confrontate con le
etichette delle repo ufficiali. La versione più recente è del 1 dicembre 2026, quindi fuori dalla quarantena di 3 giorni.

## Come si prova

CI, anteprima e "README allineato" girano sulla PR stessa e coprono quattro azioni. Il registro gira al merge.
`upload-artifact` sta solo in "Aggiorna le skill", che lavora solo da `main`: si prova al primo controllo mensile, venerdì
1 gennaio 2027. Se non funzionasse, il workflow diventerebbe rosso e non aprirebbe la PR delle skill, senza altri effetti.
Pubblicazione, copie del database e import usano solo checkout e setup-node, con le stesse opzioni già provate dalla CI;
la prima pubblicazione resta comunque da guardare.
