## Context

`Uscite.tsx` ha tre viste: lista (`/api/eventi`), mese e archivio (`/api/archivio`, massimo 300 uscite passate). I
dati per filtrare sono già nelle risposte: tipo, difficoltà, km, dislivello, posti, iscritti. `/api/mie` (solo per chi
è entrato, copia offline compresa) dà tutte le iscrizioni del socio, passate comprese.

## Goals / Non-Goals

**Goals:** restringere lista e archivio senza nuove API; link condivisibili; leggero su telefono.

**Non-Goals:** filtri nella vista Mese (un calendario con buchi confonde); ricerca nella descrizione; filtri lato server.

## Decisions

- **Filtri nell'indirizzo** con `useSearchParams`, accanto a `vista` già presente: `q`, `tipo`, `diff`, `dsl`
  (`0-500`, `500-1000`, `1000+`), `posti=1`, `nuove=1`. Alternativa scartata: stato locale, che si perde al ritorno
  dalla pagina dell'evento.
- **Difficoltà**: le opzioni sono i valori presenti nei dati della vista, nell'ordine Facile, Medio-facile, Media,
  Medio-difficile, Difficile, poi gli altri in ordine alfabetico. Così l'archivio vecchio con valori diversi resta
  filtrabile.
- **Mete nuove per me**: si confrontano i titoli normalizzati (minuscole, senza accenti né punteggiatura, spazi
  compressi) delle uscite passate non disdette di `/api/mie` con quelli degli eventi. È un'approssimazione: un titolo
  scritto in modo diverso conta come meta nuova. Si dice nel testo d'aiuto. Niente API nuova.
- **Cerca**: sottostringa nel titolo normalizzato.
- **Telefono**: `<details>` chiuso "Filtri" con il numero di filtri attivi nel `<summary>`; da 720 px in su i campi
  stanno in riga e il riquadro è aperto.
- **Interruttore** `filtri_eventi` (predefinito acceso): spento, niente barra e i parametri nell'indirizzo sono ignorati.

## Risks / Trade-offs

- Titoli non uniformi tra vecchio archivio e uscite nuove → "mete nuove" imprecise; accettato e dichiarato.
- Un filtro troppo stretto svuota l'elenco → messaggio "Nessun evento con questi filtri" con il pulsante per toglierli.
