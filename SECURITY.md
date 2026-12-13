# Sicurezza

## Segnalare un problema

Se trovi una falla di sicurezza nel sito (area soci, pannello del direttivo, iscrizioni, quiz) **non aprire una
issue pubblica**: la repo è pubblica e chiunque la leggerebbe prima che venga corretta.

Segnalala in privato dalla scheda **Security** della repo, pulsante **Report a vulnerability**
(<https://github.com/mbbflash/Sito-3-5-Trekking-Team/security/advisories/new>). La segnalazione la vedono solo
gli amministratori della repo.

Scrivi cosa hai trovato, su quale pagina o indirizzo e come riprodurlo. Non inserire dati veri dei soci e non
provare ad accedere a dati che non sono tuoi: per le prove usa l'anteprima, che ha solo dati finti.

È un progetto di volontari: rispondiamo appena possibile, di solito entro una settimana.

## Cosa è coperto

- Il sito in produzione su <https://beta.trequintitrekking.it> e il quiz su <https://quiz.trequintitrekking.it>,
  con il codice dell'ultima versione pubblicata.
- Il codice di `main`.

Il vecchio sito `trequintitrekking.it` su Google Sites non fa parte di questa repo.

## Se hai pubblicato un segreto per sbaglio

Avvisa subito chi gestisce la repo. Il segreto va considerato compromesso e cambiato, anche se lo togli con un nuovo
commit: la storia di git lo conserva. Procedura in [docs/contributi-e-segreti.md](docs/contributi-e-segreti.md#segreti).
