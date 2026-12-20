## Context

Guide web moderne lette per intero: `visual-design/dark-mode.md`, `visual-design/visually-stable-font-fallbacks.md`,
`performance/optimize-preload-priority.md`, le guide generali `css`, `html` e `performance`. Oggi `stili.css` dichiara
`color-scheme: light` e fondo bianco; `tema.ts` mette `data-tema` sulla radice quando parte il JavaScript (modulo
differito). I caratteri sono in `public/fonts/` con `font-display: swap` e partono solo dopo `caratteri.css`.

## Decisions

1. **Niente script in linea per il tema.** La CSP del Worker non ammette script in linea e toccarla è zona sensibile.
   Prima di `data-tema` la pagina segue il dispositivo con `@media (prefers-color-scheme: dark) { :root:not([data-tema])
   ... }` e il `<meta name="color-scheme">` vale anche prima dei fogli di stile, come chiede la guida `dark-mode`. Copre
   il caso più comune (tema Automatico con telefono scuro). Chi ha scelto a mano un tema diverso da quello del
   dispositivo può ancora vedere un attimo l'altro colore: servirebbe uno script bloccante in più a ogni apertura.
2. **`size-adjust` sui caratteri di riserva invece di `font-size-adjust`.** La guida propone `font-size-adjust`, ma
   misurando nel browser ogni peso di Barlow ha un'altezza delle minuscole diversa (da 0,506 a 0,514): un solo valore
   cambierebbe di qualche per cento la misura di Barlow stesso. `from-font` invece prende la misura dal primo carattere
   disponibile, cioè proprio quello di riserva mentre Barlow scarica, e non fa nulla. Si usa quindi l'alternativa che la
   guida indica: facce `@font-face` locali (`local('Arial')`, `local('Arial Bold')`) con `size-adjust` pari al rapporto
   di larghezza misurato su una frase in italiano (96% e 91% per Barlow normale e grassetto, 88% e 83% per Barlow Semi
   Condensed). `unicode-range` come i file di Barlow: simboli e frecce restano al carattere di sistema come oggi.
3. **Due soli `preload`**, come chiede la guida (2-3 caratteri essenziali, sempre con `crossorigin`): Barlow 400 (tutto
   il testo) e Barlow Semi Condensed 700 (titoli e testata). Gli altri pesi restano scoperti da `caratteri.css`.

## Risks / Trade-offs

- Su Android Arial non c'è: lì il carattere di riserva resta quello di sistema, come oggi.
- I titoli molto grandi in Arial ridotto possono ancora andare a capo diversamente per un attimo; testo e pulsanti no.
