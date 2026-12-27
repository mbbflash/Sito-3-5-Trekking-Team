# Design

## Cosa contiene l'originale

Lette per intero le sette skill della versione 5.4.0 (commit `4b36f09`, 12 dicembre 2026, quindi oltre i 3 giorni di
quarantena) e guardati hook e script. Ogni skill è un solo `SKILL.md`.

| Skill | Scelta | Motivo |
| --- | --- | --- |
| `ponytail` | dentro | è il metodo: riusare, poi libreria standard, poi il minimo codice |
| `ponytail-review` | dentro | rilegge una modifica e il codice collegato, in sola lettura |
| `ponytail-debt` | dentro | elenca i commenti `shortcut:` che la prima skill fa scrivere, così non si dimenticano |
| `ponytail-audit` | dentro, solo su richiesta | controlla la qualità di tutta la repo. In parte si sovrappone a `security-audit`: la nostra sezione dice che la sicurezza resta di quella skill e che il rapporto sta solo nella chat |
| `ponytail-task-to-pr` | fuori | pubblica su GitHub, avvia fino a dieci revisioni di agenti e lascia il merge alla persona, al contrario di `AGENTS.md` |
| `ponytail-gain`, `ponytail-help` | fuori | risultati pubblicati dall'autore e istruzioni del plugin |

## Niente hook

Il plugin attiva la modalità con programmi Node che partono all'avvio, a ogni messaggio e per ogni agente avviato. Scrivono file nella
cartella personale e, se configurati, mandano dati a un indirizzo web. Come per Impeccable non si copiano. Conseguenza:
la skill non è sempre accesa. L'assistente la apre da solo quando la descrizione corrisponde al lavoro (dice "any coding
task") o perché lo indica `AGENTS.md`, oppure la persona scrive `/ponytail`. Chi vuole l'attivazione automatica può
installare il plugin per conto suo.

## Contrasti con le nostre regole

Presa alla lettera la skill può far saltare dei passaggi ("Trivial changes need none" sui test, "Deletion beats
addition"). La nostra sezione in testa a ogni `SKILL.md` dice che il minimo vale per la soluzione e non per il percorso,
che i test seguono `AGENTS.md`, che il codice funzionante non si riscrive per accorciarlo, che i rapporti sono in italiano
e che una falla già in `main` si dice solo alla persona.

## Consigliata e non obbligatoria

Quanto una modifica sia "piccola" non si misura in CI, e un'altra casella nel template sarebbe solo da spuntare. Per
renderla obbligatoria basta cambiare `AGENTS.md` e il template con una nuova change.

## Controllo mensile

- Una voce sola `ponytail` in `versioni.json` e una PR sola, perché le quattro skill escono con lo stesso tag `vX.Y.Z`.
- `main.ts`: funzione `ponytail()` con `versioneDaTag()` e `innestaRegole()`, già usate per Humanizer. Si ferma se in una
  delle quattro cartelle compare un file oltre a `SKILL.md`, ed elenca nella PR le skill lasciate fuori, così una nuova si nota.
- `controlli.ts`: il passaggio con il token accetta solo i quattro `SKILL.md`, `LICENSE` e `versioni.json`.
- `aggiorna-skill.yml`: `ponytail` nei due elenchi. Permessi, orario e secret restano gli stessi.

## Guide web moderne, skill Cloudflare e revisione di design

Non servono, non cambiano codice del browser, backend o schermate.
