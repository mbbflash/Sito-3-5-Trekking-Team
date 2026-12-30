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
  socio INTEGER NOT NULL DEFAULT 1,          -- 1 = iscritto al Libro Soci (change persone-email-ruoli)
  scadenza TEXT,                             -- scadenza della tessera dal Libro Soci, AAAA-MM-GG (change strumenti-direttivo)
  numero_tessera TEXT,                       -- numero di tessera dal Libro Soci
  ritrovo_abituale TEXT,                     -- deciso dal direttivo, per le auto delle uscite
  passaggio_abituale INTEGER REFERENCES utenti(id) ON DELETE SET NULL, -- socio con cui viaggia di solito
  nascondi_compagni INTEGER NOT NULL DEFAULT 0, -- 1 = non nominato tra i compagni di viaggio degli altri (change area-socio-arricchita)
  avatar TEXT, -- codice dell'escursionista disegnato (formato del quiz), NULL = iniziali (change area-socio-arricchita)
  -- preferenze per le auto e contatto di emergenza, scelti dal socio nel Profilo; mai nei fogli Google
  auto_abituale INTEGER NOT NULL DEFAULT 0,  -- 1 = di solito viene con la sua auto
  posti_abituali INTEGER,                    -- posti liberi di solito (0-8), NULL = mai indicato
  zona_partenza TEXT,                        -- "Parto da", zona o comune (60 caratteri)
  emergenza_nome TEXT,                       -- persona da avvisare durante un'uscita (80 caratteri)
  emergenza_telefono TEXT,                   -- suo telefono (30 caratteri); cancellati 30 giorni dopo la disattivazione
  calendario_token TEXT,                     -- codice del link al calendario personale (change calendario-personale)
  -- change area-soci-nuove-funzioni: email non essenziali scelte nel Profilo e codice del link "Porta un amico"
  email_promemoria INTEGER NOT NULL DEFAULT 1, -- 0 = niente promemoria della sera prima
  email_novita INTEGER NOT NULL DEFAULT 0,   -- 1 = riepilogo "Nuovi eventi" del lunedì (solo se chiesto)
  codice_amico TEXT,                         -- 8 caratteri casuali, creato alla prima apertura della card
  disattivato TEXT,                          -- quando attivo è passato a 0, UTC (change soglia-foglio-soci)
  disattivato_da TEXT,                       -- 'direttivo' | 'foglio', vuoto se attivo (change disattivazioni-del-direttivo)
  google_auto INTEGER NOT NULL DEFAULT 1     -- 0 = Google non si collega più da solo per email (change accessi-chiusi-insieme)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_utenti_calendario ON utenti(calendario_token);
CREATE UNIQUE INDEX IF NOT EXISTS idx_utenti_codice_amico ON utenti(codice_amico);
CREATE INDEX IF NOT EXISTS utenti_email_minuscola ON utenti (lower(email)); -- accesso con l'email in minuscolo (change indici-database)

