## Why

Il sito decide quali fogli Google delle uscite riaggiornare guardando l'indirizzo della richiesta con delle
espressioni regolari (`usciteToccate` in `fogli-uscite.ts`). È fragile in due modi: una rotta nuova che cambia gli
iscritti ma ha un indirizzo diverso non aggiorna nulla finché qualcuno non si ricorda di aggiungerla, e qualsiasi
modifica del direttivo sotto `/api/admin/eventi`, `iscrizioni` o `soci` (anche una presenza o una nota) fa ripartire
l'allineamento di tutte le uscite, con chiamate a Google che non servono. Anche i cambiamenti fatti fuori dalle
richieste (sincronizzazione del foglio soci, subentri scaduti) non arrivano ai fogli finché il giro orario non li
ritrova a turno.

## What Changes

- **Zona sensibile, schema del database**: tabella nuova `fogli_da_allineare` e cinque trigger su `iscrizioni`,
  `utenti` ed `eventi` che vi segnano l'uscita solo quando cambia un dato che il foglio mostra. Migrazione
  `0031_fogli_da_allineare.sql` e `schema.sql`.
- Dopo ogni richiesta che scrive, il Worker prende dalla coda al massimo 6 uscite (togliendole in un colpo solo) e
  aggiorna solo quei fogli. Niente più espressioni regolari sugli indirizzi.
- Il giro orario svuota prima la coda e poi riallinea a turno le altre con quel che resta delle 6 uscite per giro.
- Un'uscita vecchia (oltre 7 giorni) si aggiorna da un cambiamento solo se ha già un foglio; non ne nasce uno nuovo.
- Senza `FOGLI_USCITE_CARTELLA` la coda si svuota al giro orario e nulla parte.

La copia sui fogli della vecchia app (`copia-fogli`) resta com'è: copia molte tabelle e il suo filtro sugli indirizzi
esclude solo i salvataggi automatici.

## Capabilities

### New Capabilities

### Modified Capabilities

- `fogli-iscritti-uscite`: l'aggiornamento parte dai cambiamenti dei dati, non dagli indirizzi delle richieste.

## Impact

- `schema.sql`, `migrations/0031_fogli_da_allineare.sql`, `src/worker/fogli-uscite.ts`, `src/worker/index.ts`,
  `src/worker/storico-presenze.ts` (conteggio delle presenze importate).
- Test: `tests/api/fogli-uscite.test.ts`.
- `docs/fogli-uscite.md`, `docs/database.md`.
- Meno chiamate a Google: una presenza o una nota del direttivo non riaggiornano più nessun foglio.
