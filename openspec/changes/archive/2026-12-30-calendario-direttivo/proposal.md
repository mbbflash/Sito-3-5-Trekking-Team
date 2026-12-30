# Proposal

## Why

Il direttivo segna a mano nel proprio calendario le uscite che pubblica sul sito, e se poi cambiano data o ritrovo il
calendario resta indietro. Il sito conosce già tutto: può creare l'evento su Google Calendar e invitare il direttivo.

## What Changes

- **Evento su Google Calendar a ogni pubblicazione**: titolo "Nome uscita - 3/5 Trekking", con orari, ritrovo, descrizione e
  link uguali al file `.ics` degli iscritti. Mai per le bozze.
- **Inviti al direttivo**: gli indirizzi scritti nel pannello ricevono l'invito di Google da noreply.
- **Sempre allineato**: se l'uscita cambia, cambia lo stesso evento; se è annullata, eliminata o torna bozza, l'evento sparisce.
  Una rimandata resta, con "Rimandata: " nel titolo, come nel `.ics`.
- **Riga "Calendario del direttivo"** in Gestione, Impostazioni: ID del calendario, indirizzi, quante uscite sono in
  calendario e l'eventuale errore di Google.
- **Interruttore** "Inviti in calendario al direttivo" nelle Funzioni del sito.
- Un errore di Google non ferma la pubblicazione: il sito riprova a ogni modifica e ogni ora, e il riepilogo del lunedì lo dice.

Resta fuori: gli inviti ai soci (per loro restano `.ics` e calendario personale), la lettura delle risposte Sì/No/Forse, la
creazione del calendario stesso, che si fa una volta a mano.

## Capabilities

### New Capabilities

- `calendario-direttivo`: eventi e inviti su Google Calendar per il direttivo.

### Modified Capabilities

- `gestione-direttivo`: il permesso di sola posta (`gmail.send`) vale per le email; per il calendario se ne chiede uno a parte.

## Impact

- `src/worker/calendario-direttivo.ts` nuovo, giro orario degli avvisi, riepilogo settimanale, pannello Impostazioni, server
  dell'anteprima, test, `docs/`, README.
- Database: tabella nuova `calendario_direttivo` (migrazione 0042) e una riga in `impostazioni`.
- Google: stesso account di servizio delle email e stesso utente noreply, con in più lo scope `calendar.events` nella delega e
  l'API Google Calendar attiva nel progetto. Nessun secret nuovo.
- Dati personali: gli indirizzi del direttivo stanno solo nel database e vanno a Google Calendar, che ospita già la posta
  dell'associazione. Gli invitati si vedono tra loro. Mai dati di soci o iscritti nell'evento. Nessun indirizzo nella repo.
- Permessi: rotte nuove solo per il direttivo, escluse dal connettore per assistenti AI. Dipendenze: nessuna.
