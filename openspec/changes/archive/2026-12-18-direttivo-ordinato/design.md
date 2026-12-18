# Design

- **Conferma dei ruoli**: `CasellaRuolo` riceve una funzione `conferma(nuovo)` che restituisce la richiesta per
  `useConferma()` o `null`. L'interruttore non si muove finché la finestra non risponde: con "Annulla" resta com'era.
  Direttivo chiede sempre (dà o toglie l'accesso a dati di tutti i soci); Socio solo quando si toglie; Volontario mai.
- **Avvisi**: un insieme di ascoltatori a livello di modulo, così `avvisa()` si chiama anche fuori dai componenti
  (gestori di errori, `MenuUtente`). Se la zona degli avvisi non è montata si torna ad `alert()`. Massimo tre avvisi,
  ognuno con `role="alert"` e un pulsante "Chiudi l'avviso" di 44 px; nessuna chiusura automatica, perché un errore
  va letto.
- **Gruppi delle funzioni**: `GRUPPO_DI: Record<ChiaveFunzione, GruppoFunzione>` invece di un campo in ogni voce di
  `FUNZIONI`, per non toccare le trenta voci e i loro test; tutti i gruppi partono chiusi.
- **Barra dei gruppi**: `.gruppi-direttivo` è un `<nav>` e la regola generale di `nav` (barra in alto) gli dà
  `margin-left: auto`; da computer si azzera.
- **Ruota dentata**: otto denti disegnati come poligono a tratto, stessa grammatica delle altre icone.
