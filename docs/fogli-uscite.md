# Un foglio Google degli iscritti per ogni uscita

Guida per chi gestisce Google Workspace e Cloudflare (change `fogli-iscritti-uscite`). Si fa **una volta sola**, in
circa 10 minuti. Finché non è fatta il sito funziona come prima e non crea nessun foglio.

## Cosa fa il sito

- Per ogni uscita pubblicata, da 7 giorni fa in poi, il sito crea nel Drive condiviso un foglio Google che somiglia ai
  vecchi fogli delle risposte dei moduli Google: nome "Iscrizioni AAAA.MM.GG - Titolo (Risposte)", scheda "Risposte",
  intestazione viola con testo bianco, righe a colori alterni, filtri sulle colonne. Se l'uscita viene annullata o
  rimandata il nome lo dice.
- Lo aggiorna **subito** quando cambia un dato che finisce nel foglio: un'iscrizione, una modifica o una
  disiscrizione, il nome o il telefono di un socio iscritto, titolo, data o stato dell'uscita. A segnarlo sono dei
  trigger del database, che mettono l'uscita nella tabella `fogli_da_allineare`; dopo ogni richiesta che scrive il
  sito prende al massimo 6 uscite da lì e aggiorna solo quei fogli (change `fogli-da-allineare`). Presenze, note del
  direttivo e passaggi in auto non toccano il foglio e non lo fanno ripartire.
- Ogni ora, ai minuti 20, prima svuota la stessa coda, poi ricontrolla a turno al massimo 3 uscite anche senza
  cambiamenti: prima quelle mai create, poi quelle aggiornate da più tempo. Così ritrova un foglio cestinato o una
  tessera scaduta nel frattempo (change `giro-orario-leggero`).
- Colonne da A a J, come le domande del vecchio modulo: Informazioni cronologiche, Indirizzo email, tesserato/a con
  tessera attiva (SI per i soci con tessera non scaduta), Nome e Cognome, Città da dove parti (la zona di partenza del
  Profilo; vuota per gli ospiti), automunito/a, mezzo a disposizione (SI se offre almeno un posto), ritrovo con un altro
  partecipante ("Vado direttamente alla partenza" se l'ha scelto), Numero di telefono, conferma ("Confermo").
- Colonne da K a O, aggiunte dal sito: Posti offerti, Lista d'attesa, Note, Stato (sito), Chiave (sito).
- **Dalla colonna P in poi il foglio è vostro**: il sito non legge e non scrive mai lì. Potete aggiungere colonne
  (pagato, presente, auto...), ordinare e filtrare: il sito ritrova ogni riga dalla colonna "Chiave (sito)".
- Chi si disiscrive **resta nel foglio con la riga barrata** e lo stato "Disiscritto (visto il ...)"; chi segnate
  come disdetto diventa barrato con stato "Disdetto".
- Nel foglio non vanno mai contatto di emergenza, note del direttivo, conferme, passaggi in auto, numeri di tessera.
- Oltre 7 giorni dopo l'uscita il giro orario non tocca più il foglio; si aggiorna solo se cambiate gli iscritti dal
  pannello e il foglio esiste già (per un'uscita vecchia senza foglio c'è "Crea foglio iscritti").
- I fogli creati con il primo formato ("Iscritti - AAAA-MM-GG Titolo", 12 colonne) vengono rinominati con
  "(vecchio formato)" e non sono più aggiornati: al loro posto il sito crea il foglio nuovo con tutti gli iscritti.
- Nel pannello, nella finestra degli iscritti di un'uscita, c'è il pulsante **Apri foglio iscritti**. Se il foglio non
  esiste ancora (uscita più vecchia di 7 giorni, o prima creazione non riuscita) c'è invece **Crea foglio iscritti**:
  il sito lo crea subito e lo compila con tutti gli iscritti in ordine di arrivo, disiscritti compresi e barrati. Per
  le bozze il pulsante non c'è. Se l'ultimo aggiornamento non è riuscito compare il motivo con **Riprova**.

L'account di servizio Google è quello già usato per il foglio soci (`GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY`). Non serve
la delega a livello di dominio: basta che sia membro del Drive condiviso, così vede solo quel Drive.

## 1. Creare il Drive condiviso

1. Con un account @trequintitrekking.it apri <https://drive.google.com/> → **Drive condivisi** → **Nuovo**,
   nome per esempio `Iscrizioni escursioni`.
2. **Gestisci membri**: aggiungi
   - l'email dell'account di servizio (finisce con `.iam.gserviceaccount.com`) con ruolo **Gestore contenuti**;
   - `trequintitrekking@gmail.com` con ruolo **Gestore**, e chi del direttivo deve vedere i fogli.
3. Se Google non lascia aggiungere l'indirizzo Gmail: nella console di amministrazione
   (<https://admin.google.com/>) → **App → Google Workspace → Drive e Documenti → Impostazioni di condivisione →
   Drive condivisi**, attiva la possibilità di aggiungere membri esterni all'organizzazione.

I Drive condivisi ci sono in tutte le edizioni a pagamento di Workspace. I file appartengono al Drive condiviso,
non a una persona: restano anche se qualcuno lascia il direttivo.

## 2. Impostare il segreto su Cloudflare

Apri il Drive condiviso (o una cartella al suo interno): l'id è la parte dell'indirizzo dopo `/folders/`.

```bash
npx wrangler secret put FOGLI_USCITE_CARTELLA
```

Incolla l'id e premi Invio. **Anteprime delle PR**: non collegarle al Drive vero; per provare si usa un altro Drive
condiviso con dati finti e `--env anteprima`.

## 3. Provare

1. Pubblica un'uscita di prova: entro qualche secondo (o al massimo un'ora) compare il suo foglio nel Drive condiviso.
2. Iscriviti, cambia i posti in auto, poi disiscriviti: la riga compare, si aggiorna e diventa barrata.
3. Cancella l'uscita di prova e il suo foglio.

## Cose da sapere

- **Non cancellate righe** del sito: al giro successivo il sito le riscriverebbe in fondo. Se una riga non serve,
  usate una vostra colonna (per esempio "Da ignorare").
- Se cestinate un foglio di un'uscita ancora nella finestra, il sito ne crea uno nuovo.
- **"Permesso negato"**: il messaggio nel pannello dice tra parentesi quadre il motivo dato da Google e, in fondo,
  l'email dell'account di servizio che il sito usa. Controllate che proprio quell'email sia tra i membri del Drive
  condiviso con ruolo Gestore contenuti, e che nel progetto Google Cloud dell'account di servizio sia attiva la
  **Google Drive API** (oltre alla Google Sheets API). Poi premete Riprova.
- **Ospiti**: il sito cancella i loro dati 12 mesi dopo l'uscita, ma nei fogli restano finché non li cancellate voi,
  come succedeva con i moduli Google. Ricordatevi di togliere i fogli vecchi quando non servono più.
- Per spegnere tutto basta cancellare il segreto `FOGLI_USCITE_CARTELLA`: i fogli già creati restano.
