# Foglio soci collegato al sito

Change `sincronizzazione-soci`. Il foglio Google dei soci resta lo strumento del direttivo e **comanda** sui dati del
socio; il sito lo legge ogni ora con lo stesso account di servizio del modulo d'iscrizione
([foglio-iscrizioni.md](foglio-iscrizioni.md)). Nessun dato passa da chat, log o git.

## Chi comanda su cosa

| Dato | Comanda | Cosa succede |
|---|---|---|
| nome, cognome, email, tessera, quota | foglio | si cambiano nel foglio, il sito li riprende entro un'ora |
| telefono | foglio | il socio può chiederne il cambio dal Profilo; vale solo dopo l'approvazione del direttivo |
| presenza nel foglio | foglio | chi viene tolto non può più entrare (resta lo storico); rimesso nel foglio torna attivo |
| password, ruolo Direttivo, email secondarie, iscrizioni | sito | mai nel foglio |
| avatar, preferenze per le auto, zona di partenza, contatto di emergenza, scelta sui compagni di viaggio | socio, dal Profilo | solo sul sito, mai nel foglio né nelle schede `Sito_*`; valgono subito (change `area-socio-arricchita`) |
| casella Socio | foglio | chi ha almeno una email nel foglio viene spuntato Socio |

- Nuovo socio approvato sul sito (richiesta di adesione o aggiunta dal pannello): finisce in fondo al foglio alla
  sincronizzazione successiva. L'approvazione dell'adesione vale anche per la riga nel foglio.
- Il direttivo non viene mai disattivato dalla sincronizzazione.
- Una persona si riconosce da qualunque sua email (principale o secondaria, change `persone-email-ruoli`): una riga del
  foglio con l'email secondaria aggiorna la sua riga sul sito e non crea un account nuovo. Se due righe del foglio
  portano alla stessa persona vale quella con la quota più recente.
- Se il foglio risulta vuoto o mancano le colonne obbligatorie, la sincronizzazione si ferma senza toccare nulla.
- Soci creati dal foglio: l'account non ha password. Per il primo accesso il direttivo preme **Nuova password** nella
  scheda Soci e consegna la password temporanea, che il socio cambia al primo accesso.

## Volontari

Se nel Worker c'è anche il secret `FOGLIO_VOLONTARI_SCHEDA` (per esempio `Libro Volontari`, nello stesso file), a ogni
sincronizzazione il sito legge anche quella scheda: le persone con una email lì hanno la casella **Volontario** spuntata
(e bloccata, con la nota "dal foglio") nella scheda Soci del pannello; chi viene tolto dalla scheda perde il segno.
Il direttivo può spuntare Volontario anche dal sito per chi non è nella scheda: quel segno resta finché non lo toglie. Il sito non scrive mai nella scheda dei volontari e non
crea account da lì: un'email che non è tra i soci viene segnalata nel riepilogo.

## Scheda Sito: avviso della beta

Una scheda chiamata `Sito` nello stesso file (change `beta-avviso-costruzione`) accende o spegne la pagina "Vetta in
costruzione" con il pulsante OK davanti al sito in prova:

| A | B |
|---|---|
| Avviso | ON oppure OFF |

Va bene anche il vecchio titolo `Protezione`. La riga `Parola segreta` non si legge più e si può cancellare. Il sito
legge la scheda a ogni sincronizzazione (o con **Sincronizza ora**); se manca o non si legge resta l'ultimo valore.
Dettagli in [LEGGIMI.md](../LEGGIMI.md).

## Colonne riconosciute

