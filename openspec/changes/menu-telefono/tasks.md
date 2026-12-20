## 1. Barra in basso

- [x] 1.1 Componente `BarraSotto` con le cinque voci (`NavLink`, icone esistenti più casa, altro, freccia, scarica)
- [x] 1.2 Pannello "Altro" con `popover="auto"` e riserva senza popover, chiusura al cambio pagina, voce Altro attiva sulle sue pagine
- [x] 1.3 `Layout.tsx`: barra dopo il piè di pagina, voci del pannello dalle stesse fonti del menu in alto (Quiz, pagine del direttivo, Installa, Diventa socio)

## 2. Stili

- [x] 2.1 CSS sotto i 760 px: barra bordeaux, ☰ e `nav#menu` nascosti, `--barra-sotto` per corpo e avvisi, spazio per la linea di sistema, barra nascosta con la tastiera aperta
- [x] 2.2 Pannello dal basso in tema chiaro e scuro, righe da 48 px, pulsanti affiancati
- [x] 2.3 `DESIGN.md`: regola della barra da telefono

## 3. Verifiche

- [x] 3.1 Test e2e da telefono aggiornati alla barra (pagine pubbliche, accessibilità) e nuovo test della barra e del pannello
- [x] 3.2 `npm run check`, `npm run test:e2e`, `npm run bundle:check`
- [x] 3.3 Revisione Impeccable (critique + audit) a 390 e 1440 px, chiaro e scuro
- [x] 3.4 README.md riletto e aggiornato se descrive il menu
