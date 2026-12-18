## Context

Le risposte del connettore passano da `filtra` in `src/worker/mcp/filtro.ts`, chiamato da `esegui` in
`esecuzione.ts` per ogni strumento. Lo strumento `contatti` è l'unico con `contatti: true`. Le importanti hanno già il
giro anteprima e codice (`anteprima`, `usaCodice`, tabella `conferme_connettore`).

## Goals / Non-Goals

**Goals:** nessun dato personale nuovo esce senza che qualcuno l'abbia classificato; l'assistente sa che i testi delle
persone non sono ordini; i contatti escono solo dopo un passaggio esplicito; ogni Annulla è provato.

**Non-Goals:** cambiare le rotte del pannello, il registro, i livelli o i tetti; togliere l'Annulla.

## Decisions

1. **Lista bianca con quattro classi.** `sicuro`, `contatto`, `segreto` e `contenuto`. Il contenuto (blocchi delle
   pagine, liste dello zaino, stagioni della guida, righe dei fogli, interruttori delle funzioni) ha chiavi libere:
   dentro non si applica la lista bianca, ma contatti e segreti restano fuori per nome e per forma. L'elenco iniziale
   viene dalle chiavi restituite dalle rotte nei test e nell'anteprima con dati finti, più le colonne lette dalle query
   del Worker.
2. **Un campo sconosciuto si omette e si dice.** Toglierlo in silenzio farebbe sembrare l'assistente rotto; lasciarlo
   passare è il difetto di oggi. La risposta dice il nome dei campi omessi e il Worker lo scrive nei log con
   `console.warn` (solo il nome). Il registro non cambia, perché il suo `esito = 'ok'` serve ai tetti.
3. **Forma prima dell'ignoto.** Un nome non classificato che contiene `mail`, `telefon`, `nascita`, `fiscale`,
   `token`, `password` e simili è trattato come contatto o segreto e non compare neanche fra gli omessi. Un nome già
   classificato vale più della forma (`email_inviata_il` è una data).
4. **Avviso come secondo testo.** Le letture restituiscono due contenuti: il JSON e l'avviso. Così il JSON resta
   leggibile così com'è e l'avviso non si mescola ai dati. Le scritture restituiscono pochi campi e non lo hanno.
5. **`contatti` con anteprima ma lettura.** Nuovo campo `conAnteprima` sullo strumento: usa lo stesso giro delle
   importanti (codice di 6 caratteri, 10 minuti, una volta, legato agli argomenti) ma resta `livello: 'lettura'`, così
   funziona con "Solo lettura", non conta nei tetti e l'annotazione `readOnlyHint` resta vera.
6. **Prova generica dell'Annulla.** Il test usa la stessa `leggi` dello strumento con il cookie del direttivo: stato
   prima, modifica, stato diverso, `annulla_modifica`, stato uguale a prima. Un elenco delle annullabili provate in
   `connettore-scritture.test.ts` più quelle provate qui deve coincidere con le annullabili del catalogo.

## Risks / Trade-offs

- Un campo utile non ancora classificato manca dalle risposte finché qualcuno non lo aggiunge → la risposta lo dice e
  il test delle letture prova ogni vista; aggiungerlo è una riga in `filtro.ts`.
- Un passaggio in più per i contatti → è il compromesso scelto: i contatti sono il dato più delicato che esce.
