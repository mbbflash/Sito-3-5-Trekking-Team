# Database (Cloudflare D1)

Schema completo in [`schema.sql`](../schema.sql). Date come testo `AAAA-MM-GG`, timestamp di creazione
con `datetime('now')` (UTC), scadenze di sessione e tentativi in millisecondi.

| Tabella | Contenuto | Campi principali |
|---|---|---|
| `utenti` | Soci e direttivo | email (unica), nome, cognome, telefono, hash, salt, ruolo (`direttivo` = permesso del pannello, `socio` = nessun permesso in più), socio (1 = iscritto al Libro Soci, change persone-email-ruoli), cambio_password, quota_anno, tessera (`partecipante`/`sostenitore`), attivo, ha_password (0 = entra solo con Google: l'hash è di una password casuale mai comunicata), ultimo_accesso (ultimo login riuscito, UTC) e ultimo_metodo (`password`/`google`), aggiornati solo al login, scadenza e numero_tessera (dal Libro Soci, change strumenti-direttivo), ritrovo_abituale e passaggio_abituale (decisi dal direttivo, per le auto), nascondi_compagni (1 = il socio non vuole comparire per nome tra i compagni di viaggio degli altri, change area-socio-arricchita), avatar (codice dell'escursionista disegnato, formato del quiz; NULL = iniziali; lo vedono solo il socio e il direttivo), auto_abituale, posti_abituali (NULL = mai indicati) e zona_partenza (preferenze del socio per le auto), emergenza_nome ed emergenza_telefono (contatto di emergenza facoltativo, visto solo dal socio e dal direttivo, mai nei fogli Google, cancellato dalla pulizia notturna 30 giorni dopo la disattivazione), disattivato (quando attivo è passato a 0, UTC; vuoto se attivo, change soglia-foglio-soci), disattivato_da (`direttivo` dal pannello, `foglio` dalla sincronizzazione; vuoto se attivo o disattivato prima della change disattivazioni-del-direttivo), google_auto (0 = Google è stato tolto e non si ricollega da solo per email, change accessi-chiusi-insieme) |
| `accessi_esterni` | Account Google collegati ai soci (change accesso-google) | utente_id, provider (`google`), soggetto (`sub` di Google, si collega sempre per questo e mai per email), email (solo da mostrare). Unico per (provider, soggetto); una persona può averne più di uno (change persone-email-ruoli). Nessun token di Google viene salvato |
| `richieste` | Richieste di iscrizione dal modulo del sito | domande del modulo d'iscrizione (anagrafica, residenza, codice fiscale, consensi), ricevuta (chiave R2), stato (`nuova`/`approvata`/`rifiutata`), `deciso`, stato della copia nel foglio (`foglio_stato`: `in_attesa`, `ok`, `errore` o `in_corso:<scadenza>` mentre una copia è in corso, change scritture-fogli-sicure; `foglio_errore`), account Google della richiesta (`google_sub`, `google_email`), inserimento sul portale AICS (`aics` data e ora, `aics_da` chi l'ha segnata). Pulizia giornaliera 12 mesi dopo `deciso`: le rifiutate si cancellano, alle approvate già copiate nel foglio si tolgono anagrafica, telefono e ricevuta |
| `eventi` | Uscite ed eventi | titolo, tipo (`escursione`/`evento`), data, ora, ritrovo, difficoltà, km, dislivello, descrizione, posti, aperto_non_soci, lista_attesa (`no`/`tutti`/`soci`), conferma_subentro, stato (`''`/`rimandata`/`annullata`), prezzo, scadenza, pagina (JSON), pagina_pubblicata, pagina_bozza (bozza della pagina, change pagine-modificabili), in_modifica_da e in_modifica_dal (ultimo salvataggio della bozza, per l'avviso "sta modificando", change storico-pagine), bozza (1 = uscita visibile solo al direttivo; pubblico e soci leggono la vista `eventi_pubblicati`, change uscite-guidate), auto_salvate (quando sono state salvate le auto dell'uscita passata, change area-socio-arricchita), presenze_controllate e presenze_da ("Presenze a posto": quando e chi), promemoria_presenze (quando è partito il promemoria al direttivo, change registro-presenze), partiti (giorno in cui è stato premuto "Partiamo": se è uguale a data le iscrizioni sono ferme, change iscrizioni-e-presenze-ferme) |
| `iscrizioni` | Iscrizioni a un'uscita | evento_id, utente_id **oppure** nome/email/telefono ospite, auto, posti_auto, note, in_attesa (lista d'attesa), subentrato e conferma_entro (subentro dalla coda), assente (1 = segnato assente nel registro presenze; `confermato` non si usa più, change registro-presenze), nota_direttivo (mai mostrata al socio), disdetto, partenza e passaggio_id (auto) del direttivo, da_verificare e verifica_entro (ospite che deve ancora confermare il posto dall'email, change ospite-conferma-posto). Unica per (evento, utente). Le iscrizioni degli ospiti si cancellano 12 mesi dopo l'uscita |
| `sessioni` | Sessioni attive | token (hash SHA-256 del cookie, mai il cookie stesso), utente_id, scadenza |
| `tentativi_login` | Limite tentativi (righe vecchie tolte dalla pulizia notturna) | chiave (rete + email, `login-rete\|<rete>`, `login-email\|<email>`, moduli pubblici, codici), conteggio, dal |
| `documenti` | Link a documenti | titolo, url, categoria |
| `avvisi` | Bacheca | titolo, testo |
| `proposte` | Proposte dei soci | utente_id, titolo, periodo, descrizione |
| `sincronizzazioni` | Esito di ogni sincronizzazione col foglio soci (solo conteggi e numeri di riga) | quando, letti, creati, aggiornati, disattivati, scritti, scartate, errore |
| `volontari` | Volontari: dalla scheda dei volontari del foglio soci o spuntati dal direttivo | utente_id, dal, origine (`foglio`/`sito`) |
| `email_utenti` | Email in più di una persona, oltre a `utenti.email` (change persone-email-ruoli) | email (chiave, minuscola), utente_id, creato. Un indirizzo appartiene a una sola persona, contando anche le principali |
| `email_tolte` | Email tolte dal pannello (change foglio-soci-email-tolte): la sincronizzazione non ne fa un account nuovo | email (chiave, minuscola), utente_id (chi l'aveva), tolta_da, creato. Si cancella se il direttivo rimette l'email o con la persona |
| `modifiche_foglio` | Modifiche nate sul sito da scrivere nel foglio soci dopo l'approvazione | utente_id, campo, valore, precedente, stato |
| `quiz_partite` | Partite del quiz della serata (change quiz-annuale) | titolo, codice della serata, secondi per domanda, stato (`bozza`/`aperta`/`chiusa`); una sola aperta alla volta |
| `quiz_domande` | Domande di una partita | partita_id, ordine, categoria, testo, opzioni (JSON, 2-4), corretta (indice), nota ("Lo sapevi?") |
| `quiz_risultati` | Classifica salvata a fine partita (cancellata dalla pulizia notturna dopo 2 anni) | partita_id, posizione, nome (scelto dal giocatore), punti, corrette, risposte, riconoscimento, meta |
| `quiz_organizzatori` | Soci che entrano nell'area amministrativa del quiz senza essere del direttivo | utente_id, dal |
| `inviti` | Email di primo accesso chieste dal direttivo (change email-primo-accesso) | utente_id, stato (`in_coda`/`inviato`/`usato`/`annullato`/`errore`), token_hash (impronta SHA-256 del link, mai il link), origine, richiesto_da, tentativi, errore (solo codice tecnico), creato, inviato, scade (7 giorni), usato. Le righe chiuse si cancellano 12 mesi dopo `creato` |
| `impostazioni` | Impostazioni del sito decise dal direttivo | chiave (`quiz_pulsante`, `foglio_soci_avvisi`, `funzione:rinnovo`, `funzione:paypal`, `paypal_nome`, `email_limite_24h`, `calendario_direttivo` con ID e invitati, `avvisi_tecnici` con nomi e spiegazioni dei secret, date di scadenza e destinatari degli avvisi, `scadenza_avviso:...` per ogni avviso già mandato), valore, aggiornato |
| `schede_soci` | Dati del direttivo sul socio (change strumenti-direttivo), mai mostrati al socio | utente_id, tessera_preparata, tessera_consegnata, nota, aggiornato, aggiornato_da |
| `solleciti` | Solleciti di rinnovo della tessera, cancellati dalla pulizia notturna dopo 24 mesi | utente_id, canale (`whatsapp`/`telegram`/`email`/`voce`/`email_gruppo`), autore_id, creato |
| `registro_direttivo` | Chi e quando delle modifiche del direttivo, senza il testo delle note; cancellato dopo 24 mesi | autore_id, azione, oggetto, dettaglio, creato |
| `pagine` | Pagine del sito a blocchi (change pagine-modificabili) | slug, titolo, bozza e pubblicata (blocchi JSON), di_base, nel_menu, ordine, versione (controllo delle modifiche di altri), modificata e modificata_da (usate anche per l'avviso "sta modificando"), pubblicata_il, pubblicata_da |
| `versioni_pagine` | Storico delle pubblicazioni di pagine del sito e pagine delle uscite (change storico-pagine) | tipo (`pagina`/`uscita`), rif (slug o id dell'uscita), titolo, blocchi (JSON), nota (facoltativa, max 200), autore_id, creato. La pulizia giornaliera cancella le versioni più vecchie di 24 mesi tenendo sempre le ultime 10 di ogni pagina; spariscono con la pagina o l'uscita |
| `rinnovi` | Rinnovi della tessera con la ricevuta caricata dal socio (change rinnovo-con-ricevuta); uno solo da controllare per socio; pulizia giornaliera di riga e file 12 mesi dopo la decisione (o dopo l'invio, se mai decisi) | utente_id, tessera, pagamento (`bonifico`/`paypal`), ricevuta (chiave R2 `ricevute/rinnovi/...`), stato (`da_controllare`/`registrato`/`scartato`), creato, deciso, deciso_da |
| `ricevute` | Ricevute di donazione e di quota emesse dal direttivo (change ricevute-direttivo); numero unico per tipo e anno, mai cancellate a mano (si annullano); pulizia dopo 10 anni | tipo (`donazione`/`quota`), anno, numero, emessa, versamento, importo_cent, mezzo, nome, cognome, codice_fiscale, indirizzo, utente_id, numero_tessera, tessera, anno_sociale, altri_soci (JSON), delibera, presidente, firma (chiave R2 `firme/...`), emessa_da, annullata, annullata_da, motivo |
| `richieste_dati` | Richieste dei soci sui propri dati personali (change area-socio-arricchita), gestite a mano dal direttivo; le gestite si cancellano dopo 24 mesi, mai nei fogli Google | utente_id, tipo (cancellazione, correzione, copia, altro), testo, stato (aperta, gestita), creato, gestita, gestita_da |
| `viaggi_auto` | Auto delle uscite passate, salvate dalla pulizia notturna una volta per uscita (change area-socio-arricchita): solo coppie di soci, mai ospiti; servono ai compagni di viaggio di "I miei eventi" e non vanno nei fogli Google | evento_id, autista_id, passeggero_id (chiave evento_id + passeggero_id); spariscono con l'uscita o con la persona |
| `fogli_uscite` | Foglio Google degli iscritti di ogni uscita, creato dal sito nel Drive condiviso (change fogli-iscritti-uscite) | evento_id (chiave), file_id, nome (per rinominare il file), occupato_fino e da_rifare (un aggiornamento alla volta), errore, aggiornato; sparisce con l'uscita, il file resta su Drive |
| `fogli_da_allineare` | Uscite da riaggiornare sui fogli Google degli iscritti, segnate dai trigger su `iscrizioni`, `utenti` ed `eventi` quando cambia un dato che il foglio mostra (change fogli-da-allineare) | evento_id (chiave), dal; il Worker le prende e le toglie dopo ogni richiesta che scrive e al giro orario |
| `calendario_direttivo` | Uscite nel Google Calendar del direttivo (change calendario-direttivo); la riga resta dopo l'eliminazione dell'uscita, finché l'evento non è tolto da Google; pulizia notturna 30 giorni dopo l'uscita | evento_id (chiave), calendario (ID), data, impronta (JSON dell'ultimo evento mandato, invitati compresi), occupato_fino (un aggiornamento alla volta), errore, aggiornato |
| `doppioni_scartati` | Coppie di persone segnate dal direttivo come "non doppioni" nell'avviso Possibili doppioni (change doppioni-scartati); spariscono con la persona | a, b (id, sempre a < b), autore_id, creato |
| `badge_speciali` | Badge creati dal direttivo (change livelli-badge-sfide) | nome, descrizione, icona, creato, creato_da |
| `riconoscimenti` | Badge speciali o punti dati a un socio, sempre con il motivo che il socio vede | utente_id, badge_id oppure punti (1-500), motivo, creato, creato_da; un badge una volta sola per socio; spariscono con il socio o il badge |
| `gradimenti` | Voto da 1 a 5 e nota dopo le uscite (change gradimento-uscite); il direttivo vede solo medie e note | evento_id, utente_id (cancellato dalla pulizia notturna 30 giorni dopo l'uscita), voto, nota, creato, aggiornato |
| `registro_connettore` | Chiamate del connettore per assistenti AI (change connettore-mcp-direttivo), cancellate dopo 12 mesi | utente_id, client, strumento, livello, parametri (max 500 caratteri), esito, stato HTTP, creato, gruppo (1 = email a più persone) |
| `collegamenti_connettore` | Assistenti collegati, uno per persona e app; senza la riga il token non vale | utente_id, client_id, client, permesso (`lettura`/`modifiche`), creato e ultimo_uso in ms; cancellati dopo 30 giorni |
| `conferme_connettore` | Anteprime e conferme nel sito delle modifiche del connettore (PR successive) | codice (hash), tipo, utente_id, strumento, impronta, parametri, riepilogo, stato, esito, scade (ms), da_ritirare (1 = lettura approvata nel sito, dati non ancora presi dall'assistente) |
| `modifiche_connettore` | Modifiche del connettore annullabili per 10 minuti (PR successive) | utente_id, strumento, prima, dopo, annullata, scade (ms) |

## Dati personali

Contengono dati personali: `quiz_risultati` (nome o soprannome scelto dal giocatore, meta), `utenti`, `email_utenti`, `accessi_esterni`, `richieste`, `iscrizioni` (ospiti), `proposte`, `modifiche_foglio` (telefono), `schede_soci` (nota interna), `solleciti`, `registro_direttivo`, `viaggi_auto` (chi ha viaggiato con chi), `richieste_dati` (testo delle richieste), `rinnovi` (ricevuta del pagamento in R2), `ricevute` (codice fiscale e indirizzo di chi riceve la ricevuta), `calendario_direttivo` (indirizzi del direttivo). `inviti` collega un socio alle email ricevute, senza indirizzi né link.
Oggi non c'è una cancellazione automatica: vedi [punti-aperti.md](punti-aperti.md).

## Migrazioni

Change `migrazioni-database`: si usano le migrazioni D1 di wrangler, nella cartella [`migrations/`](../migrations).
Ogni cambio di schema si scrive in due posti:

1. `schema.sql`, che resta la fotografia completa dello schema (test, `npm run db:local`);
2. un file nuovo `migrations/NNNN_nome.sql` (numero successivo all'ultimo) con l'SQL per i database già esistenti,
   per esempio `ALTER TABLE ... ADD COLUMN ...`.

Il test `tests/unit/migrazioni.test.ts` applica le migrazioni a un database vuoto e controlla che lo schema coincida
con `schema.sql`. I workflow applicano solo le migrazioni non ancora applicate, registrate nella tabella
`d1_migrations`: **Anteprima** al database di anteprima a ogni push su `main`, **Pubblica in produzione** prima
all'anteprima e poi alla produzione, prima del deploy. Se una migrazione fallisce il workflow si ferma e il sito resta
quello di prima. Nessun SQL da lanciare a mano.

- `0000_schema_iniziale.sql` è lo schema già in produzione prima delle migrazioni (tutto `IF NOT EXISTS`): sui
  database esistenti non cambia nulla.
- Una migrazione già su `main` non si modifica: per correggerla se ne scrive una nuova.
- Per tornare indietro di poco: dashboard Cloudflare > D1 > database > **Time Travel** (ripristino a un momento
  degli ultimi **7 giorni** sul piano gratuito, 30 solo sul piano a pagamento). Oltre, si usano le copie settimanali
  (sezione sotto). Una copia a mano va
  salvata fuori dalla cartella della repo, che è pubblica: `npx wrangler d1 export tre-quinti-db --remote --output ~/copia.sql`.
- In locale: `npx wrangler d1 migrations apply tre-quinti-db --local` su un database creato con le migrazioni.

## Copie settimanali del database

Change `copie-database`. Ogni domenica alle 02:30 UTC il workflow **Copia del database** esporta il database di
produzione con `wrangler d1 export` e salva il file compresso nel bucket R2 privato `tre-quinti-foto` (giurisdizione UE), sotto
`copie-database/tre-quinti-db-AAAA-MM-GG.sql.gz`. Il sito non serve mai quel prefisso (le foto pubbliche stanno sotto
`foto/`). Si può lanciare anche a mano: Actions > **Copia del database** > Run workflow. Usa gli strumenti dell'ultima
versione pubblicata, non l'ultimo codice arrivato su `main`. Il log mostra solo il nome e il
peso del file, mai il contenuto: la repo è pubblica.

Ogni notte (03:30 UTC) la pulizia del Worker tiene in R2 le **8 copie più recenti** (circa due mesi) e, se c'è il
segreto `BACKUP_CARTELLA`, porta l'ultima anche nella sottocartella `Copie database` della cartella Backup del Drive
condiviso (la crea il sito se manca), dove tiene anch'esso le
ultime 8 (le altre vanno nel cestino del Drive, che si svuota da solo dopo 30 giorni). Lo stato si vede nella scheda
**Consumi** del direttivo, riquadro "Copie del database", che avvisa se l'ultima copia ha più di 8 giorni. GitHub
sospende i workflow pianificati dopo 60 giorni senza attività nella repo: in quel caso basta riattivarlo da Actions.

### Collegare il Drive condiviso

1. Nel Drive condiviso "Condiviso 3/5" crea una cartella `Backup` (una sola per tutte le copie del sito: dentro il sito
   crea da solo le sottocartelle, `Copie database` e `Foglio soci` con le copie di sicurezza del foglio soci prima di
   ogni scrittura, [foglio-soci.md](foglio-soci.md#copie-di-sicurezza-prima-di-ogni-scrittura)). L'account di servizio del sito è già membro del Drive
   condiviso come **Gestore contenuti** (lo stesso dei fogli degli iscritti, [fogli-uscite.md](fogli-uscite.md)).
2. Apri la cartella e copia il suo ID dall'indirizzo, dopo `/folders/`.
3. Cloudflare > Workers e Pages > `tre-quinti-trekking` > Impostazioni > Variabili e segreti > Aggiungi > Segreto:
   nome `BACKUP_CARTELLA`, valore l'ID. Oppure `npx wrangler secret put BACKUP_CARTELLA`.

### Rimettere i dati da una copia

Il ripristino si fa a mano, di proposito. Prima di tutto, se l'errore è degli ultimi 7 giorni, conviene Time Travel.

1. Scarica la copia: da Cloudflare (R2 > `tre-quinti-foto` con l'etichetta EU > cartella `copie-database/`) oppure dal Drive.
2. Decomprimi: `gunzip tre-quinti-db-AAAA-MM-GG.sql.gz`.
3. Prova sempre prima su un database nuovo: `npx wrangler d1 create tre-quinti-ripristino`, poi
   `npx wrangler d1 execute tre-quinti-ripristino --remote --file tre-quinti-db-AAAA-MM-GG.sql` e controlla i dati con
   `npx wrangler d1 execute tre-quinti-ripristino --remote --command "SELECT COUNT(*) FROM utenti"`.
4. Per recuperare solo alcune righe, copiale dal database di prova a quello di produzione con query mirate. Per
   rimettere tutto, svuota il database di produzione (o creane uno nuovo e cambia il suo id in `wrangler.jsonc` con una
   PR) ed esegui lo stesso file. Se compare "cannot start a transaction within a transaction", togli dal file le righe
   `BEGIN TRANSACTION;` e `COMMIT;`.
5. Dopo, cancella il database di prova: `npx wrangler d1 delete tre-quinti-ripristino`.

