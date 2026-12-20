## Context

Guide web moderne lette per intero: `ui-components/menu.md`, `ui-components/dialog.md` (regola 3, i popover per ciò che
non blocca la pagina), `ui-behaviors/declarative-dialog-popover-control.md`, `ui-behaviors/light-dismiss-a-dialog.md`,
`ui-components/tabs.md` e le guide generali `html` e `accessibility`. I menu oggi: `MenuUtente` (link e pulsanti,
`role="menu"`), il menu "Altro" di `EditorBlocchi` (pulsanti e una tendina, `role="menu"`), `MenuAzioni` dell'elenco soci
(lista di pulsanti). Tutti si disegnano solo da aperti e si chiudono con un ascolto di `pointerdown` e `keydown`.

## Decisions

1. **Navigazione con Tab, non menu con le frecce.** La guida `menu` distingue: le frecce e `role="menu"` solo con
   `focusgroup`, che c'è solo su Chrome. Questi sono elenchi brevi che si scorrono con Tab, quindi la guida dice: niente
   `role="menu"`, `menuitem` né `aria-haspopup="menu"`, ma popover, Esc e focus restituito. Le voci sì/no dell'aspetto
   passano da `menuitemcheckbox` a pulsanti con `aria-pressed`.
2. **`popovertarget` invece di `commandfor`.** La guida preferisce `command="toggle-popover"`, che però su Safari arriva
   solo con la 26.2: `popovertarget` fa la stessa cosa (apre, chiude, tiene il pulsante fuori dalla chiusura col tocco
   esterno) e c'è da Safari 17. Si passa a `commandfor` quando sarà "Baseline Widely available".
3. **Coordinate calcolate all'apertura invece delle ancore CSS.** Il posizionamento con le ancore non c'è sugli iPhone
   non aggiornati. `menuSopra.ts` mette il menu sotto al pulsante nell'evento `beforetoggle`: allineato a destra se il
   pulsante sta nella metà destra dello schermo, a sinistra altrimenti; `position: fixed` se il pulsante sta in una barra
   ferma (intestazione), `absolute` con lo scorrimento della pagina altrimenti, così il menu di una riga scorre con lei.
4. **Stato React collegato al popover** (`useMenuSopra`): `aperto` mostra o nasconde il popover, l'evento `toggle`
   riporta in React le chiusure fatte dal browser. Nell'editor il menu condivide lo stato `apri` con le finestre: la
   chiusura del popover azzera `apri` solo se valeva ancora `'altro'`.
5. **Ripiego senza `popover`** (`CON_POPOVER` falso): il menu si disegna solo da aperto, il pulsante usa `onClick` e
   restano gli ascolti di tocco fuori ed Esc di oggi. Il sito funziona uguale, solo senza i vantaggi del top layer.
6. **Area soci / Direttivo come `<nav>`.** La guida `tabs` vieta le schede per la navigazione tra pagine: due `Link` in
   una `<nav aria-label="Sezione">`, `aria-current="page"` su quello attivo, stessa classe `interruttore`.

## Risks / Trade-offs

- Nel menu dell'account e nell'elenco soci il popover chiuso resta nella pagina (nascosto): pochi elementi in più per
  riga, in cambio dell'apertura gestita dal browser.
- Se la finestra cambia misura con il menu aperto, il menu resta dove era fino alla prossima apertura.
