# Design

**Contatti nei testi.** `nascondiContatti` in `filtro.ts` si applica a ogni testo che esce, dopo la lista bianca dei nomi.
Restano fuori i blocchi delle pagine del sito, che sono pubblici e si risalvano interi. Un contatto che l'assistente ha
appena mandato resta leggibile nel riepilogo. Nella pagina di conferma del sito la persona vede tutto. Alternativa scartata:
togliere le email già salvate nel registro, perché servono a riconoscere le righe già importate dalla vecchia app.

**Tetti.** La riga del registro nasce prima della modifica, con esito "in corso", nella stessa istruzione che conta; poi si
aggiorna. Le modifiche non riuscite non contano. Alternativa scartata: `contaInvio`, che ha una finestra fissa e non
restituisce il posto. La colonna `gruppo` dice se quella chiamata ha scritto a più persone, che per un evento dipende dai dati.

**Anteprima.** Il riepilogo si rifà quando arriva il codice e si confronta con quello salvato, come già alla conferma nel sito.

**Collegamento.** `/oauth/autorizza` conta per rete e guarda il freno sulle scritture KV prima di scrivere. Gli errori non
rimandano mai all'app: chi collega un assistente vero vede la spiegazione sul sito.

**Fogli.** Il controllo sta nella rotta e vale per le sole richieste che arrivano dal connettore.
