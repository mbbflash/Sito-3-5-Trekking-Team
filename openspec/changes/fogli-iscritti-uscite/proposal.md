## Why

Fino a oggi per ogni escursione il direttivo creava un modulo Google nuovo, e le risposte finivano in un foglio Google nuovo, uno per uscita, che il direttivo consultava e annotava. Con l'iscrizione dal sito i moduli Google verranno dismessi, ma il direttivo vuole continuare ad avere per ogni escursione il suo foglio Google con gli iscritti, aggiornato subito, da aprire e annotare come prima anche dall'account trequintitrekking@gmail.com.

L'account di servizio Google che il sito usa per gli altri fogli non ha spazio su Drive e non può creare file suoi. Può invece creare file dentro un **Drive condiviso** del Google Workspace dell'associazione (@trequintitrekking.it), dove i file appartengono al Drive condiviso e non a lui.

## What Changes

- **Un foglio Google per ogni uscita**, creato dal sito in un Drive condiviso del Workspace dell'associazione, chiamato "Iscritti - AAAA-MM-GG Titolo". Del Drive condiviso fanno parte l'account di servizio (Gestore contenuti) e, come Gestore, trequintitrekking@gmail.com e chi del direttivo serve. Nessuna delega a livello di dominio per Drive.
- **Aggiornamento immediato**: dopo ogni iscrizione, modifica, disiscrizione, iscrizione di un ospite, subentro dalla lista d'attesa o azione del direttivo sugli iscritti, il sito aggiorna il foglio di quell'uscita senza far aspettare la risposta. Ogni ora riallinea comunque tutte le uscite, così un errore temporaneo di Google si ripara da solo.
- Nel foglio le colonne del sito sono fisse (data di iscrizione, partecipante, socio o ospite, telefono, email, ritrovo, auto, posti, lista d'attesa, note, stato, chiave). Le righe nuove vanno in coda; **le colonne aggiunte a mano dal direttivo a destra non vengono mai toccate**, e le righe si ritrovano per chiave anche se il direttivo riordina il foglio.
- **Chi si disiscrive resta nel foglio con la riga barrata** e lo stato "Disiscritto"; lo stesso per chi il direttivo segna come disdetto. Le modifiche aggiornano le celle del sito sulla stessa riga.
- **Il contatto di emergenza non finisce mai nei fogli**, così come note del direttivo, conferme, passaggi in auto e numeri di tessera.
- Nel pannello del direttivo ogni uscita ha il link **Foglio iscritti** e, se l'ultimo aggiornamento non è riuscito, il motivo.
- L'informativa privacy dice che le iscrizioni alle uscite vengono copiate nei fogli Google del direttivo.

## Capabilities

### New Capabilities

- `fogli-iscritti-uscite`: un foglio Google per uscita con gli iscritti, creato dal sito in un Drive condiviso e aggiornato a ogni cambiamento.

### Modified Capabilities

- `privacy`: l'informativa indica la copia delle iscrizioni alle uscite nei fogli Google del direttivo.

## Impact

- **Schema del database, previsto in modo esplicito da questa change**: nuova tabella `fogli_uscite` (uscita, id del file, stato, ultimo aggiornamento, blocco per evitare due aggiornamenti insieme) in `schema.sql` e nella migrazione `migrations/0012_fogli_uscite.sql`.
- Worker: nuovo `src/worker/fogli-uscite.ts` (creazione del file con l'API di Drive, scrittura con l'API di Fogli, confronto per chiave); aggancio dopo le rotte che cambiano gli iscritti e nel cron orario in `src/worker/index.ts`; test in `tests/api/`. Il token Google per questi fogli chiede gli ambiti `spreadsheets` e `drive` (l'account di servizio vede solo il Drive condiviso di cui è membro e i file condivisi con lui).
- Nuova impostazione `FOGLI_USCITE_CARTELLA` (id del Drive condiviso o di una sua cartella), come segreto di Cloudflare accanto agli altri id dei fogli. Senza, la funzione è spenta. Riusa `GOOGLE_SA_EMAIL` e `GOOGLE_SA_KEY`.
- Frontend: link e stato del foglio nel pannello del direttivo, testo dell'informativa in `src/app/dati.ts`; server finto dell'anteprima aggiornato. Revisione Impeccable.
- Nessun cambio a login, ruoli, permessi, workflow, `wrangler.jsonc`, `vite.config.ts` o dipendenze.
- Costi: gratis. Le API di Drive e Fogli hanno limiti molto sopra l'uso previsto. Serve un'edizione di Workspace con i Drive condivisi e l'impostazione che permette membri esterni (per il Gmail).
