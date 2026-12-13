-- Tre Quinti Trekking - schema database (Cloudflare D1)
CREATE TABLE IF NOT EXISTS utenti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  nome TEXT NOT NULL,
  cognome TEXT NOT NULL,
  telefono TEXT,
  hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  ruolo TEXT NOT NULL DEFAULT 'socio',      -- permesso del pannello: 'direttivo' | 'socio' (= nessun permesso in più)
  cambio_password INTEGER NOT NULL DEFAULT 1,
  quota_anno INTEGER,                        -- ultimo anno di quota pagata
  tessera TEXT NOT NULL DEFAULT 'partecipante',
  attivo INTEGER NOT NULL DEFAULT 1,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  ha_password INTEGER NOT NULL DEFAULT 1,    -- 0 = entra solo con Google (change accesso-google)
  ultimo_accesso TEXT,                       -- ultimo login riuscito, UTC (change accessi-soci-direttivo)
  ultimo_metodo TEXT,                        -- 'password' | 'google', metodo dell'ultimo login
  socio INTEGER NOT NULL DEFAULT 1           -- 1 = iscritto al Libro Soci (change persone-email-ruoli)
);

-- Email in più di una persona, oltre alla principale utenti.email (change persone-email-ruoli). Sempre in minuscolo;
-- un indirizzo appartiene a una sola persona, contando anche le principali (controllo nel codice).
CREATE TABLE IF NOT EXISTS email_utenti (
  email TEXT PRIMARY KEY,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS email_utenti_utente ON email_utenti (utente_id);

CREATE TABLE IF NOT EXISTS richieste (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  cognome TEXT NOT NULL,
  email TEXT NOT NULL,
  telefono TEXT,
  tessera TEXT NOT NULL DEFAULT 'partecipante', -- 'partecipante' | 'sostenitore'
  note TEXT,
  privacy INTEGER NOT NULL,
  stato TEXT NOT NULL DEFAULT 'nuova',       -- 'nuova' | 'approvata' | 'rifiutata'
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  -- domande del modulo d'iscrizione (change modulo-iscrizione-integrato)
  maggiorenne INTEGER NOT NULL DEFAULT 0,
  luogo_nascita TEXT,
  data_nascita TEXT,                         -- AAAA-MM-GG
  indirizzo TEXT,
  cap TEXT,
  comune TEXT,
  provincia TEXT,
  codice_fiscale TEXT,
  accetta_condizioni INTEGER NOT NULL DEFAULT 0,
  foto_riprese INTEGER,                      -- 1 autorizzo, 0 non autorizzo
  pubblicazione INTEGER,                     -- 1 autorizzo, 0 non autorizzo
  bonifico_confermato INTEGER NOT NULL DEFAULT 0,
  ricevuta TEXT,                             -- chiave R2 (ricevute/...), mai pubblica
  foglio_stato TEXT NOT NULL DEFAULT 'in_attesa', -- 'ok' | 'errore' | 'in_attesa'
  foglio_errore TEXT,
  deciso TEXT,                               -- quando è stata approvata o rifiutata
  google_sub TEXT,                           -- account Google della richiesta (change accesso-google)
  google_email TEXT
);

CREATE TABLE IF NOT EXISTS eventi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titolo TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'escursione',   -- 'escursione' | 'evento'
  data TEXT NOT NULL,                        -- YYYY-MM-DD
  prezzo REAL,
  scadenza TEXT,                             -- ultimo giorno per iscriversi
  pagina TEXT,                               -- blocchi della pagina dell'uscita (JSON)
  pagina_pubblicata INTEGER NOT NULL DEFAULT 0,
  ora TEXT,                                  -- HH:MM ritrovo
  ritrovo TEXT,
  difficolta TEXT,                           -- T / E / EE
  km REAL,
  dislivello INTEGER,
  descrizione TEXT,
  posti INTEGER,
  aperto_non_soci INTEGER NOT NULL DEFAULT 0,
  lista_attesa TEXT NOT NULL DEFAULT 'no',     -- 'no' | 'tutti' | 'soci' (change lista-attesa)
  conferma_subentro INTEGER NOT NULL DEFAULT 0 -- 1 = chi subentra conferma entro 24 ore
);

CREATE TABLE IF NOT EXISTS iscrizioni (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  utente_id INTEGER REFERENCES utenti(id) ON DELETE CASCADE,
  nome_ospite TEXT,                          -- per uscite aperte ai non soci
  email_ospite TEXT,
  telefono_ospite TEXT,
  auto INTEGER NOT NULL DEFAULT 0,           -- 1 = viene con la propria auto
  posti_auto INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  in_attesa INTEGER NOT NULL DEFAULT 0,      -- 1 = in lista d'attesa (change lista-attesa)
  subentrato TEXT,                           -- quando è passato dalla coda agli iscritti (UTC)
  conferma_entro TEXT,                       -- scadenza della conferma del subentro (UTC), NULL = confermato
  UNIQUE(evento_id, utente_id)
);
CREATE INDEX IF NOT EXISTS iscrizioni_coda ON iscrizioni(evento_id, in_attesa, creato);

