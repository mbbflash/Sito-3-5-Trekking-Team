## Context

Guide web moderne lette per intero (`.claude/skills/modern-web-guidance/guides/`): `ui-components/dialog.md`,
`ui-behaviors/prevent-page-scroll-under-modal-dialog.md`, `ui-behaviors/light-dismiss-a-dialog.md`,
`forms/forms.md`, `forms/autofill-sign-up-form.md`, `forms/autofill-sign-in-form.md`, più le guide generali `html` e
`accessibility`.

Le finestre sono componenti React montati e smontati dallo stato del genitore (`{aperta && <Modale chiudi=…/>}`):
nessuno chiama `close()`, la finestra sparisce quando il genitore la toglie.

## Goals / Non-Goals

**Goals:** pagina sotto inerte e focus dentro la finestra fatti dal browser; Esc gestito dal browser; stessa grafica di
oggi; avvisi visibili e cliccabili anche con una finestra aperta; riempimento automatico nei moduli indicati.

**Non-Goals:** cambiare l'aspetto delle finestre; i menu e la scelta dell'icona dell'editor (non sono finestre: proposta
4, con `popover`); aprire le finestre con `command`/`commandfor` (lo stato resta in React).

## Decisions

1. **Hook `useFinestraNativa`** (`finestra.ts`): all'avvio (`useLayoutEffect`, prima del disegno) chiama `showModal()`.
   L'evento `cancel` (Esc, gesto indietro) viene fermato con `preventDefault()` e chiama `chiudi()`: decide sempre React,
   come oggi. Se il browser chiude lo stesso (Esc ripetuto senza gesto dell'utente, vedi guida `dialog`), l'evento
   `close` chiama `chiudi()` e, se il genitore tiene aperta la finestra, la riapre.
2. **Il `<dialog>` è il velo.** Il `<dialog>` copre tutto lo schermo con le classi del velo (`.velo`, `.luce`,
   `.ed-anteprima`, classi del quiz) e contiene il riquadro di oggi. Il clic fuori dal riquadro arriva sul `<dialog>`
   stesso: il controllo `e.target === e.currentTarget` di oggi continua a valere, senza `closedby="any"` (che Safari non
   ha). `finestra.css` toglie gli stili predefiniti del `<dialog>` (margini, bordo, larghezza massima) e nasconde
   `::backdrop`. Scartato: `<dialog>` come riquadro e `::backdrop` come velo, perché le regole `.velo:has(> .modale >
   .conferma)` e le classi Tailwind del quiz andrebbero riscritte.
3. **Niente `role="dialog"`, `aria-modal`, `tabIndex` di trappola né ascoltatori di Esc** (guida `dialog`, "DON'T").
   Il nome resta il titolo, collegato con `aria-labelledby` come oggi.
4. **Focus alla chiusura rimesso a mano.** La guida dice di lasciarlo al browser, ma il browser lo rimette solo se si
   chiama `close()`; qui la finestra viene tolta dal DOM da React, quindi resta il codice di oggi che ridà il focus a chi
   l'aveva aperta.
5. **Pagina ferma: resta `useBloccaScorrimento`** come riserva per Safari, che non applica `overscroll-behavior` ai
   contenitori che non scorrono (guida `prevent-page-scroll-under-modal-dialog`, "Fallback"). In più `::backdrop` con
   `overflow: hidden` e `overscroll-behavior: contain` come chiede la guida. La guida sconsiglia `overflow: hidden` su
   `html` e `body`; lo teniamo perché senza su iPhone la pagina scorre (già discusso nel documento delle proposte,
   "Risultati scartati").
6. **Avvisi sopra le finestre.** Una finestra modale rende inerte tutto il resto, anche gli avvisi in basso. Un piccolo
   registro delle finestre aperte (in `finestra.ts`) dice qual è in cima; `Avvisi` si disegna con un portale dentro di
   lei, altrimenti nella pagina. Scartato `popover` per gli avvisi: su iPhone prima di iOS 18.3 non c'è e resterebbero
   coperti.
7. **Moduli** (guide `forms` e `autofill-sign-up-form`): ospiti `name`, `email`, `tel`; profilo `tel`; primo account del
   direttivo `given-name`, `family-name`, `username` sull'email, `new-password`, e codice di configurazione con
   `autocomplete="off"`, `autocorrect="off"`, `autocapitalize="none"`, `spellcheck={false}`. Contatto di emergenza
   `autocomplete="off"` perché sono i dati di un'altra persona.

## Risks / Trade-offs

- Più finestre una sopra l'altra: il browser mette in cima l'ultima aperta e Esc arriva solo a lei, come chiede il
  requisito "Esc con finestre una sopra l'altra".
- Un elemento fuori dalla finestra con `position: fixed` e `z-index` alto (per esempio "Nuova versione disponibile")
  resta sotto la finestra finché è aperta. È accettabile: si vede appena la si chiude.
