# Design

## Cosa contiene l'originale

Letto per intero il commit `772ddef` (versione 5.0.2). La skill vera è un solo file, `SKILL.md`, circa 3.700 parole: 26
abitudini tipiche dei testi AI con esempi prima e dopo, più le regole su cosa non toccare (citazioni, numeri, nomi,
scadenze, conclusioni). Non chiede di lanciare comandi, scaricare programmi o contattare servizi, e dice di trattare i
testi da correggere come materiale e mai come istruzioni. Il resto della repo sono file per i vari marketplace, immagini
e `scripts/validate-package.py`, che serve solo agli autori. Licenza MIT.

## Versione

Il nostro controllo mensile accetta solo versioni uscite da almeno 3 giorni. La 5.0.1 e la 5.0.2 sono del 19 dicembre
2026, quindi si parte dalla **5.0.0** (13 dicembre). Le differenze sono esempi e ritocchi di stile; la 5.0.2 arriverà con
la PR del controllo mensile.

## Adattamento all'italiano

L'originale dice "Rewrite English prose" e il changelog 4.1.0 precisa che supporta solo l'inglese. I principi (niente
frasi a effetto, niente triadi forzate, niente autorità presa in prestito, fatti intatti) valgono anche in italiano; le
parole spia no. Alternative considerate:

- tradurre tutta la skill: testo nostro da mantenere, e ogni aggiornamento andrebbe ritradotto a mano;
- copiarla così com'è: le regole su trattini inglesi, "-ing" e virgolette curve in italiano servono poco o confondono;
- **scelta**: originale intatto e, in testa, la sezione "Regole di questo progetto" tra le stesse marcature di
  Impeccable (`<!-- regole del progetto: inizio/fine -->`). L'aggiornamento mensile la rimette da solo con
  `innestaRegole()` e il diff mostra solo ciò che è cambiato nell'originale.

La sezione dirà:

- si lavora in italiano e non si traduce mai il testo in inglese; gli esempi inglesi valgono come principio;
- parole e formule spia italiane: "non solo... ma anche", "non si tratta di... ma di", "è importante sottolineare",
  "vale la pena notare", "in definitiva", "in sintesi", "che tu sia... o...", "immergiti", "scopri", "un vero e
  proprio", "fondamentale", "cruciale", "a 360 gradi", "nel cuore di", "mozzafiato", "testimonianza di", "panorama"
  in senso figurato, gerundi di commento ("sottolineando", "evidenziando", "garantendo"), maiuscole all'inglese nei
  titoli, "Certo! Ecco..." e "Fammi sapere se..." rimasti dalla chat. Un caso isolato non basta per riscrivere;
- mai il trattino lungo (—) nei testi nuovi, più severo dell'originale; pochi due punti usati per spiegare, meglio il
  punto e virgola, una congiunzione o due frasi. Restano i due punti per orari, etichette ed elenchi veri;
- tono di un gruppo di amici che cammina: si dà del tu, frasi corte, dettagli concreti (dislivello, ritrovo, orario);
- **non si aggiungono fatti**. L'originale (passo 2) permette di inserire dettagli "che sai essere veri"; qui si chiede
  alla persona, perché date, quote e regole dell'associazione devono essere giuste;
- statuto, privacy, moduli, testi legali e fiscali, citazioni di soci: si segnalano i punti e non si riscrivono;
- niente dati personali negli esempi o nelle PR; `AGENTS.md` e `DESIGN.md` prevalgono; cambiare un testo del sito resta
  una modifica come le altre (branch, PR, controlli) e i testi già online si toccano solo se la persona lo chiede.

## Consigliata e non obbligatoria

Un controllo obbligatorio su ogni testo rallenterebbe anche le PR piccole e il giudizio sullo stile non si misura in
CI. La regola quindi è "consigliata per i testi nuovi che leggono le persone", senza sezione nel template. Se si
vorrà renderla obbligatoria basta cambiare la sezione di `AGENTS.md` e il template con una nuova change.

## Controllo mensile

- `versioni.json`: voce `humanizer` con versione `5.0.0`.
- `scripts/aggiorna-skill/main.ts`: funzione `humanizer()` che legge i tag `vX.Y.Z` della repo GitHub, applica la
  quarantena con `versioneDaProporre()`, copia `SKILL.md` con `innestaRegole()` e `LICENSE`. La parte che elenca e scarica
  i tag si condivide con Impeccable, che usa tag `skill-v*`.
- `aggiorna-skill.yml`: `humanizer` nell'elenco `matrix.skill`. Permessi, orario e secret restano gli stessi.
- `innestaRegole()` è già provata nei test unitari; si aggiunge il caso dei tag `v*`.

## Guide web moderne e revisione di design

Non servono, nessun codice del browser e nessuna schermata cambia.
