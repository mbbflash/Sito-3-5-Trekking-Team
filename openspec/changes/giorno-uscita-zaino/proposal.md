## Why

La mattina dell'escursione il socio cerca ora e luogo del ritrovo tra email, Telegram e pagina dell'evento, spesso con
poca rete. E la sera prima ci si chiede sempre cosa mettere nello zaino. Proposte 3 ("Il giorno dell'uscita") e 4
("Il tuo zaino") della pagina "Migliorie per l'area soci", scelte da Matteo il 15 dicembre 2026.

## What Changes

- In cima alla Bacheca, dalle 14 del giorno prima fino a fine giornata (ora italiana), una scheda "Il giorno
  dell'uscita" per ogni uscita a cui il socio è iscritto con il posto (non in lista d'attesa, non disdetto, uscita né
  annullata né rimandata): "Domani" o "Oggi", ora e luogo del ritrovo in grande (oppure "Vai direttamente alla
  partenza"), pulsante "Ritrovo su Maps", come viaggia (porta l'auto e quanti posti offre), link alla pagina
  dell'evento e, se il direttivo l'ha scritto, il **contatto per il giorno dell'uscita**.
- Campo nuovo "Contatto per il giorno dell'uscita" (nome e telefono, facoltativo) nel percorso dell'uscita del
  direttivo. Lo vede solo chi è iscritto, nella scheda del giorno: non va nell'elenco pubblico, nel calendario o nelle
  email.
- Dentro la scheda, per le escursioni, "Il tuo zaino": la lista di cose da portare della stagione dell'uscita, da
  spuntare. Le spunte restano nel telefono (localStorage) e si cancellano da sole dopo l'uscita.
- Il direttivo scrive le quattro liste (inverno, primavera, estate, autunno) in "Pagine del sito", card "Lista dello
  zaino", una voce per riga. Finché non le cambia valgono liste di partenza scritte nel codice.
- Due interruttori in "Funzioni del sito": "Il giorno dell'uscita in Bacheca" e "Lista dello zaino" (accesi di
  partenza).
- Resta fuori: i nomi dei compagni d'auto (gli equipaggi sono un calcolo del pannello del direttivo che cambia fino
  all'ultimo e che i soci oggi non vedono), il meteo (lo scrive il presidente), notifiche push.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `area-soci`: scheda "Il giorno dell'uscita" e lista dello zaino in Bacheca.
- `gestione-direttivo`: contatto per il giorno dell'uscita e liste dello zaino.
- `privacy`: contatto del giorno e spunte dello zaino nell'informativa.

## Impact

- **Schema del database** (zona sensibile, prevista da questa change): colonna `eventi.contatto_giorno` in
  `schema.sql` e migrazione nuova col primo numero libero su `main` al merge. Le liste dello zaino stanno nella
  tabella `impostazioni` già esistente (chiave `zaino`).
- Worker: `GET /api/mie` restituisce anche `contatto_giorno` (solo per le proprie iscrizioni), `GET /api/zaino` per i
  soci, `GET`/`PUT /api/admin/zaino` per il direttivo; salvataggio del campo nuovo in `POST /api/admin/eventi`.
- Frontend: Bacheca, percorso dell'uscita, Pagine del sito, server finto dell'anteprima.
- **Dati personali**: il contatto è un nome e un telefono scritti dal direttivo (di solito un accompagnatore che lo
  sceglie), mostrati solo agli iscritti dell'uscita; l'informativa lo dice. Le spunte dello zaino non lasciano il
  telefono. Nessun cambio a login, permessi, workflow o Cloudflare. Nessuna dipendenza. Piano gratuito: una lettura
  in più all'apertura della Bacheca, nessuna scrittura per i soci.
