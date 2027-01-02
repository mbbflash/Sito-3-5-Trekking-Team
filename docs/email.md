# Email del sito (Gmail di Google Workspace)

Il sito manda due tipi di email: quella di **primo accesso all'area soci**, sempre su richiesta del direttivo
(change `email-primo-accesso`), e gli **avvisi agli iscritti delle uscite**, che partono da soli (sotto, change
`avvisi-email-iscritti`). Per il primo accesso Il socio riceve un link valido 7 giorni e usabile una volta sola, apre la pagina
`/primo-accesso` e sceglie "Continua con Google" oppure una password sua. Nell'email non c'è nessuna password.

Le email partono da **Gmail del Google Workspace** dell'associazione (change `email-con-gmail`), con mittente
`3/5 Trekking Team <noreply@trequintitrekking.it>`. In fondo a ogni email c'è la nota "Questa è un'email automatica,
non serve rispondere. Per qualsiasi domanda scrivi a trequintitrekking@gmail.com." (change `email-automatiche`);
se il socio risponde lo stesso, la risposta arriva comunque a `trequintitrekking@gmail.com` (Reply-To).

## Dove sono i pulsanti

Area soci > Direttivo > **Soci**:

- **Invia email** / **Reinvia email** sulla riga di un socio attivo "Mai entrato". Un reinvio annulla il link
  precedente.
- **Invia a tutti i soci in regola mai entrati**: soci attivi in regola (tessera non scaduta oggi: data di scadenza del Libro Soci, oppure 31 dicembre dell'anno di quota se manca), senza un accesso
  loro e senza un invito ancora valido. Prima di partire il pannello mostra quante email saranno e chiede conferma.
- Dopo l'approvazione di una richiesta di adesione (o l'aggiunta a mano di un socio) c'è anche
  **Invia email primo accesso** accanto alla password temporanea.
- **Invia email di prova**, in fondo al riquadro "Email di primo accesso": manda subito una email breve all'indirizzo
  scritto nel campo (di base quello di chi è entrato), senza coda e fuori dal limite giornaliero. Al massimo 10 prove
  ogni 15 minuti per persona (change `email-di-prova`).

Ogni riga mostra lo stato dell'ultimo invito (in coda, inviata il…, link usato, link scaduto, non partita).

## Avvisi agli iscritti delle uscite

Partono da soli, senza pulsanti (change `avvisi-email-iscritti`):

- **Subentro dalla lista d'attesa**: chi passa dalla coda agli iscritti riceve "si è liberato un posto". Se l'uscita
  chiede la conferma, l'email dice entro quando e porta alla pagina delle uscite dell'area soci.
- **Uscita annullata o rimandata** (Area soci > Direttivo > Uscite > iscritti, menu "Stato dell'uscita"): prima di
  cambiare lo stato il pannello chiede conferma, poi scrivono a iscritti non disdetti e lista d'attesa, soci e ospiti.
  Se l'uscita torna "In programma" l'email va solo a chi aveva ricevuto l'annullamento o il rinvio.
- **Cambio di data, ora o ritrovo** salvando la modifica di un'uscita: email con i dati aggiornati.

Solo uscite non ancora passate e non in bozza. Il testo si compone al momento dell'invio, quindi due modifiche
ravvicinate fanno una sola email e un annullamento ritirato subito non parte. Nella finestra degli iscritti la riga
"Avvisi email agli iscritti" dice quanti sono partiti, quanti sono in coda e quanti non sono riusciti. La coda
(tabella `avvisi_email`) tiene solo il riferimento all'iscrizione e si svuota dopo 30 giorni.

## Conferme e promemoria

Partono da sole anche queste (change `email-conferme-iscrizioni`), con la stessa grafica: intestazione bordeaux,
etichetta di stato, riquadro con i dati e pulsante.

- **Iscrizione a un'uscita**, socio od ospite: riepilogo (data, ora, ritrovo, ritrovo o partenza, auto e posti,
  note; quelle dell'ospite restano solo al direttivo). Chi è in lista d'attesa riceve la posizione. Chi ha il posto riceve in allegato il file `.ics` per il
  calendario, con lo stesso codice del calendario pubblico, così non si duplica. Anche l'email di subentro ha l'allegato.
- **Modifica** dell'iscrizione da parte del socio: le scelte aggiornate. Più modifiche ravvicinate fanno una sola email.
- **Cancellazione** dell'iscrizione: conferma, e se il posto è passato a chi era in coda lo dice.
- **Conferma del posto dell'ospite** (change `ospite-conferma-posto`): la prima email a un ospite ha solo i dati
  dell'uscita e il pulsante "Conferma il posto" (pagina `/conferma-posto`). Ha 48 ore da quando l'email parte, poi il giro
  orario libera il posto; non succede negli ultimi due giorni prima dell'uscita né con le email spente. Fino alla conferma
  non riceve altro. Il direttivo può confermarlo a mano dall'elenco degli iscritti.
