## Decisions

- I testi nascono da un'unica funzione condivisa (`src/shared/percorso.ts`) usata dal modulo per la pagina nuova e dal server per l'uscita modificata, così non possono divergere.
- Le box si salvano in una colonna JSON `percorso_dati`: niente quattro colonne per dati che servono solo alla pagina.
- In modifica il server riscrive solo i blocchi con nome "Descrizione del percorso", "Auto e punti di ritrovo" e "Pulsante traccia (facoltativo)", sia nella pagina pubblicata sia nella bozza.
- Per gli eventi (non escursioni) le box non compaiono e `percorso_dati` non si invia.
