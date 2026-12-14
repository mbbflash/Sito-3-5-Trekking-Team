## Decisions

1. **Codice casuale salvato, non firma**. Le app dei calendari non mandano cookie: serve un indirizzo che basti da
   solo. Un codice casuale di 32 byte in base64url (43 caratteri) salvato in `utenti.calendario_token` si può
   cambiare o togliere in ogni momento; una firma HMAC non si potrebbe revocare senza salvare comunque qualcosa.
2. **Creato solo se il socio lo chiede**: nessun codice per chi non usa la funzione.
3. **Contenuto**: iscrizioni non disdette a eventi pubblicati dagli ultimi 60 giorni in poi; in lista d'attesa il
   titolo comincia con "In lista d'attesa: ". UID uguali al feed pubblico (`evento-<id>@trequinti`), così chi ha
   entrambi non vede doppioni strani nelle app che li uniscono. Nome del calendario "Tre Quinti Trekking - I miei
   eventi".
4. **Risposta**: `cache-control: private, max-age=900`; codice inesistente, socio disattivato o funzione spenta: 404
   senza dire quale dei tre.
5. **Pulsanti**: Google Calendar con `https://calendar.google.com/calendar/r?cid=<webcal://...>`, Apple e Outlook
   con il link `webcal://`, più "Copia link". "Cambia link" chiede conferma.

## Risks / Trade-offs

- Chi riceve il link vede le uscite del socio: la card lo dice e offre "Cambia link".
- Google Calendar aggiorna i calendari sottoscritti ogni qualche ora: lo dice la card.
