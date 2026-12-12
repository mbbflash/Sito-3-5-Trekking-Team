# Design

- SQLite (e quindi D1, locale e remoto) calcola `date('now', '+14 days')` al momento dell'`INSERT`: il seed resta un
  file SQL eseguito da `wrangler d1 execute --file`, senza script nuovi.
- 5 giorni per la cena e 4 per la scadenza: la cena deve restare la prima uscita in programma, perché il test della
  home la cerca nel cartello in alto e altri test e2e creano uscite a 9 giorni. Se il database locale resta in uso
  per più di qualche giorno, basta ricrearlo con `npm run db:local`.
- `date('now')` è in UTC: a cavallo della mezzanotte italiana la differenza di un giorno non cambia nulla con questi
  margini.
- Il test PWA "area soci offline" crea già la sua uscita (change `ci-veloce`); i test della home e dell'iscrizione
  dell'ospite usano la cena del seed, che ora è sempre futura.
