# Design

## Chi ha disattivato l'account

Nuova colonna `utenti.disattivato_da`, `'direttivo'` oppure `'foglio'`, vuota se l'account è attivo.

- Il pannello scrive `'direttivo'` quando riceve `attivo: 0` e la svuota quando riattiva.
- La sincronizzazione scrive `'foglio'` quando disattiva, e riattiva soltanto chi non ha `'direttivo'`.
- Gli account già disattivati restano senza valore: il sito non sa chi sia stato e li tratta come disattivati dal foglio,
  cioè come oggi. Ricavarlo dal registro del direttivo non è affidabile, perché il registro ha i nomi e non gli id.

Alternativa scartata: far saltare alla sincronizzazione tutti gli account disattivati. Chi rinnova in ritardo dovrebbe
essere riattivato a mano, uno per uno.

## Socio nuovo disattivato prima della scrittura

La riga da aggiungere resta approvata e non viene scritta finché la persona è disattivata dal direttivo. Se viene
riattivata, parte al giro successivo. Così non si perde l'approvazione.

## Unione di due righe

La regola sta in `src/shared/unione.ts` e la usano Worker, finestra "Unisci" e server finto dell'anteprima:

- ruolo Direttivo se lo ha almeno una riga **attiva**;
- riga unita attiva se lo è almeno una delle due, come oggi;
- se nessuna è attiva, resta "disattivata dal direttivo" se lo era almeno una.

L'unione di due righe entrambe attive non cambia. Il ruolo tolto da questa regola si può ridare dal pannello.

## Interfaccia

- Elenco soci: un'etichetta sotto il nome (`tag grigio`, famiglia "dato" di `DESIGN.md`), perché oggi la riga
  disattivata si riconosce solo dalla trasparenza.
- Finestra "Unisci": sotto ogni scelta, dentro la stessa etichetta del pulsante di opzione, email, ruoli e stato. Le
  due scelte stanno in un `fieldset` con `legend`. L'avviso sul ruolo Direttivo è un testo sempre visibile prima di
  premere, non solo nella conferma.

Guide web moderne lette: `html`, `accessibility` (raggruppare i pulsanti di opzione con `fieldset` e `legend`, stato mai
affidato solo a colore o trasparenza), `css`.

## Database

`migrations/0033_disattivato_da.sql` aggiunge la colonna, `schema.sql` è allineato. La applica il workflow, prima della
versione nuova del sito.
