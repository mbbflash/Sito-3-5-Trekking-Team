# Design

## Context

Il giro orario degli avvisi (`giroAvvisi`) manda già due email tecniche, errori nuovi e riepilogo del lunedì, con destinatari letti
dal secret `EMAIL_RIEPILOGO` e una funzione d'invio comune in `src/worker/errori.ts`. I cron gratuiti sono finiti, quindi l'avviso
va dentro quel giro. Le impostazioni scritte dal direttivo (zaino, stagioni) stanno in JSON nella tabella `impostazioni`. La repo è
pubblica: date e indirizzi veri non possono comparire in codice, test, migrazioni o documenti.

## Goals / Non-Goals

**Goals:**
- Dopo un rinnovo si aggiorna una data dal pannello, senza toccare codice o secret.
- Un avviso perso o doppio non deve essere possibile per un giro saltato, due giri insieme o la posta ferma.

**Non-Goals:**
- Una coda di email nuova o una tabella nuova: le chiavi sono meno di dieci.
- Destinatari diversi per ogni tipo di avviso.

## Decisions

1. **Dati in `impostazioni`, una riga JSON con chiavi e destinatari.** Come zaino e stagioni, senza migrazione. Scartata una tabella
   dedicata: per pochi nomi e date non dà niente in più. Due persone che salvano insieme: vale l'ultima, come nelle altre
   impostazioni.
2. **Un segno per ogni avviso, in una riga a parte di `impostazioni`** che porta soglia, data e nome della chiave. Il segno si mette
   prima dell'invio con un solo comando che riesce a un giro soltanto, come per il riepilogo settimanale, e si toglie se l'email non
   parte per nessuno. Con la data dentro il segno, una data nuova fa ripartire gli avvisi senza altro codice. Al salvataggio si
   cancellano i segni delle chiavi tolte o con la data cambiata. Scartato il segno messo dopo l'invio: due giri insieme manderebbero
   due email.
3. **Soglia "mancano 30 giorni o meno", non "esattamente 30".** Così un giro saltato si recupera da solo. Sotto i 7 giorni conta solo la
   seconda soglia.
4. **Riuscito se arriva ad almeno un destinatario.** Un indirizzo sbagliato non fa ripetere l'email agli altri; il codice dell'errore va
   nei log, senza indirizzo.
5. **Un solo invio per scadenze, errori e riepilogo**, che esce da `errori.ts` e va nel file nuovo con i suoi destinatari e il controllo
   del limite delle 24 ore. Se la posta è ferma per tutti si ferma alla prima email. Le email partite si scalano da quelle del
   giro, come già per errori e riepilogo. Il secret `EMAIL_RIEPILOGO` resta come riserva: toglierlo farebbe perdere gli avvisi tra la
   pubblicazione e il momento in cui gli indirizzi vengono scritti nel pannello.
6. **Numero nel menu con la stessa risposta della card** (`GET /api/admin/avvisi-tecnici`, cache condivisa di TanStack Query), chiesto solo
   dentro il pannello del direttivo. Il giorno di oggi, in ora italiana, lo dà il server. Lo stesso numero sta sulla riga "Avvisi
   tecnici", così chi arriva dal menu vede subito quale aprire.
7. **Rotte escluse dal connettore**: contengono indirizzi email e chi le cambiasse potrebbe spegnere gli avvisi in silenzio.
8. **Un solo link alla guida**, la sezione "Chiavi che scadono" di `docs/contributi-e-segreti.md`, che per ogni chiave rimanda ai
   passi di rinnovo. Scartato un link da scrivere per ogni chiave: sarebbe sempre lo stesso.

Guide web moderne da seguire: `forms`, `validate-input-after-interaction` (errori dopo l'interazione, `:user-invalid`), `html`,
`accessibility`. `calculate-event-differentials` propone Temporal, che non serve: basta la differenza tra due date senza ora.
Skill Cloudflare: `workers-best-practices` (niente stato della richiesta nel modulo, promesse attese, log strutturati).

Piano gratuito: due letture D1 in più a ogni giro, poche email all'anno, nessun cron o servizio nuovo.

## Risks / Trade-offs

- [Il direttivo rinnova una chiave e non cambia la data] → l'email ha il link alla pagina e la guida di rinnovo lo mette tra i passi.
- [La posta del sito è ferma, anche perché è rotta la sua chiave] → numero nel menu e chiavi evidenziate nel pannello.
- [Il Worker si interrompe tra il segno e l'invio] → quell'avviso si perde; restano il secondo e il pannello. L'alternativa sarebbe
  rischiare email doppie a ogni giro.
- [Qualcuno incolla il valore di una chiave nel nome] → il modulo lo vieta in modo esplicito e il nome è corto, al massimo 60 caratteri.

## Migration Plan

Nessuna migrazione. Dopo la pubblicazione una persona del direttivo scrive chiavi, date e indirizzi dal pannello. Per tornare indietro
basta ripubblicare la versione precedente: le righe salvate restano inutilizzate.
