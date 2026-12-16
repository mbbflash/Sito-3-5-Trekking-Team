## 1. Worker

- [x] 1.1 Scopo nei valori firmati (`firma`, `verifica`) e in tutti i chiamanti, con test
- [x] 1.2 Collegamento Google solo con sessione recente e senza password temporanea; pagine nascoste non visibili con la temporanea
- [x] 1.3 Login con conteggio atomico, limite per email, rete IPv6 /64, password massima 200 caratteri
- [x] 1.4 `leggiCookie` che rifiuta i cookie doppi
- [x] 1.5 `stessaOrigine` con `Sec-Fetch-Site`, usata anche dal middleware CSRF
- [x] 1.6 Turnstile: 4xx e 429 rifiutati
- [x] 1.7 Primo avvio con confronto a tempo costante e inserimento condizionato
- [x] 1.8 Direttivo: niente auto-disattivazione con `false`, almeno un direttivo attivo, sessioni chiuse alla disattivazione
- [x] 1.9 Unione: sessioni dell'altra riga chiuse, diario, voti, scheda, solleciti e rinnovi spostati
- [x] 1.10 Voci `account` nel registro per reset, Google tolto, ruolo, attivo e unione
- [x] 1.11 Password temporanee estratte in modo uniforme

## 2. Verifica

- [x] 2.1 Test API in `tests/api/accessi-robusti.test.ts`, `google.test.ts`, `persone.test.ts`
- [x] 2.2 `npm run check` e `npm run test:e2e`
- [ ] 2.3 Dopo la pubblicazione: prova di "Collega Google" dal Profilo (Matteo), poi archiviazione
