# Design

## Accesso a Google

Si riusa la coppia `GMAIL_SA_EMAIL` / `GMAIL_SA_KEY` con `GMAIL_UTENTE` (noreply): per invitare qualcuno un account di servizio
ha bisogno della [delega a livello di dominio](https://developers.google.com/workspace/calendar/api/v3/reference/events/insert),
che per la posta c'è già. Il token del calendario si chiede da solo, con il solo scope `calendar.events`: se la delega non è
ancora aggiornata si ferma il calendario e la posta continua.

| Scope | Esito |
| --- | --- |
| `calendar.app.created` | il più stretto, ma vale solo per calendari creati dal sito: escluderebbe un calendario di un altro account |
| `calendar.events.owned` | solo calendari di proprietà di noreply, stesso limite |
| **`calendar.events`** | funziona sia con un calendario di noreply sia con uno condiviso in scrittura con noreply |

Conseguenza da sapere: la delega vale per tutto il dominio, quindi quella chiave potrebbe leggere e scrivere gli eventi degli
utenti del Workspace. Se il calendario resta su noreply si può stringere a `calendar.events.owned` con una change.

L'ID del calendario sta nel pannello e non in un secret: si cambia senza pubblicare. Cambiandolo, le uscite future passano al
calendario nuovo e quelle nel vecchio si tolgono, così nessuno le vede doppie.

## Allineamento per confronto, senza coda

`allineaCalendario` confronta le uscite pubblicate da oggi in poi con quello che risulta già mandato (`impronta`) e manda solo le
differenze. Parte dopo ogni modifica riuscita del direttivo e al giro orario degli avvisi, quindi un errore si ritenta da solo e
una modifica agli indirizzi arriva agli eventi già creati. Trigger e coda come per i fogli: scartati, il confronto costa due
letture e copre anche indirizzi e calendario cambiati.

- **Niente doppioni**: l'evento ha un ID deciso dal sito (`trequinti<id>`). Se una risposta si perde, o l'evento era stato tolto,
  Google risponde 409 e il sito aggiorna quello che c'è. Una riga occupata per 60 secondi ferma due richieste insieme.
- **Aggiornare**: si legge l'evento, si cambiano i campi del sito e si riscrive tutto. Così restano le risposte degli invitati
  (mandare il solo elenco di indirizzi le azzererebbe) e chi è stato aggiunto a mano dal calendario.
- **Avvisi**: titolo, data, ora, ritrovo, stato o invitati cambiati mandano l'email di Google (`sendUpdates=all`); descrizione, km,
  dislivello e difficoltà si aggiornano in silenzio. Chi non usa Google Calendar in quel caso tiene la descrizione vecchia, con
  il link alla pagina.
- **Accensione**: le uscite future già pubblicate entrano in calendario, con i loro inviti.
- **Interruttore spento**: gli eventi creati restano e non si aggiornano più; riaccendendo si riallineano.
- Entrano tutti gli eventi pubblicati sul sito, cene comprese, non solo quelli di tipo escursione.

## Limiti

Piano gratuito di Cloudflare: 50 chiamate esterne per esecuzione. Al massimo 4 uscite per volta, fino a 4 chiamate l'una più il
token (17); nel giro orario si contano e si tolgono da quelle delle email. Google Calendar ha
[limiti suoi](https://knowledge.workspace.google.com/admin/calendar/avoid-calendar-use-limits), più bassi e non pubblicati per il
no profit, ma qui si parla di pochi inviti a settimana. Gli inviti li spedisce Google Calendar e non passano dalla coda del sito.

## Database

Migrazione `0042_calendario_direttivo.sql`: tabella `calendario_direttivo` con una riga per uscita (calendario, data, impronta,
blocco, errore). Senza chiave esterna: la riga deve restare dopo l'eliminazione dell'uscita per togliere l'evento da Google. La
pulizia notturna cancella le righe 30 giorni dopo l'uscita, perché l'impronta contiene gli indirizzi invitati.

## Non verificato

Le prove usano un Google finto. Il primo invio vero si fa con Matteo dopo la configurazione, cominciando da un solo indirizzo.

## Skill e guide

Skill Cloudflare: `workers-best-practices`; `durable-objects` non serve. Guide web moderne: `forms`, `html`, `accessibility`.
Impeccable sulla pagina Impostazioni. Revisione di sicurezza della modifica.
