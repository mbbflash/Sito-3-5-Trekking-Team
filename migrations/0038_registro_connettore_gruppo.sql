-- Invii a un gruppo di persone fatti dal connettore, per il tetto di uno ogni 10 minuti (change connettore-limiti-e-contatti).
ALTER TABLE registro_connettore ADD COLUMN gruppo INTEGER NOT NULL DEFAULT 0;
