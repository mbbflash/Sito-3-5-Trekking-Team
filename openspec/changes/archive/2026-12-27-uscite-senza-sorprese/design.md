# Design

**Pagina e box.** Il lavoro in corso ricorda i dati delle box con cui la pagina è stata scritta (`pagina_da`). Tornando
all'ultimo passo si confrontano con quelli di adesso e `riallineaPagina` cambia solo le sezioni toccate, con gli stessi testi
di `aggiornaBlocchiPercorso` usati dal server. Una descrizione scritta a mano o copiata dall'uscita rifatta resta; cambia solo
la riga della partenza. Alternativa scartata: riscrivere la pagina a ogni passaggio, che cancellerebbe i testi completati.

**Chiusura proposta.** Si ricorda l'ultima data proposta. Finché il campo è uguale a quella proposta segue la data
dell'uscita; appena il direttivo lo cambia o lo svuota il sito non lo tocca più. Con "Modifica dati" non si propone niente.

**Iscrizioni chiuse.** Si riusa `chiuso()`, già alla base dell'elenco. Chi è iscritto tiene un pulsante, "La tua iscrizione",
perché può ancora annullare dall'area soci.

**Database e piano gratuito.** Nessuna migrazione, nessuna chiamata in più.

Guide web moderne: `html`, `forms`, `accessibility`, `js`.
