# Design

## Cosa resta e cosa sparisce

- Resta il middleware `protezioneBeta` in `src/worker/lib/beta.ts`, con lo stesso ordine in `src/worker/index.ts`
  (dopo il dominio del quiz) e gli stessi percorsi liberi (`/img/`, `/fonts/`, `/manifest.webmanifest`).
- Si mostra la pagina solo a una **navigazione** (GET o HEAD, fuori da `/api/`, senza estensione) senza cookie
  `tq_beta`, con stato 200, `cache-control: no-store` e `x-robots-tag: noindex`. Tutte le altre richieste passano.
- `POST /accesso-beta`: controllo dell'intestazione Origin come prima (403 se diversa), campo `ritorno` filtrato da
  `ritornoSicuro`, cookie `tq_beta=visto` per 30 giorni, 303 verso `ritorno`. Il corpo del modulo non serve oltre a
  `ritorno`; se non si legge si torna a `/`.
- Il cookie non è firmato perché non c'è nulla da proteggere: chi lo falsifica vede il sito, come chi preme OK.

## Interruttore

Ordine: chiave `beta_protezione` della tabella `impostazioni` (scritta dalla sincronizzazione dalla riga `Avviso` o
`Protezione` della scheda Sito); se manca, acceso se `BETA_PAROLA` o `BETA_PASSWORD` sono impostati. Cache di 30
secondi per istanza come prima. Si tiene il nome della chiave per non toccare i valori già salvati in produzione.

La sincronizzazione non legge più la riga `Parola segreta` e cancella `beta_parola` se c'è, così nel database non
resta l'impronta di una parola che non serve più.

## Perché non un banner nel frontend React

Un avviso nel frontend avrebbe bisogno di un'API per l'interruttore e comparirebbe dopo il caricamento del sito.
La pagina del Worker esiste già, è senza script e la grafica è quella che il direttivo ha già visto.

## Secret

`BETA_PAROLA` e `BETA_PASSWORD` valgono ormai solo come interruttore di riserva. Quando la scheda Sito ha la riga
`Avviso`, si possono cancellare dalla dashboard di Cloudflare.
