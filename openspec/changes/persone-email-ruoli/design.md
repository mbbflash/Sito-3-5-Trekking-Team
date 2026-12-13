# Design

## Modello dei dati

Una riga di `utenti` è una **persona**. Si aggiunge quello che manca per avere più email e più ruoli, senza
toccare le colonne che usano già login, sessioni e permessi.

| Cosa | Dove | Note |
|---|---|---|
| Email principale | `utenti.email` (già esiste) | quella a cui scrive il sito; resta `UNIQUE` |
| Altre email | tabella nuova `email_utenti (email PK, utente_id, creato)` | sempre in minuscolo |
| Direttivo | `utenti.ruolo` (già esiste) | `'direttivo'` = permesso del pannello; `'socio'` = nessun permesso in più |
| Socio | colonna nuova `utenti.socio` (1/0) | iscritto al Libro Soci |
| Volontario | tabella `volontari` (già esiste) + colonna nuova `origine` | `'foglio'` o `'sito'` |
| Account Google | `accessi_esterni` | più righe per persona; tolto `UNIQUE(utente_id, provider)` |

Perché `ruolo` non diventa una colonna `direttivo`: tutti i controlli dei permessi (pannello, quiz, pagine in
bozza) leggono `ruolo = 'direttivo'`; cambiarli tutti insieme è un rischio senza vantaggi per chi usa il sito.
Le API e l'interfaccia mostrano invece tre valori indipendenti (`socio`, `direttivo`, `volontario`).

Unicità delle email: un indirizzo non può essere né principale di due persone (`UNIQUE` già presente) né
secondario di due persone (`PRIMARY KEY`) né principale di una e secondario di un'altra. Quest'ultimo controllo
è nel codice, in un solo punto (`emailLibera`), usato da aggiunta socio, approvazione richiesta, aggiunta email
e cambio di principale.

## Ricerca per email

Funzione `utentePerEmail(db, email)` in `src/worker/persone.ts`, usata da login con password, collegamento
automatico Google, organizzatori del quiz, approvazione richieste e sincronizzazione:

```sql
SELECT id FROM utenti WHERE lower(email) = ?1
UNION SELECT utente_id FROM email_utenti WHERE email = ?1
```

Se la tabella `email_utenti` non esiste ancora (SQL non eseguito, per esempio sul database di anteprima di una
PR) la funzione ripiega sulla sola email principale: il login non si rompe mai per la migrazione.

## Login

- Password: si cerca la persona con `utentePerEmail`, poi tutto come oggi (stesso hash, stessi tentativi, stessa
  risposta per email inesistente). La chiave del limite tentativi resta `IP|email digitata`.
- Google: se il `sub` è già collegato si entra come oggi. Altrimenti, con email verificata, si cerca la persona
  con `utentePerEmail`; se ha già un account Google **con la stessa email** ma `sub` diverso si rifiuta
  (`altro-google`, come oggi); se no si aggiunge il collegamento. Un account Google appartiene sempre a una
  sola persona (`UNIQUE(provider, soggetto)` resta).
- Profilo: "Collega Google" aggiunge un account (massimo 5 per persona); "Scollega" li toglie tutti, solo se
  resta la password (regola invariata). `/api/me` restituisce in `accesso` anche `google_tutti` (email degli
  account Google) ed `email_altre` (email secondarie), così il Profilo le mostra.
- Primo accesso dal link dell'email: collega l'account Google scelto **in più** a quelli esistenti.

## Ruoli

`POST /api/admin/soci/:id` accetta, oltre a tessera, quota e attivo, i booleani `socio`, `direttivo`,
`volontario` (ognuno facoltativo). Regole:

- almeno uno dei tre resta vero, altrimenti errore "Serve almeno un ruolo.";
- chi chiama non può togliersi `direttivo` né disattivarsi (come oggi);
- `volontario: true` inserisce `volontari (utente_id, origine = 'sito')` se manca; `volontario: false` toglie
  la riga solo se `origine = 'sito'`; se viene dal foglio risponde "È nella scheda dei volontari del foglio:
  toglilo da lì.";
- il vecchio campo `ruolo` resta accettato per compatibilità (`'direttivo'` = direttivo vero, `'socio'` = falso).

`GET /api/admin/soci` restituisce per ogni persona anche `socio`, `volontario`, `volontario_foglio`, `email_altre`
(lista) e `google_email` (tutte le email Google separate da virgola, la colonna Accesso le mostra).

## Gestione delle email (direttivo)

- `POST /api/admin/soci/:id/email` `{ email }`: aggiunge un'email secondaria se valida e libera.
- `DELETE /api/admin/soci/:id/email` `{ email }`: toglie un'email secondaria (la principale non si toglie:
  prima se ne sceglie un'altra come principale).
- `POST /api/admin/soci/:id/email/principale` `{ email }`: scambia la principale con una secondaria della stessa
  persona (in un unico batch: la vecchia principale diventa secondaria).

Le sessioni non si chiudono: l'email non è una credenziale da sola, la password resta la stessa.

## Unione di due persone

`POST /api/admin/soci/:id/unisci` `{ altro }`: `:id` resta, `altro` sparisce. Tutto in un solo `DB.batch`
(transazione D1), nell'ordine:

