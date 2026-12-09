# Database (Cloudflare D1)

Schema completo in [`schema.sql`](../schema.sql). Date come testo `AAAA-MM-GG`, timestamp di creazione
con `datetime('now')` (UTC), scadenze di sessione e tentativi in millisecondi.

| Tabella | Contenuto | Campi principali |
|---|---|---|
| `utenti` | Soci e direttivo | email (unica), nome, cognome, telefono, hash, salt, ruolo (`socio`/`direttivo`), cambio_password, quota_anno, tessera (`partecipante`/`sostenitore`), attivo |
| `richieste` | Richieste di iscrizione dal modulo del sito | domande del modulo d'iscrizione (anagrafica, residenza, codice fiscale, consensi), ricevuta (chiave R2), stato (`nuova`/`approvata`/`rifiutata`), `deciso`, stato della copia nel foglio (`foglio_stato`, `foglio_errore`). Pulizia giornaliera 12 mesi dopo `deciso`: le rifiutate si cancellano, alle approvate già copiate nel foglio si tolgono anagrafica, telefono e ricevuta |
| `eventi` | Uscite ed eventi | titolo, tipo (`escursione`/`evento`), data, ora, ritrovo, difficoltà, km, dislivello, descrizione, posti, aperto_non_soci, prezzo, scadenza, pagina (JSON), pagina_pubblicata |
| `iscrizioni` | Iscrizioni a un'uscita | evento_id, utente_id **oppure** nome/email/telefono ospite, auto, posti_auto, note. Unica per (evento, utente). Le iscrizioni degli ospiti si cancellano 12 mesi dopo l'uscita |
| `sessioni` | Sessioni attive | token, utente_id, scadenza |
| `tentativi_login` | Limite tentativi | chiave (IP + email), conteggio, dal |
| `documenti` | Link a documenti | titolo, url, categoria |
| `avvisi` | Bacheca | titolo, testo |
| `proposte` | Proposte dei soci | utente_id, titolo, periodo, descrizione |
| `sincronizzazioni` | Esito di ogni sincronizzazione col foglio soci (solo conteggi e numeri di riga) | quando, letti, creati, aggiornati, disattivati, scritti, scartate, errore |
| `volontari` | Soci presenti nella scheda dei volontari del foglio soci | utente_id, dal |
| `modifiche_foglio` | Modifiche nate sul sito da scrivere nel foglio soci dopo l'approvazione | utente_id, campo, valore, precedente, stato |

## Dati personali

Contengono dati personali: `utenti`, `richieste`, `iscrizioni` (ospiti), `proposte`, `modifiche_foglio` (telefono).
Oggi non c'è una cancellazione automatica: vedi [punti-aperti.md](punti-aperti.md).

## Migrazioni

Non esiste uno strumento di migrazione. Ogni cambio di schema va scritto in `schema.sql`
e accompagnato dall'`ALTER TABLE` da eseguire sul database esistente:

```bash
npx wrangler d1 execute tre-quinti-db --remote --command "ALTER TABLE ..."
```

Prima di ogni migrazione conviene fare un backup con `wrangler d1 export`.
