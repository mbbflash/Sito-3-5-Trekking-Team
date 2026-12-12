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
- L'API `/api/admin/soci` resta com'è: il calcolo è nel frontend, con una funzione condivisa e testata.
- L'anteprima con dati finti mostra soci di esempio con tutti i metodi.

Scartato per ora: la data dell'ultimo accesso, perché richiede una colonna nuova nel database; si può aggiungere
con una change separata. Il login con Instagram non è possibile (Meta l'ha chiuso per gli account personali a
dicembre 2024); quello con Facebook resta fuori da questa change.

## Impact

- Solo interfaccia del pannello direttivo e anteprima. Nessun cambio a login, sessioni, permessi o database,
  nessuna dipendenza nuova, nessun costo.

## Capabilities

### Modified Capabilities
- `gestione-direttivo`: metodi di accesso dei soci più chiari, con conteggi e filtro.
