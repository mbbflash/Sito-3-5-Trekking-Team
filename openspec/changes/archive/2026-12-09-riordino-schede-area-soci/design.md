## Context

L'area soci è disegnata da `pagArea()` in `src/pagina.html`: una lista `schede` di coppie `[chiave, etichetta]` resa come pulsanti `data-s`, e una mappa chiave → funzione (`sAvvisi`, `sUscite`, `sMie`, `sProponi`, `sDocumenti`, `sProfilo`, `sRichieste`, `sProposte`, `sSoci`, `sGestUscite`, `sGestContenuti`). La scheda attiva è in `schedaArea`.

## Goals / Non-Goals

**Goals:** al massimo 3-4 etichette visibili per volta; nessuna funzione persa; stesse chiavi interne, così link e test esistenti continuano a funzionare.

**Non-Goals:** cambiare API, permessi, dati o il contenuto delle singole schede; nuovi ruoli (eventuale ruolo "organizzatore" sarà una change separata).

## Decisions

- **Due gruppi di schede** `SOCI` (avvisi, uscite, mie) e `DIRETTIVO` (richieste, soci, gestUscite, gestContenuti). Il gruppo mostrato dipende dalla scheda attiva; l'interruttore porta a `avvisi` o `richieste`.
- **Schede "nascoste"** (`proponi`, `documenti`, `profilo`, `proposte`) restano chiavi valide di `schedaArea`, raggiungibili da pulsanti interni; la mappa `NASCOSTE` indica quale scheda visibile evidenziare (es. `proponi` → `uscite`).
- **Composizione invece di duplicazione**: `sAvvisi` = avvisi + `sDocumenti`; `sUscite` = riquadro Proponi + elenco; `sRichieste` = richieste + `sProposte`. Le funzioni originali restano (rinominate `…Solo`) per non toccare la loro logica.
- **Sicurezza invariata**: un socio non direttivo che imposta una chiave del direttivo torna alla Bacheca lato interfaccia; le API `/api/admin/` restano protette dal server (requisito "Accesso riservato").
- Alternativa scartata: menu a tendina "Altro" per le schede in più. Nasconde le funzioni invece di metterle dove servono e su telefono è meno comodo.

## Risks / Trade-offs

- [Chi era abituato alla scheda Documenti non la trova] → la sezione "Documenti" è in vista nella Bacheca, prima scheda all'accesso.
- [Test e2e che cliccano schede rimosse] → aggiornare i selettori; le chiavi `data-s` restano le stesse.
