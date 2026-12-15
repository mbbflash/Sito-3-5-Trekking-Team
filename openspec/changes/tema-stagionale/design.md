## Contesto

La testata (`Hero` in `src/app/componenti/Pagina.tsx`) è una fascia bordeaux con il profilo delle montagne in SVG
(`viewBox 0 0 1000 120`, `preserveAspectRatio="none"`, alta 120 px). Il resto del sito non si tocca.

## Decisioni

1. **La ricorrenza del giorno la decide il Worker.** `stagioneDelGiorno(giorno, calendario)` in
   `src/shared/stagioni.ts` è una funzione pura (testata in `tests/unit`); `/api/impostazioni` la chiama con la data
   di Roma e restituisce solo la chiave. Il frontend non scarica il calendario: riceve una parola e carica la
   decorazione. Con la cache di 60 secondi il cambio a mezzanotte arriva entro un minuto.
2. **Priorità fissa, prima vince.** Le ricorrenze sono in un elenco ordinato; i periodi brevi stanno sopra le stagioni,
   così l'11 dicembre si vede la bandierina e non le lucine. Un periodo con fine prima dell'inizio continua nell'anno
   dopo (Natale 8 dicembre - 6 gennaio). Pasqua e Carnevale si calcolano (algoritmo di Gauss/Meeus) e non hanno date
   da modificare.
3. **Calendario in `impostazioni`, chiave `stagioni`**, JSON con solo ciò che il direttivo ha cambiato; il resto vale
   il predefinito. Nessuna migrazione. Il compleanno è il 21 aprile (prima uscita del gruppo, 2018); la ricorrenza a scelta parte spenta e senza date.
4. **Una decorazione, un chunk.** `Stagione.tsx` tiene una mappa chiave → `import()`; Vite crea un file JS con il suo
   CSS per ognuna. Compleanno e ricorrenza a scelta condividono il festone.
5. **Posizioni sul crinale calcolate.** Il profilo è alto sempre 120 px e largo il 100%: l'altezza del crinale a una
   certa percentuale si ricava dal tracciato (`cresta(x)`), quindi lucine, uova e fiori stanno appoggiati alle cime a
   ogni larghezza senza deformarsi. I fili usano un SVG con lo stesso `viewBox` e `vector-effect: non-scaling-stroke`.
6. **Movimento.** Solo `transform` e `opacity` in CSS, niente JavaScript che gira. Lo stato fermo è quello
   disegnato: con "riduci movimento", con "Animazioni: no" o dopo 30 secondi (classe `ferma`,
   `animation-play-state: paused`) si vede una decorazione completa, come nei mockup.
7. **Testo libero dalle decorazioni.** Cielo solo nella metà destra da computer e lungo i bordi da telefono, con
   elementi piccoli; il resto sta nella fascia del crinale, sotto il testo (la testata ha 9 rem di margine sotto).
8. **Aspetto personale** in `src/app/aspetto.ts`, come `tema.ts`: `localStorage` e attributi sulla radice
   (`data-decorazioni`, `data-animazioni`, `data-testo`). "Animazioni: no" spegne animazioni e transizioni in tutto
   il sito; "Testo grande" porta la base al 112,5%.
9. **Anteprima delle decorazioni** con `?stagione=<chiave>` nell'indirizzo: vale solo per quella visita, anche a
   interruttore spento, così il direttivo e la revisione di design le vedono fuori stagione.

## Rischi

- Pagine con foto nella testata: le decorazioni restano piccole e sopra la foto; nessun problema di contrasto perché
  non stanno dietro il testo.
- Copie offline vecchie di `/api/impostazioni` senza `stagione`: nessuna decorazione, nessun errore.
