-- Change indici-database: indici per le query di ogni ora, per gli accessi e per le cancellazioni a cascata, e una
-- sola partita del quiz aperta. Applicata una sola volta per database dal workflow (change migrazioni-database).

-- se per un errore passato ci fossero due partite aperte, resta aperta la più recente (quella che il sito già usa)
UPDATE quiz_partite SET stato = 'chiusa'
WHERE stato = 'aperta' AND id <> (SELECT MAX(id) FROM quiz_partite WHERE stato = 'aperta');

CREATE INDEX IF NOT EXISTS utenti_email_minuscola ON utenti (lower(email));
CREATE INDEX IF NOT EXISTS richieste_email ON richieste (email, stato);
CREATE INDEX IF NOT EXISTS iscrizioni_utente ON iscrizioni (utente_id);
CREATE INDEX IF NOT EXISTS iscrizioni_email_ospite ON iscrizioni (lower(email_ospite)) WHERE utente_id IS NULL;
CREATE INDEX IF NOT EXISTS iscrizioni_passaggio ON iscrizioni (passaggio_id) WHERE passaggio_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS sessioni_utente ON sessioni (utente_id);
CREATE INDEX IF NOT EXISTS proposte_utente ON proposte (utente_id);
CREATE INDEX IF NOT EXISTS diario_evento ON diario (evento_id);
CREATE INDEX IF NOT EXISTS modifiche_foglio_utente ON modifiche_foglio (utente_id);
CREATE INDEX IF NOT EXISTS richieste_dati_utente ON richieste_dati (utente_id, stato);
CREATE INDEX IF NOT EXISTS avvisi_email_iscrizione ON avvisi_email (iscrizione_id);
CREATE INDEX IF NOT EXISTS avvisi_email_comunicazione ON avvisi_email (comunicazione_id) WHERE comunicazione_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS gradimenti_utente ON gradimenti (utente_id);
CREATE INDEX IF NOT EXISTS avvisami_utente ON avvisami (utente_id);
CREATE INDEX IF NOT EXISTS quiz_risultati_partita ON quiz_risultati (partita_id, posizione);
CREATE INDEX IF NOT EXISTS quiz_risultati_salvato ON quiz_risultati (salvato);
CREATE UNIQUE INDEX IF NOT EXISTS quiz_una_aperta ON quiz_partite (stato) WHERE stato = 'aperta';
