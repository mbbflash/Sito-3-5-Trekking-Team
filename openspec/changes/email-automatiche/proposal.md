# Proposal

## Why

Il 14 dicembre 2026, dopo la prima email di prova arrivata dalla beta, Matteo ha chiesto due cose per tutte le email
del sito: il nome del mittente deve essere "3/5 Trekking Team" e in fondo deve esserci una nota che dice che è
un'email automatica e di non rispondere. Matteo ha approvato testo e scelta del Reply-To.

## What Changes

- Nome visibile del mittente e firma di tutte le email: **3/5 Trekking Team** (prima "Tre Quinti Trekking").
  L'indirizzo resta `noreply@trequintitrekking.it`. Se il secret `EMAIL_MITTENTE` è impostato, prevale come oggi.
- In fondo a **ogni** email, nel testo e nell'HTML, la nota: "Questa è un'email automatica, non serve rispondere.
  Per qualsiasi domanda scrivi a trequintitrekking@gmail.com." L'indirizzo è quello delle risposte
  (`EMAIL_RISPONDI_A` o la casella dell'associazione). La nota si aggiunge in un punto solo, dentro `inviaEmail`, così
  vale anche per le email che verranno.
- Il **Reply-To resta** verso la casella dell'associazione: chi risponde lo stesso non perde il messaggio, e la nota
  dice comunque a chi scrivere. Toglierlo farebbe finire le risposte su `noreply@`, che nessuno legge.
- Email di primo accesso: tolto "rispondendo a questa email" dalla frase sul link scaduto; l'email di prova perde
  "Non serve rispondere", sostituito dalla nota.

## Impact

- Nessuna zona sensibile: niente database, login, permessi, segreti nuovi, workflow o configurazione Cloudflare.
- Codice: `src/worker/lib/email.ts`, test API, `docs/email.md`. Allineato il mittente nella delta spec della change
  aperta `email-con-gmail`.