- **Link per gli ospiti**: le email agli ospiti hanno il pulsante "Cancella iscrizione", che apre la pagina
  `/disdici` del sito. Aprire il link non cancella niente (i filtri antispam aprono da soli i link): serve il pulsante.
  Il link è firmato con `SESSION_SECRET`, vale solo per quella iscrizione e scade il giorno dopo l'uscita.
- **Promemoria la sera prima**: dal giro orario delle 17 (ora italiana) a chi è iscritto, non a chi è in coda, con ora,
  ritrovo e link alla pagina dell'uscita. Uno a testa; non parte se l'uscita è annullata o rimandata, né ai soci che
  l'hanno spento nel Profilo ("Le email che ricevi", change `area-soci-nuove-funzioni`).
- **Nuovi eventi, il lunedì**: dal giro orario del lunedì dopo le 9, una volta a settimana, ai soci attivi che l'hanno
  acceso nel Profilo (spento di partenza). Elenca gli eventi pubblicati in programma non ancora annunciati; senza
  eventi nuovi non parte nulla. In fondo c'è il link al Profilo per spegnerlo. Interruttore "Riepilogo Nuovi eventi".
- **Richiesta di adesione**: ricevuta con tessera, intestatario, IBAN, causale, se la ricevuta del bonifico è arrivata e
  cosa succede dopo. Una al giorno per indirizzo, anche se le domande sono più di una.

Tre interruttori nella card **Funzioni del sito** del direttivo, accesi all'inizio: "Email di conferma",
"Promemoria la sera prima" e "File per il calendario nelle email". Con uno spento non si accodano email nuove di quel
tipo e quelle già in coda si segnano saltate. Le azioni del direttivo sugli iscritti (togliere qualcuno o segnarlo disdetto) non mandano email.

Conferma, modifica e promemoria usano la coda `avvisi_email`. Cancellazione, adesione e riepilogo Nuovi eventi non hanno un'iscrizione a
cui appoggiarsi: vanno nella tabella `email_conferme`, che tiene indirizzo e testo solo finché l'email non parte e si
svuota dopo 30 giorni.

## Comunicazioni del direttivo inviate dal sito

Nella finestra degli iscritti di un'uscita, sezione "Comunicazioni ai partecipanti", il direttivo può scegliere tra
due strade (change `comunicazioni-dal-sito`):

- **Apri in posta**: si apre il programma di posta di chi lo usa, con gli indirizzi in CCN; parte dal suo indirizzo e
  può aggiungere allegati.
- **Invia dal sito**: un'email a ciascun iscritto con il posto (niente lista d'attesa né disdetti, una sola per
  indirizzo), da "3/5 Trekking Team", con l'oggetto e il testo scritti nella sezione e la solita nota che rispondendo
  si scrive alla casella dell'associazione. Prima di partire chiede conferma con la finestra forte (destinatari,
  oggetto, testo, tempi, spunta).

Se l'uscita è ancora in programma e oggetto o testo parlano di annullamento o rinvio (annullata, cancellata,
rimandata, rinviata...), la sezione lo fa notare (change `annullamento-che-annulla`): senza cambiare lo stato la sera
prima parte comunque il promemoria. Offre la casella "Con Invia dal sito segna anche l'uscita come Annullata" (o
Rimandata), già spuntata col modello **Annullamento** e vuota col testo libero, e il pulsante del menu dello stato per
chi scrive con posta, copia o Telegram. Con la casella spuntata il pulsante diventa **Annulla l'uscita e invia**: nella
stessa operazione cambia lo stato, con la voce nel registro, e chi riceve il testo non riceve anche l'email automatica,
che parte solo per la lista d'attesa. Con la casella vuota la conferma dell'invio lo ricorda ancora.

Le email usano la coda `avvisi_email` (tipo `comunicazione`) e quindi il limite giornaliero (sotto, Limiti): se il margine non
basta, la conferma dice quante partono adesso e quante dopo. Con la finestra aperta il sito ne manda 15 ogni 5
secondi; chiusa, finisce il giro orario. La stessa comunicazione per la stessa uscita non riparte entro 10 minuti.
Sotto la sezione restano le comunicazioni inviate con data, oggetto, autore e conteggi. Oggetto e testo stanno nella
tabella `comunicazioni` e si cancellano dopo 30 giorni insieme alle loro righe nella coda. Interruttore "Invio dal
sito delle comunicazioni ai partecipanti" nella card Funzioni del sito: spento, il pulsante sparisce.

