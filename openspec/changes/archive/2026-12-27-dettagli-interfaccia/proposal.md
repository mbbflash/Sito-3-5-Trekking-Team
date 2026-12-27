## Why

La revisione completa del codice ha lasciato piccoli difetti sparsi nell'interfaccia: errori che non si vedevano, una frase
composta male in Bacheca, un elenco che un assistente AI non poteva leggere oltre le prime 200 persone.

## What Changes

- Post social: una foto che il browser non sa aprire (per esempio HEIC) dà un messaggio, e si può riprendere la stessa foto.
- Calendario del mese: se le immagini non si creano lo dice invece di restare su "Preparo il calendario…"; "Aggiungi al
  calendario" dice cosa manca.
- Modulo di adesione: i dati per il bonifico compaiono anche se la risposta del server arriva rovinata.
- Verifica anti-robot: se il caricamento non riesce, il tentativo dopo riprova davvero.
- Bacheca: il prossimo obiettivo usa il nome del badge che manca, con una frase corretta anche per i 1.000 metri in un giorno.
- Dislivello scritto "1.200" salvato come 1200 metri.
- Connettore: l'elenco dei soci si può restringere per nome o cognome.

## Capabilities

### Modified Capabilities

- `copertine-social`, `adesione-soci`, `area-soci`, `connettore-mcp`, `pagine-uscite`.

## Impact

Componenti `Social`, `CalendarioSocial`, `ModuloAdesione`, `AntiRobot`; `src/shared/gioco.ts` e `schemi.ts`; strumento
`soci_elenco`. Nessuna modifica allo schema del database.
