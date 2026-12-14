## Why

Chi arriva nuovo non sa cosa aspettarsi dalla prima escursione: cosa mettere nello zaino, come funzionano ritrovo e
auto, cosa serve per iscriversi. Le risposte oggi sono sparse tra FAQ e Associazione. Matteo ha chiesto (14 dicembre
2026) una guida "La tua prima uscita" per i nuovi, **modificabile dal direttivo** e con **più versioni** (generale,
primavera, estate, autunno, inverno) da accendere con un interruttore in base al periodo o alla stagione: in estate
servono acqua e cappello, in inverno strati e ramponcini.

Explore (in breve, con la richiesta già chiara): confrontati due modi per le stagioni.
- *Un blocco "solo in estate"* dentro un'unica pagina: niente doppioni, ma il direttivo non vede mai la pagina intera
  di una stagione e l'editor dovrebbe imparare un concetto nuovo.
- *Una pagina per versione* con un interruttore per stagione: ogni versione si apre con l'editor che il direttivo già
  usa, si vede com'è davvero e si pubblica da sola. Scelto questo, che corrisponde a "più versioni con un toggle".

## What Changes

- **Pagina pubblica `/prima-uscita`** ("La tua prima uscita") con contenuto di partenza scritto nel codice: chi
  siamo, cosa portare, come iscriversi, ritrovo e auto, sul sentiero, dopo l'uscita.
- **Cinque versioni**, tutte pagine a blocchi modificabili con l'editor delle pagine (bozza, anteprima, pubblica,
  storico): *Generale* più *Primavera*, *Estate*, *Autunno* e *Inverno*, ognuna con contenuto di partenza che aggiunge
  i consigli della stagione.
- **Riquadro "Guida per la prima uscita"** nella scheda "Pagine del sito" del direttivo:
  - modo *Cambia da solo con la stagione*: per ogni stagione un interruttore *Accesa* e il periodo (dal giorno/mese
    al giorno/mese, modificabile); il sito mostra la prima stagione accesa che comprende la data di oggi, altrimenti
    la versione generale;
  - modo *Sempre la stessa*: una versione scelta, mostrata tutto l'anno;
  - si vede quale versione è online ora, e ogni versione ha il suo pulsante *Modifica*.
  - Di partenza: modo stagioni con tutte le stagioni spente, quindi online c'è la versione generale finché il
    direttivo non accende una stagione.
- Le versioni di stagione non hanno un indirizzo pubblico proprio: i visitatori vedono solo `/prima-uscita`.
- **Interruttore "Mostra la guida nel sito"** (regola di Matteo: le funzioni non essenziali si accendono e spengono
  dal direttivo), voce del registro "Funzioni del sito" mostrata anche nel riquadro: spenta, la pagina non esiste e il
  link sparisce; i testi restano salvati.
- **Link alla guida** nella fascia "Cammina con noi tutto l'anno" in fondo alle pagine (visibile a chi non è socio in
  regola), solo con la guida accesa. Il direttivo può aggiungerne altri dall'editor, per esempio in home.
- Il cambio di impostazioni finisce nel registro del direttivo.

## Capabilities

### New Capabilities
- `guida-prima-uscita`: guida per i nuovi con versioni per stagione scelte dal direttivo.

### Modified Capabilities

Nessuna: la guida usa le pagine a blocchi e l'editor della change `pagine-modificabili` senza cambiarne il
comportamento.

## Impact

- **Codice**: `src/shared/guida.ts` (versioni, impostazioni, scelta della versione), `src/shared/pagine-predefinite.ts`
  (contenuti di partenza e cinque pagine di base in più), `src/worker/rotte/pagine.ts` (pagina pubblica e rotte
  `/api/admin/guida`), `src/worker/meta-pagine.ts` e `src/worker/sitemap.ts`, `src/app/pagine/area/GuidaVersioni.tsx`
  e `PagineSito.tsx`, `src/app/main.tsx`, `src/app/componenti/Layout.tsx`, `src/shared/funzioni.ts` (voce `guida_prima_uscita`), server finto dell'anteprima.
- **Database**: nessuna migrazione. Le versioni sono righe della tabella `pagine` (slug `prima-uscita` e
  `prima-uscita-<stagione>`), le impostazioni una riga di `impostazioni` (chiave `guida_prima_uscita`).
- **Sicurezza e permessi**: rotte di modifica sotto `/api/admin/` (solo direttivo), impostazioni validate sul server.
  Nessun cambio a login, CSP, workflow o configurazione Cloudflare.
- **Dati personali**: nessuno.
- **Piano gratuito**: una lettura in più di `impostazioni` per la pagina della guida, con la stessa cache di 60 secondi.