## Avviso degli errori e riepilogo settimanale

Tre email tecniche per il direttivo, ognuna con il suo interruttore in Gestione > Impostazioni > Funzioni del sito
(change `errori-e-riepilogo` e `avvisi-chiavi-in-scadenza`):

- **Errori nuovi sul sito**: il sito annota gli errori delle pagine e del Worker nella tabella `errori_sito` (solo
  messaggio tecnico e percorso, con email e numeri lunghi sostituiti da segnaposto; 90 giorni). Al giro orario, se
  nell'ultima ora è comparso un errore mai visto nella settimana, parte un avviso con al massimo 10 errori; poi niente
  altri avvisi per 6 ore, contate a parte per il browser e per il server. Le segnalazioni del browser le può mandare
  chiunque: nell'email ci sono solo tipo, una spiegazione scelta da un elenco fisso, sezione del sito e quante
  volte; il testo si legge nella tabella. I messaggi di connessione assente non si registrano. Interruttore "Registro e avviso degli errori": spento, non si registra nulla.
- **Riepilogo settimanale del sito**: il lunedì alle 8 (ora italiana) errori della settimana, avvisi, conferme e inviti non
  partiti, richieste non copiate nel foglio, sincronizzazioni con errore, richieste di adesione in attesa, ultima
  copia del database, consumi sopra la metà del gratuito e change OpenSpec aperte. Mai nomi o contatti dei soci.
  Interruttore "Riepilogo settimanale per email".
- **Chiavi in scadenza del sito**: dalle 8 (ora italiana), quando a una chiave dell'elenco mancano 30 giorni o meno e di
  nuovo quando ne mancano 7 o meno. Una sola email con tutte le chiavi da avvisare, i giorni che mancano, il link ai
  [passi di rinnovo](contributi-e-segreti.md#chiavi-che-scadono) e quello alla pagina dove scrivere la data nuova. Se non
  arriva a nessuno, il giro dopo riprova. Interruttore "Avvisi per le chiavi in scadenza".

Chiavi, date e indirizzi si scrivono in **Gestione > Impostazioni > Avvisi tecnici** (al massimo 10 indirizzi, che ricevono
tutte e tre le email). Delle chiavi si scrive solo il nome, mai il valore. Finché l'elenco degli indirizzi è vuoto le email
vanno a quelli del secret facoltativo `EMAIL_RIEPILOGO` (separati da virgola, al massimo 5); senza, alla
casella di `EMAIL_RISPONDI_A`, cioè `trequintitrekking@gmail.com` se non è impostato. Rientrano nel limite
delle email in 24 ore.

## Promemoria delle presenze al direttivo

La mattina dopo un'uscita, dalle 9 (ora italiana), il giro orario manda a ogni membro attivo del direttivo una sola
email "Chi c'era?" con titolo, data, numero di iscritti e il pulsante "Segna le presenze", che apre il registro
presenze dell'uscita (`/area/direttivo/uscite?presenze=<id>`). Niente nomi di soci o ospiti nell'email. Parte una
volta per uscita, solo se nessuno ha ancora premuto "Presenze a posto", e non parte per uscite rimandate, annullate o
senza iscritti. Si spegne con l'interruttore "Promemoria presenze dopo l'uscita" nelle Funzioni del sito (change
`registro-presenze`).

## Come funziona

Il Worker usa un **account di servizio Google** con la **delega a livello di dominio**: firma una richiesta con la
chiave dell'account di servizio, Google gli dà un token valido un'ora per spedire a nome dell'utente
`noreply@trequintitrekking.it`, e il Worker chiama l'API Gmail (`users.messages.send`). Il permesso chiesto è solo
`gmail.send`: il sito può spedire, non può leggere né cancellare la posta di nessuno. Lo stesso account, con un permesso chiesto a
parte, scrive il [calendario del direttivo](calendario-direttivo.md).

## Limiti

