## Why

Il sito usa 15 variabili di colore ma nel codice ci sono 635 colori scritti a mano, 164 tinte diverse: il bordeaux
del marchio da solo è scritto 47 volte fuori dalle variabili, gli errori hanno quattro fondi rosati diversi, le
conferme quattro verdi, l'attenzione tre ocra, e email, quiz e copertine hanno tavolozze proprie. Così cambiare un
colore non cambia davvero il sito, e ogni schermata nuova inventa la sua tinta. Serve una palette unica, scelta
una volta, che tutto il codice legge.

## What Changes

- Nuova palette **bordeaux e verde bosco**: il bordeaux #730B2D resta il marchio; il verde bosco #2F6B45 del quiz
  diventa il secondo colore del sito (conferme, posti liberi, azioni secondarie come “Mappa”).
- Ruoli fissi, ognuno con il valore per il tema chiaro e per il tema scuro: marchio (pieno, hover, tenue, profondo,
  testo su bordeaux), supporto bosco, neutri caldi (sfondo, superficie, pietra, bordo, segnaposto, grigio, testo,
  inchiostro), stato (conferma, attenzione, errore, info: testo e fondo), sfide, decorazioni (sole, rosa festa),
  illustrazioni e avatar (8 colori presi dalla palette).
- **Colori di stato coerenti ovunque**: messaggi in pagina, riquadri dei blocchi, etichette di stato, barre di
  avviso, toast dell'area admin del quiz ed email usano gli stessi quattro colori. **BREAKING (visivo)**: il
  messaggio di conferma oggi è bordeaux e diventa verde; nuovo colore “info” blu lago; l'errore passa da #B3261E a
  #B42318.
- Il rosa del bordeaux usato come testo nel tema scuro resta quello di oggi (#E889A6).
- Una sola fonte: le variabili CSS in un file di colori, le stesse costanti in TypeScript per email, canvas,
  manifest e pagina beta; i token Tailwind del sito e del quiz puntano alle variabili, così seguono il tema scuro.
- Tutti i colori scritti a mano vengono sostituiti dai ruoli; un test controlla che non ne compaiano di nuovi fuori
  dalla palette, salvo eccezioni elencate (logo Google, pelli e capelli degli avatar).
- Il quiz lascia i grigi freddi di Tailwind (slate, stone) per i neutri caldi della palette.
- `DESIGN.md` riscritto nella sezione Colore con la nuova tabella dei ruoli.

Resta fuori: il logo e le immagini PNG (restano #730B2D), il disegno delle pagine, i caratteri, gli spazi; i
colori realistici di pelle e capelli degli avatar; i colori ufficiali del pulsante “Accedi con Google”.

## Capabilities

### New Capabilities

- `colori`: la palette del sito, i suoi ruoli nei due temi, i colori di stato e la regola che ogni colore
  dell'interfaccia, delle email e delle immagini generate viene dalla palette.

### Modified Capabilities

## Impact

- Frontend: `src/app/stili-storici.css`, `stili.css`, `stili-editor.css`, `tema-scuro.css`, i fogli delle stagioni,
  componenti con colori in linea (`Scudo.tsx`, `Gioco.tsx`, `copertine.ts`, `copertina-anno.ts`, editor), nuovo file
  dei colori.
- Quiz: `src/quiz/quiz.css`, `Mondo.tsx`, `Testa.tsx`, `Escursionista.tsx`, `Accesso.tsx`, `admin/Admin.tsx`,
  `src/shared/quiz/avatar.ts` (gli avatar salvati restano validi: cambiano i colori, non gli indici).
- Worker: `src/worker/lib/email.ts`, `email-layout.ts`, `pagina-beta.ts`, `errori.ts`.
- `index.html`, `anteprima.html`, `quiz.html`, `public/manifest.webmanifest` (theme-color invariato).
- `DESIGN.md`, `README.md` se descrive i colori; nuovo test in `tests/unit/`.
- Nessuna API, nessuna modifica al database, nessuna dipendenza nuova. Nessun dato personale coinvolto e nessun
  effetto sulla sicurezza. Peso del sito praticamente invariato (meno regole duplicate).
