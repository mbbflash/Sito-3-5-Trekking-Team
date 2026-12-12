# Proposal

## Why

Il quiz della cena sociale vive in una repo a parte (`mbbflash/app-quiz-annuale-3-5`): un solo `index.html` su
GitHub Pages, con Firebase Realtime Database per il gioco in diretta e un Google Sheet (Apps Script) per domande e
risultati. Matteo (12 dicembre 2026) vuole portarlo nel sito, con la stessa grafica e la stessa pubblicazione,
all'indirizzo `quiz.beta.trequintitrekking.it`, protetto da una password chiesta da una schermata del sito (non la
basic auth del browser). Serve per la cena della sera stessa: Matteo ha scelto un "ponte" che porta il quiz com'è e
lascia Firebase, rimandando la migrazione completa.

## What Changes

- **Nuovo indirizzo** `quiz.beta.trequintitrekking.it`, servito dallo stesso Worker del sito (dominio personalizzato
  in `wrangler.jsonc`, creato dalla pubblicazione). Su quell'indirizzo il Worker serve solo il quiz: le altre pagine e
  le API del sito rispondono 404. Lo stesso quiz è raggiungibile anche su `/quiz` dagli altri indirizzi (anteprima
  delle PR, prove in locale).
- **Accesso con password della serata**: secret `QUIZ_PASSWORD` del Worker. Senza cookie valido il Worker mostra una
  schermata di accesso con la grafica del sito; la password giusta dà un cookie firmato di 24 ore. Il QR proiettato
  dalla regia può contenere la password, così chi lo inquadra entra senza scriverla. Senza secret il quiz è chiuso.
- **Basic auth della beta spenta sul dominio del quiz**, che ha la sua schermata di accesso.
- **Grafica del sito**: Barlow e Barlow Semi Condensed dai font locali, bordeaux `#730b2d`, logo del sito; Tailwind
  compilato dal build del sito al posto del CDN. Firebase e la libreria del QR serviti dal sito, senza CDN esterni.
- **Correzioni al gioco**: tempi calcolati con l'ora del server Firebase (non con l'orologio di ogni telefono);
  regole Firebase che accettano una risposta solo per la domanda aperta e entro il tempo.
- Google Sheet invariato (Apps Script con PIN).

Fuori da questa change, in una successiva dopo la cena: quiz riscritto in React e TypeScript, gioco su un Durable
Object di Cloudflare al posto di Firebase (punteggi calcolati dal server, nessun limite di 100 connessioni), Google
Sheet tramite l'account di servizio del sito.

## Impact

- Zone sensibili previste da questa change: `wrangler.jsonc` (nuovo dominio), protezione della beta (non si applica
  al dominio del quiz), CSP della pagina del quiz (deve permettere le connessioni a Firebase e ad Apps Script),
  `vite.config.ts` (seconda pagina nel build).
- Eccezione temporanea e voluta: il codice del gioco resta JavaScript (in `public/quiz-file/quiz.js`, fuori da
  TypeScript e lint come tutto `public/`) fino alla riscrittura in React. La parte nuova (accesso, Worker) è
  TypeScript strict con test.
- Nessuna dipendenza nuova in `package.json`: Firebase 9.23 (compat) e qrcodejs sono copiati in
  `public/quiz-file/vendor/` con le loro licenze. Nessun `ALTER TABLE`: i tentativi di accesso usano la tabella
  `tentativi_login` esistente.
- Costi: zero. Firebase resta sul piano gratuito Spark (massimo 100 connessioni simultanee).
- Passi manuali di Matteo dalla dashboard: secret `QUIZ_PASSWORD` sul Worker `tre-quinti-trekking`, dominio
  autorizzato su Firebase, regole Firebase aggiornate, poi "Pubblica in produzione".

## Capabilities

### New Capabilities
- `quiz-serata`: quiz in diretta della cena sociale su `quiz.beta.trequintitrekking.it`.

### Modified Capabilities
- `piattaforma-sicurezza`: la protezione della beta non vale sul dominio del quiz.
