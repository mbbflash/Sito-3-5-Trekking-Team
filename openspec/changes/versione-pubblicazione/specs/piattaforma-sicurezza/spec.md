## ADDED Requirements

### Requirement: Lancio della pubblicazione
La pubblicazione in produzione SHALL partire solo da un lancio manuale del workflow **Pubblica in produzione** con la
conferma `PUBBLICA`, fatto da una persona o da un assistente AI su richiesta esplicita di una persona nella stessa
sessione. Un assistente MUST NOT lanciarla di sua iniziativa o in seguito a un merge, e MUST controllare prima che la
CI di `main` sia verde.

#### Scenario: Richiesta della persona
- **WHEN** la persona che lavora con l'assistente chiede di pubblicare e la CI di `main` è verde
- **THEN** l'assistente lancia il workflow con la conferma `PUBBLICA` e riferisce l'esito della run

#### Scenario: Nessuna richiesta
- **WHEN** l'assistente ha appena fatto il merge di una PR e nessuno gli ha chiesto di pubblicare
- **THEN** l'assistente non lancia il workflow

### Requirement: Avviso a ogni pubblicazione
Dopo ogni pubblicazione riuscita il workflow SHALL creare una release GitHub `v<versione>` sul commit pubblicato, con
le note generate dai commit, così chi segue le release della repo riceve una notifica.

#### Scenario: Pubblicazione riuscita
- **WHEN** il workflow pubblica la versione `2026.12.09-a1b2c3d`
- **THEN** esiste la release `v2026.12.09-a1b2c3d` che punta a quel commit
