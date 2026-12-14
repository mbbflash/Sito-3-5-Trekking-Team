## Context

Il menu è un elenco piatto `DIRETTIVO` in `Area.tsx`, reso come fila di schede `.schede`, con una logica che accende la scheda giusta anche nelle pagine interne (`/area/direttivo/uscite/...`).

## Goals / Non-Goals

**Goals:** trovare ogni voce in due tocchi al massimo, niente fila da scorrere da telefono, indirizzi invariati.
**Non-Goals:** cambiare il contenuto delle pagine, rinominarle o spostarle in altre rotte.

## Decisions

- **Dati**: `DIRETTIVO` diventa un elenco di gruppi `{ nome, voci }`; il gruppo attivo si ricava dalla voce attiva, quindi non serve stato in più. Il gruppo è un link alla sua prima voce.
- **Aspetto**: i gruppi riusano l'interruttore a pillole già usato per "Area soci / Direttivo" (stile esistente, nessun colore nuovo, DESIGN.md); le voci restano le schede `.schede` di oggi. Quattro gruppi stanno in una riga anche a 390 px.
- **Numerino**: stesso `useQuery(['admin','richieste'])` e `['admin','proposte']` delle pagine, così la cache è condivisa e il numero si aggiorna da solo dopo un'approvazione. Badge con `aria-label` "N in attesa".

## Risks / Trade-offs

- Due richieste in più all'apertura del direttivo quando non si parte da Richieste → sono piccole e già messe in cache da TanStack Query.