CREATE TABLE IF NOT EXISTS sessioni (
  token TEXT PRIMARY KEY,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  scadenza INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS documenti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titolo TEXT NOT NULL,
  url TEXT NOT NULL,
  categoria TEXT,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS avvisi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titolo TEXT NOT NULL,
  testo TEXT NOT NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tentativi_login (
  chiave TEXT PRIMARY KEY,
  conteggio INTEGER NOT NULL,
  dal INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS proposte (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  titolo TEXT NOT NULL,
  periodo TEXT,
  descrizione TEXT NOT NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);

-- metodi di accesso esterni collegati a un socio (change accesso-google); si collega per soggetto, mai per email.
-- Una persona può avere più account Google (change persone-email-ruoli), ognuno di una sola persona.
CREATE TABLE IF NOT EXISTS accessi_esterni (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,                    -- 'google'
  soggetto TEXT NOT NULL,                    -- claim "sub" di Google, stabile
  email TEXT,                                -- email comunicata da Google, solo da mostrare
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(provider, soggetto)
);
CREATE INDEX IF NOT EXISTS accessi_esterni_utente ON accessi_esterni (utente_id);

-- Sincronizzazione con il foglio Google dei soci (change sincronizzazione-soci).
-- Esito di ogni sincronizzazione: solo conteggi e numeri di riga, mai dati dei soci.
CREATE TABLE IF NOT EXISTS sincronizzazioni (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quando TEXT NOT NULL DEFAULT (datetime('now')),
  letti INTEGER NOT NULL DEFAULT 0,
  creati INTEGER NOT NULL DEFAULT 0,
  aggiornati INTEGER NOT NULL DEFAULT 0,
  disattivati INTEGER NOT NULL DEFAULT 0,
  scritti INTEGER NOT NULL DEFAULT 0,
  volontari INTEGER NOT NULL DEFAULT 0,
  scartate TEXT NOT NULL DEFAULT '[]',        -- JSON [{riga, motivo}]
  errore TEXT
);

-- Modifiche nate sul sito da riportare nel foglio: solo dopo l'approvazione del direttivo.
CREATE TABLE IF NOT EXISTS modifiche_foglio (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  campo TEXT NOT NULL,                        -- 'nuovo' (riga intera) | 'telefono'
  valore TEXT,
  precedente TEXT,
  stato TEXT NOT NULL DEFAULT 'in_attesa',    -- 'in_attesa' | 'approvata' | 'rifiutata' | 'scritta'
  errore TEXT,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  deciso TEXT
);
CREATE INDEX IF NOT EXISTS modifiche_foglio_stato ON modifiche_foglio (stato);

-- Email di primo accesso chieste dal direttivo (change email-primo-accesso). Del link si salva solo l'impronta
-- SHA-256 del token, creata al momento dell'invio; errore contiene solo un codice tecnico, mai dati del socio.
CREATE TABLE IF NOT EXISTS inviti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  stato TEXT NOT NULL DEFAULT 'in_coda',      -- 'in_coda' | 'inviato' | 'usato' | 'annullato' | 'errore'
  token_hash TEXT UNIQUE,
  origine TEXT NOT NULL,                      -- indirizzo del sito da mettere nel link
  richiesto_da INTEGER,                       -- utente del direttivo che ha chiesto l'invio
  tentativi INTEGER NOT NULL DEFAULT 0,
  errore TEXT,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  inviato TEXT,
  scade TEXT,
  usato TEXT
);
CREATE INDEX IF NOT EXISTS inviti_stato ON inviti (stato, creato);
CREATE INDEX IF NOT EXISTS inviti_utente ON inviti (utente_id);

-- Volontari: dalla scheda dei volontari dello stesso foglio (letta, mai scritta dal sito) o spuntati dal direttivo.
CREATE TABLE IF NOT EXISTS volontari (
  utente_id INTEGER PRIMARY KEY REFERENCES utenti(id) ON DELETE CASCADE,
  dal TEXT NOT NULL DEFAULT (datetime('now')),
  origine TEXT NOT NULL DEFAULT 'foglio'      -- 'foglio' | 'sito' (change persone-email-ruoli)
);

-- Quiz della serata (change quiz-annuale): partite, domande, risultati salvati e organizzatori nominati dal direttivo.
CREATE TABLE IF NOT EXISTS quiz_partite (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titolo TEXT NOT NULL,
  codice TEXT NOT NULL DEFAULT '',            -- codice della serata, dato di persona in sala
  secondi INTEGER NOT NULL DEFAULT 25,        -- tempo per domanda, 10-120
  stato TEXT NOT NULL DEFAULT 'bozza',        -- 'bozza' | 'aperta' | 'chiusa'
  creata TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS quiz_domande (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partita_id INTEGER NOT NULL REFERENCES quiz_partite(id) ON DELETE CASCADE,
  ordine INTEGER NOT NULL,
  categoria TEXT NOT NULL DEFAULT '',
  testo TEXT NOT NULL,
  opzioni TEXT NOT NULL,                      -- JSON con 2-4 risposte
  corretta INTEGER NOT NULL,                  -- indice della risposta giusta
  nota TEXT NOT NULL DEFAULT ''               -- "Lo sapevi?" mostrato alla rivelazione
);
CREATE INDEX IF NOT EXISTS quiz_domande_partita ON quiz_domande (partita_id, ordine);
CREATE TABLE IF NOT EXISTS quiz_risultati (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  partita_id INTEGER NOT NULL REFERENCES quiz_partite(id) ON DELETE CASCADE,
  posizione INTEGER NOT NULL,
  nome TEXT NOT NULL,
  punti INTEGER NOT NULL,
  corrette INTEGER NOT NULL,
  risposte INTEGER NOT NULL,
  riconoscimento TEXT NOT NULL DEFAULT '',
  meta TEXT NOT NULL DEFAULT '',
  salvato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS quiz_organizzatori (
  utente_id INTEGER PRIMARY KEY REFERENCES utenti(id) ON DELETE CASCADE,
  dal TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Impostazioni del sito decise dal direttivo (change quiz-annuale): oggi solo 'quiz_pulsante' = '1' o '0'.
CREATE TABLE IF NOT EXISTS impostazioni (
  chiave TEXT PRIMARY KEY,
  valore TEXT NOT NULL,
  aggiornato TEXT NOT NULL DEFAULT (datetime('now'))
);
