# Proposal

## Why

Oggi l'area personale del socio è essenziale: nel Profilo ci sono telefono, password e metodi di accesso, in "Le mie
uscite" un conteggio e una tabella. Matteo (14 dicembre 2026) ha chiesto di arricchirla. Dalla proposta con le
anteprime ha scelto i primi due passi, senza la tessera digitale con QR: storico con chilometri, dislivello e
traguardi, avatar, preferenze per le auto, contatto di emergenza e strumenti sui propri dati.

Le prime cose usano dati che il sito ha già (km e dislivello delle uscite, iscrizioni, editor dell'avatar del
quiz); le altre servono il giorno dell'uscita (auto, contatto di emergenza) e aiutano a rispettare i diritti GDPR
dei soci senza passare da email al direttivo.

## What Changes

- **Storico arricchito in "Le mie uscite".** In cima: uscite fatte, chilometri a piedi e metri di salita, con un
  paragone semplice (quante volte l'altezza dell'Everest). Sotto: uscite per anno a barre e i traguardi. Le
  uscite fatte si contano con la stessa regola che il direttivo vede nell'elenco iscritti e nel curriculum del
  socio (passate, non rimandate né annullate, senza coda o disdetta, con la conferma dove il direttivo ha
  confermato qualcuno). Il riepilogo di oggi, che conta anche uscite annullate e disdette, si allinea a questa
  regola. Funziona anche senza rete, dalla copia già salvata sul dispositivo.
- **Numeri sulle auto.** Quante volte il socio è venuto con la sua auto e quanti posti ha offerto, quante volte è
  venuto in auto con altri e quante è andato direttamente alla partenza. Solo numeri, senza nomi di altri soci
  (richiesta di Matteo del 14 dicembre).
- **Auto salvate e compagni di viaggio.** Ogni notte il sito salva le auto delle uscite appena passate (oggi si
  ricalcolano e non restano); le uscite precedenti si ricostruiscono una volta con le regole di oggi. In "Le mie
  uscite" compaiono fino a tre compagni con cui il socio ha viaggiato più spesso, come "Nome I." e quante volte,
  e con quanti soci diversi ha viaggiato. Nel Profilo ognuno può scegliere di non comparire: resta contato come
  "un'altra persona". Scelte di Matteo del 14 dicembre.
- **Traguardi personali.** Otto traguardi calcolati al volo dalle uscite fatte: prima uscita, 10 uscite,
  25 uscite, 100 km, 1.000 m di salita in un giorno, prima escursione EE, escursioni in tutte e quattro le
  stagioni, 5 volte con la propria auto. Quelli non ancora raggiunti si vedono in grigio con quanto manca.
  Nessuna classifica e nessun confronto tra soci.