1. email: la principale e le secondarie di `altro` diventano secondarie di `:id`;
2. account Google di `altro` passano a `:id`;
3. iscrizioni alle uscite di `altro` passano a `:id`, tranne quelle a un'uscita dove `:id` è già iscritto
   (vince l'iscrizione di `:id`, quella doppia si cancella; se `:id` era in lista d'attesa e `altro` iscritto, si
   tiene quella di `altro`);
4. proposte, inviti di primo accesso, modifiche per il foglio, sessioni aperte passano a `:id`;
5. volontari e organizzatori del quiz: unione (`INSERT OR IGNORE`; se uno dei due era volontario dal foglio,
   l'origine resta `foglio`);
6. dati della persona: `ruolo` direttivo se uno dei due lo è; `socio` se uno dei due lo è; quota più recente
   con la sua tessera; telefono della principale o, se manca, dell'altra; `attivo` se uno dei due lo è; ultimo
   accesso più recente; la password che vale di più (scelta dalla persona, poi temporanea, poi nessuna; a parità
   quella della principale);
7. `DELETE FROM utenti WHERE id = altro`.

Non si uniscono due righe uguali, né una persona con se stessa; non si può far sparire la propria riga
(chi è collegato sceglie la propria come principale, oppure la rende principale e unisce l'altra), così la
sessione di chi sta lavorando non cambia sotto i piedi.

**Possibili doppioni** si calcolano nel frontend dall'elenco già caricato (nessuna query in più): gruppi con
stesso nome e cognome normalizzati (minuscole, senza accenti) oppure stesso telefono (solo cifre, almeno 6).

## Sincronizzazione con il foglio soci

- La mappa email → persona comprende le email secondarie (`email_utenti`).
- Righe del foglio con email diverse ma della stessa persona: vale quella con la quota più recente; le altre
  non si segnalano.
- Chi è nel foglio viene segnato `socio = 1`. La disattivazione di chi non è più nel foglio guarda tutte le
  email della persona e salta, come oggi, il direttivo e chi aspetta di essere scritto nel foglio.
- Scritture verso il foglio (telefono, riga nuova già presente): la riga si cerca con tutte le email della
  persona; una riga nuova usa l'email principale.
- Volontari dal foglio: la mappa comprende le email secondarie; si tolgono solo le righe con `origine = 'foglio'`
  di chi non c'è più; chi era volontario dal sito e compare nella scheda passa a `origine = 'foglio'`.

## Interfaccia

- Colonna **Ruolo** con tre caselle (Socio, Direttivo, Volontario) al posto del menu; Volontario dal foglio è
  spuntata e disattivata con la nota "dal foglio".
- Colonna **Contatti**: email principale, poi le altre in piccolo, poi il telefono.
- Pulsanti nuovi **Altre email** e **Unisci** accanto a Nuova password, Rimuovi Google, Disattiva.
- Finestra **Unisci**: ricerca della seconda riga per nome o email, scelta di quale tenere come principale,
  riepilogo di cosa si sposta, conferma.
- Avviso **Possibili doppioni** sopra la tabella, con "Unisci" per ogni gruppo di due.
- Testi in italiano semplice, classi già esistenti, niente emoji (`DESIGN.md`).

## Migrazione SQL (produzione e anteprima, prima della pubblicazione)

Diventata `migrations/0001_persone_email_ruoli.sql` (change `migrazioni-database`): la applica il workflow, non si
lancia a mano.

```sql
CREATE TABLE IF NOT EXISTS email_utenti (
  email TEXT PRIMARY KEY,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS email_utenti_utente ON email_utenti (utente_id);
ALTER TABLE utenti ADD COLUMN socio INTEGER NOT NULL DEFAULT 1;
-- account del direttivo senza quota: non iscritti al Libro Soci (la prossima sincronizzazione corregge chi è nel foglio)
UPDATE utenti SET socio = 0 WHERE ruolo = 'direttivo' AND quota_anno IS NULL;
ALTER TABLE volontari ADD COLUMN origine TEXT NOT NULL DEFAULT 'foglio';
-- accessi_esterni senza UNIQUE(utente_id, provider): più account Google per persona
CREATE TABLE accessi_esterni_nuova (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  soggetto TEXT NOT NULL,
  email TEXT,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(provider, soggetto)
);
INSERT INTO accessi_esterni_nuova (id, utente_id, provider, soggetto, email, creato)
  SELECT id, utente_id, provider, soggetto, email, creato FROM accessi_esterni;
DROP TABLE accessi_esterni;
ALTER TABLE accessi_esterni_nuova RENAME TO accessi_esterni;
CREATE INDEX IF NOT EXISTS accessi_esterni_utente ON accessi_esterni (utente_id);
```

L'SQL va eseguito **prima** di pubblicare, perché l'elenco soci del pannello legge `socio` e `origine`. Il login
invece funziona anche senza: ripiega sulla sola email principale.

## Piano gratuito

Una query in più per login con password, nessuna per richiesta. L'unione è un batch di circa 15 istruzioni,
fatto a mano poche volte. Nessun servizio nuovo.
