# Design

## Schede dell'area

Selettore `.area-testa ~ .schede` (solo le schede dell'area, non quelle di Uscite o dell'editor dell'avatar):
`flex-wrap: nowrap`, `overflow-x: auto`, barra di scorrimento nascosta. Da telefono sfuma a destra, con 2,5 rem di
spazio oltre la sfumatura così l'ultima scheda si legge intera quando si arriva in fondo. Da computer gap e padding un
po' più piccoli: a 1440 px le 10 schede del direttivo stanno in 1200 px. Un ref sul contenitore porta in vista la
scheda attiva cambiando solo `scrollLeft`, senza muovere la pagina.

## Elimina

Classe `.btn.elimina` in `stili.css`, dopo l'import del tema scuro, con la stessa specificità della regola del tema
scuro sui pulsanti: fondo trasparente, testo `--rosso`, sottolineato, `margin-left: auto`.

## Spazi

`.hero + main { padding-top: var(--sp-4) }` e `margin-top: 0` sulla prima sezione a blocchi della home: lo spazio
bianco sotto le montagne passa da circa 110 px a circa 25 px più la parte bianca del profilo.

## Statistiche

Larghezza minima del grafico 270 px (prima 320, più larga del riquadro da telefono); `tabIndex=0` e nome accessibile
sul contenitore che scorre; testo delle date a 12 px. Il cruscotto dei numeri passa a griglia
`repeat(auto-fill, minmax(7.5rem, 1fr))`, che vale anche per il cruscotto dei soci.

## Numeri della comunità

Il filtro esistente mostra gli anni se maggiori di 0 e gli altri numeri da 10 in su. In più: se resta un solo numero
(gli anni) il blocco non compare.

## Diventa socio

`Layout.tsx` legge `useMe()` (già in cache per il menu utente): con `quota_anno` uguale o successivo all'anno in corso
toglie la voce del menu e mette `hidden` sulla fascia "Cammina con noi".
