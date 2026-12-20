## Context

Il menu è in `Layout.tsx`: un `<nav id="menu">` con le voci fisse, il Quiz se acceso, le pagine del direttivo,
"Installa l'app", "Diventa socio" e Area soci. Sotto i 760 px il `<nav>` è nascosto e il pulsante ☰ lo apre come
tendina sotto la testata. La regola di `DESIGN.md` sull'app installata (stesse funzioni del sito, cambia solo
l'aspetto) resta rispettata: la barra vale per tutti i telefoni, non solo per l'app.

## Goals / Non-Goals

**Goals:** pagine principali a un tocco e sotto il pollice; stesse destinazioni di oggi; niente coperto dalla barra.

**Non-Goals:** cambiare le pagine raggiungibili, il menu del profilo, il menu da computer, i menu interni dell'area.

## Decisions

- **Una barra in più, non un menu diverso per ogni dispositivo.** La barra `<nav aria-label="Menu" class="barra-sotto">`
  è sempre nel documento e il CSS la mostra solo sotto i 760 px, dove nasconde `nav#menu` e il ☰ (prima il ☰ si
  vedeva sotto i 760 px: stessa soglia). Un solo `<nav>` è visibile per volta, quindi i lettori di schermo ne trovano
  uno. Niente `matchMedia` in JavaScript: cambia solo il CSS.
- **Voci della barra**: Home (`/`, solo esatta), Eventi (`/eventi`), Area soci (`/area` e sotto), Associazione,
  Altro. I link sono `NavLink`, che mettono già `aria-current="page"` sulla pagina aperta; la voce attiva ha una
  pillola bianca trasparente dietro l'icona e il testo bianco pieno (non solo colore, WCAG 1.4.1). Home in più rispetto
  al computer perché da telefono il logo non è un bersaglio evidente.
- **"Altro" è navigazione, non una finestra** (guida `dialog` regola 3 e guida `navbar`): un `<div popover="auto">` con
  un elenco di link, aperto da un `<button popovertarget aria-controls>`. Il browser lo mette sopra a tutto, lo chiude
  toccando fuori, con Esc o con il gesto indietro e rimette il focus sul pulsante; niente `role="menu"`, i link restano
  nell'ordine di Tab. Il popover sta subito dopo il pulsante. Si chiude da solo quando cambia pagina.
  Dove `popover` manca (iPhone prima di iOS 18.3) si usa lo stesso schema di `menuSopra.ts`: il pannello si disegna
  solo da aperto con lo stato React e si chiude toccando il velo, con Esc o cambiando pagina. Nessun polyfill.
- **Pannello dal basso**: posizione fissa in fondo, angoli in alto arrotondati, `max-block-size` con scorrimento
  interno, `::backdrop` velato; righe da 48 px con icona, titolo e freccia; "Diventa socio" pulsante pieno e
  "Installa l'app" pulsante con bordo, affiancati. Colori solo dalle variabili, quindi il tema scuro funziona da sé.
  Nessuna animazione d'apertura: `DESIGN.md` ammette solo le animazioni elencate.
- **Spazio per la barra**: variabile `--barra-sotto` (0 sul computer, altezza della barra +
  `env(safe-area-inset-bottom)` da telefono) usata dal `padding-bottom` del `body` e dal `bottom` di `#avvisiApp`,
  `.avvisi-pagina` e `.avviso-anteprima`. Livello `z-index` 25: sopra la pagina e la testata, sotto l'editor delle
  pagine (50) e le finestre `<dialog>` (livello superiore).
- **Tastiera aperta**: con un campo di testo a fuoco la barra si nasconde
  (`body:has(:is(input, textarea, select, [contenteditable]):focus)`), così non sale sopra la tastiera su Android.
  Dove `:has` manca la barra resta visibile: nessun danno.
- **Icone**: quelle già in `icone-svg.ts` (calendario, zaino, persone, stella, info, idea, posta, documento) più
  `casa`, `altro` (tre punti), `freccia` e `scarica`, nello stesso stile a tratto.

## Guide web moderne

- `guides/ui-components/navbar.md`: un `<nav>` con nome, `aria-current="page"` per la pagina aperta e non solo colore,
  `popovertarget` + `aria-controls`, niente `role="menu"`, popover subito dopo il pulsante.
- `guides/ui-components/dialog.md`, regola 3: un elenco di link sopra la pagina è un popover, non un `<dialog>`.
- `guides/ui-behaviors/declarative-dialog-popover-control.md`: apertura dichiarativa con `popovertarget`.
- `guides/user-experience/content-first-noise-reduction.md`: navigazione fissa compatta, il resto dietro "Altro".
- Supporto: Popover è Baseline dal 2025 (iOS 18.3): miglioramento progressivo con la riserva descritta sopra;
  `env(safe-area-inset-bottom)` e `:has()` sono largamente disponibili.

## Risks / Trade-offs

- La barra occupa circa 64 px in basso → compensato dal `padding-bottom` del corpo; la testata in alto si accorcia
  perché perde il ☰.
- Pagine con propri elementi fissi in basso: l'editor delle pagine copre tutto lo schermo (z-index 50) e resta sopra.
- Piano gratuito Cloudflare: nessun effetto, solo frontend.
- Database: nessuna modifica, nessuna migrazione.
