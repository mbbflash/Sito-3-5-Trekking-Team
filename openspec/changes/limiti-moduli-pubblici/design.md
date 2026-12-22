# Design

## Rete e dimensione

`reteDi` in `lib/sessione.ts` è l'unico punto che legge l'indirizzo di chi chiama; un test lo controlla su tutto
`src/worker/`. Turnstile continua a ricevere l'indirizzo intero.

`lib/corpo.ts` legge la richiesta a pezzi e si ferma al limite: 64 KB per il JSON, 2 MB dopo il controllo del direttivo o
del quiz (pagine e domande), 6 MB per i moduli con la ricevuta. Oltre, 413. Alternativa scartata: il middleware `bodyLimit` di
Hono, che ricrea la richiesta e farebbe perdere al connettore la persona collegata (`lib/interne.ts`).

Nella domanda di adesione il contatore viene prima della lettura del modulo, quindi conta anche i moduli sbagliati.

## Email

Un secondo contatore orario in `impostazioni` (`email_estranei:`) conta le email avviate da chi non ha un account:
ricevuta della domanda, conferma del posto e riepilogo dell'ospite, disdetta dell'ospite. Le code ne prendono solo quante ne
restano su 150, le altre aspettano senza bloccare quelle dopo. Gli avvisi su un'uscita cambiata o annullata non contano,
anche verso gli ospiti.

Il limite delle conferme per socio usa `tentativi_login` con una finestra di 24 ore. La pulizia notturna toglie le righe più
vecchie di un'ora, quindi in pratica riparte ogni notte; va bene per lo scopo.

Un posto da confermare parte a contare dall'email spedita: se l'email resta in coda 4 giorni il posto si libera lo stesso,
altrimenti molte iscrizioni finte lo terrebbero fino all'uscita.

Prima di ogni invio si rileggono gli interruttori e le righe di quelli spenti diventano `saltato`, senza indirizzo né testo.
Un ospite che aspettava l'email per confermare resta "da confermare" e lo conferma il direttivo.

## Domanda di adesione

Il modulo manda `con_google` solo quando mostra l'account. Il server collega l'account se quel campo c'è e se l'email è quella
verificata da Google; se è diversa risponde con un errore sul campo. "Non sono io" svuota i campi riempiti da Google e cancella
il cookie.

Per una domanda ripetuta non serve una colonna: il pannello mostra già "email ripetuta". Lo stesso modulo mandato due volte
senza ricevuta non crea righe. `ricevuta_caricata` dice solo se il file appena mandato è stato salvato.

## Errori

L'email riporta per il browser il tipo (da un elenco chiuso), la sezione del sito e il conteggio; per il server anche il
messaggio, che scrive il sito, reso non cliccabile. Il testo completo resta in `errori_sito`. Il browser manda il tipo davanti
al messaggio. 200 righe nuove al giorno e un avviso ogni 6 ore per ciascuna origine.

## Interfaccia

Guide web moderne: `forms` e `accessibility` (pulsante vero e non link, focus sull'email quando il pulsante sparisce, campo
di nuovo modificabile). Grafica con le classi che ci sono già.
