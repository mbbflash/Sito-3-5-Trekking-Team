## Context

- Le proposte stanno nella tabella `proposte` (`POST /api/proposte`), il direttivo le legge e le archivia
  (`DELETE`) dalla scheda Richieste.
- Le email agli iscritti passano dalle code `avvisi_email` (per iscrizione) ed `email_conferme` (destinatario e dati
  JSON, svuotati dopo l'invio), spedite subito a 15 per volta e poi dal giro orario, con il limite di 400 email in 24
  ore. Il promemoria della sera prima si accoda in `accodaPromemoria()` dalle 17.
- `GET /api/mie` dà tutte le iscrizioni del socio; "I miei eventi" le mostra in una tabella; il gioco
  (`src/shared/gioco.ts`) si calcola nel browser.
- L'ospite si iscrive con `POST /api/eventi/:id/ospite`; la domanda di adesione arriva da `POST /api/richiesta`. Le
  iscrizioni degli ospiti si cancellano dopo 12 mesi; le domande approvate restano (svuotate dei dati anagrafici).
- Interruttori in `src/shared/funzioni.ts`, conferme con `useConferma`, registro con `voceRegistro()`.

## Goals / Non-Goals

**Goals:** quattro funzioni piccole, ognuna con interruttore, senza dati personali in più di quanto serve e senza
nuovi cron. **Non-Goals:** commenti o discussioni sulle idee, classifiche, newsletter libere del direttivo, link di
disiscrizione senza login, premi.

## Decisions

1. **Idee = proposte con uno stato.** `proposte.stato` in `'nuova' | 'pubblicata' | 'chiusa' | 'realizzata'` (le
   righe esistenti restano `nuova`), `proposte.deciso` con la data dell'ultimo cambio. I soci vedono solo le
   `pubblicata` (votabili) e le `realizzata` degli ultimi 12 mesi ("Diventate eventi"). Alternativa scartata: una
   tabella separata delle idee, che duplicherebbe testo e autore.
2. **Voti** in `voti_idee(proposta_id, utente_id, creato, PK(proposta_id, utente_id))`, CASCADE su entrambe. Si vota
   solo una `pubblicata`, non la propria; si toglie con lo stesso comando. Agli altri soci arrivano solo il totale e se
   hanno votato loro; nessuno vede chi ha votato, nemmeno il direttivo.
3. **Il nome di chi propone non esce mai** da `/api/idee`: la rotta seleziona solo titolo, periodo, descrizione, data,
   voti e un flag `mia`. Il modulo Proponi avvisa che il direttivo può mostrare la proposta agli altri soci senza nome.
4. **Preferenze email** in `utenti.email_promemoria` (1 di partenza) e `utenti.email_novita` (0 di partenza): opt-in
   per l'email nuova, nessuna email non chiesta. `accodaPromemoria()` salta i soci con `email_promemoria = 0`; gli
   ospiti continuano a riceverlo. Le altre email restano di servizio e non si possono spegnere.
5. **Riepilogo "Nuovi eventi"** nel giro orario: il lunedì dalle 9 (ora italiana, dopo il riepilogo del direttivo
   delle 8), una volta a settimana (`impostazioni` `novita:ultimo` = data del lunedì). Sceglie gli eventi pubblicati
   futuri, non annullati né rimandati, con `eventi.annunciato` vuoto; se non ce ne sono non parte nulla. Accoda una
   riga in `email_conferme` (tipo `novita`) per ogni socio attivo con `email_novita = 1`, poi segna `annunciato` sugli
   eventi. Le email partono con la coda esistente (15 per invio, poi il giro orario, limite di 400 in 24 ore).
   Il primo lunedì elenca tutti gli eventi in programma: va bene, è il primo riepilogo. Il link in fondo porta a
   Profilo > Le email che ricevi. Alternativa scartata: link firmato per disiscriversi senza login, più codice e una
   pagina in più per soci che hanno già la sessione di 30 giorni; si può aggiungere dopo.
6. **Diario** in `diario(utente_id, evento_id, testo, aggiornato, PK(utente_id, evento_id))`, CASCADE. Si scrive con
   `PUT /api/mie/:id/diario` solo se il socio era iscritto (non in lista d'attesa, non disdetto) e l'uscita è di oggi o
   passata; testo vuoto = cancella. Il testo arriva con `GET /api/mie` (colonna `diario`) per restare nella copia
   offline dell'area come le altre iscrizioni. Nessuna rotta del direttivo lo legge; entra in "Scarica i miei dati".
7. **Porta un amico.** `utenti.codice_amico`: 8 caratteri casuali senza lettere ambigue, indice unico, creato alla
   prima apertura della card. Link `https://<sito>/eventi?amico=CODICE`. Il browser salva il codice in
   `localStorage` per 90 giorni e lo manda nel campo `amico` del modulo ospite e del modulo di adesione. Il server
   risolve il codice di un socio attivo in `iscrizioni.amico_di` o `richieste.amico_di` (SET NULL se il socio viene
   cancellato); un codice sconosciuto si ignora senza errore. Quando arriva una domanda di adesione senza codice ma
   con l'email di un ospite portato da un socio, `richieste.amico_di` si copia da quell'iscrizione: così il legame
   resta anche dopo che le iscrizioni degli ospiti si cancellano a 12 mesi. Una domanda con la stessa email del socio
   che invita non conta.
   `GET /api/mie/amici` restituisce link, numero di amici venuti (ospiti distinti per email, iscritti e non disdetti)
   e le date in cui gli amici sono diventati soci (domande approvate), mai nomi o email.
8. **Badge.** `calcolaGioco()` riceve `amiciSoci` e `ideeRealizzate` (date, facoltativi). Se presenti aggiunge le
   famiglie "Cicerone" (soglie 1 e 3) e "Idea in cammino" (soglie 1 e 3) nella famiglia "Fedeltà e gruppo"; se la
   funzione è spenta il campo non arriva e il badge non compare. Nessun punto in più.
9. **Interruttori** in `src/shared/funzioni.ts`: `idee_soci`, `email_novita`, `diario`, `porta_amico`, tutti accesi
   di partenza. Spento: la sezione non si vede e le rotte che scrivono rispondono 403; i dati restano salvati.
10. **Direttivo.** La card Proposte mostra stato e voti, ordina le pubblicate per voti, e ha i comandi "Mostra ai
    soci", "Togli dai soci", "Diventata un evento" e "Metti da parte" (stato chiusa). Ogni cambio di stato va nel registro (titolo della
    proposta, mai l'autore). Archiviare resta con la conferma esistente e cancella anche i voti.

## Migrazione (database esistente)

Un file nuovo `migrations/NNNN_area_soci_nuove_funzioni.sql` col primo numero libero al merge:

```sql
ALTER TABLE utenti ADD COLUMN email_promemoria INTEGER NOT NULL DEFAULT 1;
ALTER TABLE utenti ADD COLUMN email_novita INTEGER NOT NULL DEFAULT 0;
ALTER TABLE utenti ADD COLUMN codice_amico TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_utenti_codice_amico ON utenti(codice_amico);
ALTER TABLE proposte ADD COLUMN stato TEXT NOT NULL DEFAULT 'nuova';
ALTER TABLE proposte ADD COLUMN deciso TEXT;
ALTER TABLE iscrizioni ADD COLUMN amico_di INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
ALTER TABLE richieste ADD COLUMN amico_di INTEGER REFERENCES utenti(id) ON DELETE SET NULL;
ALTER TABLE eventi ADD COLUMN annunciato TEXT;
CREATE TABLE IF NOT EXISTS voti_idee (...);
CREATE TABLE IF NOT EXISTS diario (...);
```

## Piano gratuito Cloudflare

Poche righe in D1 (un voto, una nota, un codice per socio), una lettura in più nel giro orario del lunedì, nessun cron
nuovo. Le email del riepilogo stanno nel limite di 400 in 24 ore già condiviso e partono a scaglioni.

## Risks / Trade-offs

- Un socio può scrivere il proprio nome nel testo della proposta → il direttivo decide cosa mostrare e può togliere.
- Il riepilogo usa la coda condivisa: con molti iscritti al riepilogo e molte altre email lo stesso giorno, qualche
  riepilogo arriva un'ora dopo. Accettabile.
- Il codice amico in `localStorage` si perde se l'amico apre il link su un altro telefono: il legame si recupera
  comunque se la domanda di adesione ha l'email usata da ospite.
