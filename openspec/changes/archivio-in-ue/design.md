# Design

## Decisioni

**Copia dal Worker e non a mano.** La giurisdizione di un bucket non si cambia dopo la creazione, quindi i file vanno copiati. Il
Worker vede tutti e due i bucket e non servono credenziali in più. Un comando da terminale avrebbe chiesto un token di produzione
su un computer.

**Un solo punto che conosce i due bucket.** `conArchivio(env)` avvolge `FOTO` all'ingresso del Worker. Le rotte continuano a usare
`env.FOTO` e non sanno del passaggio. `get` e `head` provano il bucket nuovo e poi quello precedente, `delete` agisce su
entrambi (un dato cancellato non deve restare nell'altro), `put` e `list` riguardano solo il nuovo.

**Elenchi incompleti per poco.** Fino alla fine della copia `list` può mostrare meno file del vero. Lo usano solo pannello e
pulizia notturna, che cancella i file di troppo e non quelli mancanti, quindi il giro dopo si rimette in pari.

**Copia a gruppi.** Al massimo 60 file per giro, uno alla volta e in streaming, per restare lontani dalle 1.000 chiamate
ai servizi Cloudflare per esecuzione. R2 rifiuta la scrittura se l'impronta MD5 non torna. Se un file viene cancellato mentre
si copia, la copia appena scritta si toglie.

**Fine del passaggio.** Quando non manca più niente si scrive `archivio_spostato` in `impostazioni` e il giro orario non fa
altro. Se il bucket precedente non è collegato (anteprima, locale) non succede nulla.

**Dopo il passaggio.** Il 27 dicembre 2026 i file erano tutti nel bucket europeo, identici, e la copia settimanale ci è arrivata.
Si tolgono `FOTO_PRECEDENTE`, `src/worker/archivio.ts` e i suoi test; le rotte usano `env.FOTO` come prima. Il bucket precedente si
cancella solo dopo la pubblicazione, perché la versione online lo tiene ancora collegato.

## Alternative scartate

- **Sippy o Super Slurper**: spostano da altri fornitori o richiedono passaggi e token dalla dashboard.
- **Cambio secco del binding**: foto e ricevute mancanti fino alla copia.

## Skill Cloudflare

`workers-best-practices`: binding al posto dell'API REST, corpi in streaming, lavoro agganciato con `waitUntil`, tipi generati con
`npm run cf-typegen`.
