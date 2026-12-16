## Context

Correzioni puntuali dell'interfaccia React, senza cambiare aspetto o API. Le scelte non ovvie sono queste.

## Decisions

- **Rimando dopo Google (A11)**: `dopo` diventa uno stato che si azzera con un effetto dopo la `navigate`, così `Area`, che resta montata, non rimanda più.
- **Anno della quota (A12)**: salvataggio su `blur` e Invio, solo `''` o quattro cifre e solo se diverso; poi si ricarica l'elenco, così il confronto successivo usa il valore salvato.
- **Errori di schermata (M32)**: `errorElement` su una rotta senza percorso dentro il `Layout`, così intestazione e menu restano. Se l'errore è un modulo caricato a parte che non c'è più (nuova versione pubblicata), una ricarica automatica, al massimo una ogni 30 secondi (`sessionStorage`).
- **Aggiornamento in altre schede (M32)**: `controllerchange` senza "Aggiorna" premuto qui, ma con un controllo già presente all'avvio, segna la versione come attivata altrove; il pulsante "Aggiorna" allora ricarica.
- **Retry (M36)**: `retry` di TanStack Query solo per `ErroreApi` con stato >= 500 e rete presente, al massimo due volte.
- **Scorrimento (M38)**: `useLayoutEffect` sul cambio di percorso, che gira prima degli effetti delle pagine; saltato con un'ancora e con le navigazioni POP.
- **Salvataggi dell'editor (M33)**: una promessa a catena (`coda`) al posto di `inCorso`, che due chiamate insieme potevano aspettare e poi superare entrambe.
- **Esci senza rete (M35)**: i dati locali si cancellano comunque (privacy); la chiusura sul server si riprova all'evento `online` finché la pagina resta aperta, e un nuovo accesso con la password dalla stessa pagina la annulla per non chiudere la sessione nuova. Niente memoria permanente, per non chiudere per sbaglio un accesso successivo.
- **Date (B47)**: `giornoRoma()` in `date.ts` al posto di `slice(0, 10)` sulle date UTC di SQLite; una data senza ora resta com'è.
- **Pulsanti dei blocchi (M34)**: `Collegamento` usa `paginaDellApp`, la stessa regola dei link nel testo (change link-server-dalle-pagine).

## Risks / Trade-offs

- [Ricarica automatica in un errore ripetuto] → limitata a una ogni 30 secondi, poi resta la pagina d'errore con i pulsanti.
- [Niente retry sui 4xx] → sono risposte definitive del server; gli errori di rete hanno già la copia offline.
