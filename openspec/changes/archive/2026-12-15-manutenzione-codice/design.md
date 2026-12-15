## Context

Le foto caricate dal direttivo stanno in R2 sotto `foto/<uuid>.<est>` (`POST /api/admin/foto`), quelle
dell'archivio del vecchio sito sotto `foto/vs-...`. Si usano scrivendo `/foto/<nome>` nei blocchi JSON di
`eventi.pagina` e `eventi.pagina_bozza`, `pagine.bozza` e `pagine.pubblicata`, nelle versioni salvate
(`versioni_pagine.blocchi`) e, per le funzioni più nuove, in qualche valore di `impostazioni`.

## Decisions

1. **Foto usate** = tutti i nomi che compaiono come `/foto/<nome>` nei testi di quelle colonne, più `eventi.descrizione`
   e `avvisi.testo` per sicurezza. Le versioni salvate contano: ripristinare una versione non deve trovare una foto
   cancellata. Le sorgenti sono in un solo elenco in `src/worker/foto.ts`.
2. **Margine di 7 giorni**: una foto caricata da meno di 7 giorni non compare mai, perché può essere in una bozza
   salvata solo sul dispositivo dell'editor.
3. **Elenco** con `FOTO.list({ prefix: 'foto/' })` a pagine da 1000, al massimo 5 pagine; le foto non usate dalla più
   vecchia, al massimo 300 per volta.
4. **Eliminazione** solo dal direttivo e dopo un nuovo controllo: se nel frattempo la foto è tornata in uso o è troppo
   recente, il sito rifiuta. Voce `foto` nel registro con il nome del file.
5. **Cache** con `caches.default`: chiave = indirizzo della richiesta senza query; alla prima lettura la risposta di
   R2 si copia in cache con `waitUntil`. Eliminando si chiama `cache.delete` (vale per il centro dati che risponde;
   altrove la foto scade dalla cache da sola, ma non è più usata da nessuna pagina).
6. **Test del server finto**: legge con `import.meta.glob` i sorgenti del Worker, trova le rotte `app.metodo('/api/...')`,
   le chiama sul server finto con la persona demo del direttivo e fallisce se una risponde "Non disponibile
   nell'anteprima". Le esclusioni stanno in un elenco con il motivo.

## Risks / Trade-offs

- Una foto scritta in un posto nuovo non elencato tra le sorgenti risulterebbe "non usata": per questo l'eliminazione
  resta manuale, con anteprima e conferma, e il 7 giorni di margine.
