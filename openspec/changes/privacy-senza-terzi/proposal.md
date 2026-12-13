# Proposal

## Why

Matteo (13 dicembre 2026) ha condiviso un video sui quattro errori tipici dei siti fatti con l'AI: caratteri caricati
da Google senza consenso, privacy policy che non descrive i dati veri, banner dei cookie e richieste a terzi prima del
consenso, partita IVA (o codice fiscale) assente dalla home. Ha chiesto di controllare il sito e sistemare quello che
manca.

Controllo fatto aprendo tutte le pagine pubbliche dell'anteprima e registrando ogni richiesta del browser:
- caratteri: già solo da `/fonts/` (requisito "Caratteri senza servizi terzi"), zero richieste esterne;
- cookie: solo il cookie tecnico di sessione e dati tecnici del quiz sul telefono, quindi il banner non serve
  (linee guida cookie del Garante, 10 giugno 2021); l'informativa lo dice già;
- codice fiscale: già nel piè di pagina di ogni pagina del sito (l'associazione non ha partita IVA).

Restano tre buchi:
1. **Foto da indirizzi esterni**. Blocchi `foto` e `galleria` accettano qualsiasi URL `https://` e la CSP del sito
   permette immagini da `https:`. Se il direttivo incolla l'indirizzo di un'immagine di un altro sito, ogni visitatore
   manda il suo IP a quel sito senza consenso, lo stesso caso della sentenza di Monaco sui Google Fonts.
2. **Quiz senza informativa**. Il quiz della serata salva nome in gioco, avatar, risposte e punteggi nel database
   e nel foglio Google del direttivo, e lascia sul telefono un gettone tecnico e le preferenze; l'informativa non ne
   parla e i risultati non hanno un tempo di conservazione.
3. **Quiz senza riferimenti legali**. Le pagine di `quiz.trequintitrekking.it` non mostrano né il codice fiscale
   dell'associazione né un link all'informativa. Il sito su `beta.` è protetto da password durante la beta, quindi un
   link verso `/privacy` del sito non basta: l'informativa va mostrata dentro il quiz.

## What Changes

- **Foto solo dal sito**. Le URL di `foto` e `galleria` SHALL essere solo percorsi `/foto/<uuid>.(jpg|png|webp)`;
  i pulsanti restano `https://`. Il server svuota le URL di foto esterne al salvataggio e il client non le mostra.
  La CSP della pagina passa da `img-src 'self' data: blob: https:` a `img-src 'self' data: blob:`.
- **Informativa del quiz separata**. Il quiz è attivo poche volte l'anno e tratta dati diversi dal sito, quindi ha
  una sua informativa (`src/quiz/informativa.ts`): titolare, dati (nome in gioco, anche un soprannome, avatar,
  risposte, punteggi e classifica), base giuridica (partecipazione al gioco, art. 6.1.b), dove finiscono (database del
  sito e foglio Google del quiz), conservazione, cookie `tq_quiz` e dati sul telefono, fornitori, diritti.
  L'informativa del sito ha solo una voce che rimanda a quella del quiz.
- **Conservazione dei risultati del quiz: 2 anni**. La pulizia giornaliera cancella dalla tabella `quiz_risultati` i
  risultati salvati da più di 24 mesi; partite e domande restano. Il foglio Google lo gestiscono a mano gli
  organizzatori, entro lo stesso termine. Nessuna modifica allo schema.
- **Piè di pagina nel quiz**. Le schermate dei giocatori mostrano "Tre Quinti Trekking APS · C.F. 92073950468 ·
  Privacy"; "Privacy" apre l'informativa del quiz dentro il quiz.

Fuori da questa change: la vecchia app del quiz su GitHub Pages (repo `app-quiz-annuale-3-5`), che usa Google Fonts,
Tailwind da CDN e Firebase e che dal 2027 non si userà più. Matteo può spegnere GitHub Pages dalle impostazioni di
quella repo.

## Decisioni di Matteo (13 dicembre 2026)

- Approvati tutti e tre i punti.
- Il quiz ha una sua informativa, separata da quella del sito.
- Risultati del quiz tenuti 2 anni, con cancellazione automatica solo dal database; il foglio Google lo pulisce
  Matteo a mano.

## Impatto

- Zone sensibili toccate e dichiarate: **CSP** del sito (solo `img-src` più stretta).
- Nessuna dipendenza nuova, nessun cambio di schema, resta nel piano gratuito.
- Dati già in produzione: le pagine con foto da indirizzi esterni le perderebbero. Prima di pubblicare Matteo esegue
  in sola lettura, dalla console D1 di Cloudflare, la query nel `design.md` e ricarica quelle foto dall'editor.
