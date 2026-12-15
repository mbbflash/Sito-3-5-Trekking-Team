# Proposal

## Why

Matteo (12 dicembre 2026), da amministratore, vuole vedere tutti gli account del sito, a quale socio
corrispondono e con quale metodo ciascuno entra (solo Google, solo password, Google + password). Oggi l'elenco
soci del direttivo mostra le etichette "password" e "Google", ma "password" compare anche per chi ha solo la
password temporanea mai usata, e non c'è un riepilogo né un filtro per metodo di accesso.

## What Changes

- **Colonna "Accesso"** nell'elenco soci del direttivo, con un'etichetta sola per socio calcolata dai dati che
  ci sono già (`ha_password`, `cambio_password`, collegamento Google):
  - *Mai entrato*: password temporanea mai cambiata e nessun Google;
  - *Solo password*;
  - *Solo Google* (con l'email Google visibile);
  - *Google + password*;
  - *Google, password temporanea*: Google collegato e una password temporanea generata dal direttivo non ancora cambiata.
- **Conteggi** per metodo sopra la tabella (soci attivi) e **filtro** per metodo accanto alla ricerca.
- **Ultimo accesso**: a ogni login riuscito (password o Google) il sito salva in `utenti` la data e il metodo
  usato (`ultimo_accesso`, `ultimo_metodo`). L'elenco soci li mostra ("12/12/2026 con Google"); chi non è mai
  entrato dopo questa change mostra "—". Matteo ha scelto questa opzione il 12 dicembre 2026.
- Si registra il login, non ogni visita: la sessione dura 30 giorni, quindi la data dice quando il socio ha
  fatto l'ultimo accesso, non l'ultima volta che ha aperto il sito. Così si aggiunge una sola scrittura per login
  (ben dentro il piano gratuito di D1) e nessuna per richiesta.
- L'API `/api/admin/soci` restituisce anche `ultimo_accesso` e `ultimo_metodo`; l'etichetta del metodo si
  calcola nel frontend, con una funzione condivisa e testata.
- L'informativa privacy dice che il sito registra data e metodo dell'ultimo accesso, visibili solo al direttivo.
- L'anteprima con dati finti mostra soci di esempio con tutti i metodi.

Fuori da questa change: il login con Instagram non è possibile (Meta l'ha chiuso per gli account personali a
dicembre 2024); quello con Facebook resta fuori.

## Impact

- Zone sensibili toccate e previste da questa change: **schema del database** (due colonne nuove in `utenti`) e
  **login** (la creazione della sessione aggiorna l'ultimo accesso). Nessun cambio a permessi, controlli sulla
  password o durata delle sessioni.
- Dopo il merge, prima della pubblicazione, va eseguito sul database di produzione e su quello di anteprima:

  ```sql
  ALTER TABLE utenti ADD COLUMN ultimo_accesso TEXT;
  ALTER TABLE utenti ADD COLUMN ultimo_metodo TEXT;
  ```

  (`wrangler d1 execute tre-quinti-db --remote --command "..."` e lo stesso sul database di anteprima; lo lancia
  Matteo, non un assistente.)
- Nessuna dipendenza nuova, nessun costo.

## Capabilities

### Modified Capabilities
- `gestione-direttivo`: metodi di accesso dei soci più chiari, con conteggi, filtro e ultimo accesso.
- `autenticazione`: il login riuscito registra data e metodo dell'ultimo accesso.
- `privacy`: l'informativa cita l'ultimo accesso.
