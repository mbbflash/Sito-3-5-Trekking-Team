# Design

## Context

I test e2e girano su Chromium (progetto `computer`) in tre gruppi paralleli. `tests/e2e/anteprima.spec.ts` costruisce
già l'anteprima con dati finti una volta per esecuzione e la serve da un server http locale; l'anteprima ha un
account dimostrativo del direttivo e contiene tutte le schermate del sito senza backend.

## Decisions

- **Anteprima invece di `vite dev`**: ha tutte le schermate del direttivo con dati completi e non dipende dal database
  locale; il build si fa una volta sola, già oggi.
- **Tre regole, scelte per non dare falsi allarmi** (provate sull'anteprima di oggi: zero segnalazioni; con il difetto
  della PR 198 rimesso, il test fallisce):
  1. *Testo schiacciato*: un nodo di testo di almeno 6 caratteri che occupa 3 o più righe con meno di 5 caratteri per
     riga in media.
  2. *Griglia sbilanciata*: in un contenitore `grid` con almeno due colonne, due figli sulla stessa riga dove il primo
     è alto meno di 70 px e largo più di 1,6 volte il secondo, e il secondo è alto più di 250 px e più di 4 volte il
     primo.
  3. *Pagina più larga dello schermo*: `scrollWidth` del documento oltre la larghezza della finestra.
  Scartata la regola "un elemento il cui contenuto esce di lato": segnala menu a tendina, caroselli e ombre, cioè
  soprattutto cose volute.
- **Due larghezze**: 390 (telefono) e 1440 (computer). Le griglie a due colonne partono da 900 px, quindi 1440 le
  copre; aggiungere 1167 raddoppierebbe i tempi senza casi nuovi trovati nella scansione fatta.
- **Un test per gruppo di schermate e larghezza** (pubbliche, area soci, direttivo): si dividono tra i gruppi della CI
  e un fallimento dice subito dove guardare. Il messaggio elenca schermata, regola ed elemento.
- **Sezioni chiuse aperte** (`details`) prima del controllo, perché molte impostazioni stanno lì dentro.
- **Elenco delle schermate** scritto nel test, accanto alle rotte di `src/app/main.tsx`: una schermata nuova si
  aggiunge lì (lo ricordano AGENTS.md e il commento del test).

## Risks / Trade-offs

- Una schermata nuova non aggiunta all'elenco non è controllata → regola in AGENTS.md e commento nel test.
- Soglie troppo strette potrebbero segnalare un'impaginazione voluta → si correggono con questa change, mai
  disattivando il test.
