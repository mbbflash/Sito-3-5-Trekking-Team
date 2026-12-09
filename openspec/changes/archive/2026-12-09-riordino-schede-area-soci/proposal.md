## Why

In cima all'area soci ci sono troppe etichette: un membro del direttivo vede 11 schede su due righe (6 per i soci, 5 del direttivo), più 8 voci nel menu del sito. Chi entra non capisce subito dove andare e su telefono le schede occupano mezzo schermo prima del contenuto. La richiesta viene dal presidente.

## What Changes

- Area soci ridotta a **3 schede**: Bacheca, Uscite, Le mie uscite.
- **Profilo** diventa un pulsante accanto a "Esci" nella testata dell'area soci.
- **Documenti** si mostrano in fondo alla Bacheca (sezione "Documenti").
- **Proponi un'uscita** diventa un riquadro con pulsante in cima alla scheda Uscite; la pagina della proposta ha un link "← Torna alle uscite".
- Per il ruolo `direttivo`: un **interruttore "Area soci / Direttivo"** e, in modalità Direttivo, **4 schede**: Richieste, Soci, Uscite e pagine, Bacheca e documenti. Le **proposte dei soci** si mostrano in fondo alla scheda Richieste.
- Testata dell'area soci: "Ciao <nome>", etichetta della quota, Profilo, Esci (tolta l'etichetta del tipo di tessera, che resta visibile nel pannello Soci).
- Menu del sito: tolta la voce **Home** (il logo porta già alla home). L'hash `#home` resta valido.
- Nessun cambio di API, database, permessi o URL.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `area-soci`: cambia il requisito "Schede dell'area soci" (da 6 a 3 schede, Profilo/Documenti/Proponi spostati).
- `gestione-direttivo`: nuovo requisito sull'organizzazione del pannello (interruttore e 4 schede, proposte dentro Richieste).
- `sito-pubblico`: nuovo requisito sul menu principale (senza voce Home).

## Impact

- `src/pagina.html` (funzione `pagArea`, `sAvvisi`, `sUscite`, `sRichieste`, `sProponi`, menu, CSS).
- `anteprima/index.html` da riallineare.
- `public/sw.js`: nuova `VERSIONE`.
- Test e2e: verificare `tests/e2e/` (selettori delle schede).
- Nessun impatto su Cloudflare (piano gratuito), API, schema o sicurezza: i controlli dei permessi restano lato server.
