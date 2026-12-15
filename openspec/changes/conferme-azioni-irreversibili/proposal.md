## Why

Matteo vuole che ogni azione che non si può annullare (invio di email, cancellazioni, unioni) chieda un secondo
controllo che inviti a fermarsi un attimo: un clic per sbaglio o un ripensamento non devono mandare email a 30
persone o cancellare un'uscita con i suoi iscritti.

Oggi il sito chiede conferma in circa 40 punti, ma con `confirm()` del browser: una finestrella grigia diversa su
ogni telefono, con "OK" già pronto, che si approva senza leggerla e che sul telefono non dice bene cosa succede. In
alcuni punti la conferma manca del tutto (ricognizione sotto).

Explore: richiesta di Matteo del 15 dicembre 2026 sulla finestra Iscritti ("tutte le cose irreversibili tipo invio
email richiedono un double check").

## Ricognizione

Azioni irreversibili che oggi **non** chiedono niente:

| Dove | Azione | Perché è irreversibile |
|------|--------|------------------------|
| Modifica di un'uscita pubblicata | salvare con data, ora o ritrovo cambiati | parte subito un'email a iscritti e lista d'attesa |
| Socio appena creato, elenco soci | primo invio dell'email di primo accesso | l'email parte (il reinvio chiede già) |
| Possibili doppioni | "Rimetti" le coppie scartate | si perdono tutte le scelte "Non è un doppione" |

Azioni che chiedono già, con `confirm()` del browser (circa 40): togliere un'iscrizione, segnare disdetto,
annullare o rimandare un'uscita, eliminare un'uscita, una pagina, un avviso o un documento, rifiutare o approvare
un'adesione, email di primo accesso a tutti, nuova password temporanea, scollegare Google, togliere un'email di
accesso, segnare solleciti, rinnovi, copie nei fogli, editor (scarta, originale, ripristina), calendario personale,
disdetta del socio, quiz (chiudere la partita, azzerare, svuotare la stanza, togliere giocatori e organizzatori).

Restano senza conferma, di proposito: "Email di prova" (va all'indirizzo che il direttivo scrive, per provare),
"Pubblica" nell'editor delle pagine (si torna indietro dallo storico), pubblicare un'uscita dalla bozza, salvataggi
di schede e impostazioni.

## What Changes

- Nuova **finestra di conferma del sito** (componente condiviso, stessa grafica della Modale) al posto di
  `confirm()`: titolo a domanda, una frase su cosa succede e cosa non si può annullare, pulsante con il verbo
  dell'azione ("Elimina l'uscita", "Invia 12 email") e "Annulla" già selezionato, così Invio non conferma per
  sbaglio.
- **Due livelli**:
  - *normale*: la finestra basta;
  - *forte*, per le azioni più pesanti (email a un gruppo di persone, eliminare un'uscita con iscritti, eliminare
    una pagina del sito, unire due persone): in più una spunta "Ho controllato e so che non si può annullare" che
    accende il pulsante.
- Tutti i `confirm()` del sito e del quiz passano alla nuova finestra (`alert()` resta fuori).
- Conferme nuove per le tre azioni della ricognizione; per la modifica dell'uscita la finestra dice quante persone
  riceveranno l'email.
- Con una finestra sopra un'altra (conferma sopra la finestra Iscritti), Esc chiude solo quella in cima.

Fuori da questa change: l'invio dal sito delle comunicazioni ai partecipanti (change `comunicazioni-dal-sito`, che
usa questa finestra), la sostituzione di `alert()`, nuove regole sui permessi.

## Capabilities

### New Capabilities

### Modified Capabilities
- `interfaccia`: finestra di conferma delle azioni irreversibili, a due livelli; Esc con finestre annidate.

## Impact

- Nuovo `src/app/componenti/Conferma.tsx` (fornitore in `main.tsx` e nel quiz, hook `useConferma()`); `Modale` in
  `Pagina.tsx` (Esc solo per la finestra in cima).
- Sostituzione dei `confirm()` in `src/app/pagine/area/*`, `src/app/aics/Aics.tsx`, `src/quiz/admin/Admin.tsx`;
  conferme nuove in `NuovaUscita.tsx` e `Direttivo.tsx`.
- Test e2e che oggi accettano il `confirm()` del browser (`page.on('dialog')`) da adattare alla nuova finestra.
- Nessun cambio a Worker, database, permessi o dipendenze. Nessun dato personale nuovo: la finestra mostra solo
  quello che la pagina mostra già.
