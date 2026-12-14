## Context

`quota_anno` arriva dalla sincronizzazione del foglio soci: l'anno a quattro cifre trovato nella colonna Quota o
Data tesseramento (`/(20\d\d)/`). `scadenza` arriva dalla colonna Data scadenza, letta con `dataFoglio()` che accetta
gg/mm/aa, gg/mm/aaaa, aaaa-mm-gg e i numeri data del foglio. `statoTessera()` in `src/shared/tessera.ts` usa già la
scadenza (o il 31/12 dell'anno di quota) per il pannello solleciti.

## Decisions

- **Criterio unico `inRegola(s, oggi)`** = `statoTessera(s, oggi).stato !== 'scaduta'`. "In scadenza" conta come in
  regola: la tessera vale ancora. `oggi` è il giorno di calendario a Roma, come per i solleciti.
- **Inviti in SQL**: `COALESCE(u.scadenza, u.quota_anno || '-12-31') >= ?` con la data di oggi a Roma; le date sono
  salvate come AAAA-MM-GG, quindi il confronto tra testi è corretto. Stessa regola di `scadenzaTessera()`.
- **Etichette senza anno**: "quota 2026 ✓" non ha senso con tessere che scavalcano l'anno (a gennaio 2027 una
  tessera valida fino al 25/01 direbbe "quota 2027 ✓"). Si mostra "quota ✓", "quota in scadenza" o "quota da
  rinnovare"; l'attributo `title` dice "Tessera valida fino al gg/mm/aaaa" (o "scaduta il …"). Colori come oggi: tag
  normale per in regola, `terra` per in scadenza e da rinnovare.
- **Scadenza in `/api/me`**: letta in `conProfilo()` insieme ad avatar e preferenze, fuori dalla query della sessione,
  così login e sessioni non cambiano. Solo il socio collegato vede la propria.
- **Anno di tesseramento**: prima `dataFoglio()` sul valore (anno a due cifre e numeri data compresi), poi, se non è
  una data, il primo anno a quattro cifre come oggi ("2026", "quota 2026").
- **Avviso data di tesseramento non leggibile**: soci attivi con `quota_anno` vuoto, calcolato dal database come
  l'avviso della scadenza mancante (`avvisi.senzaQuota`), mostrato nel riepilogo della sincronizzazione e
  nell'elenco soci con numero di tessera (o nome se manca). Nessun dato del socio nei log.

## Risks / Trade-offs

- Più soci risulteranno in regola di oggi (chi ha la tessera valida ma l'anno non letto, o tesserato a fine anno
  precedente con scadenza ancora futura): è il comportamento atteso. Il numero degli inviti potrà crescere.
- La change `uscite-diventano-eventi` modifica lo stesso requisito "Schede dell'area soci": la delta qui parte dal suo
  testo, quindi questa change va archiviata dopo quella.
