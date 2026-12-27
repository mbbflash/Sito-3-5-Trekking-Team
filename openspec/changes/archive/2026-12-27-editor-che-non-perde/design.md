# Design

**Link.** Un link torna nel formato `[parole](indirizzo)`, tranne quando le parole sono quelle automatiche di un indirizzo scritto da solo. Grassetto e simili restano attorno al link, perché dentro le parentesi quadre il formato non li prevede. Le parentesi dell'indirizzo si scrivono codificate.

**Limiti.** L'editor confronta ogni blocco con quello che resta dopo la stessa pulizia del server, quindi non c'è un secondo elenco di limiti da tenere allineato. Alternativa scartata: il confronto con la risposta del server, che non dice a quale blocco si riferisce quando l'ordine cambia.

**Pannello.** Il testo sulla pagina si riscrive solo se è cambiato da fuori e il cursore non è lì dentro.

**Tema scuro.** Il fondo del testo mentre si scrive usa i colori del tema, prima restava chiaro e il testo non si leggeva.

Guide web moderne: `html`, `forms`, `accessibility`, `js`.
