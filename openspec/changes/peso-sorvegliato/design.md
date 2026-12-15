## Decisions

- **Soglie nello script**, non nei workflow: un solo posto da cambiare (`SOGLIA_KB`, `LIMITE_KB`), usato da CI,
  pubblicazione e da chi lancia `npm run bundle:check` in locale.
- **Commento in un job separato** con `pull-requests: write` solo lì; il resto di `ci.yml` resta in sola lettura.
  Il job parte anche se "Tipi, lint, spec e build" è rosso (`always()`), così chi supera il limite vede il commento.
  Non è tra i `needs` di "Esito CI": un commento non riuscito non deve bloccare.
- **Peso di main solo sopra soglia**: costruire `main` costa circa un minuto; sotto 180 KB non serve.
- **Pubblicazione**: build e controllo del peso spostati prima delle migrazioni, così un sito troppo pesante non
  applica migrazioni senza poi pubblicare. La build non usa il database, quindi l'ordine nuovo è sicuro.
- **Niente controllo settimanale su main**: ogni PR di codice e ogni pubblicazione lo fanno già; un controllo in più
  non aggiungerebbe informazioni.

## Risks / Trade-offs

- Una PR da fork non riceve il commento (il token non può scrivere) → resta l'avviso `::warning` nella run.
