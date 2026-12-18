## Why

Da telefono l'area soci è lunga e confusa: "I miei eventi" supera i 30 schermi e mescola iscrizioni, statistiche, badge, sfide e passaporto; il profilo è una colonna di 12 schede; alcune schede ("Com'è andata?", "Obiettivo di gruppo") compaiono in due pagine.

## What Changes

- Menu dei soci a 4 voci: **Bacheca · Eventi · I miei eventi · Traguardi**.
  - "I miei eventi" tiene solo ciò che riguarda le iscrizioni: tutte le iscrizioni (prime 10 + "Mostra tutto"), calendario personale, Porta un amico.
  - Nuova pagina "Traguardi" (`/area/traguardi`): il tuo anno, statistiche, livello, badge, sfide, passaporto.
- "Com'è andata?" e "Obiettivo di gruppo" restano solo in Bacheca.
- Statistiche più strette: riepilogo, eventi per anno, auto e compagni di viaggio in una sola scheda.
- Badge chiusi: si vedono quelli presi; gli altri con "Mostra tutti i badge".
- Profilo a sezioni che si aprono (come Impostazioni del direttivo): I tuoi dati, Quota e rinnovo, Avatar, Per le uscite, Contatto di emergenza, Email che ricevi, Metodi di accesso, Dispositivi, Password, Dati personali. Aperta di partenza solo "I tuoi dati".
- Nessuna funzione tolta: cambia solo dove stanno le cose e quanto spazio occupano.

## Capabilities

### New Capabilities

### Modified Capabilities
- `area-soci`: menu a 4 voci, pagina Traguardi, profilo a sezioni, liste accorciate.

## Impact

- `src/app/pagine/area/Area.tsx`, `Schede.tsx` e componenti di statistiche/gioco/profilo, `main.tsx` (rotta `area/traguardi`), CSS, server finto dell'anteprima se serve, test e2e che cercano le schede spostate, README.
- Nessun cambio a database, API, login, permessi o dipendenze. La nuova pagina si carica a parte come le altre: peso del primo caricamento invariato.
