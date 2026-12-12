# Quiz della cena sociale

Quiz in diretta per la cena di fine anno (change `quiz-annuale`, spec `quiz-serata`). I soci giocano dal telefono,
la regia lancia una domanda alla volta e vede le statistiche; alla fine c'è il podio e ognuno può scaricare la sua
Story 1080x1920. Arriva dalla repo `mbbflash/app-quiz-annuale-3-5` (GitHub Pages), portata nel sito il 12 dicembre 2026.

- Indirizzo: `https://quiz.beta.trequintitrekking.it` (soci) e `https://quiz.beta.trequintitrekking.it/?admin=1` (regia, chiede il PIN).
  Negli altri ambienti è su `/quiz` (per esempio nell'anteprima di una PR).
- Accesso: password della serata, chiesta da una schermata del sito. Il QR della regia (scheda "Condividi & QR Code")
  contiene la password, quindi chi lo inquadra entra subito. Va mostrato solo in sala.
- Gioco in diretta: Firebase Realtime Database, progetto `quiz-tre-quinti-7b2a0`, piano gratuito (massimo 100
  telefoni collegati insieme).
- Domande e risultati: Google Sheet tramite Apps Script (`Code.gs`), pulsanti "Carica dal foglio", "Salva nel foglio"
  e "Salva su Google Sheet" nella regia.

## Passi dalla dashboard (una volta)

1. **Password della serata.** dash.cloudflare.com > Workers & Pages > `tre-quinti-trekking` > Settings >
   Variables and Secrets > Add. Tipo **Secret**, nome `QUIZ_PASSWORD`, valore una frase facile da dettare (non serve
   lunghissima: dopo 30 errori dallo stesso IP il quiz blocca i tentativi per 15 minuti). Deploy.
   Cambiarla chiude tutti gli accessi già dati.
2. **Firebase, dominio autorizzato.** console.firebase.google.com > progetto del quiz > Authentication > Impostazioni >
   Domini autorizzati > Aggiungi dominio: `quiz.beta.trequintitrekking.it`.
3. **Chiave API, se è limitata.** console.cloud.google.com, stesso progetto > API e servizi > Credenziali > la chiave
   "Browser key (auto created by Firebase)". Se in "Restrizioni delle applicazioni" ci sono siti web, aggiungi
   `https://quiz.beta.trequintitrekking.it/*` e salva. Senza questo passo il quiz resta in "modalità locale".
4. **Regole del database.** Firebase > Realtime Database > Regole: incolla il contenuto di
   [database.rules.json](database.rules.json) e pubblica. Rispetto a prima accettano una risposta solo per la domanda
   aperta e entro il suo tempo (più 3 secondi). Il PIN della regia (`adminPin`) resta quello di prima.
5. **Pubblicazione.** GitHub > Actions > Pubblica in produzione, scrivendo `PUBBLICA`. Il dominio
   `quiz.beta.trequintitrekking.it` e il suo certificato li crea la pubblicazione.

## Prima della serata

- Apri il link regia, inserisci il PIN: la prima volta la regia crea la stanza.
- Controlla le domande (scheda Gestione Domande, o "Carica dal foglio") e fai una prova con 2 o 3 telefoni.
- A fine prova usa "Nuova Partita / Reset".

## Limiti noti (fino alla migrazione su Cloudflare)

- Punteggio e risposta giusta sono calcolati sul telefono: chi sa usare gli strumenti del browser può barare.
- Firebase gratuito regge al massimo 100 connessioni insieme.
- Il codice del gioco è ancora JavaScript (`public/quiz-file/quiz.js`) e non passa da TypeScript e lint.

La migrazione prevista: quiz in React e TypeScript, gioco su un Durable Object di Cloudflare con punteggi calcolati
dal server, Google Sheet tramite l'account di servizio del sito.
