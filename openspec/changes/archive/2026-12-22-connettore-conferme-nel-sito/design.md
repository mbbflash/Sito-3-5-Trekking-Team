# Design

## Quando serve la conferma nel sito

I quattro livelli restano. Uno strumento importante, o una lettura, può avere in più `confermaSito`:

- `true`: sempre (nuovo socio, email di un socio, PayPal, contatti). Lo strumento non accetta più un codice.
- una funzione: dipende dagli argomenti e dallo stato di adesso (modifica e stato di un evento). Se parte un'email si
  usa il link, altrimenti l'anteprima con codice.

La funzione si valuta a ogni chiamata, anche quando arriva un codice valido: tra l'anteprima e il codice l'evento può
essere stato pubblicato o può essersi iscritto qualcuno.

Alternativa scartata: spostare tutte le azioni importanti nel sito. È più semplice da spiegare, ma aggiunge un passaggio
alle azioni di ogni giorno, che si vedono e si correggono dal pannello.

## Contatti

La lettura dei contatti segue lo stesso link. Alla conferma il sito non esegue nulla: segna la richiesta come approvata
(`da_ritirare = 1`) e la fa valere 10 minuti da quel momento. L'assistente richiama lo strumento con gli stessi argomenti e
riceve i dati. La richiesta approvata vale una volta, per la stessa persona, la stessa app collegata, gli stessi argomenti e
lo stesso riepilogo; si consuma nella stessa istruzione che la controlla.

I contatti non passano mai dalla risposta della pagina di conferma e non si salvano nel database. Resta una lettura: vale
con "Solo lettura", non conta nei tetti e non avvisa il direttivo.

Serve una colonna nuova in `conferme_connettore`, `da_ritirare`, perché lo stato ha un controllo sui valori ammessi e in
SQLite cambiarlo vuol dire ricreare la tabella.

## Riepiloghi

- `riepilogo` è il testo per l'assistente e non contiene contatti già salvati nel sito.
- `soloNelSito` aggiunge righe che vede solo la persona nella pagina di conferma (email attuali, email che si uniscono).

Alla conferma il testo si rifà con i dati di adesso e si confronta con quello letto. Se è diverso la richiesta si chiude
senza fare nulla, e l'assistente ne prepara un'altra.

## Accessi del direttivo

`email_socio` e `unisci_soci` rifiutano chi ha il ruolo Direttivo, sia quando preparano il riepilogo sia quando agiscono.
Il pannello non cambia.

## Avviso agli altri del direttivo

Parte quando lo strumento ha `oggetto`: tutte le irreversibili, nuovo socio, email di un socio e PayPal. Le modifiche agli
eventi non lo mandano, perché gli iscritti ricevono già la loro email e gli avvisi diventerebbero troppi.

## Interfaccia

Pagina `/area/conferma/:codice` senza componenti nuovi: "Dopo non si annulla" compare solo per le irreversibili, e il
riepilogo resta testo semplice che va a capo da solo. Guide web moderne lette: `html`, `accessibility`, `css`.
