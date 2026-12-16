## Decisions

- **Errori tecnici**: si riconoscono dal tipo (`TypeError`) e dal testo (`D1_`, `SQLITE`, `fetch failed`, errori JSON); tutti gli altri sono messaggi scritti dal sito e restano utili al direttivo. L'errore completo va sempre nel log.
- **Riepilogo dopo le 8**: se il giro delle 8 non parte (Cloudflare può saltare un cron) il riepilogo parte con il primo giro dopo, sempre il lunedì. Il giorno si segna con un `INSERT ... ON CONFLICT ... WHERE valore <> oggi RETURNING`: solo un giro riceve la riga e manda l'email.
- **Blocco del foglio soci**: invece di allungare la durata fissa, il blocco si rinnova prima di ogni modifica con lo stesso valore; se un'altra scrittura l'ha preso dopo la scadenza, il rinnovo non trova la riga e la scrittura si ferma, lasciando le modifiche approvate per il giro dopo.
- **Oggetto delle email**: 45 byte di testo per parola codificata danno 60 caratteri di base64 e 72 in tutto, sotto il limite di 75; le parole sono su righe piegate, che i client ricompongono senza spazi.
