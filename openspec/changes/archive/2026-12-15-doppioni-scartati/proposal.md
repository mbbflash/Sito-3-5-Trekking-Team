# Proposal

## Why

Matteo (13 dicembre 2026), guardando l'avviso **Possibili doppioni** sulla beta: un gruppo mette insieme quattro
persone diverse (Batini Giuseppe, Batini Maria Teresa, Busatti Bei Matteo, Salvini Massimo) e un altro due
persone diverse (Noura e Sara, che usa l'email di Noura con un "+"). Sono segnalate perché hanno lo stesso
telefono salvato, ma l'avviso non dice il motivo e non c'è modo di toglierle: restano lì per sempre e
nascondono i doppioni veri.

Ha scelto di tenere il controllo com'è (nome e cognome, oppure telefono), mostrando il motivo e aggiungendo un
pulsante per dire "non è un doppione", salvato nel database.

## What Changes

- **Motivo.** Ogni gruppo dell'avviso dice cosa hanno in comune le righe: "Stesso nome e cognome" oppure
  "Stesso telefono" con il numero.
- **Non è un doppione.** Ogni gruppo ha un pulsante (**Non è un doppione** per due righe, **Non sono doppioni**
  per tre o più) che salva tutte le coppie del gruppo come "non doppioni". Un gruppo in cui ogni coppia è
  scartata non compare più. Se si aggiunge una persona nuova con lo stesso nome o telefono, il gruppo torna
  (la coppia nuova non è scartata).
- **Rimetti.** Sotto l'avviso una riga piccola dice quante coppie sono state scartate, con **Mostrale di
  nuovo** per annullare tutto.
- Un gruppo scartato non impedisce che una sua riga compaia in un altro gruppo non scartato (per esempio stesso
  nome scartato ma stesso telefono con una terza persona).
- Le email restano confrontate così come sono: un indirizzo con "+qualcosa" è diverso dall'originale.
- **Anteprima** con dati finti: le nuove API nel server finto.

Fuori da questa change: confronto per email o altri indizi; unione automatica; voce nel registro del direttivo
(la tabella salva chi ha scartato e quando).

## Impact

- **Zona sensibile prevista da questa change**: schema del database, una tabella nuova
  `doppioni_scartati` (migrazione `migrations/0003_doppioni_scartati.sql`, applicata dal workflow; niente SQL a
  mano). Nessun tocco a login, sessioni o permessi: le rotte nuove stanno sotto `/api/admin/`, già riservato al
  direttivo.
- **Dati personali.** Solo coppie di id e chi le ha scartate; si cancellano da sole con la persona (`ON DELETE
  CASCADE`), anche quando una riga sparisce in un'unione.
- **Piano gratuito Cloudflare.** Una lettura in più all'apertura dell'elenco soci; trascurabile.
- Se la tabella non esiste ancora (anteprima di una PR prima del merge), l'elenco funziona e non c'è niente di
  scartato.
