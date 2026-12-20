## Context

Guide web moderne lette per intero: `forms/switch.md`, `improve-text-layout-and-legibility`, `typography`, `js`,
`faster-spa-view-transitions`, `motion`, le guide generali `css`, `html`, `forms`.

## Decisions

1. **`switch` senza polyfill e con il disegno di oggi.** L'attributo `switch` oggi lo riconosce solo Safari (17.4 e
   successivi); la guida propone un polyfill per gli altri, che fa esattamente quello che il sito fa già (`role="switch"`
   e `appearance: none`): niente polyfill. Con `switch` Safari disegna il controllo a modo suo e la documentazione di
   WebKit non dice se `::before` resta visibile con `appearance: none`; il pallino passa quindi a due
   `radial-gradient` (pallino bianco e ombra) che scorrono con `background-position`. Stesse misure: a confronto con
   `main` le schermate con gli interruttori sono identiche. La regola del tema scuro passa da `background` a
   `background-color`, che altrimenti cancellerebbe il pallino. Il colore resta quello di `DESIGN.md`, non
   `accent-color`.
2. **`switch=""`** in una costante con `role`: React scrive gli attributi sconosciuti solo con un testo e i suoi tipi
   non conoscono `switch`; lo spread evita di dichiarare tipi a mano.
3. **`toSorted()`** (Baseline dal 2023, quindi "Widely available") solo dove si copiava un array per ordinarlo; dove lo
   spread converte un `Set` o le voci di una `Map` resta com'è.
4. **`text-wrap`** come dice la guida: `balance` solo sui titoli (corti), `pretty` sul testo lungo; dove il browser non
   li conosce si va a capo come prima. Il test di impaginazione passa.
5. **Niente View Transitions tra le pagine.** `DESIGN.md` dice "niente animazioni d'ingresso" ed elenca le sole
   animazioni ammesse; le regole del progetto dicono che `DESIGN.md` prevale e lo si segnala. La guida
   `faster-spa-view-transitions` parla poi di tenere in memoria le viste con `content-visibility`, utile solo per poche
   schede fisse: il sito ha rotte dinamiche (eventi, pagine) e non ne avrebbe vantaggio.

## Risks / Trade-offs

- Cambiano alcuni punti in cui titoli e paragrafi vanno a capo: è l'effetto voluto, controllato a 390 e 1440 px.