Dal titolo, senza badare a maiuscole e accenti; vale il titolo identico e anche quello che inizia con la parola
seguita da altro (per esempio "E-MAIL CONTATTO"). **Nome**, **Cognome**, **Email** (anche E-mail, Mail, Indirizzo
email) obbligatorie; **Telefono** (o Cellulare, Numero di telefono), **Tessera** (o Tipo tessera: "Sostenitore" se
contiene quella parola, altrimenti partecipante), **Quota** (o Anno, Ultimo anno pagato, Data tesseramento: si legge
l'anno della data, anche gg/mm/aa o data del foglio, oppure l'anno a quattro cifre; se non si legge la scheda Foglio soci e
l'elenco soci lo segnalano con il numero di tessera), **Data scadenza** (o Scadenza, Scadenza tessera: gg/mm/aaaa o data del foglio) e
**Tessera n°** (o Numero tessera) facoltative. Scadenza e numero servono al direttivo per stato delle tessere e solleciti
(change strumenti-direttivo): se il foglio non ha queste due colonne, o un socio attivo non ha la data di scadenza, la
scheda Foglio soci lo segnala e intanto vale il 31 dicembre dell'anno di quota. Bollino della quota nell'area soci, conteggio "in regola" e inviti di primo accesso seguono
la data di scadenza (change quota-in-regola), non l'anno solare. Le altre colonne non vengono mai lette nel database. Nomi scritti tutti in
maiuscolo diventano "Del Prete"; le righe con le sole formule (anni, giorni alla scadenza) si ignorano.

Righe con la stessa email: se nome e cognome coincidono è un rinnovo con un nuovo numero di tessera e vale la riga con
la quota più recente (anche per il telefono approvato); se sono persone diverse (per esempio familiari con una mail in
comune) vale la prima e le altre compaiono tra le righe non lette, perché l'account del sito è uno per email. In quel
caso serve un'email personale nel modulo di iscrizione.

## Libro Soci con formule

Nel Libro Soci dell'associazione le colonne da Tipo tessera a Codice fiscale sono formule (VLOOKUP sulle risposte del
modulo di iscrizione, con il numero di tessera della colonna A come chiave). Il sito legge i valori calcolati e **non
scrive mai sopra una formula**:

- il telefono approvato viene scritto nelle risposte del modulo (colonna "Numero di Telefono", riga con lo stesso
  numero di tessera), che il Libro Soci rilegge da solo; serve il foglio delle iscrizioni collegato
  (`FOGLIO_ISCRIZIONI_ID`, `FOGLIO_ISCRIZIONI_GID`);
- un socio nuovo non viene aggiunto in fondo: la richiesta è già nelle risposte del modulo, il direttivo assegna il
  numero di tessera e aggiunge la riga nel Libro Soci come sempre. Fino ad allora la modifica resta tra quelle da
  approvare con la nota "da completare nel foglio" e si chiude da sola quando il socio compare.

Se il foglio non ha formule, il sito scrive direttamente nel foglio soci come descritto sopra.

## Collegare il foglio (dalla dashboard)

1. Nel foglio soci: **Condividi** → email dell'account di servizio (`client_email` del file JSON) → **Editor** → togli
   "Invia notifica".
2. Cloudflare > Workers & Pages > `tre-quinti-trekking` > Settings > Variables and Secrets > *Add*, tipo **Secret**:
   - `FOGLIO_SOCI_ID`: nell'indirizzo del foglio, la parte tra `/d/` e `/edit`;
   - `FOGLIO_SOCI_SCHEDA`: il nome della scheda dei soci, scritto esattamente come in basso nel foglio;
   - `FOGLIO_VOLONTARI_SCHEDA` (facoltativo): il nome della scheda dei volontari.
   `GOOGLE_SA_EMAIL` e `GOOGLE_SA_KEY` sono gli stessi del modulo d'iscrizione.
3. Area soci > Direttivo > **Foglio soci** > *Sincronizza ora*, e controlla il riepilogo (righe lette, nuovi,
   aggiornati, disattivati, righe non lette con il numero di riga).

Per scollegare: cancella `FOGLIO_SOCI_ID`. Il Profilo torna a salvare il telefono subito.

## Storico delle presenze

Nella stessa scheda, il riquadro **Importa lo storico delle presenze** (change `storico-presenze`) carica una volta
sola le presenze passate da un foglio Google con una riga per presenza e le colonne **Socio** (nome e cognome),
**Data**, **NomeEscursione** e, se ci sono, **Km** e **Dislivello** (per esempio una scheda per anno). Il foglio va
condiviso con l'account di servizio del sito; il link si incolla nel riquadro, non serve nessun secret.

- **Anteprima**: non salva nulla. Mostra le escursioni, l'evento del sito abbinato (stessa data e almeno una parola
  del titolo in comune) o "nuovo in archivio", e quanti partecipanti sono abbinati a un socio.
- Le uscite di più giorni con lo stesso titolo ("(Day 1)", "(Day 2)") diventano un evento solo, con la data del primo
  giorno e km e dislivello sommati.
- I nomi senza un socio con lo stesso nome e cognome, o con più soci possibili, si scelgono a mano (anche tra tutti i
  soci, per soprannomi o nomi scritti diversi) oppure si saltano: chi è saltato non viene salvato.
- **Importa** salva le presenze come iscrizioni confermate agli eventi passati: contano subito in "I miei eventi",
  traguardi, curriculum e statistiche. Rifarlo non crea doppioni. Nel registro resta una voce con i soli numeri.
