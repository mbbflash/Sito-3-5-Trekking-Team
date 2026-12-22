# Design

## Decisioni

**Un cookie, due cose dentro.** `tq_quiz` si firma con una chiave che non dipende più dal codice e contiene l'identificativo
casuale del telefono, la partita e l'impronta del codice. Con il codice cambiato l'accesso non vale più ma l'identificativo si
rilegge, quindi restano validi il massimo di giocatori per telefono e il blocco di chi è stato tolto. Il cookie si dà solo con il
codice giusto, come dice l'informativa del quiz.

**Errori contati per rete, con soglia alta.** Il tentativo si conta ancora prima del confronto e un codice giusto lo restituisce.
Oltre la soglia si ferma anche il codice giusto: accettarlo permetterebbe di provare codici senza limite. Il conteggio per
telefono è stato scartato: servirebbe un cookie anche a chi sbaglia, che l'informativa non prevede, e basta cancellarlo per
ripartire. Se la rete del locale
arriva al limite, chi deve ancora entrare usa la rete del telefono.

**Telefoni nuovi per rete.** 150 all'ora per ogni codice, più dei 100 posti di una partita: una sala intera entra dalla stessa rete. Con un codice
nuovo il conto riparte.

**Permessi della regia.** Il Worker passa al Durable Object l'impronta della sessione. All'apertura si legge sempre il database,
poi al massimo ogni 30 secondi, prima di un comando e prima di mandare la vista alla regia. Se il database non risponde il
comando non parte e la vista non si manda; giocatori e proiettore non aspettano questo controllo.

**Codice cambiato.** Il Durable Object tiene l'impronta del codice e la confronta a ogni collegamento, così non passa nemmeno chi
si stava collegando in quel momento. Chiude con 4004 e la pagina dice che il codice è cambiato. Se il telefono in quel momento era scollegato il
browser non sa perché il collegamento non si apre, quindi la pagina chiede al sito se l'accesso vale ancora.

**Partita chiusa.** La data di cancellazione sta in memoria oltre che nello storage: con la data presente non si accettano
collegamenti né messaggi, e ogni salvataggio rimette l'allarme a quella data invece di toglierlo.

**Tetti.** 6 connessioni per telefono (oltre si chiude la più vecchia) e 250 tra giocatori e proiettori (20 proiettori); a tetto raggiunto lascia
il posto chi è collegato da più tempo senza essere in gara. La regia non rientra nel conto. I messaggi si contano per telefono e
non per connessione. La meta si cambia al massimo 20 volte e il rientro con il gettone non scrive più nello storage.

**Nomi.** Per il confronto si usa la forma NFKC in minuscolo senza caratteri invisibili. Lettere di alfabeti diversi che si
somigliano restano nomi diversi: la regia può rinominare o togliere.

## Guide web moderne

Lette per intero prima del codice: `accessibility` (avvisi con `role="alert"` solo per ciò che ferma il gioco), `security`, `js`.
Sulle WebSocket nessuna guida pertinente.
