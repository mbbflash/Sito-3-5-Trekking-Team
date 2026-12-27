## Decisions

- Promemoria della sera prima: basta un "no" in una delle due righe. Riepilogo del lunedì: basta che la persona l'abbia chiesto
  in una delle due, perché è spento finché non lo si chiede.
- Il link del calendario personale dell'altra riga non passa: come per le sessioni, un'unione sbagliata non deve dare a
  qualcuno i dati di un altro. La persona crea un link nuovo dal Profilo.
- Le azioni con una voce nel registro usano `batchSe`: scrittura e voce insieme, oppure niente.
- Il controllo del cestino costa una chiamata in più a Google, quindi lo fa solo il giro di controllo (3 uscite per volta).
- `ErroreApi` porta il campo da correggere, e `api()` può restituire un file: spariscono le copie locali delle Ricevute.

Migrazione: nessuna. Si resta nel piano gratuito.

Skill Cloudflare: `workers-best-practices`. Guide web moderne: `forms`, `js`, `accessibility`.