-- Email in più di una persona, oltre alla principale utenti.email (change persone-email-ruoli). Sempre in minuscolo;
-- un indirizzo appartiene a una sola persona, contando anche le principali (controllo nel codice).
CREATE TABLE IF NOT EXISTS email_utenti (
  email TEXT PRIMARY KEY,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS email_utenti_utente ON email_utenti (utente_id);
-- Email tolte dal pannello (change foglio-soci-email-tolte): la sincronizzazione non le rimette e non ne fa un account.
CREATE TABLE IF NOT EXISTS email_tolte (
  email TEXT PRIMARY KEY,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  tolta_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS email_tolte_utente ON email_tolte (utente_id);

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
  foglio_stato TEXT NOT NULL DEFAULT 'in_attesa', -- 'ok' | 'errore' | 'in_attesa' | 'in_corso:<scadenza ms>'
  foglio_errore TEXT,
  deciso TEXT,                               -- quando è stata approvata o rifiutata
  google_sub TEXT,                           -- account Google della richiesta (change accesso-google)
  google_email TEXT,
  aics TEXT,                                 -- quando è stata segnata fatta sul portale AICS (change attivazione-assicurazione-aics)
  aics_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL, -- chi l'ha segnata
  pagamento TEXT NOT NULL DEFAULT 'bonifico', -- 'bonifico' | 'paypal' (change rinnovo-con-ricevuta)
  amico_di INTEGER REFERENCES utenti(id) ON DELETE SET NULL -- socio che l'ha invitato (change area-soci-nuove-funzioni)
);
CREATE INDEX IF NOT EXISTS richieste_email ON richieste (email, stato);

CREATE TABLE IF NOT EXISTS eventi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titolo TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'escursione',   -- 'escursione' | 'evento'
  data TEXT NOT NULL,                        -- YYYY-MM-DD
  prezzo REAL,
  scadenza TEXT,                             -- ultimo giorno per iscriversi
  pagina TEXT,                               -- blocchi della pagina dell'uscita (JSON)
  pagina_pubblicata INTEGER NOT NULL DEFAULT 0,
  pagina_bozza TEXT,                         -- blocchi in modifica, NULL = uguale a pagina (change pagine-modificabili)
  in_modifica_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL, -- ultimo salvataggio della bozza (change storico-pagine)
  in_modifica_dal TEXT,
  ora TEXT,                                  -- HH:MM ritrovo
  ritrovo TEXT,
  difficolta TEXT,                           -- T / E / EE
  km REAL,
  dislivello INTEGER,
  descrizione TEXT,
  posti INTEGER,
  aperto_non_soci INTEGER NOT NULL DEFAULT 0,
  lista_attesa TEXT NOT NULL DEFAULT 'no',     -- 'no' | 'tutti' | 'soci' (change lista-attesa)
  conferma_subentro INTEGER NOT NULL DEFAULT 0, -- 1 = chi subentra conferma entro 24 ore
  stato TEXT NOT NULL DEFAULT '',              -- '' | 'rimandata' | 'annullata' (change strumenti-direttivo)
  bozza INTEGER NOT NULL DEFAULT 0,            -- 1 = visibile solo al direttivo (change uscite-guidate)
  auto_salvate TEXT,                           -- quando sono state salvate le auto in viaggi_auto (change area-socio-arricchita)
  presenze_controllate TEXT,                   -- quando il direttivo ha premuto "Presenze a posto" (change registro-presenze)
  presenze_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL, -- chi l'ha premuto
  promemoria_presenze TEXT,                    -- quando è partito il promemoria delle presenze al direttivo
  ore REAL,                                    -- ore di cammino, per il foglio Wrapped (change wrapped-dal-sito)
  wrapped_scritto TEXT,                        -- ultima scrittura riuscita delle presenze nel foglio Wrapped
  contatto_giorno TEXT,                        -- nome e telefono per il giorno dell'uscita, solo agli iscritti (change giorno-uscita-zaino)
  annunciato TEXT,                             -- quando è finito nel riepilogo "Nuovi eventi" (change area-soci-nuove-funzioni)
  iscrizioni_dal TEXT,                         -- apertura delle iscrizioni, istante UTC; NULL = aperte (change avvisami-iscrizioni)
  percorso_dati TEXT,                          -- partenza, ore e traccia scritte nelle box, JSON (change uscita-dalle-box)
  partiti TEXT                                 -- giorno dell'evento in cui è stato premuto "Partiamo" (change iscrizioni-e-presenze-ferme)
);

-- Uscite visibili a pubblico e soci (change uscite-guidate): ogni query fuori dal pannello del direttivo legge da qui.
CREATE VIEW IF NOT EXISTS eventi_pubblicati AS SELECT * FROM eventi WHERE bozza = 0;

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
  confermato INTEGER NOT NULL DEFAULT 0,     -- non più usata: sostituita da assente (change registro-presenze)
  nota_direttivo TEXT,                       -- mai mostrata al socio
  disdetto TEXT,                             -- quando il direttivo l'ha segnato come disdetto (UTC)
  partenza INTEGER NOT NULL DEFAULT 0,       -- 1 = va direttamente alla partenza
  passaggio_id INTEGER REFERENCES iscrizioni(id) ON DELETE SET NULL, -- auto scelta solo per questa uscita
  assente INTEGER NOT NULL DEFAULT 0,        -- 1 = il direttivo l'ha segnato assente (change registro-presenze)
  amico_di INTEGER REFERENCES utenti(id) ON DELETE SET NULL, -- socio che ha invitato l'ospite (change area-soci-nuove-funzioni)
  da_verificare INTEGER NOT NULL DEFAULT 0,  -- 1 = ospite che non ha ancora confermato il posto dall'email (change ospite-conferma-posto)
  verifica_entro TEXT,                       -- fino a quando può confermare (UTC), scritto quando l'email è partita
  UNIQUE(evento_id, utente_id)
);
CREATE INDEX IF NOT EXISTS iscrizioni_coda ON iscrizioni(evento_id, in_attesa, creato);
-- change indici-database: iscrizioni di un socio, ospiti cercati per email, cascata del passaggio in auto
CREATE INDEX IF NOT EXISTS iscrizioni_utente ON iscrizioni (utente_id);
CREATE INDEX IF NOT EXISTS iscrizioni_email_ospite ON iscrizioni (lower(email_ospite)) WHERE utente_id IS NULL;
CREATE INDEX IF NOT EXISTS iscrizioni_passaggio ON iscrizioni (passaggio_id) WHERE passaggio_id IS NOT NULL;
-- change rifiniture-backend: subentri non confermati in tempo, cercati a ogni lettura degli eventi
CREATE INDEX IF NOT EXISTS iscrizioni_conferma ON iscrizioni (conferma_entro) WHERE conferma_entro IS NOT NULL;

