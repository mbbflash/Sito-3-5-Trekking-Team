-- Collegamento automatico di Google per email (change accessi-chiusi-insieme): 0 dopo che il collegamento è stato
-- tolto, così al login successivo non torna da solo; torna 1 collegando Google dal Profilo o dal link d'invito.
ALTER TABLE utenti ADD COLUMN google_auto INTEGER NOT NULL DEFAULT 1;
