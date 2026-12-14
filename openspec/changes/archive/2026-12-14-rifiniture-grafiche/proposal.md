# Proposal

## Why

Il primo audit grafico fatto con la skill Impeccable (14 dicembre 2026) ha trovato quattro problemi ad alta priorità,
che Matteo ha scelto di correggere subito: la tabella delle richieste di iscrizione è illeggibile da telefono, nel
tema scuro resta una fascia bianca sotto il blocco in alto di ogni pagina, i passi di "Nuova uscita" da telefono vanno
a capo parola per parola, e `DESIGN.md` dice che il tema scuro non esiste e si contraddice sulle ombre delle schede.

## What Changes

- **Richieste di iscrizione da telefono**: la tabella diventa una scheda per richiesta, con l'etichetta davanti a ogni
  dato, come già l'elenco dei soci. Le celle vuote non compaiono.
- **Tema scuro**: il profilo delle montagne in fondo al blocco in alto prende il colore della pagina invece del bianco;
  le iniziali dell'avatar di chi è entrato e l'etichetta "attiva" della tessera tornano sopra 4,5:1 di contrasto.
- **Passi di "Nuova uscita" da telefono**: il passo in corso prende lo spazio libero e il suo nome resta su una riga;
  gli altri passi mostrano solo il numero (come già previsto).
- **DESIGN.md**: descrive il tema scuro (scelta, variabili, regole) e una sola regola per raggi e ombre delle schede.
  La sezione di progetto della skill Impeccable smette di dire "niente modalità scura".

Resta fuori: le altre 11 proposte dell'audit (priorità media e bassa), che si faranno con change proprie se Matteo le
sceglie; nessun cambio al tema chiaro da computer, al database, alle API o alle dipendenze.

## Capabilities

### Modified Capabilities

- `interfaccia`: tabelle a schede da telefono e passi delle procedure su una riga.
- `sito-pubblico`: il tema scuro non lascia superfici bianche fisse nel blocco in alto.

Impatto: `src/app/pagine/area/Direttivo.tsx`, `src/app/componenti/Pagina.tsx`, `src/app/stili.css`,
`src/app/stili-storici.css`, `src/app/tema-scuro.css`, `DESIGN.md`, `.claude/skills/impeccable/SKILL.md`.
