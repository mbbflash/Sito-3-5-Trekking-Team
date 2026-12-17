## Context

`MieUscite` (Schede.tsx) monta in fila TuoAnno, DomandeGradimento, Storico, GiocoMieiEventi, PortaAmico, CalendarioPersonale e la tabella delle iscrizioni. `Profilo` monta una dozzina di card. La Bacheca ha già "Com'è andata?" e l'obiettivo di gruppo.

## Decisions

- **Rotta nuova** `area/traguardi` con componente `Traguardi` in Schede.tsx (stesso chunk lazy): TuoAnno + Storico + GiocoMieiEventi (o i Traguardi di prima se la funzione gioco è spenta). `MieUscite` perde questi pezzi e `DomandeGradimento`.
- **Obiettivo di gruppo**: si toglie dalla pagina personale (resta nel componente della Bacheca).
- **Statistiche**: Riepilogo, Eventi per anno, In auto e Con chi viaggi diventano blocchi di una sola card con titoletti, senza cambiare i dati.
- **Badge**: elenco filtrato sui presi + pulsante "Mostra tutti i badge (N)" che apre il resto; se non ne hai presi, si vedono tutti.
- **Iscrizioni**: `usePrimeRighe` già esistente (change direttivo-liste-corte), 10 righe.
- **Profilo**: ogni card diventa `<details className="riga-impostazione">` riusando lo stile di Impostazioni; titolo nel `<summary>`. Gli `id` e le etichette dei campi restano uguali, così i link (es. "Rinnova in anticipo" dalle notifiche) funzionano aprendo la sezione con un hash.
- Etichetta del menu "Traguardi"; ordine: Bacheca, Eventi, I miei eventi, Traguardi.

## Risks / Trade-offs

- I test e2e che cercano schede in "I miei eventi" vanno aggiornati alla nuova pagina.
- Link da email o notifiche verso `/area/mie` per badge/sfide: restano validi (la pagina esiste) ma il contenuto è in Traguardi; si aggiunge un collegamento "Vai ai traguardi" in fondo a I miei eventi.
