# Proposal

## Why

Matteo (13 dicembre 2026) ha notato che nel sito ci sono molte caselle di spunta e ha proposto di trasformarle in
toggle. Per le impostazioni sì/no che accendono o spengono qualcosa un interruttore si capisce meglio di una casella;
per consensi, elenchi a scelta multipla e spunte di lavoro fatto la casella resta la forma più chiara.

## What Changes

- Otto caselle diventano interruttori, cioè caselle native con `role="switch"` disegnate come toggle bordeaux
  (anche nel tema scuro, da disattivate e con il focus da tastiera):
  - editor della pagina uscita: "Visibile sul sito";
  - pannello del direttivo: "Mostra il pulsante Quiz nel sito";
  - elenco persone: i ruoli Socio, Direttivo, Volontario;
  - modifica uscita: "Aperta anche ai non soci" e "Chi subentra dalla lista deve confermare entro 24 ore";
  - filtri: "Mostra anche le uscite passate" e "Escludi i percorsi fatti negli ultimi 12 mesi".
- Restano caselle: consensi e dichiarazioni (privacy, maggiorenne, condizioni, bonifico), l'elenco dei presenti
  nelle statistiche, iscritto confermato e tessera preparata/consegnata, "Vengo con la mia auto" e
  "Va direttamente alla partenza".
- Nessun cambio di dati, API o permessi: i valori inviati e salvati sono gli stessi.

## Impact

- `src/app/stili.css` (stile degli interruttori), `Editor.tsx`, `Direttivo.tsx`, `Statistiche.tsx`.
- Test e2e: i controlli su "Visibile sul sito" e sui ruoli cercano un interruttore.
- Nuova capability `interfaccia`.
