## Context

Il modulo Google attuale (link ufficiale `…1FAIpQLSeu8DKL65OZ2s2w3pZdnskjaYB4ff3RRgSukAqXLDSYdbOAaA/viewform`) ha 3 sezioni: tipo di tessera (testo informativo su partecipante 15 € con assicurazione AICS e sostenitore 10 €, convertibile con 5,50 €; nota sull'assicurazione non garantita per uscite entro 4 giorni), pagamento (bonifico obbligatorio intestato a Tre Quinti Trekking APS, causale "Partecipante - Nome Cognome" / "Sostenitore - Nome Cognome", ricevuta via email, un bonifico può coprire più tessere ma ogni persona compila il modulo) e dichiarazioni/privacy. Le risposte finiscono in un foglio Google collegato.

Il sito oggi salva le richieste nella tabella `richieste` (D1) e il direttivo le approva creando l'account.

## Goals / Non-Goals

**Goals:** stesso contenuto del modulo Google; foglio Google aggiornato come oggi; nessun dato perso se Google non risponde; nessun segreto nel codice.

**Non-Goals:** modificare il foglio o il modulo Google esistenti; generare il libro soci; inviare email dal server (resta il requisito "Nessun invio email dal server"); pagamenti online.

## Decisions

### Domande e campi
Si riproducono le 17 domande nell'ordine del modulo Google. Nuove colonne in `richieste`:
`maggiorenne INTEGER`, `luogo_nascita TEXT`, `data_nascita TEXT` (AAAA-MM-GG), `indirizzo TEXT`, `cap TEXT`, `comune TEXT`, `provincia TEXT`, `codice_fiscale TEXT`, `accetta_condizioni INTEGER`, `foto_riprese INTEGER` (0/1), `pubblicazione INTEGER` (0/1), `bonifico_confermato INTEGER`, `ricevuta TEXT` (chiave R2, facoltativa), `foglio_stato TEXT` (`ok` | `errore` | `in_attesa`), `foglio_errore TEXT`, `deciso TEXT` (data di approvazione o rifiuto, per la conservazione).

ALTER per la produzione:
```sql
ALTER TABLE richieste ADD COLUMN maggiorenne INTEGER NOT NULL DEFAULT 0;
ALTER TABLE richieste ADD COLUMN luogo_nascita TEXT;
ALTER TABLE richieste ADD COLUMN data_nascita TEXT;
ALTER TABLE richieste ADD COLUMN indirizzo TEXT;
ALTER TABLE richieste ADD COLUMN cap TEXT;
ALTER TABLE richieste ADD COLUMN comune TEXT;
ALTER TABLE richieste ADD COLUMN provincia TEXT;
ALTER TABLE richieste ADD COLUMN codice_fiscale TEXT;
ALTER TABLE richieste ADD COLUMN accetta_condizioni INTEGER NOT NULL DEFAULT 0;
ALTER TABLE richieste ADD COLUMN foto_riprese INTEGER;
ALTER TABLE richieste ADD COLUMN pubblicazione INTEGER;
ALTER TABLE richieste ADD COLUMN bonifico_confermato INTEGER NOT NULL DEFAULT 0;
ALTER TABLE richieste ADD COLUMN ricevuta TEXT;
ALTER TABLE richieste ADD COLUMN foglio_stato TEXT NOT NULL DEFAULT 'in_attesa';
ALTER TABLE richieste ADD COLUMN foglio_errore TEXT;
ALTER TABLE richieste ADD COLUMN deciso TEXT;
```
Gli stessi ALTER vanno eseguiti sul database di anteprima `tre-quinti-db-anteprima`. Il Worker storico imposta `deciso` quando approva o rifiuta.
Il campo `note` resta ma non è più nel modulo (le richieste vecchie lo conservano).

### Scrittura nel foglio
- Account di servizio Google con API Sheets; il Worker firma un JWT RS256 con WebCrypto (nessuna dipendenza nuova) e chiama `spreadsheets.values.append` con `valueInputOption=USER_ENTERED` e `insertDataOption=INSERT_ROWS`.
- **Struttura reale del foglio** (scheda `gid=789057098` del foglio "3 - Modulo Iscrizione Tre Quinti Trekking APS (Risposte)", 23 colonne):
  - **A–E sono colonne del direttivo**, compilate a mano e **non scritte dal sito**: `er` (numero), `Metodo di Pagamento` (Bonifico/Contanti), `Pagamento ricevuto` (casella), `Tessera Consegnata` (casella), `Bonifici AICS`.
  - **F–W sono le risposte del modulo**, nell'ordine:
    F `Informazioni cronologiche` (formato `gg/mm/aaaa h.mm.ss`, ora italiana),
    G `Indirizzo email`,
    H `Quale tipo di tessera vuoi richiedere?` (`Tessera Partecipante (per escursioni)` / `Tessera Sostenitore (per sostenerci)`),
    I `Nome`, J `Cognome`, K `Città di Nascita`, L `Data di Nascita` (`gg/mm/aaaa`),
    M `Indirizzo di residenza (via, n°civico)`, N `CAP`, O `Comune di residenza`, P `Provincia di residenza (Sigla)`,
    Q `Codice Fiscale` (maiuscolo), R `Numero di Telefono`,
    S dichiarazioni (`Ho letto e accetto le condizioni.`),
    T foto e riprese (`Autorizzo` / `Non autorizzo`),
    U pubblicazione (`Autorizzo` / `Non autorizzo`),
    V conferma bonifico (`Confermo`),
    W maggiore età (`Dichiaro di essere maggiorenne o di aver seguito la procedura prevista per i minorenni`; è l'ultima colonna perché la domanda è stata aggiunta dopo, anche se nel modulo è la terza).
  - Il sito scrive **solo le colonne F–W** di una riga nuova, con gli stessi testi e formati, così filtri, caselle e formule del direttivo restano intatti. La scheda si individua dal suo `gid` (variabile `FOGLIO_ISCRIZIONI_GID`), quindi rinominarla non rompe nulla.
  - L'intestazione viene confrontata con quella attesa prima di scrivere: se qualcuno sposta o rinomina una colonna, la copia si ferma con l'errore "intestazione del foglio cambiata" invece di scrivere dati nella colonna sbagliata.
- La copia avviene subito dopo il salvataggio nel database; se fallisce la risposta al visitatore è comunque "ricevuta" e la richiesta resta `foglio_stato = 'errore'`.
- Nel pannello Richieste un'etichetta "nel foglio ✓" / "da copiare" e il pulsante "Copia nel foglio" (`POST /api/admin/richieste/:id/foglio`).
- La scrittura va a una scheda e a un intervallo configurabili (`FOGLIO_ISCRIZIONI_ID`, `FOGLIO_ISCRIZIONI_GID`).

### Ricevuta del bonifico
File facoltativo (PDF, JPG, PNG, max 5 MB) salvato in R2 sotto `ricevute/` con nome casuale; mai pubblico: lo serve solo una rotta riservata al direttivo. Nel foglio va un testo "Ricevuta caricata sul sito" (nessun link pubblico).

### Dati personali
- Codice fiscale, luogo e data di nascita e residenza servono al libro soci (RUNTS) e sono già raccolti oggi dal modulo Google; il sito li conserva solo nella tabella `richieste`, non in `utenti`.
- Visibili solo al direttivo; non compaiono in esportazioni CSV né nell'area soci.
- **Conservazione**: 12 mesi dopo l'approvazione o il rifiuto i campi anagrafici e la ricevuta vengono cancellati dal sito (il dato resta nel foglio, che è il registro del direttivo). Da confermare con il direttivo.
- Il testo privacy del modulo Google cita l'art. 13 del D.lgs. 196/2003; per il sito si propone un testo aggiornato che citi il Regolamento UE 2016/679 (GDPR), da far verificare al direttivo. Non è consulenza legale.

### Pagamento
Schermata finale con intestatario Tre Quinti Trekking APS, IBAN `IT28D0503470110000000001860`, causale già compilata (`Partecipante - Nome Cognome` / `Sostenitore - Nome Cognome`, con il nome di chi paga) e, se la ricevuta non è stata caricata, l'invito a mandarla a trequintitrekking@gmail.com con oggetto `Ricevuta pagamento - Nome Cognome`. IBAN ed email sono costanti di configurazione, non sparse nel codice.

### Interfaccia
Un'unica pagina divisa in 3 passaggi visibili (Tessera → Dati personali → Dichiarazioni e pagamento) con indicatore di avanzamento, controlli in tempo reale e riepilogo finale prima dell'invio; dopo l'invio, schermata con IBAN, causale già compilata con il nome e pulsante "Copia".

## Risks / Trade-offs

- [Le colonne del foglio cambiano] → l'ordine è in un'unica tabella di corrispondenza nel codice; un test verifica che il numero di valori corrisponda.
- [Doppioni durante il periodo di prova, se qualcuno usa sia il modulo Google sia il sito] → il pannello segnala email già presenti tra le richieste.
- [Chiave dell'account di servizio rubata] → ha accesso solo al foglio condiviso con lui; si revoca da Google Cloud.
- [Google non risponde] → copia ritentabile, nessuna perdita.

## Open Questions

- Durata di conservazione dei dati anagrafici nel sito (proposta: 12 mesi).
- Testo privacy aggiornato al GDPR.
