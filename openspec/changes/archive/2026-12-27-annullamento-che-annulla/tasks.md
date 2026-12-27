## 1. Worker

- [x] 1.1 Campo facoltativo `segna` (`annullata` o `rimandata`) in `comunicazioneZ`
- [x] 1.2 `inviaComunicazione`: con `segna` e uscita in programma, stato cambiato, voce nel registro, avvisi di stato
      in coda tolti, avviso automatico solo alla lista d'attesa
- [x] 1.3 Test API: annullamento e rinvio dal sito (stato, registro, niente promemoria, email automatica solo alla
      lista d'attesa), uscita già annullata, invio senza `segna`, valore non valido

## 2. Interfaccia

- [x] 2.1 `parlaDiAnnullamento` con test unitari
- [x] 2.2 Avviso, casella e pulsante "Segna come..." nella sezione Comunicazioni; pulsante e conferma di "Invia dal
      sito" che seguono la casella
- [x] 2.3 Server finto dell'anteprima con `segna`
- [x] 2.4 Test e2e della finestra Iscritti
- [x] 2.5 Revisione di design con Impeccable sulla sezione Comunicazioni (390 e 1440 px, chiaro e scuro)

## 3. Chiusura

- [x] 3.1 `npm run check`, docs/email.md
