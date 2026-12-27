# Proposal

## Why

Le anteprime delle PR usano una chiave Cloudflare con permessi su tutto l'account. Da settembre 2026 Cloudflare permette
di legare una chiave a un solo Worker, quindi quella delle anteprime può avere solo ciò che le serve.

## What Changes

- `CLOUDFLARE_API_TOKEN_ANTEPRIMA` diventa una chiave valida solo per il Worker `tre-quinti-trekking-anteprima`. Basta per
  pubblicare le anteprime delle PR, cancellare quelle chiuse e aggiornare la versione principale dell'anteprima.
- Le migrazioni e i dati finti del database di anteprima passano in un job a parte del workflow Anteprima. Gira solo su
  `main` e legge una seconda chiave, con il solo permesso D1, dall'ambiente GitHub `anteprima` limitato a `main`.
- Il workflow Anteprima non usa più la cache delle Actions, come gli altri workflow che leggono chiavi da un ambiente.
- La guida spiega come creare le due chiavi e in che ordine sostituire quella vecchia.

Resta fuori: un secondo account Cloudflare per le anteprime; le chiavi e i workflow della produzione; qualsiasi modifica
al sito o a `wrangler.jsonc`.

Dati personali: nessun dato nuovo, le anteprime continuano ad avere solo dati finti. Sicurezza: meno permessi alla chiave
usata dalle PR, nessun permesso nuovo.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `piattaforma-sicurezza`: permessi della chiave delle anteprime.
- `flusso-contributi`: chiave usata per le migrazioni del database di anteprima e comportamento se manca.

## Impact

`.github/workflows/anteprima.yml`, `tests/unit/`, `docs/contributi-e-segreti.md`. Nessuna dipendenza nuova. Su Cloudflare
e GitHub servono due chiavi nuove e un ambiente, da creare a mano.
