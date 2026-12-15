## Why

Le proposte "Migliorie per l'area soci" del 15 dicembre 2026 (approvate da Matteo, "vai avanti con tutte") chiedono
quattro funzioni che danno voce ai soci e li tengono legati al gruppo: oggi le proposte di uscita finiscono solo al
direttivo, il socio non può scegliere quali email ricevere, non ha un posto dove annotare com'è andata un'uscita e non
c'è un modo semplice per portare un amico e vedere che è servito.

## What Changes

- **Idee dei soci da votare**: il direttivo può mostrare ai soci una proposta arrivata da "Proponi", senza il nome di
  chi l'ha scritta. I soci la votano (un voto a testa, si può togliere); il direttivo le vede in ordine di voti, le
  chiude o le segna "diventata un evento". Chi propone vede lo stato delle sue proposte. Interruttore "Idee dei soci".
- **Le email che ricevi**: nel Profilo il socio sceglie se ricevere il promemoria della sera prima (acceso di partenza)
  e un nuovo riepilogo "Nuovi eventi" il lunedì mattina (spento finché il socio non lo accende), che parte solo se ci
  sono eventi nuovi. Conferme, disdette, cambi di programma, lista d'attesa e comunicazioni del direttivo restano
  sempre attive. Interruttore "Riepilogo Nuovi eventi".
- **Il mio diario**: in "I miei eventi" una nota privata (500 caratteri) per ogni uscita a cui il socio è stato
  iscritto, dal giorno dell'uscita in poi. La legge solo lui ed entra in "Scarica i miei dati". Interruttore "Diario".
- **Porta un amico**: in "I miei eventi" un link personale da mandare a un amico. Se l'amico si iscrive come ospite o
  manda la domanda di adesione da quel link, chi l'ha invitato vede solo quanti amici sono venuti e quanti sono
  diventati soci, mai nomi o contatti. Interruttore "Porta un amico".
- **Due badge nuovi** nel gioco (change livelli-badge-sfide): "Cicerone" (un amico portato è diventato socio, poi tre)
  e "Idea in cammino" (una tua idea è diventata un evento, poi tre). Si vedono solo con le rispettive funzioni accese.
- Informativa privacy aggiornata con idee, preferenze email, diario e link "Porta un amico".

Resta fuori: "Avvisami quando aprono le iscrizioni" (thread Bacheca ed eventi), link per disiscriversi con un clic
senza entrare nell'area (il link porta al Profilo), commenti alle idee, classifiche, foto nel diario, premi per chi
invita, notifiche push.

## Capabilities

### New Capabilities

- `idee-soci`: pubblicazione delle proposte ai soci, voti, stati decisi dal direttivo, badge "Idea in cammino".
- `porta-un-amico`: link personale, collegamento di ospiti e domande di adesione a chi ha invitato, conteggi senza
  nomi, badge "Cicerone".

### Modified Capabilities

- `area-soci`: preferenze email nel Profilo, diario privato in "I miei eventi", stato delle proprie proposte.
- `iscrizioni-uscite`: il promemoria della sera prima rispetta la preferenza del socio; riepilogo settimanale "Nuovi
  eventi" per chi lo chiede.
- `gestione-direttivo`: elenco delle proposte con voti e stato, comandi per mostrarle ai soci, chiuderle o segnarle
  diventate un evento.
- `privacy`: informativa con i nuovi dati e diario escluso da ogni vista del direttivo.

## Impact

- Database: una migrazione (primo numero libero al merge) con colonne nuove in `utenti` (`email_promemoria`,
  `email_novita`, `codice_amico`), `proposte` (`stato`, `deciso`), `iscrizioni` e `richieste` (`amico_di`), `eventi`
  (`annunciato`) e le tabelle `voti_idee` e `diario`. `schema.sql` aggiornato.
- Worker: rotte del socio `GET /api/idee`, `POST /api/idee/:id/voto`, `POST /api/profilo/email`,
  `PUT /api/mie/:id/diario`, `GET /api/mie/amici`; rotta del direttivo `POST /api/admin/proposte/:id/stato`; campo
  `amico` nell'iscrizione dell'ospite e nella domanda di adesione; riepilogo "Nuovi eventi" nel giro orario del lunedì
  con la coda `email_conferme` già esistente; promemoria filtrato per preferenza.
- Frontend: `src/app/pagine/area/` (Proponi, Profilo, I miei eventi, scheda Proposte del direttivo), moduli ospite e
  adesione, `src/shared/gioco.ts`, `src/shared/funzioni.ts`, server finto dell'anteprima, informativa.
- Dati personali (GDPR): il nome di chi propone non arriva mai agli altri soci; i voti sono anonimi (si vedono solo i
  totali); il diario lo legge solo il socio, mai il direttivo; chi invita vede solo numeri; il codice dell'amico non
  dice chi è. Tutto si cancella con l'account (CASCADE o SET NULL). Le preferenze email riducono le email inviate.
- Sicurezza: nessun cambio a login, sessioni o permessi; le rotte nuove dei soci passano dal controllo di sessione
  esistente, quelle del direttivo dal controllo di ruolo esistente; input limitati con gli schemi Zod.
- Piano gratuito Cloudflare: poche righe in D1, nessun cron nuovo, email nel limite giornaliero già condiviso.
- Nessuna dipendenza nuova, nessun cambio a workflow o configurazione Cloudflare.
