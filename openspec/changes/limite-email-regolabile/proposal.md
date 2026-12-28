# Proposal

## Why

Il sito si ferma a 400 email in 24 ore, un numero scritto nel codice quando il Google Workspace poteva essere ancora in prova
(500 al giorno). Ora il Workspace ha la licenza no profit e Google indica 2.000 messaggi al giorno per utente. La casella che
spedisce è usata solo dal sito. Il numero va alzato e deve potersi cambiare senza toccare il codice.

## What Changes

- **Limite di partenza 1.000** email in 24 ore al posto di 400.
- **Si cambia dal pannello**: Gestione, Impostazioni, riga nuova "Limite delle email", con quante ne sono partite nelle
  ultime 24 ore e quante sono in coda. Numero intero da 200 a 1.800, vale dall'invio seguente.
- **Stima giusta per gli inviti a tutti**: "Ne partono N oggi" tiene conto anche del ritmo del giro orario (30 per volta,
  720 al giorno), che con 400 non contava e con 1.000 sì.

Resta fuori: il tetto di 150 email avviate da chi non ha un account (protezione dei moduli pubblici), le 30 email per giro
(limite di 50 chiamate esterne del piano gratuito), il DMARC del dominio.

## Capabilities

### New Capabilities

Nessuna.

### Modified Capabilities

- `gestione-direttivo`: limite giornaliero regolabile dal pannello, stima degli inviti a tutti.
- `iscrizioni-uscite`: avvisi, tetto di chi non ha un account e conteggio seguono il limite impostato.

## Impact

- `src/worker/` (chi usa il limite, due rotte), pannello Impostazioni, server dell'anteprima, test, `docs/`, README.
- Database: una riga in `impostazioni`, nessuna modifica allo schema e nessuna migrazione.
- Permessi: rotte nuove solo per il direttivo, escluse dal connettore per assistenti AI.
- Dati personali: nessuno. Dipendenze: nessuna.
