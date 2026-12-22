# Proposal

## Why

Il sito tiene sul telefono o sul computer alcuni dati di chi è entrato, per funzionare senza rete e per non perdere il lavoro.
Le regole su quando toglierli sono sparse in più punti e non coprono tutti i casi: qui diventano una sola, valida ovunque.

## What Changes

- "Esci" pulisce il dispositivo con la stessa funzione dall'area soci e dalla gestione del quiz: copie senza rete, zaino, avvisi
  rimandati, badge visti, testi in preparazione.
- Se "Esci" non riesce a chiudere l'accesso sul sito, il dispositivo se lo ricorda anche dopo aver chiuso la pagina e lo chiude
  alla prima apertura con la rete, prima di mostrare l'area soci.
- Le altre schede aperte sullo stesso sito si accorgono dell'uscita e si ricaricano senza i dati della persona.
- I testi non ancora salvati (editor delle pagine e "Nuova uscita") hanno il loro proprietario e valgono 30 giorni: li rivede
  solo chi li ha scritti. Prima di uscire il sito avvisa se ce ne sono.
- La copia per l'uso senza rete vale quanto una sessione: 30 giorni dall'ultima apertura con la rete, 7 per il direttivo.
- I dati si tolgono per "sessione finita" solo quando il sito conferma che la sessione non c'è più.
- Le pagine degli eventi accettano solo un numero nell'indirizzo.

Piano gratuito: nessuna dipendenza, tabella o servizio in più.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `pwa`: cancellazione dei dati, durata della copia, altre schede.
- `interfaccia`: uscita senza rete.
- `gestione-direttivo`: ripresa del lavoro interrotto.

## Impact

`src/app/pwa/` (`dispositivo.ts` nuovo, `area-offline.ts`, `dati-soci.ts`, `coda.ts`), `src/app/api.ts`, `src/app/query.ts`,
`MenuUtente.tsx`, `Area.tsx`, editor e "Nuova uscita", `src/quiz/admin/Admin.tsx`; documenti.
