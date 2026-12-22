# Proposal

## Why

Il connettore per assistenti AI ha già tetti, contatti a parte e annullamento. Alcune regole guardavano il nome del campo o
lo strumento e non quello che succede davvero; qui si allineano.

## What Changes

- Email e telefoni scritti dentro testi, note, registro e riepiloghi arrivano all'assistente nascosti. Un testo con un
  contatto nascosto non si può risalvare.
- I tetti delle modifiche valgono anche per chiamate fatte insieme, per `annulla_modifica` ed `esito_conferma`. Le modifiche a
  un evento che mandano email contano come invio a un gruppo.
- Il codice di un'anteprima vale solo se i dati sono ancora quelli mostrati.
- L'annullamento di una creazione si ferma se intanto un collega ci ha lavorato.
- Chi inizia un collegamento ha un limite per rete, e una richiesta sbagliata mostra sempre la pagina del sito.
- Lo storico delle presenze si importa dall'assistente solo dai fogli già collegati al sito; dal pannello non cambia niente.

Piano gratuito: nessun servizio in più, una colonna nuova in una tabella.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `connettore-mcp`: contatti nei testi, tetti, anteprima, annullamento, collegamento, importazione.

## Impact

`src/worker/mcp/`, `storico-presenze.ts`, `rotte/strumenti.ts`; migrazione `0038_registro_connettore_gruppo.sql`.
