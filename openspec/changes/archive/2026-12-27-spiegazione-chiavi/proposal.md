# Spiegazione delle chiavi negli avvisi tecnici

## Why

In Avvisi tecnici ogni chiave è solo un nome in codice con una data. Chi legge non sa che cos'è, a cosa serve, dove è salvata e cosa
si ferma se scade, e non vede che esistono anche chiavi senza scadenza, come quelle di Google. Le risposte ci sono, ma solo nella
guida `docs/contributi-e-segreti.md`.

## What Changes

- Sotto ogni chiave conosciuta il pannello scrive a cosa serve, dove è salvata, cosa succede se scade e il link ai passi per rinnovarla.
  I testi li porta il sito: nel database restano nome e data, e le righe già scritte valgono senza toccarle.
- Una chiave aggiunta a mano, che il sito non conosce, ha una nota libera e facoltativa.
- Sotto il modulo, "Gli altri secret del sito", in sola lettura e con due sezioni chiuse:
  - "Chiavi senza scadenza": account di servizio Google, accesso con Google, `SESSION_SECRET`, Turnstile e codice del primo avvio, con le
    stesse informazioni;
  - "Impostazioni salvate come secret": fogli, cartelle, account e caselle, con il nome e che cosa contengono.
- Il link alla guida completa resta sempre visibile.
- Un controllo automatico, dentro `npm run lint`, si ferma se le tabelle della guida e i testi del pannello non coincidono.
- Il nome di una chiave non è più tagliato nel campo.

Resta fuori:
- controllare se un secret è davvero impostato o valido;
- mettere le spiegazioni anche nell'email, che ha già il link alla guida.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: spiegazione delle chiavi, nota per quelle aggiunte a mano, elenco degli altri secret, guida e pannello
  allineati.

## Impact

- Codice: `src/app/chiavi-sito.ts` (testi), la card `AvvisiTecnici.tsx` e i suoi stili, la nota in `src/shared/avvisi-tecnici.ts`,
  `scripts/chiavi-guida.ts` e lo script `lint` di `package.json`, il server finto dell'anteprima.
- API: `nota` facoltativa in ogni chiave di `GET` e `PUT /api/admin/avvisi-tecnici`.
- Database: nessuna modifica allo schema.
- Sicurezza: nomi, uso e posto dei secret sono già pubblici nella guida. Mai valori, date o identificativi; il modulo ripete di non
  scrivere il valore, anche nella nota.
- Documenti: tabelle di `docs/contributi-e-segreti.md`, `docs/api.md`.
