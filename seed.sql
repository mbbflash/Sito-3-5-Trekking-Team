-- Contenuti iniziali presi dal vecchio sito (eseguire una volta, dopo schema.sql)
-- La cena ha date calcolate dal giorno del caricamento, così è sempre futura (change date-dati-prova).
INSERT INTO eventi (titolo, tipo, data, ora, ritrovo, difficolta, descrizione, aperto_non_soci, prezzo, scadenza) VALUES
('Cena di fine anno', 'evento', date('now', '+5 days'), '21:30', 'Pizzeria L''Arciere, Via La Nunziatina 14, Pisa', NULL,
 'Giropizza e birra incluse. Quiz, consegna degli "Oscar 3/5 2026" e brindisi a un altro anno di avventure.
Ritrovo direttamente in pizzeria: si chiede puntualità. Per chi è libero c''è un aperitivo prima di cena: orario e luogo nei gruppi.
Passaggi in auto per chi non ce l''ha: si organizzano nei gruppi.
Iscrizione una per persona; indica nelle note eventuali esigenze alimentari.
Mappa: https://maps.app.goo.gl/QVzu2zZE9XcezXF76', 1, 20, date('now', '+4 days')),
('Monte Fiocca', 'escursione', '2026-11-21', NULL, NULL, NULL, NULL, 0, NULL, NULL);
