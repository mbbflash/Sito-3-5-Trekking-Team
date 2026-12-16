## Why

Il pannello del direttivo è cresciuto per accumulo: dieci voci in fila, impostazioni sparse in fondo a "Pagine del sito" e dentro "Soci", schede delle uscite alte con sei pulsanti ciascuna. Il direttivo lo trova confusionario e vuole arrivare subito alle cose che usa di più, prima di tutto le uscite e la prossima in calendario.

## What Changes

- **Menu a due livelli** con le voci più usate davanti: **Uscite** (Uscite) · **Soci** (Richieste con il numero di richieste e proposte in attesa, Soci) · **Sito** (Pagine, Bacheca e documenti) · **Gestione** (Statistiche, Impostazioni, Registro, Foglio soci, Consumi). Entrando nel direttivo si apre **Uscite**.
- **Prossima uscita in evidenza** in cima a Uscite: titolo, data, iscritti e posti, giorni alla chiusura delle iscrizioni, con i pulsanti Iscritti, Pagina e Copertina social. L'assistente che proponeva il percorso diventa il pulsante "Proponi il percorso" accanto a "+ Nuova uscita" (stesso indirizzo di prima).
- **Elenco uscite più fitto**: schede più basse, descrizione su due righe, in vista solo Iscritti e Pagina; Modifica dati, Copertina social ed Elimina in un menu "Altro".
- **Una pagina Impostazioni** in Gestione con, ognuna in una riga compatta che si apre al tocco: Funzioni del sito, Quiz della serata, Guida per la prima uscita, Lista dello zaino, Email di primo accesso. Escono da "Pagine del sito" e da "Soci".
- **Soci più pulito**: Aggiungi socio a mano e Unisci due righe in fondo, in un riquadro "Strumenti" chiuso.
- Gli indirizzi esistenti restano validi (Prossima uscita compresa); nessuna API nuova, nessun cambio a database o permessi.

## Capabilities

### New Capabilities
- `menu-direttivo`: menu a gruppi, pagina Impostazioni, prossima uscita in evidenza ed elenco compatto.

### Modified Capabilities

## Impact

- Frontend: `Area.tsx` (menu), `Direttivo.tsx` (Uscite, Soci), `PagineSito.tsx`, nuova `Impostazioni.tsx` caricata a parte (peso del primo caricamento invariato), `main.tsx` (rotta `direttivo/impostazioni`), `stili.css`.
- Test e2e che navigano nel direttivo, server finto dell'anteprima invariato (nessuna API nuova).
- Sostituisce la PR #136 (solo menu), che si chiude.
