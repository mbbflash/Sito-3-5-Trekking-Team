# Design

## Due passaggi

`main.ts` lavora come prima e alla fine scrive un solo file JSON, con i file cambiati in base64 e i testi del progetto
originale. Un file solo, letto da Node, evita i rischi di un archivio da estrarre (percorsi fuori dalla cartella,
collegamenti simbolici). Ai programmi che avvia passa un elenco chiuso di variabili d'ambiente.

`applica.ts` gira su una copia pulita di `main` senza `npm ci`. Usa solo parti di Node e i nostri file, quindi il token
non sta mai sulla stessa macchina di codice esterno. Le regole sono in `controlli.ts`, senza file né rete, provate dai test:

- elenco chiuso di percorsi per skill;
- in `package.json` cambia solo la versione di OpenSpec, nel lockfile ogni pacchetto cambiato arriva dal registro npm con
  la sua impronta;
- nell'intestazione dei `SKILL.md` solo chiavi conosciute, perché alcune danno permessi o eseguono comandi.

Il testo della PR (`pr.ts`) nasce dai file controllati. I testi esterni finiscono in un blocco di codice con un recinto più
lungo di qualsiasi fila di apici che contengono, quindi non possono chiuderlo.

## Attesa di tre giorni

Per i pacchetti npm la data la mette il registro. Per tag e commit la scrive l'autore. L'API di GitHub ha le date dei push,
ma non per i tag, quindi si conta dal giorno in cui il nostro controllo vede la versione: la PR non si unisce mai da sola e
porta scritta la prima data utile. Alternativa scartata: salvare lo stato tra un mese e l'altro, che ritarderebbe tutto di
un mese.

## Cache

`cache-mode: none` (GitHub, settembre 2026) toglie ai workflow di produzione e a quello delle skill ogni accesso alla
cache comune. Il costo è una installazione più lenta di qualche secondo.

## Copia del database

Prima `npm ci` partiva dall'ultimo codice di `main`. Ora si usa l'ultima release, che esiste solo dopo una pubblicazione
riuscita, controllando nome e appartenenza a `main`. `--ignore-scripts` basta per `wrangler d1 export` e `r2 object put`
(provato in locale fino alla chiamata a Cloudflare).
