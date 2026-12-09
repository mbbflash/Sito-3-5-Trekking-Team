# area-soci Specification

## Purpose
Spazio riservato ai soci autenticati: bacheca, uscite, storico, proposte, documenti e profilo.

## Requirements

### Requirement: Schede dell'area soci
L'area soci SHALL mostrare le schede Bacheca, Uscite, Le mie uscite, Proponi un'uscita, Documenti e Profilo, oltre allo stato della tessera e della quota dell'anno corrente ("quota ✓" o "da rinnovare").

#### Scenario: Quota scaduta
- **WHEN** `quota_anno` è minore dell'anno corrente
- **THEN** compare l'etichetta "quota <anno> da rinnovare"

### Requirement: Bacheca
La bacheca SHALL mostrare il link al gruppo Telegram dei soci e gli ultimi 30 avvisi pubblicati dal direttivo (`GET /api/avvisi`).

#### Scenario: Nessun avviso
- **WHEN** non ci sono avvisi
- **THEN** compare "Nessun avviso in bacheca."

### Requirement: Proposte
Un socio SHALL poter inviare una proposta di uscita o attività con titolo, periodo e descrizione (`POST /api/proposte`); titolo e descrizione SHALL essere obbligatori.

#### Scenario: Invio proposta
- **WHEN** il socio invia titolo e descrizione
- **THEN** la proposta è visibile al direttivo nella scheda Proposte

### Requirement: Documenti
La scheda Documenti SHALL elencare i link (https) caricati dal direttivo raggruppati per categoria.

#### Scenario: Apertura documento
- **WHEN** il socio clicca un documento
- **THEN** il link si apre in una nuova scheda

### Requirement: Profilo
Il socio SHALL poter aggiornare il proprio telefono e cambiare la password; nome, email, ruolo, tessera e quota SHALL essere modificabili solo dal direttivo.

#### Scenario: Cambio telefono
- **WHEN** il socio salva un nuovo numero
- **THEN** il numero è visibile al direttivo negli elenchi iscritti
