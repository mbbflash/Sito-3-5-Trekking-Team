## Why

Per ogni nuovo socio con tessera partecipante il direttivo deve attivare l'assicurazione AICS inserendo il socio a mano
sul portale AICS Network (Soci > Nuovo socio): cognome, nome, sesso, data, provincia e luogo di nascita, codice
fiscale, residenza, email, cellulare, qualifica e attività sociale, quasi tutti in tendine con ricerca. I dati sono già
nel sito, perché il modulo di adesione li raccoglie (change `modulo-iscrizione-integrato`), ma vanno ricopiati campo per
campo.

AICS non offre API né un tracciato di importazione documentato. Lo studio di fattibilità ha valutato tre strade
(importazione da file, compilazione assistita nel browser del direttivo, robot sul server con le credenziali del
circolo); il direttivo ha scelto la **compilazione assistita**: è gratuita, non richiede di salvare nel sito le
credenziali AICS e lascia sempre a una persona il clic su Conferma.

## What Changes

- Nel pannello **Richieste** del direttivo, per ogni richiesta **partecipante approvata** con i dati anagrafici, una
  colonna **AICS** con lo stato ("da fare" oppure "fatto il gg/mm/aaaa") e due pulsanti:
  - **Compila AICS**: copia negli appunti i dati del socio già nel formato del modulo AICS (sesso e luogo di nascita
    ricavati dal codice fiscale, date gg/mm/aaaa, cellulare solo cifre, valori fissi del circolo);
  - **Fatto su AICS**: segna la richiesta come inserita su AICS, con data e nome di chi l'ha segnata.
- Una pagina **Segnalibro AICS** nel pannello, con il segnalibro da trascinare nella barra dei preferiti e le istruzioni.
  Il segnalibro, premuto sulla pagina Nuovo socio del portale AICS, legge i dati dagli appunti, compila campi e tendine
  (aspettando le tendine che si ricaricano, come provincia e comune), evidenzia i campi che non è riuscito a compilare e
  mostra un riepilogo. Siccome il modulo AICS ricarica tutta la pagina a ogni scelta importante, la compilazione avviene
  in una finestra nuova seguita dal segnalibro. **Non preme mai Conferma** e svuota gli appunti dopo la lettura.
- Valori fissi messi dal segnalibro: qualifica sociale "Socio", attività sociale "TURISMO - Escursionismo turistico -
  T0005", "Da stampare" spuntato, nessuna polizza facoltativa. "Iscritto alla newsletter" resta com'è nel modulo AICS.
- Voci nuove nel **Registro** del direttivo: "dati copiati per AICS" e "segnato fatto su AICS", con il nome del socio e
  senza dati anagrafici.
- Colonne nuove in `richieste` (`aics`, `aics_da`) con migrazione `0006`.

Resta fuori:
- tessere **sostenitore** (non hanno l'assicurazione AICS e non vanno su AICS);
- **rinnovi** dei soci già presenti su AICS e soci inseriti a mano dal direttivo senza richiesta dal modulo: il sito
  non ha i loro dati anagrafici;
- qualsiasi accesso del sito al portale AICS: nessuna credenziale AICS nel sito, nei secret o in GitHub, nessun robot,
  nessun invio automatico;
- importazione da file con il pulsante IMPORTA di AICS e passaggi successivi nel menu TESSERE (dopo Conferma il lavoro
  è finito);
- uso da telefono: il segnalibro è pensato per il computer (Chrome, Edge, Firefox).

## Capabilities

### New Capabilities

- `aics`: compilazione assistita del modulo Nuovo socio del portale AICS dal pannello del direttivo (dati in formato
  AICS, segnalibro, stato "fatto su AICS").

### Modified Capabilities

- `registro-direttivo`: il registro include anche la copia dei dati per AICS e la richiesta segnata fatta su AICS.

## Impact

- Database: due colonne nuove in `richieste` (`schema.sql` + `migrations/0006_aics.sql`). Zona sensibile prevista da
  questa change.
- Worker: `POST /api/admin/richieste/:id/aics` (azione `copiato` o `fatto`), riservata al direttivo con controllo di
  origine; tipo `AzioneRegistro` con `aics`.
- Frontend: colonna AICS e pulsanti in `src/app/pagine/area/Direttivo.tsx`, pagina del segnalibro, modulo condiviso che
  ricava sesso, data e codice catastale dal codice fiscale (`src/shared/`); anteprima con dati finti in
  `src/app/anteprima/server.ts`.
- Tabella codice catastale → provincia (il luogo di nascita su AICS dipende dalla provincia): dati pubblici ISTAT,
  caricata solo quando il direttivo preme "Compila AICS".
- Nessuna dipendenza nuova, nessun workflow, nessun secret. Resta nel piano gratuito di Cloudflare: è tutto lavoro del
  browser del direttivo più una scrittura in D1 per clic.

**Dati personali (GDPR).** Il sito non raccoglie dati nuovi: usa quelli già nella richiesta di adesione, già visibili
al direttivo. L'informativa dice già che servono "ad attivare l'assicurazione AICS dei soci partecipanti". I dati
passano dal sito agli appunti del computer di chi è del direttivo e da lì al portale AICS, senza server intermedi; il
segnalibro svuota gli appunti dopo la lettura. Il registro e i log non contengono codice fiscale né altri dati
anagrafici. La cancellazione dopo 12 mesi resta invariata.

**Sicurezza.** Il segnalibro è codice fisso, scritto per intero nel link (non scarica script da altri siti) e gira
solo quando il direttivo lo preme sul portale AICS; se la pagina aperta non è quella del portale AICS si ferma. La
rotta nuova è riservata al direttivo e controlla l'origine come le altre rotte del pannello.
