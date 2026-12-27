# Design

## Limiti

Tre contatori in ordine: rete ed email (8 in 15 minuti), rete (60 in un'ora), email (30 in un'ora). Ci si ferma al primo
superato, così una rete bloccata non consuma il limite dell'email. Un accesso riuscito azzera il primo e il terzo e toglie
solo sé stesso dal secondo; azzerarlo del tutto regalerebbe tentativi a chi ha un account suo.

## Cookie

`__Host-tq_sessione` è accettato dal browser solo da https, senza dominio e con percorso `/`. Fino al 31 gennaio 2027 si
legge anche `tq_sessione`, ma solo per le sessioni nate prima del 26 dicembre 2026; all'apertura del sito `/api/me` dà il
nome nuovo e toglie il vecchio. Su localhost, senza https, resta il nome semplice.

Aggiornamento del 27 dicembre 2026: la lettura del vecchio nome si toglie subito, senza aspettare la data. Il nome nuovo è
online dal 22 dicembre, quindi deve rientrare solo chi da allora non ha più aperto il sito. Le firme senza ambiente
restano fino alla data, perché servono ai link di cancellazione già spediti e non agli accessi; il codice smette di
accettarle da solo e la pulizia sta nella change `firme-con-chiave-propria`, punto 4.2.

## Firme per ambiente

`AMBIENTE` (`produzione` o `anteprima`, in `wrangler.jsonc`) entra nella chiave HMAC insieme al segreto. I link di
cancellazione già spediti e il cookie del quiz valgono anche nel formato di prima fino al 31 gennaio 2027; i cookie di
accesso durano al massimo 15 minuti e non hanno bisogno del passaggio.

## Google

Google è la fonte certa di un indirizzo solo per `@gmail.com` e per gli account Workspace (campo `hd` dell'identità). Per le
altre caselle la verifica può essere vecchia. L'esito `google-da-collegare` spiega le due strade.

## Unione

Le colonne `ON DELETE SET NULL` verso `utenti` stanno in `COLONNE_FIRMATE`, controllato da un test contro lo schema. Una
sola lettura trova quelle usate e si aggiornano solo quelle, per restare nel limite di query del piano gratuito.

## Interfaccia

Un messaggio di esito e un'etichetta del registro, nei componenti esistenti. Guide web moderne: nessuna pertinente.
