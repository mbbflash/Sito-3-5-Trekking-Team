# Design

## Decisioni

1. **Conto condiviso.** `condiviso(stato, ora)` prepara la parte uguale per tutti e tiene la classifica per insieme di domande svelate. In
   diretta l'insieme è uno solo; in modalità libera ne serve uno per ogni punto a cui sono arrivati i giocatori. Le regole su cosa si
   può vedere prima della rivelazione restano dove erano, in `vistaGiocatore`.
2. **Copia dei soli pezzi che cambiano** al posto di `structuredClone` dell'intera partita. Un test applica tutte le azioni a uno stato
   congelato, così una modifica sul posto si scopre subito.
3. **Due invii al secondo** per ingressi, risposte, "avanti" e mete quando la fase non cambia. Il primo parte subito, i successivi si
   raccolgono con un `setTimeout` di mezzo secondo al massimo. Ogni invio porta lo stato intero e lo stato è già salvato: se l'oggetto si
   ferma prima, il conteggio arriva con l'invio dopo. L'attesa ritarda l'ibernazione di mezzo secondo al massimo.
4. **Prima il server di gioco, poi il database.** In apertura un errore richiude la partita e rimette la cancellazione dei dati a 30 giorni.
   In chiusura, se il database non risponde, la partita risulta ancora aperta e si può premere di nuovo "Chiudi".
5. **Scritture insieme.** Nei Durable Object le scritture senza attese in mezzo valgono tutte o nessuna.

## Misure

100 giocatori e 30 domande, tempo di calcolo per risposta con l'invio a tutti: da 31 ms a 1 ms in diretta, 2,6 ms in modalità libera. La
sola vista di chi risponde costa 0,2 ms.

## Skill e guide

`durable-objects` (`rules.md`, regole su scritture collegate, ibernazione e stato in memoria) e `workers-best-practices`
(`runtime-patterns.md`). Guide web moderne: non servono, non cambia codice del browser.
