# Quiz della serata

Change OpenSpec: `openspec/changes/quiz-annuale/` (proposta, design, spec e `tasks.md` con lo stato dei lavori).
Spec di riferimento: `openspec/changes/quiz-annuale/specs/quiz-serata/spec.md`.

Il quiz gira nello stesso Worker del sito, su un secondo dominio `quiz.trequintitrekking.it` (negli altri ambienti
sotto `/quiz`). Una partita è un Durable Object `PartitaQuiz` che calcola tempi e punti; domande, risultati e
organizzatori stanno in D1; il foglio Google si usa con l'account di servizio del sito.

## Dove sta il codice

| Parte | File |
| --- | --- |
| Logica di gioco pura (riduttore, punti, classifica, avatar, messaggi) | `src/shared/quiz/` |
| Durable Object della partita | `src/worker/quiz/partita.ts` |
| Rotte (dominio, codice della serata, area amministrativa, impostazioni) | `src/worker/quiz/rotte.ts` |
| Foglio Google (schede Domandev2 e Risultativ2; Domande, Risultati e Config restano all'app vecchia) | `src/worker/quiz/foglio.ts` |
| Interfaccia React (telefono, proiettore facoltativo, area amministrativa) | `src/quiz/`, pagina `quiz.html` |
| Pulsante "Quiz" nel sito e interruttore del direttivo | `src/app/componenti/Layout.tsx`, `src/app/pagine/Home.tsx`, `src/app/pagine/area/Direttivo.tsx` |
| Test | `tests/unit/quiz-*.test.ts`, `tests/api/quiz.test.ts` |

## Provarlo in locale

```bash
export PATH=/opt/node24/bin:$PATH   # solo nel container di Claude
npm ci
npm run db:local                     # crea anche le tabelle quiz_*
npm run dev                          # http://localhost:5173
```

1. Crea il primo account del direttivo (pagina del sito, primo avvio) ed entra.
2. Vai su `http://localhost:5173/quiz/admin`: crea una partita, scrivi il codice (almeno 4 caratteri), aggiungi
   domande, salva, poi "Apri ai giocatori".
3. In un'altra finestra (o in incognito) apri `http://localhost:5173/quiz`, metti il codice, scegli nome e avatar.
4. Dall'area amministrativa: "Prima domanda", "Rivela", "Classifica", "Podio"; la stanza permette di togliere o
   rinominare un giocatore, azzerare i punteggi o svuotare la stanza.

## Passi dalla dashboard prima del primo uso (Matteo)

1. Cloudflare: nessun record DNS `quiz` già presente su trequintitrekking.it (il dominio lo crea la pubblicazione).
2. Foglio Google del quiz: condividerlo come Editor con l'email dell'account di servizio (la stessa del foglio soci).
3. Worker > Settings > Variables and Secrets: secret `QUIZ_FOGLIO_ID` con l'id del foglio (la parte dopo `/d/`).
4. Pannello del direttivo, scheda Pagine del sito: accendere "Mostra il pulsante Quiz nel sito" quando serve.

Senza `QUIZ_FOGLIO_ID` il quiz funziona lo stesso; solo i pulsanti del foglio restano spenti.
