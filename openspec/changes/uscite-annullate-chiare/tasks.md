## 1. Criterio comune

- [x] 1.1 `ferma` e `inEvidenza` in `src/shared/uscite.ts`, con test unitari
- [x] 1.2 Filtro "con posti liberi" senza uscite ferme, con test

## 2. Interfaccia

- [x] 2.1 Card degli eventi ferme (data grigia, stato sotto il titolo, niente posti né scadenza, rimandata con data
      barrata) e vista Mese barrata con stato per gli screen reader
- [x] 2.2 Home: prossimo evento valido, striscia sulle uscite ferme che lo precedono, cartello fermo quando nessun
      evento è valido, fila dei successivi senza doppioni e conteggio dei soli eventi validi
- [x] 2.3 Pagina Eventi: azioni delle uscite ferme (iscrizione annullata o ancora valida)
- [x] 2.4 Area soci: scheda Uscite senza "Annulla iscrizione" né conferma del posto sulle annullate; "Le mie uscite"
      con l'etichetta dello stato
- [x] 2.5 Pagina dell'evento: stato nella testata, avviso con cosa fare; calendario e Maps solo per uscite valide
- [x] 2.6 Pannello direttivo: prossima uscita in evidenza senza le ferme
- [x] 2.7 Anteprima con un'uscita annullata di esempio
- [x] 2.8 Test e2e (home, pagina Eventi, area soci)
- [x] 2.9 Revisione di design con Impeccable (home, Eventi, pagina evento, area soci; 390 e 1440 px, chiaro e scuro)

## 3. Calendario

- [x] 3.1 Prefisso "Annullata: " o "Rimandata: " nel titolo, `STATUS:TENTATIVE` per la rimandata, con test

## 4. Chiusura

- [x] 4.1 `npm run check`, README e DESIGN.md allineati
