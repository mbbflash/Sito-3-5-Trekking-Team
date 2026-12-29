# Design

- **450 e non 500**: 50 email di margine per la casella, perché Google conta su 24 ore mobili e il contatore del sito va a ore.
- **Valore già salvato oltre 450**: non serve una migrazione, `limite24h` scarta i valori fuori misura e usa 400. La
  funzione non è ancora stata pubblicata, quindi in produzione non ce ne sono.
- Piano gratuito di Cloudflare: nessun effetto.

Guide web moderne: `forms`. Skill Cloudflare: `workers-best-practices`. Impeccable sulla pagina Impostazioni.
