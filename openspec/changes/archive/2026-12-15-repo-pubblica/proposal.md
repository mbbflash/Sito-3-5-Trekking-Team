# Proposal

## Why

Il 13 dicembre 2026 Matteo ha reso pubblica la repo per avere GitHub Actions gratuito. Da quel momento codice,
storia di git, PR, issue, commenti e log delle Actions li può leggere chiunque. L'analisi fatta prima del passaggio
non ha trovato dati reali dei soci né segreti veri, ma mancano le regole e gli strumenti tipici di una repo pubblica:
un modo riservato per segnalare una falla, l'avviso a chi contribuisce che quello che scrive diventa pubblico e la
guida alle impostazioni di sicurezza che GitHub offre gratis alle repo pubbliche.

## What Changes

- **`SECURITY.md`**: come segnalare in privato una vulnerabilità (Security > Report a vulnerability), cosa non
  scrivere in una issue pubblica, quale versione è coperta (quella su `beta.trequintitrekking.it`).
- **Regola "repo pubblica"** in AGENTS.md e CONTRIBUTING.md: PR, issue, commenti, messaggi di commit e log sono
  visibili a tutti, quindi niente nomi o dati dei soci, righe dei fogli, segreti o dettagli interni del direttivo.
- **`docs/contributi-e-segreti.md`**: nuova sezione con le impostazioni di sicurezza da attivare a mano (secret
  scanning con push protection, avvisi e aggiornamenti di sicurezza Dependabot, segnalazione privata delle
  vulnerabilità) e i link diretti; nota sulla storia di git, che non si riscrive.
- **`docs/punti-aperti.md`**: la nota su una riga precisa del foglio soci diventa una regola generica.
- **`LICENSE` MIT solo per il codice** (scelta di Matteo, 13 dicembre 2026): foto, logo, marchio e testi
  dell'associazione restano con tutti i diritti riservati, detto nel file stesso.
- **`README.md`**: la repo è pubblica, licenza, come segnalare problemi di sicurezza, link a `SECURITY.md`.

Fuori da questa change: riscrittura della storia di git (sconsigliata: non toglie le copie e rompe PR, release e registro), CODEOWNERS
(la spec lo esclude), file `dependabot.yml` per gli aggiornamenti di versione.

## Impact

- Solo documenti: `LICENSE`, `SECURITY.md`, `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `docs/contributi-e-segreti.md`,
  `docs/punti-aperti.md`. Nessun cambio a codice, workflow, dati o permessi.
- Le impostazioni di GitHub le attiva il proprietario della repo seguendo la guida.
