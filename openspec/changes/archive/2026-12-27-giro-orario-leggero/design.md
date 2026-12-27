# Design

## Decisioni

**Due cron invece di uno.** Tempo di calcolo e chiamate esterne si contano per esecuzione. Le email restano all'ora in punto, perché
gli orari promessi (promemoria dalle 17, riepilogo del lunedì alle 8) non cambiano. I fogli passano ai 20 e trovano già fatte le
scadenze della lista d'attesa. Le email non devono più lasciare posto alle chiamate dei fogli.

**Passi in fila.** Prima partivano insieme e ognuno chiedeva il suo accesso a Google. In fila il primo lo chiede e gli altri lo
riusano; la durata di ogni passo nei log ha senso. L'errore di un passo non ferma i successivi.

**Accesso a Google in memoria per 50 minuti.** Google lo dà per un'ora. Si salva il valore e mai la richiesta in corso, che non può
passare da una richiesta all'altra. La chiave comprende account, chiave e permessi. Quello di Gmail resta gestito in `lib/email.ts`.

**Impronta della copia.** SHA-256 dei dati letti da D1, salvata in `impostazioni` solo dopo una copia riuscita e tolta prima di
scrivere. Una copia interrotta a metà si rifà quindi per intero. Dopo 23 ore si riscrive comunque: rimette a posto le celle
corrette a mano e tiene sotto le 24 ore l'"ultima copia", oltre cui il pannello mostra un avviso.

**Foglio soci riletto ogni ora.** Comanda lui e non c'è modo di sapere se è cambiato senza chiederlo a Google. Se dopo la
pubblicazione le tracce diranno che è il passo che pesa di più, si affronta a parte.

**Tracce al 100%.** Con il traffico di oggi bastano i 500 MB al giorno del piano gratuito, condivisi con i log. Finita la quota
Cloudflare smette di registrare e il sito continua.

## Skill e guide

`workers-best-practices` (`configuration.md` per log e tracce, `runtime-patterns.md` per lo stato nel modulo e il lavoro in
sottofondo). Guide web moderne: nessuna pertinente, cambiano una frase e un oggetto `Intl` creato una volta sola.
