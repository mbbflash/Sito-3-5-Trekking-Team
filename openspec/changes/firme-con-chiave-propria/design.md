## Context

`chiaveFirma(env)` restituisce `SESSION_SECRET || GOOGLE_CLIENT_SECRET` e ogni valore firmato porta il suo scopo (change accessi-robusti). I valori che durano di più sono i link "disdici" (fino al giorno dopo l'uscita) e i cookie del quiz di una serata.

## Decisions

- **Doppia chiave in verifica, una sola in firma**: `chiaviVerifica(env)` restituisce `[SESSION_SECRET, GOOGLE_CLIENT_SECRET]` finché non passa `CHIAVE_VECCHIA_FINO` (31 gennaio 2027), poi solo `[SESSION_SECRET]`. `verifica()` accetta una chiave o un elenco e basta che una torni. Si firma sempre con la prima.
- **Data fissa nel codice invece di un'altra variabile**: niente secret in più da ricordare. Se la pubblicazione slitta oltre metà gennaio, si sposta la data nella stessa PR della pubblicazione. Dopo la data, una PR toglie il ripiego anche dalla firma.
- **Senza SESSION_SECRET nulla cambia**: anteprima e sviluppo continuano come oggi, e la produzione non si rompe se il secret arriva dopo il codice.
- **Cookie del quiz**: la chiave del cookie contiene partita, codice e chiave di firma; in verifica si provano le chiavi derivate da entrambe.
- **Email**: `configGmail` legge solo `GMAIL_SA_*`. Senza, le email risultano non configurate (503 nel pannello), come quando manca `GMAIL_UTENTE`.

## Risks / Trade-offs

- [Un ospite apre un link "disdici" vecchio dopo il 31 gennaio] → il link non vale più e la pagina lo dice; può scrivere al direttivo. Riguarda solo uscite oltre fine gennaio prenotate prima del cambio.
- [Una partita del quiz in corso al momento del cambio] → i cookie restano validi grazie alla doppia chiave.
