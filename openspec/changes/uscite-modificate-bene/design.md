## Context

"Modifica dati" manda tutti i campi dell'uscita e il server riscriveva le sezioni della pagina con i testi delle box. Per
un'uscita nuova esiste già `riallineaPagina`, che riporta solo le box cambiate.

## Decisions

- Il server legge l'uscita prima di salvarla e usa `riallineaPagina` con i dati di prima e di dopo. Senza box cambiate la
  pagina non si tocca.
- La scrittura della pagina vale solo se nel frattempo nessuno l'ha salvata (`batchSe`); altrimenti si rilegge e si riprova,
  al massimo tre volte.
- Il modulo manda in `letta` l'uscita come l'aveva letta. Se un campo è diverso da quello nel database la risposta è 409. Il
  campo è facoltativo, così chi non lo manda (il connettore, una pagina aperta prima della pubblicazione) funziona come prima.
- Una chiusura già passata conta come proposta: `conScadenza` la rifà solo se cambia la data dell'uscita.
- I link si accorciano sull'indirizzo vero e solo dopo si trasformano i segni in entità HTML.

Migrazione: nessuna. Si resta nel piano gratuito, con una lettura in più per salvataggio.

Skill Cloudflare: `workers-best-practices`. Guide web moderne: `js`, `forms`.
