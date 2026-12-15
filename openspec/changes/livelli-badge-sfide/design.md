## Context

- `GET /api/mie` restituisce già tutte le iscrizioni del socio con tipo, difficoltà, km, dislivello, ora, auto, posti e
  `fatta` (regola `uscitaFatta()` di `src/worker/uscite-fatte.ts`, che il thread del registro presenze sta portando
  sulla colonna `assente`: il gioco usa solo `fatta`, quindi segue da solo).
- `src/shared/traguardi.ts` calcola nel browser riepilogo e otto traguardi; `Storico.tsx` li mostra; "Il tuo anno"
  (`src/shared/anno.ts`) e i compagni di viaggio (`/api/mie/compagni`, campo `diversi`) esistono.
- Interruttori in `src/shared/funzioni.ts` con `useFunzione()`; impostazioni chiave/valore nella tabella
  `impostazioni`; registro con `voceRegistro()`; conferme con la finestra comune del sito.
- Proposta grafica approvata: https://claude.ai/artifact/NuYwRsBJ7L3q6f8UJYmDEU (copia in project-files
  `anteprime/gamification/`).

## Goals / Non-Goals

**Goals:**
- Tutto il calcolo personale in una funzione pura condivisa, testata, che gira nel browser anche offline.
- Il server aggiunge solo ciò che il browser non può sapere: totali del gruppo e assegnazioni del direttivo.

**Non-Goals:**
- Classifiche, confronti, livelli visibili ad altri soci (eventuale interruttore nel Profilo in una change futura).
- Premi materiali, punti negativi, badge che si perdono.
- Notifiche email o push per i badge.

## Decisions

1. **Calcolo nel browser** (`src/shared/gioco.ts`): `calcolaGioco({ iscrizioni, riconoscimenti, gruppo, compagniDiversi,
   oggi })` restituisce punti, livello, prossimo livello, badge (con grado, data di presa, quanto manca), sfide per anno,
   passaporto e contributo al gruppo. Stesso approccio dei traguardi: niente tabelle per i badge calcolati, nessun
   costo sul piano gratuito. Alternativa scartata: salvare i badge nel database con un job notturno, più codice e
   più scritture per un dato che si ricava sempre.
2. **Data di presa**: ordinando le uscite fatte per data, un badge è preso alla data dell'uscita che fa superare la
   soglia. Serve sia per mostrarla sia per la finestra "Badge nuovo".
3. **Badge nuovo**: in `localStorage` (chiave `tq-badge-visti`, per utente) l'elenco delle chiavi già viste. Se manca
   (prima visita, altro dispositivo) si salva tutto come visto senza finestre. La chiave di un badge a gradi include il
   grado; quella di una sfida l'anno; quella di un badge speciale l'id dell'assegnazione. Su un secondo dispositivo il
   badge preso di recente non si vede in finestra: accettabile, resta nella collezione con "nuovo" per 14 giorni.
4. **Dati nuovi** (migrazione con il primo numero libero al merge, oggi 0018 perché 0016-0017 sono prenotati da PR
   aperte):
   - `badge_speciali(id, nome, descrizione, icona, creato, creato_da)`;
   - `riconoscimenti(id, utente_id, badge_id NULL, punti NULL, motivo, creato, creato_da)` con CHECK che ci sia
     esattamente uno tra badge e punti, punti tra 1 e 500, indice unico parziale su `(utente_id, badge_id)` quando
     `badge_id` non è nullo, `ON DELETE CASCADE` dal badge. Indice su `utente_id`.
   - Obiettivi nella tabella `impostazioni`: `gioco:obiettivo:AAAA` (metri) e `gioco:mese:AAAA-MM` (presenze).
   Un socio non attivo tiene le sue assegnazioni come le iscrizioni; la cancellazione dei dati di un socio le cancella.
5. **`GET /api/gruppo`** pubblica, cache 10 minuti come `/api/numeri`: una query somma `dislivello` e presenze delle
   uscite fatte dell'anno (stessa `uscitaFatta()` su tutte le iscrizioni) e raggruppa per mese. Restituisce anche gli
   obiettivi. Nessun dato per persona.
6. **Badge del mese** calcolato nel browser: mese chiuso, obiettivo impostato, presenze >= obiettivo, socio con
   almeno un'uscita fatta in quel mese. Il gruppo restituisce i mesi dell'anno in corso e di quello prima, così a
   gennaio si vede ancora dicembre.
7. **Rotte del direttivo** sotto `/api/admin/` (già protette): `GET/POST/PUT/DELETE /api/admin/badge-speciali`,
   `GET/POST /api/admin/soci/:id/riconoscimenti`, `DELETE /api/admin/riconoscimenti/:id`, `PUT /api/admin/gioco/obiettivi`.
   Input limitati con `testo()`, query con `prepare().bind()`. Registro: "Badge speciale" e "Riconoscimento" con nome
   del socio, mai il motivo (che può parlare della persona).
8. **Icone**: badge a scudo in SVG disegnato nel codice (componente `Scudo`), con l'icona del set `<Icona>` dentro.
   Gradi: grado 1 una banda bordeaux, grado 2 due bande, grado 3 scudo pieno bordeaux con segnavia bianco in testa;
   da prendere tratteggiato grigio. Sfide dell'anno in `--accento` con l'anno sotto. Badge speciali pieni con una
   stellina in testa. Regole aggiunte a `DESIGN.md` (eccezione dichiarata: la finestra del badge nuovo ha raggi
   disegnati e, se il dispositivo non chiede meno movimento, una piccola comparsa dello scudo).
9. **Condividi**: immagine 1080 × 1350 disegnata su canvas come "Il tuo anno" (stesso modulo di disegno), con badge,
   nome del badge, nome del socio e logo; poi Web Share se c'è, altrimenti scaricamento.
10. **Interruttori**: `gioco` ("Livelli, badge e sfide", acceso) e `gioco_home` ("Obiettivo di gruppo in home",
    acceso). Con `gioco` spento `/api/gruppo` risponde comunque (solo totali) ma nessuna schermata lo usa.

## Risks / Trade-offs

- [Punti uguali scontentano chi fa percorsi duri] → la difficoltà ha i suoi badge (Prima EE, EE ×5) e la salita i suoi.
- [Badge calcolati: se il direttivo corregge una presenza un badge può sparire] → è giusto così (dato sbagliato);
  succede raramente e solo per errori di registrazione.
- [Totali del gruppo pubblici] → solo somme annuali e mensili, già simili a `/api/numeri`.
- [Migrazione in conflitto di numero con altre PR] → si rinumera al merge, prima di unire.