CREATE TABLE IF NOT EXISTS sessioni (
  token TEXT PRIMARY KEY,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  scadenza INTEGER NOT NULL,
  -- change sessioni-protette: rinnovo per inattività e "Dispositivi collegati" del Profilo (ms, come scadenza)
  creata INTEGER,
  ultimo_uso INTEGER,
  dispositivo TEXT,                           -- etichetta come "Chrome su Android", mai lo User-Agent intero
  metodo TEXT                                 -- 'password' | 'google'
);
CREATE INDEX IF NOT EXISTS sessioni_utente ON sessioni (utente_id);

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
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  -- change area-soci-nuove-funzioni: 'nuova' | 'pubblicata' (votabile dai soci) | 'chiusa' | 'realizzata'
  stato TEXT NOT NULL DEFAULT 'nuova',
  deciso TEXT                                -- ultimo cambio di stato (UTC)
);
CREATE INDEX IF NOT EXISTS proposte_utente ON proposte (utente_id);

-- Voti dei soci alle idee pubblicate (change area-soci-nuove-funzioni): si mostrano solo i totali, mai chi ha votato.
CREATE TABLE IF NOT EXISTS voti_idee (
  proposta_id INTEGER NOT NULL REFERENCES proposte(id) ON DELETE CASCADE,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (proposta_id, utente_id)
);
CREATE INDEX IF NOT EXISTS voti_idee_utente ON voti_idee (utente_id);

