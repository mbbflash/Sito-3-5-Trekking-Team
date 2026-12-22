# Design

Tabella `email_tolte` (email, persona, chi l'ha tolta, quando). Si scrive nella stessa operazione che toglie l'email e si
cancella quando il direttivo rimette l'indirizzo da una parte qualsiasi. Alternativa scartata: correggere da soli il foglio,
perché nel Libro Soci l'email è una formula e il foglio lo cura il direttivo.

Nella sincronizzazione una riga con un'email sconosciuta passa da `email_tolte` prima di diventare un account. Stesso nome: è
la persona di prima. Nome diverso: non si crea, non si aggiorna e non si disattiva nessuno, perché dal foglio non si capisce chi
sia.

`piuRecente` sceglie tra più righe della stessa persona ed è usata per leggere e per scrivere il telefono; le righe valide sono
quelle di `leggiRighe`, quindi con un'email in comune vale la prima persona, come già in lettura.

La riga della domanda nelle risposte del modulo si trova con email, data e ora. Se il direttivo ha cambiato la data a mano vale
l'unica riga senza numero con la stessa email e lo stesso nome che non sia di un'altra domanda. Due righe possibili: errore
nella modifica, che resta aperta.

Nessuna schermata cambia: i motivi compaiono negli elenchi che ci sono già nella scheda Foglio soci.
