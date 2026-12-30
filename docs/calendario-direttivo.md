# Calendario del direttivo

Ogni uscita pubblicata sul sito finisce in un Google Calendar, e gli indirizzi scritti nel pannello ricevono l'invito da
`noreply@trequintitrekking.it` (change `calendario-direttivo`). I soci non c'entrano: per loro restano il file `.ics` delle
email e il calendario personale.

## Cosa succede

- **Uscita pubblicata**: nasce l'evento "Nome uscita - 3/5 Trekking", con orari, ritrovo, descrizione e link uguali al file
  `.ics`. Vale per tutti gli eventi del sito, cene comprese. Le bozze no.
- **Titolo, data, ora, ritrovo o stato cambiati**: cambia lo stesso evento e Google avvisa gli invitati, che non perdono la
  risposta già data. Se cambia solo la descrizione (o km, dislivello, difficoltà) non parte nessuna email.
- **Rimandata**: resta, con "Rimandata: " davanti al titolo e stato provvisorio.
- **Annullata, eliminata o tornata bozza**: l'evento sparisce e gli invitati sono avvisati.
- **Google non risponde**: l'uscita si salva lo stesso. Il sito riprova a ogni modifica del direttivo e ogni ora, 4 uscite per
  volta. L'errore si legge nel pannello e il numero nel riepilogo del lunedì.

Sì, No e Forse non arrivano al sito: chi risponde all'invito non risulta iscritto all'uscita. Le modifiche fatte a mano
nell'evento a titolo, orari, luogo e descrizione vengono coperte al primo aggiornamento dal sito.

## Configurazione (una volta)

Si usa l'account di servizio delle email ([email.md](email.md#configurazione-una-volta)), senza nuovi secret. Servono un
super amministratore del Google Workspace e l'accesso al progetto Google Cloud.

### 1. API (console.cloud.google.com)

Nel progetto dell'account di servizio delle email (`GMAIL_SA_EMAIL`): **API e servizi > Libreria > Google Calendar API >
Abilita**.

### 2. Permesso (admin.google.com)

**Sicurezza > Accesso e controllo dei dati > Controlli API > Gestisci delega a livello di dominio**: sulla riga dell'account
di servizio delle email premi **Modifica** e **aggiungi** l'ambito, lasciando quello di Gmail:

```
https://www.googleapis.com/auth/calendar.events
```

Di solito vale dopo pochi minuti, [al massimo 24 ore](https://knowledge.workspace.google.com/admin/apps/control-api-access-with-domain-wide-delegation).
Se si toglie `gmail.send` per sbaglio le email del sito si fermano.

### 3. Calendario (calendar.google.com)

Una delle due:

- **Su noreply** (consigliato): entra come `noreply@trequintitrekking.it`, **Altri calendari > + > Crea nuovo calendario**,
  nome "3/5 Trekking".
- **Su un altro account**: crea lì il calendario, poi **Impostazioni e condivisione > Condividi con persone specifiche**,
  aggiungi `noreply@trequintitrekking.it` con **Apportare modifiche agli eventi**.

Poi, nelle impostazioni del calendario, **Integra calendario > ID calendario**: è un indirizzo che finisce con
`@group.calendar.google.com`.

### 4. Pannello

**Gestione > Impostazioni > Calendario del direttivo**: incolla l'ID, scrivi gli indirizzi (uno per riga, al massimo 20) e
salva. Partono subito gli inviti per tutte le uscite future già pubblicate, quindi per la prima prova conviene mettere un
solo indirizzo e aggiungere gli altri dopo. Per spegnere tutto c'è l'interruttore "Inviti in calendario al direttivo" nelle
Funzioni del sito: gli eventi già creati restano ma non cambiano più.

### 5. Chi riceve gli inviti

Google aggiunge da solo l'evento al calendario [se conosce il mittente](https://support.google.com/calendar/answer/13159188).
Se il primo invito arriva solo per email basta rispondere, oppure aggiungere `noreply@trequintitrekking.it` ai contatti.

## Se qualcosa non va

| Messaggio nel pannello | Cosa controllare |
|---|---|
| Google non dà il permesso per il calendario | passo 2 mancante o non ancora attivo |
| l'API Google Calendar non è attiva | passo 1 |
| calendario non trovato | ID sbagliato, oppure calendario non condiviso con noreply |
| permesso negato | la condivisione non permette di modificare gli eventi |
| Google Calendar non risponde | niente, il sito riprova da solo |

## Dati e permessi

ID e indirizzi stanno solo nel database, nella riga `calendario_direttivo` di `impostazioni`: mai nella repo, che è pubblica.
Nell'evento non ci sono nomi di soci o iscritti. L'ambito `calendar.events` permette all'account di servizio di leggere e
scrivere gli eventi degli utenti del Workspace: la chiave va protetta come quella della posta, perché è la stessa.
