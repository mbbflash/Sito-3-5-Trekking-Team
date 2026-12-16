## Context

`sincronizzaSoci` (`src/worker/soci-foglio.ts`) legge il foglio soci ogni ora e disattiva i soci senza email nel
foglio, tranne il direttivo e chi aspetta di essere scritto. `pulisciProfili` (`src/worker/profilo.ts`), ogni notte,
cancella il contatto di emergenza di chi ha `attivo = 0`. Oggi l'unica protezione è il foglio con zero soci validi.

## Goals / Non-Goals

**Goals:**
- Una lettura sbagliata del foglio non deve disattivare in blocco i soci.
- Una disattivazione sbagliata deve potersi correggere senza perdere dati del socio.

**Non-Goals:**
- Cambiare come si riconoscono le persone nel foglio o le regole del direttivo.
- Il pulsante "Disattiva comunque" nell'interfaccia (arriva con le correzioni dell'interfaccia).

## Decisions

- **Soglia `max(5, 10% dei soci attivi)`**. Con circa 150 soci vale 15: una pulizia normale a fine anno (qualche
  socio che non rinnova) passa, mezzo foglio sparito no. Il minimo di 5 evita che con pochi soci (prove, anteprima)
  ogni disattivazione blocchi tutto. Si contano solo i soci con ruolo `socio` e attivi, come quelli che si possono
  disattivare.
- **Sopra soglia non si disattiva nessuno**, invece di disattivarne fino alla soglia: non si sa quali righe sono
  sparite per errore. Creazioni e aggiornamenti restano, perché non tolgono accessi.
- **Avviso con `registraErrore`**: è già il canale che il direttivo legge (registro errori e riepilogo settimanale);
  non serve una tabella nuova. Il messaggio non contiene nomi né email.
- **Opzione `forza`** solo dal pannello del direttivo (rotta già protetta dal ruolo); il cron non la usa mai.
- **Colonna `disattivato`** invece di leggere la data dalla tabella `sincronizzazioni`: la disattivazione può venire
  anche dal pannello (spunta Attivo) e serve per persona. Si imposta con `COALESCE` per non spostare in avanti la data
  di chi era già disattivato, e si azzera alla riattivazione e all'unione se la persona resta attiva.
- **30 giorni di attesa** prima di cancellare il contatto di emergenza: abbastanza per accorgersi di un errore e
  rimettere a posto il foglio, ancora coerente con la minimizzazione dei dati. Chi ha la data vuota (disattivato prima
  della migrazione) si tratta come disattivato da tempo.

## Risks / Trade-offs

- [Una pulizia vera di molti soci in una volta resta bloccata] → l'errore lo dice e "Disattiva comunque" la completa.
- [Il contatto di emergenza di un ex socio resta 30 giorni in più] → lo vede solo il direttivo, come prima; l'informativa
  si aggiorna con le correzioni dell'interfaccia.

## Migration Plan

Migrazione `0027_utenti_disattivato.sql` (`ALTER TABLE utenti ADD COLUMN disattivato TEXT`), applicata dal workflow
ad anteprima e produzione. Nessun dato da sistemare a mano.
