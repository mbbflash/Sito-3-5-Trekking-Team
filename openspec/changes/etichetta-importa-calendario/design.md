## Context

`Uscite.tsx` mostra accanto alle schede Lista/Mese/Archivio un link a `/calendario.ics`. Su computer e Android il file
si scarica, su iPhone Safari propone di aggiungere gli eventi: in tutti i casi è un'importazione fatta in quel momento.

## Goals / Non-Goals

**Goals:** un testo che dica che gli eventi vanno in un'app esterna.

**Non-Goals:** trasformare il pulsante in un abbonamento che si aggiorna da solo (`webcal://`, link "aggiungi per URL"
di Google): scartato per ora, si può fare con una change a parte.

## Decisions

- **Testo** "Importa in Google, Apple, Outlook", scelto dalla persona che ha chiesto la modifica tra tre proposte
  ("Segui il calendario" con menu di abbonamento, "Scarica gli eventi (.ics)", questo). Nomina le app esterne, così
  nessuno pensa a un calendario interno.
- **Suggerimento** "Scarica un file con tutte le uscite da importare nel tuo calendario (Google, Apple, Outlook)".

## Risks / Trade-offs

- Il testo è più lungo: da telefono il gruppo schede + pulsante va a capo. Si controlla nella revisione di design.
