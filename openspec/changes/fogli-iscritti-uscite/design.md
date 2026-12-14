# Design

## Punto di partenza

- Il sito scrive già nei fogli Google con un account di servizio (`GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY`): foglio delle
  iscrizioni all'associazione (`src/worker/foglio.ts`), libro soci (`soci-foglio.ts`), copia dei dati di gestione nelle
  schede `Sito_*` (`copia-fogli.ts`). Scrive solo in file esistenti, condivisi con lui come Editor.
- Gli account di servizio creati di recente hanno zero spazio su Drive: un file creato da loro, anche in una cartella
  condivisa, è loro e fallisce con `storageQuotaExceeded`. La proprietà non si può passare a un account Gmail.
  Il direttivo invece vuole un file per uscita **di proprietà di trequintitrekking@gmail.com**.
- Alternative scartate: un solo file con una scheda per uscita (niente script, ma non un file per uscita); file creati
  da un account Workspace con delega di dominio (il proprietario sarebbe Workspace, non il Gmail).

## Architettura: lo script chiede, il sito risponde

```
Apps Script (account Gmail, ogni 5 min) --GET /api/fogli-uscite + token--> Worker (D1)
          |
          +--> crea / aggiorna "Iscritti - AAAA-MM-GG Titolo" nella cartella di Drive
```

- Il sito non chiama Google e non tiene stato della copia: lo script confronta ogni volta l'elenco del sito con il
  foglio. Questo serve anche alle disiscrizioni, perché `DELETE /api/eventi/:id/iscrivi` cancella la riga in D1: chi
  c'era nel foglio e non c'è più nell'elenco è disiscritto.
- Se il sito o Google non rispondono, lo script riprova al giro dopo; Apps Script manda all'account Gmail un'email
  quando una esecuzione fallisce.

## Rotta `GET /api/fogli-uscite`

- `Authorization: Bearer <FOGLI_USCITE_TOKEN>`. Confronto con `confrontoSicuro` (`src/worker/lib/password.ts`).
  Senza segreto impostato: 404. Token sbagliato o mancante: 401, senza dettagli. `Cache-Control: no-store`.
- Uscite: `bozza = 0`, `data >= oggi - 7 giorni` (fuso Europe/Rome), tutti i tipi (escursioni ed eventi).
- Risposta:

```json
{ "uscite": [ { "id": 12, "titolo": "...", "data": "2027-01-10", "stato": "",
    "iscritti": [ { "chiave": "sito:12:345", "iscritto": "10/01/2027 9.05.00", "partecipante": "Rossi Mario",
      "tipo": "Socio", "telefono": "...", "email": "...", "ritrovo": "Punto di ritrovo", "auto": "Sì", "posti": 3,
      "attesa": "No", "note": "...", "disdetto": "No" } ] } ] }
```

- Socio: `cognome nome`, telefono ed email da `utenti`. Ospite: `nome_ospite`, `telefono_ospite`, `email_ospite`.
- **Mai** nella risposta: contatto di emergenza, nota del direttivo, conferma, passaggio, numero di tessera, zona di
  partenza, avatar. La query sceglie le colonne una per una (niente `SELECT *`).
- Nessuna voce nel registro del direttivo a ogni chiamata (sarebbero 290 al giorno).

## Il foglio di ogni uscita

Colonne del sito, sempre A–L, con intestazione in grassetto e prima riga bloccata:

| | A | B | C | D | E | F | G | H | I | J | K | L |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| | Iscritto il | Partecipante | Socio/Ospite | Telefono | Email | Ritrovo | Auto | Posti offerti | Lista d'attesa | Note | Stato (sito) | Chiave (sito) |

- Dalla colonna M in poi il foglio è del direttivo: lo script non legge e non scrive mai lì.
- Le righe si ritrovano per **chiave** (colonna L), quindi il direttivo può riordinare o filtrare.
- Iscritto nuovo: riga aggiunta in coda (prima riga vuota dopo l'ultima con una chiave).
- Iscritto modificato: si riscrivono solo le celle A–K della sua riga se sono cambiate.
- Iscritto sparito dall'elenco: A–L barrate e stato "Disiscritto (visto il gg/mm/aaaa h.mm)". Se è segnato disdetto
  dal direttivo: barrato e "Disdetto". Una nuova iscrizione della stessa persona ha una chiave nuova e quindi una riga
  nuova; la vecchia resta barrata.
- Testi scritti come testo (apostrofo iniziale come in `foglio.ts`) per evitare formule e numeri di telefono rovinati.
- Nome del file: "Iscritti - AAAA-MM-GG Titolo"; se il direttivo cambia titolo o data, lo script rinomina il file.
  Uscita annullata o rimandata: al nome si aggiunge " (ANNULLATA)" o " (RIMANDATA)".
- Uscite più vecchie di 7 giorni escono dall'elenco: il file resta com'è e non viene più toccato (e le righe non
  vengono barrate, perché lo script tratta solo le uscite presenti nell'elenco).
- Un file per uscita si crea appena l'uscita è pubblicata, anche senza iscritti, così il direttivo ha subito il link.

## Script Apps Script

- File `apps-script/fogli-uscite.js`, JavaScript semplice compatibile con il motore V8 di Apps Script, nessuna libreria.
- Proprietà dello script (Impostazioni progetto > Proprietà script): `SITO_URL`, `TOKEN`, `CARTELLA_ID` (facoltativa:
  senza, crea la cartella "Iscrizioni escursioni (sito)" e ne salva l'id). Mappa uscita → file nelle proprietà
  (`uscita_<id>` = id del file). Se un file viene cestinato, lo script ne crea uno nuovo.
- Funzioni: `installa()` (da lanciare una volta: autorizzazioni e trigger ogni 5 minuti), `allinea()` (il giro),
  `disinstalla()`. `LockService` evita due giri insieme.
- La logica di confronto (`piano(righeFoglio, iscritti, adesso)` → righe da aggiungere, aggiornare, barrare) è una
  funzione pura, provata con Vitest caricando il file in un contesto `vm`, senza Apps Script.
- Ambienti: lo script punta a un solo sito (`SITO_URL`). Per le prove si usa l'anteprima con una copia dello script
  su un account di prova, mai il Gmail dell'associazione.

## Privacy

- Gli stessi dati andavano già nei fogli dei moduli Google; cambia solo chi li scrive. L'informativa (`src/app/dati.ts`)
  aggiunge le iscrizioni alle uscite tra i dati copiati nei fogli del direttivo.
- Gli ospiti vengono cancellati dal sito 12 mesi dopo l'uscita; nei fogli restano finché il direttivo non li toglie,
  come succedeva con i moduli Google. La guida lo ricorda.

## Rischi

- [Token rubato] Chi lo ha legge gli iscritti delle prossime uscite → token lungo e casuale, solo nei segreti di
  Cloudflare e nelle proprietà dello script; si cambia in due minuti (guida). Nessuna scrittura possibile dalla rotta.
- [Riga cancellata a mano dal direttivo] Al giro dopo lo script la riscrive in coda → la guida dice di non cancellare
  righe ma di usare una propria colonna.
- [Ritardo] Fino a 5 minuti tra iscrizione e foglio → accettato; il sito resta la fonte.
- [Quote Apps Script] 288 giri al giorno di pochi secondi, sotto i 90 minuti giornalieri dei trigger su Gmail.
