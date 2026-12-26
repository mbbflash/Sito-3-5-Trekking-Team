# Design

## Dove sta il numero

- **Scelta: una riga "Con il quiz 0.2.0." nella versione del sito che lo porta online**, calcolata dalle voci "Quiz:". Una PR
  sola, un comando solo, nessun file in più da tenere allineato.
- **Un changelog separato per il quiz**: scartato. Le stesse PR andrebbero scritte due volte.
- **Tag e release del quiz**: scartati. Sito e quiz sono lo stesso Worker e il tag serve alla copia del database e allo SBOM.

Una pubblicazione che cambia solo il quiz alza comunque anche il numero del sito, perché serve un tag nuovo. Il contrario no:
il quiz tiene numero e data finché non cambia lui.

## Cosa conta come modifica del quiz

`quiz.html`, `src/quiz/`, `src/shared/quiz/` e `src/worker/quiz/`. Il prefisso è una proposta: chi prepara la versione lo toglie
se per chi gioca o conduce non cambia nulla (per esempio una rotta del sito che sta in quei file) e lo aggiunge se una
modifica del sito si vede anche nel quiz. Il codice in comune e le librerie non contano.

## Da dove parte

0.1.0 è la prima versione su quiz.trequintitrekking.it, uscita con il sito 0.8.0. La 1.0.0 arriva con la prima serata giocata
sul quiz nuovo, che finora non c'è stata: quando si prepara quella versione si usa `quiz-grande`. Partire dalla 1.0.0, perché
già completo e sull'indirizzo definitivo, è stato scartato da chi cura il quiz. Il quiz precedente era un'altra app in un'altra repo. Le otto versioni dopo seguono i
gruppi del changelog già pubblicato, dove erano tutte correzioni e miglioramenti. I numeri del sito non cambiano.

## Piè di pagina

Riga sotto C.F. e Privacy, nello stesso stile. La data arriva già scritta dal changelog, quindi resta quella dell'ultimo
cambiamento anche quando si pubblica solo il sito. Durante le domande e sul proiettore il piè di pagina non c'è e resta così.

## Skill e guide

Guide web moderne: `html`, `accessibility`, `typography` (testo in un `<footer>`, dimensioni in `rem`, contrasto oltre 4,5:1,
nessuna larghezza fissa). Skill Cloudflare: non servono, il Worker non cambia. Impeccable sulle schermate con il piè di pagina.
