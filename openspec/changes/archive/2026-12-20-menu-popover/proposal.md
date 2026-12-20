## Why

I menu a tendina del sito (menu dell'account in alto a destra, "Altro" nell'editor delle pagine, "Azioni" nell'elenco
soci) si aprono e si chiudono con codice scritto a mano: ascolto del tocco fuori, del tasto Esc, z-index per stare sopra
al resto. Si dichiarano anche `role="menu"`, che promette la navigazione con le frecce che poi non c'è. In più la scelta
tra "Area soci" e "Direttivo" è segnata come schede (`role="tablist"`) ma sono due link a pagine diverse. Proposte 4 e
5 del documento "Proposte di ammodernamento con le guide web moderne", scelte da Matteo.

## What Changes

- I tre menu diventano `popover="auto"` aperti dal loro pulsante (`popovertarget`): il browser li mette sopra a tutto
  (anche fuori da tabelle e riquadri con lo scorrimento), li chiude toccando fuori o con Esc e rimette il focus sul
  pulsante. Il menu si posiziona sotto al pulsante.
- Tolti `role="menu"`, `role="menuitem"` e `role="menuitemcheckbox"`: sono elenchi di link e pulsanti che si scorrono
  con Tab; le scelte sì/no dell'aspetto usano `aria-pressed`.
- Dove `popover` non esiste (iPhone prima di iOS 18.3) resta il comportamento di oggi, chiusura a mano compresa.
- La scelta "Area soci / Direttivo" diventa una `<nav aria-label="Sezione">` con `aria-current="page"` sul link attivo.
  L'aspetto non cambia.

## Capabilities

### New Capabilities

### Modified Capabilities

- `interfaccia`: nuovi requisiti "Menu a tendina sopra a tutto" e "Scelta della sezione come navigazione".

## Impact

- Nuovo `src/app/componenti/menuSopra.ts`; `MenuUtente.tsx`, `EditorBlocchi.tsx`, `Editor.tsx`, `direttivo/Soci.tsx`,
  `Area.tsx`, `stili.css`.
- Test e2e che cercavano `menuitem` o `tab`: ora cercano link e pulsanti.
- Nessuna dipendenza, nessuna zona sensibile, peso del JavaScript quasi invariato.