- **Avatar da escursionista.** Nel Profilo "Cambia avatar" apre un editor nello stile del sito con le stesse
  scelte del quiz della serata (viso, capelli, cappello, vestiti, zaino, sfondo) e "A caso". Si salva solo il
  codice dell'avatar, niente foto. Compare nel pulsante profilo della barra, nella testata dell'area e nel
  Profilo; chi non lo sceglie vede le sue iniziali. Lo vedono solo il socio e il direttivo (accanto al nome
  nell'elenco iscritti).
- **Preferenze per le auto.** "Di solito vengo con la mia auto", con i posti liberi, e "Parto da" (zona o
  comune, testo breve). Le prime due precompilano il modulo di iscrizione a una nuova uscita, che resta
  modificabile; la zona compare al direttivo nell'elenco iscritti per formare le auto. Ritrovo e passaggio
  abituali decisi dal direttivo restano come sono.
- **Contatto di emergenza facoltativo.** Nome e telefono di una persona da avvisare. Lo vedono solo il socio e
  il direttivo: nell'elenco iscritti dell'uscita, nel CSV degli iscritti (da scaricare prima di partire, dove il
  segnale manca) e nella scheda del socio. Non va nei Fogli Google. Si cancella da solo quando la persona non è
  più socia (disattivata dalla sincronizzazione del foglio soci).
- **I miei dati.** "Scarica i miei dati" scarica un file JSON con tutto quello che il sito conserva sul socio e
  che il socio stesso ha fornito o generato (anagrafica, email, accessi collegati, iscrizioni, proposte,
  richieste, preferenze). "Fai una richiesta sui tuoi dati" manda al direttivo una richiesta di cancellazione,
  correzione o copia completa: compare nella scheda Richieste del direttivo e nella campanella, e il direttivo
  la segna come gestita.
- **Informativa privacy** aggiornata con avatar, preferenze, contatto di emergenza e richieste sui dati.
- **Anteprima** con dati finti: le nuove API nel server finto.

Fuori da questa change: tessera digitale con QR (scartata da Matteo); preferenze email e avvisi automatici
(servono prima l'invio email configurato); ricevute delle quote; elenco "chi viene" con gli avatar visibile agli
altri soci; foto vera come avatar; dati di salute o allergie; classifiche tra soci; importare nel sito l'avatar
scelto nel quiz o viceversa.

## Capabilities

### New Capabilities

Nessuna: i requisiti nuovi stanno nelle capacità esistenti.

### Modified Capabilities

- `area-soci`: il Profilo aggiunge avatar, preferenze per le auto, contatto di emergenza e "I miei dati"; la
  testata e il pulsante profilo mostrano l'avatar.
- `iscrizioni-uscite`: "Le mie uscite" con km, dislivello, uscite per anno e traguardi, uscite fatte contate
  come per il direttivo; il modulo di iscrizione parte dalle preferenze per le auto.
- `gestione-direttivo`: elenco iscritti e CSV con avatar, zona di partenza e contatto di emergenza; scheda del
  socio con il contatto di emergenza; scheda Richieste con le richieste sui dati personali.
- `registro-direttivo`: la campanella avvisa anche delle richieste sui dati personali; il registro segna quando
  una richiesta viene gestita.
- `privacy`: scarico dei propri dati, richieste sui dati personali, informativa aggiornata, cancellazione
  automatica del contatto di emergenza e delle richieste gestite vecchie.
- `pwa`: la copia offline dell'area soci comprende anche i dati del Profilo.

## Impact

- **Zona sensibile prevista da questa change: schema del database.** Colonne nuove in `utenti` (`avatar`,
  `auto_abituale`, `posti_abituali`, `zona_partenza`, `emergenza_nome`, `emergenza_telefono`) e una tabella nuova
  `richieste_dati`, con `schema.sql` e una migrazione nuova in `migrations/` applicata dal workflow (niente SQL a
  mano); per le auto salvate una tabella `viaggi_auto` e le colonne `eventi.auto_salvate` e
  `utenti.nascondi_compagni`. Nessun tocco a login, sessioni, permessi, intestazioni di sicurezza, workflow o configurazione
  Cloudflare; nessuna dipendenza nuova.
- **API.** `GET /api/mie` restituisce anche tipo, difficoltà, km, dislivello e se l'uscita conta come fatta;
  `GET /api/me` restituisce l'avatar; nuove `GET /api/profilo`, `POST /api/profilo/avatar`,
  `POST /api/profilo/preferenze`, `POST /api/profilo/emergenza`, `GET /api/profilo/dati`,
  `POST /api/profilo/richiesta-dati`; per il direttivo `GET /api/admin/richieste-dati` e
  `POST /api/admin/richieste-dati/:id/gestita`; l'elenco iscritti del direttivo ha campi in più.
- **Dati personali (GDPR).** Dati nuovi del Profilo tutti facoltativi e scelti dal socio. I compagni di viaggio
  mostrano a un socio nome e iniziale di altri soci con cui ha già viaggiato (lo stesso formato che il direttivo
  già copia nel gruppo con "Copia per il gruppo"); chi non vuole compare come "un'altra persona" e gli ospiti non
  vengono salvati. Il contatto di emergenza è un dato
  di una terza persona: il Profilo ricorda di avvisarla; serve solo alla sicurezza durante le uscite, lo vede
  solo il direttivo, non va nei Fogli Google e si cancella quando il socio esce. Nessun dato di salute. L'avatar è
  un disegno, non una foto. Lo scarico dei dati e le richieste aiutano a rispondere ai diritti di accesso,
  portabilità, rettifica e cancellazione (artt. 15-17 e 20 GDPR); la cancellazione vera resta una decisione del
  direttivo, perché alcuni dati (libro soci) vanno conservati per legge. L'informativa si aggiorna nella stessa
  change. Le note interne e gli altri dati di gestione del direttivo restano fuori dallo scarico automatico e si
  chiedono con una richiesta.
- **Sicurezza.** Tutte le rotte nuove del socio agiscono solo sui dati di chi è collegato; input limitati con
  `testo()`, codice avatar ricostruito dal server, query con `prepare().bind()`.
- **Piano gratuito Cloudflare.** Qualche lettura in più all'apertura del Profilo e di "Le mie uscite";
  traguardi calcolati nel browser. Nessun file su R2. Il salvataggio notturno delle
  auto legge e scrive poche righe per uscita. Trascurabile.
- **Codice toccato in parallelo.** Elenco iscritti e scheda del socio del direttivo sono toccati anche da altri
  lavori in corso: modifiche piccole e separate per ridurre i conflitti.