-- Diario privato del socio, una nota per uscita (change area-soci-nuove-funzioni): mai letto dal direttivo.
CREATE TABLE IF NOT EXISTS diario (
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  testo TEXT NOT NULL,                       -- al massimo 500 caratteri
  aggiornato TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (utente_id, evento_id)
);
CREATE INDEX IF NOT EXISTS diario_evento ON diario (evento_id);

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
CREATE INDEX IF NOT EXISTS modifiche_foglio_utente ON modifiche_foglio (utente_id);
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
-- una sola partita aperta alla volta (change indici-database)
CREATE UNIQUE INDEX IF NOT EXISTS quiz_una_aperta ON quiz_partite (stato) WHERE stato = 'aperta';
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
CREATE INDEX IF NOT EXISTS quiz_risultati_partita ON quiz_risultati (partita_id, posizione);
CREATE INDEX IF NOT EXISTS quiz_risultati_salvato ON quiz_risultati (salvato);
CREATE TABLE IF NOT EXISTS quiz_organizzatori (
  utente_id INTEGER PRIMARY KEY REFERENCES utenti(id) ON DELETE CASCADE,
  dal TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Differenze tra foglio Wrapped e sito che il direttivo ha scelto di ignorare (change wrapped-dal-sito).
-- La chiave contiene la data e il nome senza maiuscole e accenti; si cancella dopo 24 mesi.
CREATE TABLE IF NOT EXISTS wrapped_ignorate (
  chiave TEXT PRIMARY KEY,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);

-- Impostazioni del sito decise dal direttivo, una riga per chiave (change quiz-annuale): pulsante del quiz,
-- parola e protezione della beta, interruttori e altri valori salvati dal pannello.
CREATE TABLE IF NOT EXISTS impostazioni (
  chiave TEXT PRIMARY KEY,
  valore TEXT NOT NULL,
  aggiornato TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Dati del direttivo sul socio (change strumenti-direttivo): tessera cartacea e nota interna, mai mostrati al socio.
CREATE TABLE IF NOT EXISTS schede_soci (
  utente_id INTEGER PRIMARY KEY REFERENCES utenti(id) ON DELETE CASCADE,
  tessera_preparata INTEGER NOT NULL DEFAULT 0,
  tessera_consegnata INTEGER NOT NULL DEFAULT 0,
  nota TEXT,
  aggiornato TEXT NOT NULL DEFAULT (datetime('now')),
  aggiornato_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);

-- Solleciti di rinnovo della tessera; la pulizia giornaliera li cancella dopo 24 mesi.
CREATE TABLE IF NOT EXISTS solleciti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  canale TEXT NOT NULL,                      -- 'whatsapp' | 'telegram' | 'email' | 'voce' | 'email_gruppo'
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS solleciti_utente ON solleciti(utente_id, creato);

-- Registro delle modifiche del direttivo (chi e quando), senza il testo delle note; cancellato dopo 24 mesi.
CREATE TABLE IF NOT EXISTS registro_direttivo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  azione TEXT NOT NULL,
  oggetto TEXT NOT NULL,
  dettaglio TEXT,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS registro_creato ON registro_direttivo(creato);

-- Richieste del socio sui propri dati personali, gestite a mano dal direttivo (change area-socio-arricchita).
-- Le gestite si cancellano dopo 24 mesi; il registro dice chi l'ha gestita, mai il testo.
CREATE TABLE IF NOT EXISTS richieste_dati (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('cancellazione', 'correzione', 'copia', 'altro')),
  testo TEXT,                                -- facoltativo, al massimo 1000 caratteri
  stato TEXT NOT NULL DEFAULT 'aperta',      -- 'aperta' | 'gestita'
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  gestita TEXT,                              -- quando è stata segnata come gestita (UTC)
  gestita_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS richieste_dati_utente ON richieste_dati (utente_id, stato);
CREATE INDEX IF NOT EXISTS richieste_dati_stato ON richieste_dati (stato, creato);

-- Auto delle uscite passate, salvate una volta dalla pulizia notturna (change area-socio-arricchita): solo coppie
-- autista e passeggero tra soci, mai ospiti. Servono ai compagni di viaggio di "Le mie uscite".
CREATE TABLE IF NOT EXISTS viaggi_auto (
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  autista_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  passeggero_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  PRIMARY KEY (evento_id, passeggero_id)
);
CREATE INDEX IF NOT EXISTS viaggi_auto_autista ON viaggi_auto (autista_id);
CREATE INDEX IF NOT EXISTS viaggi_auto_passeggero ON viaggi_auto (passeggero_id);

-- Coppie di persone segnate dal direttivo come "non doppioni" (change doppioni-scartati).
CREATE TABLE IF NOT EXISTS doppioni_scartati (
  a INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,  -- sempre l'id più piccolo
  b INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (a, b),
  CHECK (a < b)
);

-- Pagine del sito a blocchi modificabili dal direttivo (change pagine-modificabili). Le pagine di base senza riga
-- mostrano il contenuto di partenza scritto nel codice (src/shared/pagine-predefinite.ts).
CREATE TABLE IF NOT EXISTS pagine (
  slug TEXT PRIMARY KEY,                     -- 'home', 'associazione', ... o indirizzo di una pagina nuova
  titolo TEXT NOT NULL,
  bozza TEXT,                                -- blocchi JSON in modifica, NULL = uguale alla pubblicata
  pubblicata TEXT,                           -- blocchi JSON visibili, NULL = mai pubblicata
  di_base INTEGER NOT NULL DEFAULT 0,        -- 1 = pagina del sito che non si può eliminare
  nel_menu INTEGER NOT NULL DEFAULT 0,
  ordine INTEGER NOT NULL DEFAULT 0,
  versione INTEGER NOT NULL DEFAULT 0,       -- cresce a ogni salvataggio: serve per accorgersi di modifiche altrui
  modificata TEXT,
  modificata_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  pubblicata_il TEXT,
  pubblicata_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);

-- Versioni pubblicate delle pagine del sito ('pagina', rif = slug) e delle uscite ('uscita', rif = id), con chi le
-- ha pubblicate (change storico-pagine). Tenute 24 mesi, sempre le ultime 10 di ogni pagina.
CREATE TABLE IF NOT EXISTS versioni_pagine (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,                        -- 'pagina' | 'uscita'
  rif TEXT NOT NULL,
  titolo TEXT NOT NULL,
  blocchi TEXT NOT NULL,                     -- blocchi JSON pubblicati
  nota TEXT,                                 -- facoltativa, al massimo 200 caratteri
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS versioni_rif ON versioni_pagine(tipo, rif, id);

-- Fogli Google degli iscritti, uno per uscita, creati dal sito in un Drive condiviso (change fogli-iscritti-uscite).
CREATE TABLE IF NOT EXISTS fogli_uscite (
  evento_id INTEGER PRIMARY KEY REFERENCES eventi(id) ON DELETE CASCADE,
  file_id TEXT,                              -- id del foglio Google, NULL finché non è creato
  nome TEXT,                                 -- nome dato al file: si rinomina se cambiano titolo, data o stato
  occupato_fino TEXT,                        -- un solo aggiornamento alla volta per uscita (UTC)
  da_rifare INTEGER NOT NULL DEFAULT 0,      -- un cambiamento è arrivato durante un aggiornamento
  errore TEXT,                               -- ultimo errore, NULL se l'ultimo aggiornamento è riuscito
  aggiornato TEXT                            -- ultimo aggiornamento riuscito (UTC)
);

-- Uscite da riallineare sui fogli Google degli iscritti (change fogli-da-allineare): le segnano i trigger qui sotto
-- quando cambia un dato che finisce nel foglio, le prende il Worker dopo ogni richiesta che scrive e al giro orario.
CREATE TABLE IF NOT EXISTS fogli_da_allineare (
  evento_id INTEGER PRIMARY KEY,
  dal TEXT NOT NULL DEFAULT (datetime('now'))   -- primo cambiamento non ancora allineato (UTC)
);

CREATE TRIGGER IF NOT EXISTS fogli_iscrizione_nuova AFTER INSERT ON iscrizioni
BEGIN
  INSERT OR IGNORE INTO fogli_da_allineare (evento_id) VALUES (NEW.evento_id);
END;

CREATE TRIGGER IF NOT EXISTS fogli_iscrizione_tolta AFTER DELETE ON iscrizioni
BEGIN
  INSERT OR IGNORE INTO fogli_da_allineare (evento_id) VALUES (OLD.evento_id);
END;

-- solo le colonne che il foglio mostra: presenze, note del direttivo e passaggi in auto non lo cambiano
CREATE TRIGGER IF NOT EXISTS fogli_iscrizione_cambiata AFTER UPDATE ON iscrizioni
WHEN OLD.evento_id IS NOT NEW.evento_id OR OLD.utente_id IS NOT NEW.utente_id
  OR OLD.nome_ospite IS NOT NEW.nome_ospite OR OLD.email_ospite IS NOT NEW.email_ospite
  OR OLD.telefono_ospite IS NOT NEW.telefono_ospite OR OLD.auto IS NOT NEW.auto
  OR OLD.posti_auto IS NOT NEW.posti_auto OR OLD.note IS NOT NEW.note OR OLD.creato IS NOT NEW.creato
  OR OLD.in_attesa IS NOT NEW.in_attesa OR OLD.disdetto IS NOT NEW.disdetto OR OLD.partenza IS NOT NEW.partenza
BEGIN
  INSERT OR IGNORE INTO fogli_da_allineare (evento_id) VALUES (NEW.evento_id);
  INSERT OR IGNORE INTO fogli_da_allineare (evento_id) VALUES (OLD.evento_id);
END;

-- nome, contatti e quota di un socio compaiono nei fogli di tutte le uscite a cui è iscritto
CREATE TRIGGER IF NOT EXISTS fogli_socio_cambiato AFTER UPDATE ON utenti
WHEN OLD.nome IS NOT NEW.nome OR OLD.cognome IS NOT NEW.cognome OR OLD.email IS NOT NEW.email
  OR OLD.telefono IS NOT NEW.telefono OR OLD.scadenza IS NOT NEW.scadenza OR OLD.quota_anno IS NOT NEW.quota_anno
  OR OLD.zona_partenza IS NOT NEW.zona_partenza
BEGIN
  INSERT OR IGNORE INTO fogli_da_allineare (evento_id) SELECT evento_id FROM iscrizioni WHERE utente_id = NEW.id;
END;

-- titolo, data e stato danno il nome al file; un'uscita che esce dalla bozza ha il suo primo foglio
CREATE TRIGGER IF NOT EXISTS fogli_uscita_cambiata AFTER UPDATE ON eventi
WHEN OLD.titolo IS NOT NEW.titolo OR OLD.data IS NOT NEW.data OR OLD.stato IS NOT NEW.stato
  OR OLD.bozza IS NOT NEW.bozza
BEGIN
  INSERT OR IGNORE INTO fogli_da_allineare (evento_id) VALUES (NEW.id);
END;

-- Avvisi email agli iscritti: subentro dalla lista d'attesa, uscita annullata, rimandata, di nuovo in programma o
-- cambiata (change avvisi-email-iscritti). Solo riferimenti: destinatario e testo si leggono all'invio.
CREATE TABLE IF NOT EXISTS avvisi_email (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  iscrizione_id INTEGER NOT NULL REFERENCES iscrizioni(id) ON DELETE CASCADE,
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,                         -- 'subentro' | 'annullata' | 'rimandata' | 'in_programma' | 'cambio' | 'iscrizione' | 'modifica' | 'promemoria' | 'comunicazione'
  stato TEXT NOT NULL DEFAULT 'in_coda',      -- 'in_coda' | 'inviato' | 'saltato' | 'errore'
  tentativi INTEGER NOT NULL DEFAULT 0,
  errore TEXT,                                -- codice tecnico dell'ultimo errore, mai indirizzi o nomi
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  inviato TEXT,
  -- testo scritto dal direttivo, solo per il tipo 'comunicazione' (change comunicazioni-dal-sito)
  comunicazione_id INTEGER REFERENCES comunicazioni(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS avvisi_email_stato ON avvisi_email (stato, id);
CREATE INDEX IF NOT EXISTS avvisi_email_evento ON avvisi_email (evento_id, tipo);
CREATE INDEX IF NOT EXISTS avvisi_email_iscrizione ON avvisi_email (iscrizione_id);
CREATE INDEX IF NOT EXISTS avvisi_email_comunicazione ON avvisi_email (comunicazione_id) WHERE comunicazione_id IS NOT NULL;

-- Comunicazioni del direttivo ai partecipanti di un'uscita inviate dal sito (change comunicazioni-dal-sito):
-- oggetto e testo finché le email non sono partite, cancellati dopo 30 giorni. Mai indirizzi.
CREATE TABLE IF NOT EXISTS comunicazioni (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  oggetto TEXT NOT NULL,
  testo TEXT NOT NULL,
  autore_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS comunicazioni_evento ON comunicazioni (evento_id, creato);

-- Rinnovi della tessera con la ricevuta caricata dal socio (change rinnovo-con-ricevuta). Un solo rinnovo
-- 'da_controllare' per socio; la pulizia giornaliera cancella riga e file 12 mesi dopo la decisione.
CREATE TABLE IF NOT EXISTS rinnovi (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  tessera TEXT NOT NULL,                      -- 'partecipante' | 'sostenitore'
  pagamento TEXT NOT NULL,                    -- 'bonifico' | 'paypal'
  ricevuta TEXT,                              -- chiave R2 (ricevute/rinnovi/...), mai pubblica; NULL con il freno R2
  stato TEXT NOT NULL DEFAULT 'da_controllare', -- 'da_controllare' | 'registrato' | 'scartato'
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  deciso TEXT,
  deciso_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS rinnovi_stato ON rinnovi (stato, creato);
CREATE INDEX IF NOT EXISTS rinnovi_utente ON rinnovi (utente_id, creato);

-- Gradimento dopo le uscite (change gradimento-uscite): un voto da 1 a 5 e una nota facoltativa per socio e uscita.
-- Il direttivo vede solo medie e note senza nomi; utente_id serve a evitare il doppio voto e la pulizia notturna lo
-- cancella 30 giorni dopo l'uscita.
CREATE TABLE IF NOT EXISTS gradimenti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  utente_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  voto INTEGER NOT NULL CHECK (voto BETWEEN 1 AND 5),
  nota TEXT NOT NULL DEFAULT '',
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  aggiornato TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (evento_id, utente_id)
);
CREATE INDEX IF NOT EXISTS gradimenti_utente ON gradimenti (utente_id);

-- Change email-conferme-iscrizioni: email di conferma che non hanno più un'iscrizione a cui appoggiarsi (disdetta) o
-- che non riguardano un'uscita (ricevuta della richiesta di adesione). Destinatario e dati restano solo finché l'email
-- non parte, poi diventano NULL; le righe si cancellano dopo 30 giorni.
CREATE TABLE IF NOT EXISTS email_conferme (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,                         -- 'disdetta' | 'adesione' | 'novita' (riepilogo Nuovi eventi)
  destinatario TEXT,
  dati TEXT,                                  -- JSON con solo quello che serve al testo
  stato TEXT NOT NULL DEFAULT 'in_coda',      -- 'in_coda' | 'inviato' | 'saltato' | 'errore'
  tentativi INTEGER NOT NULL DEFAULT 0,
  errore TEXT,                                -- codice tecnico dell'ultimo errore, mai indirizzi o nomi
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  inviato TEXT
);
CREATE INDEX IF NOT EXISTS email_conferme_stato ON email_conferme (stato, id);
-- Registro degli errori del sito (change errori-e-riepilogo), tenuto 90 giorni.
CREATE TABLE IF NOT EXISTS errori_sito (
  giorno TEXT NOT NULL,                       -- AAAA-MM-GG, ora italiana
  origine TEXT NOT NULL,                      -- 'browser' | 'server'
  messaggio TEXT NOT NULL,
  pagina TEXT NOT NULL DEFAULT '',
  volte INTEGER NOT NULL DEFAULT 1,
  primo INTEGER NOT NULL,                     -- millisecondi
  ultimo INTEGER NOT NULL,
  PRIMARY KEY (giorno, origine, messaggio, pagina)
);
CREATE INDEX IF NOT EXISTS errori_sito_primo ON errori_sito (primo);

-- Badge speciali del direttivo e riconoscimenti ai soci (change livelli-badge-sfide).
CREATE TABLE IF NOT EXISTS badge_speciali (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,                        -- al massimo 40 caratteri
  descrizione TEXT NOT NULL DEFAULT '',      -- al massimo 200 caratteri
  icona TEXT NOT NULL,                       -- nome di un'icona del set del sito
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  creato_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS riconoscimenti (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  badge_id INTEGER REFERENCES badge_speciali(id) ON DELETE CASCADE,
  punti INTEGER CHECK (punti IS NULL OR (punti BETWEEN 1 AND 500)),
  motivo TEXT NOT NULL,                      -- visibile al socio, al massimo 200 caratteri, mai nel registro
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  creato_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  CHECK ((badge_id IS NULL) <> (punti IS NULL))
);
CREATE INDEX IF NOT EXISTS riconoscimenti_utente ON riconoscimenti (utente_id);
CREATE UNIQUE INDEX IF NOT EXISTS riconoscimenti_badge ON riconoscimenti (utente_id, badge_id) WHERE badge_id IS NOT NULL;

-- Richieste "Avvisami" all'apertura delle iscrizioni (change avvisami-iscrizioni): una email per socio e uscita,
-- righe cancellate dalla pulizia giornaliera dopo l'uscita.
CREATE TABLE IF NOT EXISTS avvisami (
  evento_id INTEGER NOT NULL REFERENCES eventi(id) ON DELETE CASCADE,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  stato TEXT NOT NULL DEFAULT 'in_coda',      -- 'in_coda' | 'inviato' | 'errore'
  tentativi INTEGER NOT NULL DEFAULT 0,
  errore TEXT,                                -- codice tecnico dell'ultimo errore, mai indirizzi o nomi
  inviato TEXT,
  PRIMARY KEY (evento_id, utente_id)
);
CREATE INDEX IF NOT EXISTS avvisami_utente ON avvisami (utente_id);
CREATE INDEX IF NOT EXISTS avvisami_stato ON avvisami (stato);

-- Connettore per assistenti AI del direttivo (change connettore-mcp-direttivo). Il registro delle chiamate dice chi,
-- con quale app, quale strumento, parametri ed esito, mai i dati restituiti; si cancella dopo 12 mesi.
CREATE TABLE IF NOT EXISTS registro_connettore (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  client TEXT,
  strumento TEXT NOT NULL,
  livello TEXT NOT NULL,
  parametri TEXT,
  esito TEXT NOT NULL,
  stato INTEGER,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  gruppo INTEGER NOT NULL DEFAULT 0 -- 1 = ha mandato email a un gruppo di persone (al massimo una ogni 10 minuti)
);
CREATE INDEX IF NOT EXISTS registro_connettore_creato ON registro_connettore (creato);
CREATE INDEX IF NOT EXISTS registro_connettore_utente ON registro_connettore (utente_id, creato);

-- Collegamenti degli assistenti, uno per persona e app, con il permesso scelto: token e client restano nella libreria
-- OAuth (KV). Senza la riga il collegamento non vale, anche se il token non è ancora scaduto.
CREATE TABLE IF NOT EXISTS collegamenti_connettore (
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL,
  client TEXT NOT NULL,
  permesso TEXT NOT NULL CHECK (permesso IN ('lettura', 'modifiche')),
  creato INTEGER NOT NULL,
  ultimo_uso INTEGER,
  PRIMARY KEY (utente_id, client_id)
);

-- Anteprime delle modifiche importanti e conferme nel sito (irreversibili, accessi, soldi, email, contatti): codice salvato come hash,
-- 10 minuti, una volta sola; le righe si cancellano un giorno dopo la scadenza.
CREATE TABLE IF NOT EXISTS conferme_connettore (
  codice TEXT PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('anteprima', 'sito')),
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  strumento TEXT NOT NULL,
  impronta TEXT NOT NULL,
  parametri TEXT,
  riepilogo TEXT NOT NULL,
  stato TEXT NOT NULL DEFAULT 'attesa' CHECK (stato IN ('attesa', 'eseguita', 'annullata', 'errore')),
  esito TEXT,
  scade INTEGER NOT NULL,
  da_ritirare INTEGER NOT NULL DEFAULT 0 -- 1 = lettura approvata nel sito, dati non ancora presi dall'assistente
);
CREATE INDEX IF NOT EXISTS conferme_connettore_scade ON conferme_connettore (scade);

-- Scritture normali del connettore annullabili per 10 minuti: stato di prima e di dopo.
CREATE TABLE IF NOT EXISTS modifiche_connettore (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  utente_id INTEGER NOT NULL REFERENCES utenti(id) ON DELETE CASCADE,
  strumento TEXT NOT NULL,
  prima TEXT NOT NULL,
  dopo TEXT NOT NULL,
  annullata INTEGER NOT NULL DEFAULT 0,
  scade INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS modifiche_connettore_scade ON modifiche_connettore (scade);

-- Ricevute di erogazione liberale e di quota emesse a mano dal direttivo (change ricevute-direttivo): si salvano i
-- dati stampati, il PDF si rigenera. Il numero è il successivo della serie tipo+anno, l'indice unico vieta i doppioni.
-- Una ricevuta non si cancella né si modifica: si annulla con un motivo. La pulizia la toglie dopo 10 anni.
CREATE TABLE IF NOT EXISTS ricevute (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,                 -- 'donazione' | 'quota'
  anno INTEGER NOT NULL,              -- anno della data di emissione (Roma)
  numero INTEGER NOT NULL,            -- progressivo nella serie tipo+anno
  emessa TEXT NOT NULL,               -- AAAA-MM-GG, data di emissione (Roma)
  versamento TEXT NOT NULL,           -- AAAA-MM-GG
  importo_cent INTEGER NOT NULL,
  mezzo TEXT NOT NULL,                -- 'bonifico' | 'carta' | 'assegno' | 'contanti'
  nome TEXT NOT NULL,
  cognome TEXT NOT NULL,
  codice_fiscale TEXT,
  indirizzo TEXT,
  utente_id INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  numero_tessera TEXT,
  tessera TEXT,                       -- quota: 'partecipante' | 'sostenitore'
  anno_sociale TEXT,                  -- quota: '2026/27'
  altri_soci TEXT,                    -- quota: JSON [{nome, tessera}] per le quote multiple
  delibera TEXT,                      -- quota: data della delibera delle quote stampata (AAAA-MM-GG)
  presidente TEXT NOT NULL,
  firma TEXT,                         -- chiave R2 della firma in uso all'emissione
  emessa_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  creato TEXT NOT NULL DEFAULT (datetime('now')),
  annullata TEXT,
  annullata_da INTEGER REFERENCES utenti(id) ON DELETE SET NULL,
  motivo TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS ricevute_numero ON ricevute (tipo, anno, numero);
CREATE INDEX IF NOT EXISTS ricevute_utente ON ricevute (utente_id);

-- Uscite nel Google Calendar del direttivo (change calendario-direttivo): cosa risulta già mandato a Google.
-- Niente chiave esterna: la riga resta dopo l'eliminazione dell'uscita, serve a togliere l'evento dal calendario.
CREATE TABLE IF NOT EXISTS calendario_direttivo (
  evento_id INTEGER PRIMARY KEY,
  calendario TEXT NOT NULL,           -- ID del Google Calendar che contiene l'evento
  data TEXT NOT NULL,                 -- giorno dell'uscita (YYYY-MM-DD) all'ultimo tentativo
  impronta TEXT,                      -- JSON dell'ultimo evento mandato, invitati compresi; NULL = mai riuscito
  occupato_fino TEXT,                 -- blocco di un aggiornamento in corso (UTC)
  errore TEXT,
  aggiornato TEXT                     -- ultimo invio riuscito (UTC)
);
