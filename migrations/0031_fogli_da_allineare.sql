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
