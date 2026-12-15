## Context

Oggi `iscrizioni.confermato` (0/1) è la spunta "Confermato" della finestra Iscritti. La regola `uscitaFatta()` dice:
se nell'uscita almeno un iscritto è confermato contano solo i confermati, altrimenti tutti gli iscritti validi.
Il risultato è già "di base tutti presenti", ma l'interfaccia chiede di spuntare i presenti, uno per uno.

## Decisions

1. **Colonna nuova `assente`, non riuso di `confermato`**. "Assente = 1" dice da solo cosa è successo, senza la regola
   "se almeno uno è confermato". La regola diventa `i.assente = 0` (più semplice e più veloce: niente sottoquery).
   Riusare `confermato` con il significato inverso avrebbe reso ambigui i dati vecchi e la copia sui Fogli.
2. **Conversione dei dati senza cambiare i conteggi**. La migrazione, nelle uscite con almeno un `confermato = 1`,
   mette `assente = 1` agli iscritti validi (non in coda, non disdetti) con `confermato = 0`, e segna l'uscita come
   controllata (`presenze_controllate`, autore vuoto). Le altre uscite restano come sono: tutti presenti, come
   contavano già. `confermato` resta nel database, non più letto né scritto; si toglierà con una change futura.
3. **Presenze solo dal giorno dell'uscita**. Prima l'interruttore non ha senso; la rotta risponde 400 "Le presenze
   si segnano dal giorno dell'uscita" e l'interfaccia non mostra la colonna. Data confrontata con `oggiRoma()`.
4. **Interruttore per riga, barra sopra**. Interruttore `role="switch"` come le impostazioni sì/no (PR 90), etichetta
   accessibile "Presente: <nome>". Riga assente: classe `assente` (testo e avatar attenuati, etichetta "assente"),
   leggibile anche in tema scuro e non solo col colore. "Tutti presenti" chiede conferma se ci sono assenti.
   "Presenze a posto" salva chi e quando; dopo la barra dice "Presenze a posto, segnate da Nome il 15 dic alle 10:12".
   Cambiare un interruttore dopo non riapre il controllo, finisce nel registro del direttivo.
5. **Promemoria nel giro orario**. Nel cron orario, se sono passate le 9 a Roma: uscite pubblicate di ieri o dei 2
   giorni prima, stato normale, con almeno un iscritto valido, senza `presenze_controllate` e senza
   `promemoria_presenze`. Una sola email per membro del direttivo attivo con le uscite di quel giro; poi si segna
   `promemoria_presenze` sull'uscita, così non si ripete. Se l'email non è configurata o la funzione è spenta non
   fa nulla (e non segna nulla). Parte solo se il margine del giro e del limite di 24 ore basta per tutto il
   direttivo; se nessuna email parte, l'uscita non resta segnata e si riprova al giro dopo.
6. **Link diretto**: `/area/direttivo/uscite?presenze=<id>` apre la scheda Uscite con la finestra Iscritti di
   quell'uscita (cercata anche tra le passate). Dopo l'apertura il parametro si toglie dall'indirizzo.
7. **Card "Presenze da segnare"** in testa alla scheda Uscite: uscite degli ultimi 14 giorni non controllate, con
   pulsante "Segna le presenze". Dati da `GET /api/admin/presenze-da-segnare`. Spenta con la funzione.
8. **Registro**: voci `presenza` ("presente" / "assente"), `presenze` ("tutti presenti", "presenze a posto").
   Le vecchie voci `conferma` restano leggibili con il testo di prima.
9. **Fogli della vecchia app**: la colonna `confermato` di `Sito_Conferme_Escursioni` resta (formato fisso) e vale
   SI per i presenti delle uscite controllate; si scrivono le righe di quelle uscite e, come prima, quelle con nota,
   disdetta, partenza o passaggio.

10. **Import dello storico** (change `storico-presenze`): le presenze importate valgono come registro controllato.
    Negli eventi toccati non ancora controllati, chi era iscritto sul sito ma non è nel foglio diventa assente (come con
    la vecchia regola dei confermati), e l'evento risulta "Presenze a posto" con chi ha importato, senza promemoria.

## Risks / Trade-offs

- Chi usava "Confermato" prima dell'uscita per altro perde quella spunta: resta la nota del direttivo.
- Un'uscita mai controllata conta tutti gli iscritti validi come presenti, come già succede oggi.
- Più membri del direttivo ricevono la stessa email: chi la apre dopo che un altro ha finito vede "Presenze a posto".