Con il Workspace no profit Google permette **500 email in 24 ore per utente**, API Gmail compresa. I 2.000 della [pagina di
Google](https://knowledge.workspace.google.com/admin/gmail/gmail-sending-limits-in-google-workspace) arrivano solo dopo
100 dollari pagati dal dominio e fino a 75 giorni di attesa, e non si ottengono su richiesta (risposta dell'assistenza
automatica di Google, dicembre 2026). Il sito ne manda al massimo **400 in 24 ore**; il numero si cambia in **Gestione >
Impostazioni > Limite delle email**, da 200 a 450, senza pubblicare (change `limite-email-regolabile` e
`limite-email-massimo-450`). Se Gmail blocca gli invii (`http-429`), si abbassa lì.

Il limite conta ogni email partita (inviti, avvisi, conferme, promemoria delle presenze, avviso degli errori, riepilogo
settimanale, chiavi in scadenza ed email di prova, change `coda-email-ordinata`). Partono **30 per volta** (15 per avvisi e conferme che partono subito dopo
un'azione del direttivo o di un socio), con una breve pausa tra una e l'altra; le altre restano in coda e
partono da sole con il cron orario, nelle ore e nei giorni seguenti. Il cron delle email parte ogni ora in punto e resta
dentro le 50 chiamate esterne del piano gratuito; i fogli Google (soci, uscite, vecchia app, Wrapped) hanno un cron loro
venti minuti dopo, quindi non tolgono più posto alle email (change `giro-orario-leggero`). Nello stesso invio partono prima le conferme, poi gli
avvisi agli iscritti e per ultimo il riepilogo "Nuovi eventi" del lunedì. Un'email rifiutata si ritenta fino a 3
volte, poi compare come "non partita"; se invece è Gmail a non rispondere, o la configurazione è sbagliata, le email restano
in coda e partono da sole quando l'invio torna a funzionare (change `code-email-affidabili`). L'API Gmail è gratuita.

Di queste, al massimo **150** possono essere avviate da chi non ha un account (domande di adesione, iscrizioni e disdette
degli ospiti): le altre aspettano in coda e il posto per inviti e avvisi resta libero. Un socio riceve al massimo 20 conferme
al giorno (change `limiti-moduli-pubblici`).

## Configurazione (una volta)

Servono un amministratore del Google Workspace di `trequintitrekking.it` e l'accesso al progetto Google Cloud
dell'account di servizio dei fogli (lo stesso di [foglio-iscrizioni.md](foglio-iscrizioni.md)).

### 1. L'utente che spedisce (admin.google.com)

**Utenti > Aggiungi nuovo utente**: `noreply@trequintitrekking.it`, nome "3/5 Trekking Team". Password lunga e
verifica in due passaggi attiva: nessuno deve entrarci a mano, serve solo come casella da cui partono le email (e
dove arrivano gli eventuali "messaggio non recapitato").

Se preferisci non usare una licenza in più, `noreply@` può essere un **alias** di un utente esistente; in quel caso
vedi [Alias invece di un utente](#alias-invece-di-un-utente) in fondo.

### 2. API Gmail e account di servizio (console.cloud.google.com)

1. Apri il progetto dell'account di servizio dei fogli. **API e servizi > Libreria**, cerca **Gmail API** e premi
   **Abilita**.
2. **IAM e amministrazione > Account di servizio > Crea account di servizio**, per esempio `sito-email`. Nessun ruolo
   da assegnare. L'account dedicato è obbligatorio: la chiave dei fogli, che vede Drive e Libro Soci, resta senza il
   potere di spedire posta, e il sito non la usa per le email (change `firme-con-chiave-propria`).
3. Apri l'account appena creato: annota l'**ID univoco** (un numero lungo, nella scheda Dettagli). Poi **Chiavi >
   Aggiungi chiave > Crea nuova chiave > JSON**. Il file scaricato contiene `client_email` e `private_key`.
   Se la console dice che la creazione di chiavi è bloccata, è il criterio dell'organizzazione "Disable service
   account key creation": va disattivato per questo progetto (IAM > Criteri dell'organizzazione).

### 3. Delega a livello di dominio (admin.google.com)

**Sicurezza > Accesso e controllo dei dati > Controlli API > Gestisci delega a livello di dominio > Aggiungi nuovo**:

- **ID client**: l'ID univoco del passo 2.3;
- **Ambiti OAuth**: `https://www.googleapis.com/auth/gmail.send`. Per il calendario del direttivo se ne aggiunge un altro
  ([calendario-direttivo.md](calendario-direttivo.md#2-permesso-admingooglecom)).

**Autorizza**. Di solito vale dopo pochi minuti, a volte serve fino a qualche ora.

### 4. Recapito: SPF e DKIM del dominio

Le email partono dai server di Google, quindi il dominio deve autorizzarli (Cloudflare > DNS di
`trequintitrekking.it`):

- **SPF**: un record TXT sulla radice con `v=spf1 include:_spf.google.com ~all` (se c'è già un SPF, si aggiunge
  `include:_spf.google.com` a quello esistente, mai due record SPF);
- **DKIM**: admin.google.com > **App > Google Workspace > Gmail > Autentica email > Genera nuovo record**, copia il
  TXT `google._domainkey` in Cloudflare, poi torna nell'admin e premi **Avvia autenticazione**;
- **DMARC** (consigliato): TXT `_dmarc` con `v=DMARC1; p=none; rua=mailto:trequintitrekking@gmail.com`.

Se il Workspace è già usato per la posta del dominio, SPF e DKIM probabilmente ci sono già: basta controllare.

### 5. Secret del Worker (Cloudflare)

```bash
npx wrangler secret put GMAIL_UTENTE      # noreply@trequintitrekking.it
npx wrangler secret put GMAIL_SA_EMAIL    # client_email del file JSON
npx wrangler secret put GMAIL_SA_KEY      # private_key del file JSON (da -----BEGIN a END PRIVATE KEY-----) o il file intero
```

Per provarlo anche nelle anteprime delle PR si ripetono con `--env anteprima`. In alternativa si inseriscono dalla
dashboard di Cloudflare (Workers > il Worker del sito > Impostazioni > Variabili e segreti, tipo "Segreto").
Il file JSON della chiave, dopo, va cancellato: la chiave non va mai scritta nel codice, nei commit o in chat.

Facoltativi:

| Secret | Predefinito | A cosa serve |
|---|---|---|
| `EMAIL_MITTENTE` | `3/5 Trekking Team <GMAIL_UTENTE>` | mittente, deve essere l'utente o un suo alias "Invia messaggi come" |
| `EMAIL_RISPONDI_A` | `trequintitrekking@gmail.com` | casella che riceve le risposte dei soci |
| `EMAIL_RIEPILOGO` | la casella di `EMAIL_RISPONDI_A` | chi riceve gli avvisi tecnici finché non ci sono indirizzi in Gestione > Impostazioni > Avvisi tecnici, separati da virgola |

Se manca uno dei tre secret il pannello dice "Invio email non ancora configurato" e non parte nessuna email; il resto del
sito funziona come prima. L'account dei fogli (`GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY`) non viene mai usato per la posta.

### 6. Prova

Dopo la pubblicazione apri Direttivo > Soci, scrivi un indirizzo nel campo **Email di prova a** e premi **Invia email
di prova**. Se l'email non parte, il pannello mostra il passo che ha fallito (token di Google o invio Gmail), il
codice, il messaggio di Google (per esempio `unauthorized_client`) e un suggerimento. Gli inviti veri, se non
partono, mostrano solo il codice:

| Codice | Causa probabile |
|---|---|
| `token-401` o `token-403` | delega del passo 3 mancante o non ancora attiva, ID client sbagliato, `GMAIL_UTENTE` inesistente |
| `chiave` | il sito non riesce a leggere la chiave (tagliata, testo in più): ricrea il secret con `private_key` o con il file JSON intero |
| `token-400` | chiave dell'account di servizio incollata male |
| `http-403` | API Gmail non abilitata nel progetto (passo 2.1), oppure limite di invii superato: la coda aspetta e riparte da sola |
| `http-429` | troppe email per oggi dalla casella: la coda riparte da sola |

### Alias invece di un utente

Se `noreply@trequintitrekking.it` è un alias di un utente esistente, per esempio `segreteria@`:

1. nel Gmail di `segreteria@`, **Impostazioni > Account > Invia messaggi come > Aggiungi un altro indirizzo email**,
   `noreply@trequintitrekking.it` (senza "Considera come alias" se non vuoi le risposte in quella casella);
2. `GMAIL_UTENTE` = `segreteria@trequintitrekking.it` e `EMAIL_MITTENTE` =
   `3/5 Trekking Team <noreply@trequintitrekking.it>`.

Le email del sito contano nel limite giornaliero di quella casella, e nella sua cartella "Inviati" si vedranno tutti
gli inviti. Senza il passo 1 Gmail sostituisce il mittente con l'indirizzo principale.

## Database

La tabella `inviti` è nello schema iniziale (`migrations/0000_schema_iniziale.sql`), `avvisi_email` in
`0013_avvisi_email.sql` ed `email_conferme` in `0016_email_conferme.sql`. Il workflow **Pubblica in
produzione** le applica da solo al database di produzione e il workflow delle anteprime a quello di anteprima dopo il
merge su `main` (change `migrazioni-database`). Non serve nessun comando a mano.

## Sito in prova

Finché la beta mostra la pagina "Vetta in costruzione", chi apre il link per la prima volta preme **OK, entra** e si
apre subito la pagina di primo accesso.
