# area-soci Specification

## Purpose
Spazio riservato ai soci autenticati: bacheca, uscite, storico, proposte, documenti e profilo.

## Requirements

### Requirement: Schede dell'area soci
L'area soci SHALL mostrare tre schede: Bacheca, Uscite e Le mie uscite. Nella testata SHALL mostrare il saluto con il nome e lo stato della quota dell'anno corrente ("quota ✓" o "da rinnovare"); Profilo ed Esci stanno nel pulsante profilo della barra. La Bacheca SHALL includere in fondo la sezione Documenti; la scheda Uscite SHALL includere in cima un invito con il pulsante "Proponi un'uscita", che apre il modulo di proposta con un collegamento per tornare alle uscite.
#### Scenario: Quota scaduta
- **WHEN** `quota_anno` è minore dell'anno corrente
- **THEN** compare l'etichetta "quota <anno> da rinnovare"

#### Scenario: Socio entra nell'area
- **WHEN** un socio con ruolo `socio` accede
- **THEN** vede solo le schede Bacheca, Uscite e Le mie uscite, con la Bacheca selezionata

#### Scenario: Documenti nella bacheca
- **WHEN** un socio apre la Bacheca
- **THEN** sotto gli avvisi compare la sezione Documenti con i link raggruppati per categoria

#### Scenario: Proporre un'uscita
- **WHEN** un socio apre la scheda Uscite e preme "Proponi un'uscita"
- **THEN** compare il modulo di proposta e un collegamento "Torna alle uscite"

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
Il socio SHALL poter aggiornare il proprio telefono, cambiare o impostare la password e vedere i propri metodi di accesso (password, Google con l'email dell'account collegato), con le azioni "Collega Google" e "Scollega"; nome, email, ruolo, tessera e quota SHALL essere modificabili solo dal direttivo.

#### Scenario: Cambio telefono
- **WHEN** il socio salva un nuovo numero
- **THEN** il numero è visibile al direttivo negli elenchi iscritti

#### Scenario: Metodi di accesso
- **WHEN** un socio con password e Google apre il Profilo
- **THEN** vede entrambi i metodi, con l'email dell'account Google collegato e il pulsante "Scollega"
