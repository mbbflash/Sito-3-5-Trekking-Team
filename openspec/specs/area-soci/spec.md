# area-soci Specification

## Purpose
Spazio riservato ai soci autenticati: bacheca, uscite, storico, proposte, documenti e profilo.

## Requirements

### Requirement: Schede dell'area soci
L'area soci SHALL mostrare tre schede: Bacheca, Eventi e I miei eventi. Nella testata SHALL mostrare il saluto con il nome e lo stato della quota dell'anno corrente ("quota ✓" o "da rinnovare"); Profilo ed Esci stanno nel pulsante profilo della barra. La Bacheca SHALL includere in fondo la sezione Documenti; la scheda Eventi SHALL includere in cima un invito con il pulsante "Proponi un'uscita", che apre il modulo di proposta con un collegamento per tornare agli eventi.
#### Scenario: Quota scaduta
- **WHEN** `quota_anno` è minore dell'anno corrente
- **THEN** compare l'etichetta "quota <anno> da rinnovare"

#### Scenario: Socio entra nell'area
- **WHEN** un socio con ruolo `socio` accede
- **THEN** vede solo le schede Bacheca, Eventi e I miei eventi, con la Bacheca selezionata

#### Scenario: Documenti nella bacheca
- **WHEN** un socio apre la Bacheca
- **THEN** sotto gli avvisi compare la sezione Documenti con i link raggruppati per categoria

#### Scenario: Proporre un'uscita
- **WHEN** un socio apre la scheda Eventi e preme "Proponi un'uscita"
- **THEN** compare il modulo di proposta e un collegamento "Torna agli eventi"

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

### Requirement: Rinnovo della tessera con ricevuta
Con il rinnovo dal sito acceso, il Profilo di un socio SHALL mostrare la sezione "Quota e rinnovo" con scadenza della tessera, dati per il bonifico
(IBAN e causale), link PayPal se attivo, scelta tra partecipante e sostenitore e caricamento della ricevuta (PDF, JPG,
PNG o WebP fino a 5 MB), obbligatoria per inviare. Dopo l'invio SHALL mostrare la data e lo stato del rinnovo. La
sezione SHALL NOT comparire a chi non è socio.

#### Scenario: Invio della ricevuta di rinnovo
- **WHEN** un socio con tessera in scadenza sceglie partecipante, carica un PDF valido e preme "Invia la ricevuta"
- **THEN** la sezione mostra "Ricevuta inviata" con la data di oggi e "il direttivo la sta controllando"

#### Scenario: Tessera ancora valida
- **WHEN** un socio con tessera attiva apre il Profilo
- **THEN** la sezione mostra la scadenza e permette di rinnovare in anticipo

#### Scenario: Rinnovo senza ricevuta
- **WHEN** un socio preme "Invia la ricevuta" senza aver scelto un file
- **THEN** il sito chiede di caricare la ricevuta e non invia nulla

### Requirement: Un solo rinnovo da controllare per socio
Un nuovo invio SHALL sostituire il rinnovo dello stesso socio ancora da controllare, ricevuta compresa.

#### Scenario: Secondo invio prima del controllo
- **WHEN** un socio invia una nuova ricevuta mentre la precedente è ancora da controllare
- **THEN** il direttivo vede un solo rinnovo da controllare, con la ricevuta nuova

### Requirement: Invito a rinnovare in Bacheca
Con il rinnovo dal sito acceso, quando la tessera del socio è in scadenza o scaduta la Bacheca SHALL mostrare in alto il riquadro "Rinnova la tessera"
con la scadenza e il link alla sezione "Quota e rinnovo" del Profilo; se c'è un rinnovo da controllare il riquadro
SHALL dire che la ricevuta è stata inviata e che il direttivo la sta controllando. Il bollino "quota in scadenza" o
"quota da rinnovare" SHALL portare alla stessa sezione.

#### Scenario: Tessera scaduta
- **WHEN** un socio con tessera scaduta apre la Bacheca
- **THEN** in alto compare "Rinnova la tessera" con il pulsante che apre la sezione "Quota e rinnovo" del Profilo

#### Scenario: Ricevuta già inviata
- **WHEN** un socio con tessera scaduta ha già inviato la ricevuta, non ancora controllata
- **THEN** il riquadro dice che la ricevuta è arrivata e il direttivo la sta controllando

### Requirement: Il tuo calendario
La scheda "I miei eventi" SHALL mostrare, se la funzione `calendario_personale` è accesa, la card "Il tuo calendario": senza link offre "Crea il mio calendario"; con il link offre "Google Calendar", "Apple e Outlook" (indirizzo `webcal://`), "Copia link", "Cambia link" (con conferma, il vecchio smette di funzionare) e "Disattiva".

#### Scenario: Primo uso
- **WHEN** il socio preme "Crea il mio calendario"
- **THEN** compaiono i pulsanti per aggiungerlo e copiarlo

#### Scenario: Funzione spenta
- **WHEN** il direttivo spegne la funzione
- **THEN** la card non compare
