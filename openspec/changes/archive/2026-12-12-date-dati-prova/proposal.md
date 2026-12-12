# Proposal

## Why

I dati di prova (`seed.sql`) hanno una sola uscita futura, la "Cena di fine anno" del 12 dicembre 2026, con iscrizioni
fino al 10 dicembre. Dal 13 dicembre il database locale dei test e quello delle anteprime non hanno più uscite future:
il test e2e della home (che cerca la cena nel cartello in alto) fallirebbe e quello dell'iscrizione dell'ospite viene
già saltato perché le iscrizioni sono chiuse. Matteo (12 dicembre 2026) chiede di rendere le date automatiche.

## What Changes

- In `seed.sql` la data della cena e la scadenza delle iscrizioni si calcolano dal giorno in cui si carica il seed
  (`date('now', '+5 days')` e `date('now', '+4 days')`), così la cena è sempre futura e con iscrizioni aperte.
  Monte Fiocca resta nel passato con la sua data fissa, per l'archivio.
- Il test e2e "l'ospite si iscrive alla cena dal modulo" non si salta più quando le iscrizioni sono chiuse: con le date
  automatiche devono essere sempre aperte, e se non lo sono il test fallisce invece di passare in silenzio.

Impatto: tocca `seed.sql` (zona sensibile, solo dati finti). Nessun cambio allo schema, nessun `ALTER TABLE`. La
produzione non carica mai il seed. Il database di anteprima su Cloudflare carica il seed solo quando è vuoto, quindi
non cambia finché non viene svuotato.

## Capabilities

### Modified Capabilities

- `flusso-contributi`: nuovo requisito sui dati di prova con date relative.
