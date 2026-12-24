-- Subentri non confermati in tempo, cercati a ogni lettura degli eventi (change rifiniture-backend).
CREATE INDEX IF NOT EXISTS iscrizioni_conferma ON iscrizioni (conferma_entro) WHERE conferma_entro IS NOT NULL;
