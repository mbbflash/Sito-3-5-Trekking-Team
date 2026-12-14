## Why

Il sito decide se un socio è "in regola" in due modi diversi. Il bollino dell'area soci, il conteggio "N in regola"
del direttivo e il pulsante degli inviti a tutti i soci mai entrati guardano l'anno della quota, cioè l'anno letto
dalla colonna "Data tesseramento" del Libro Soci, confrontato con l'anno solare. Lo stato delle tessere e i solleciti
guardano invece la data di scadenza del Libro Soci.

Le tessere durano 12 mesi da quando si fanno (tesserata il 26/01/2026, scade il 25/01/2027), quindi l'anno solare non
basta. Inoltre chi rinnova tiene la stessa riga del Libro Soci e la data di tesseramento resta quella della prima
iscrizione: un socio iscritto nel 2024 e rinnovato fino a gennaio 2027 risulta fermo al 2024. Infine, se la data di tesseramento di una riga non si legge (cella vuota, anno a due cifre, anno sbagliato),
l'anno della quota resta vuoto: un socio con la tessera valida fino a fine gennaio 2027 risulta "quota 2026 da
rinnovare", non entra nel conteggio dei soci in regola e non riceve l'invito di primo accesso.

## What Changes

- Un solo criterio di "in regola" in tutto il sito, quello dei solleciti (spec `solleciti-rinnovo`): la tessera non è
  scaduta oggi. La scadenza è quella del Libro Soci; se manca vale il 31 dicembre dell'anno di quota.
- Il bollino nella testata dell'area soci e nel menu del profilo mostra "quota ✓", "quota in scadenza" (30 giorni o
  meno) o "quota da rinnovare", senza l'anno solare, con la data di scadenza al passaggio del mouse.
- Il conteggio dell'elenco soci del direttivo diventa "N in regola" con lo stesso criterio.
- Il pulsante "Invia a tutti i soci in regola mai entrati" e il suo numero usano lo stesso criterio.
- La sincronizzazione legge l'anno di tesseramento anche dalle date con l'anno a due cifre e dai numeri data del
  foglio, come già fa per la scadenza.
- Nuovo avviso nel riepilogo della sincronizzazione e nell'elenco soci per i soci attivi la cui data di tesseramento
  non si legge, con il numero di tessera, come l'avviso già presente per la scadenza mancante.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `area-soci`: lo stato della quota nella testata segue la scadenza della tessera.
- `gestione-direttivo`: inviti a tutti i soci in regola e conteggio dei soci in regola con lo stesso criterio.
- `sincronizzazione-soci`: anno di tesseramento letto da più formati e avviso per le date non leggibili.

## Impact

- `src/shared/tessera.ts`: funzione `inRegola()` sopra `statoTessera()`.
- Frontend: `pagine/area/Area.tsx`, `componenti/MenuUtente.tsx`, `pagine/area/Direttivo.tsx`,
  `pagine/area/SociDirettivo.tsx`, `pagine/area/FoglioSoci.tsx`, server finto dell'anteprima.
- Worker: `inviti.ts` (query dei soci da invitare), `soci-foglio.ts` (lettura dell'anno), avvisi in
  `rotte/direttivo.ts`, `/api/me` restituisce anche la scadenza della tessera del socio collegato, letta a parte come
  avatar e preferenze (`rotte/autenticazione.ts`, funzione `conProfilo`). La query della sessione e il login non
  cambiano.
- Nessun cambio a schema del database, permessi, workflow o configurazione Cloudflare. Nessuna scrittura nel foglio.
