# Inserire un nuovo socio sul portale AICS

Change `attivazione-assicurazione-aics`. Ogni nuovo socio con tessera **partecipante** va inserito sul portale AICS
Network (Soci > Nuovo socio) per attivare l'assicurazione. Il sito prepara i dati e un segnalibro del browser compila
il modulo; il clic su **Conferma** resta sempre a chi è del direttivo. I sostenitori non vanno su AICS.

Il sito non si collega mai al portale AICS e non conosce le credenziali del circolo: i dati passano dagli appunti del
computer di chi lavora, che il segnalibro svuota subito dopo averli letti.

## Una volta sola: installare il segnalibro

1. Da computer (Chrome, Edge o Firefox) apri Area soci > Direttivo > Richieste.
2. Apri il riquadro **Segnalibro AICS** in fondo alla pagina.
3. Trascina il pulsante "Compila AICS" nella barra dei preferiti. Se non riesci, premi "copia il codice", crea un
   preferito nuovo e incolla il codice al posto dell'indirizzo.

Quando il segnalibro cambia versione (il numero compare nel riquadro sul portale), ritrascinalo.

## Per ogni nuovo socio partecipante

1. Nel sito, Richieste: approva la richiesta dopo aver ricevuto la quota. Compare "AICS: da fare".
2. Premi **Compila AICS**. Se la data di nascita della richiesta non coincide con il codice fiscale il sito lo dice
   prima di copiare.
3. Sul portale AICS entra con codice circolo e password, apri **Soci > Nuovo socio** e premi il segnalibro. Al primo
   uso il browser può chiedere di leggere gli appunti e di aprire finestre popup: consenti tutte e due.
4. Si apre una finestra nuova che si compila da sola. La pagina si ricarica qualche volta (provincia di nascita, codice
   fiscale, provincia di residenza, qualifica, attività): è normale, aspetta il riquadro finale.
5. I campi che il segnalibro non è riuscito a compilare sono bordati in arancione e elencati nel riquadro: completali a
   mano.
6. Premi **Controlla se il codice fiscale è duplicato**, ricontrolla i dati e premi **Conferma**.
7. Torna nel sito e premi **Fatto su AICS**. Se l'hai premuto per errore, "Annulla" riporta a "da fare".

## Cosa compila il segnalibro

Cognome, nome, sesso (dal codice fiscale), data di nascita, provincia e luogo di nascita (dal codice catastale del
codice fiscale, nati all'estero compresi), codice fiscale, indirizzo, CAP, provincia e comune di residenza, email,
cellulare (solo cifre, senza +39), qualifica sociale "Socio", attività sociale "TURISMO - Escursionismo turistico -
T0005", "Da stampare" spuntato. Newsletter, polizze facoltative e gli altri campi restano come li propone AICS.

La provincia di nascita viene da una tabella dei codici catastali dei comuni (dati ISTAT al 2020, in
`src/app/aics/catastali.ts`): chi è nato in un comune soppresso o nato dopo una fusione recente può dover scegliere
provincia e luogo a mano.

## Se qualcosa non va

- "Apri il portale AICS su Soci > Nuovo socio": il segnalibro è stato premuto in un'altra pagina.
- "Non trovo i dati del sito": premi di nuovo "Compila AICS" nel sito, poi il segnalibro.
- Molti campi in arancione o "campo non trovato": AICS ha cambiato il modulo. Avvisa chi cura il sito: si aggiorna
  `src/app/aics/segnalibro.ts` (gli id dei campi sono all'inizio della funzione) e si alza il numero di versione.

## Per chi sviluppa

- Formato dei dati: testo `TQAICS1:` seguito dal JSON di `DatiAics` (`src/shared/aics.ts`).
- Il segnalibro (`src/app/aics/segnalibro.ts`) deve restare una funzione autonoma: il suo testo diventa il link.
- I test usano una copia finta del modulo (`tests/e2e/aics-finto.ts`) servita da Playwright al posto del portale:
  nessuna richiesta esce verso AICS. Mai dati veri nei test né nella repo.
