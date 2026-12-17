## Decisions

- **Soglia unica**: la vista del giocatore in libera usa `inTempo()` come il server; il telefono vede "tempo scaduto" dal suo contatore e la soluzione arriva al massimo un secondo dopo.
- **Classifica per il giocatore**: `classifica(stato, conta)` accetta un filtro sulle domande; per il giocatore in diretta esclude la domanda aperta, in libera conta le domande superate, quelle a cui ha risposto e quella corrente solo quando è scaduta. Schermo e regia non cambiano.
- **Telefono**: un identificativo casuale di 8 byte firmato nel cookie del codice (stessa firma di oggi), passato al Durable Object con un'intestazione interna che il Worker toglie sempre da quelle del browser. Non identifica la persona e non esce mai dal server. I cookie dati prima non l'hanno: valgono fino alla scadenza (24 ore) senza limite per telefono.
- **Ritmo dei messaggi**: contatore in memoria per connessione (`WeakMap`), perso con l'ibernazione: basta a fermare i cicli, senza costi di scrittura.
- **Domande cambiate**: sostituirle a partita avviata cambierebbe il senso delle risposte già date; restano fino ad "Azzera"/"Svuota", che le rileggono da D1. Il salvataggio risponde con un avviso che la pagina di gestione mostra.
- **Copia dei risultati**: chiave `quiz_foglio_copiato:<id>` in `impostazioni` con la data; un secondo "Salva" aggiorna solo D1 e dice quando era stata fatta la copia.
- **Conservazione**: alla chiusura il Durable Object salva `cancellaDopo` (30 giorni) e programma l'allarme; l'allarme cancella tutto (`deleteAll`). Una riapertura toglie la cancellazione programmata.
- **Tentativi**: `contaInvio` incrementa e confronta in un solo comando; un codice giusto restituisce il tentativo.

## Risks / Trade-offs

- [Due persone che giocano dallo stesso telefono a turno] → fino a 2 giocatori per telefono.
- [Più telefoni dietro lo stesso IP del locale] → il limite per telefono non usa l'IP; quello sui codici sbagliati resta per IP come oggi.
