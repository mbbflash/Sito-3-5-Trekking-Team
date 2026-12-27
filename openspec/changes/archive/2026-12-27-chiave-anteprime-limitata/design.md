# Design

## Context

Il job Anteprima fa tutto con una chiave sola, sia sulle PR sia su `main`. Secondo la
[documentazione di Cloudflare](https://developers.cloudflare.com/workers/authorization/workers/) una chiave può valere per
un solo Worker, mentre il permesso D1 si dà solo su tutto l'account.

Chiamate fatte da Wrangler 4.177.0, viste con un server finto al posto dell'API di Cloudflare che rifiuta tutto ciò che
esce dal singolo Worker:

| Passo | Quando | Cosa serve |
|---|---|---|
| `wrangler preview` | PR | solo il Worker di anteprima |
| `pulisci-anteprime.mjs` | PR | solo il Worker di anteprima, ruolo Admin (con Editor non si cancella una Preview) |
| `wrangler deploy` | `main` | solo il Worker di anteprima; il controllo sul bucket viene saltato con un avviso |
| `wrangler d1 migrations apply`, `d1 execute` | `main` | D1 Edit sull'account |

## Goals / Non-Goals

**Goals:** la chiave che le PR possono leggere vale per un Worker solo; nessun passaggio a mano in più dopo la
configurazione.

**Non-Goals:** cambiare come si pubblicano le anteprime o la produzione.

## Decisions

- **Due job.** `database` gira solo fuori dalle PR, nell'ambiente `anteprima`, e applica migrazioni e dati finti.
  `anteprima` lo aspetta e pubblica con la chiave del Worker. Se `database` fallisce, `main` non aggiorna l'anteprima,
  come succede oggi quando fallisce una migrazione.
- **Chiave D1 in un ambiente suo**, limitato a `main`, con nome `CLOUDFLARE_API_TOKEN_D1`. Alternative scartate: D1 nella
  chiave delle PR, che annullerebbe la restrizione; l'ambiente `produzione`, perché la sua chiave oggi la usa solo codice
  già pubblicato o in pubblicazione; migrazioni dell'anteprima a mano, che prima o poi si dimenticano.
- **Se la chiave D1 manca il job è rosso**, con un messaggio che rimanda alla guida. Un semplice avviso lascerebbe
  l'anteprima di `main` con il codice nuovo sul database vecchio.
- **Niente cache delle Actions** in tutto il workflow. È la regola già provata da `aggiorna-skill-controlli.test.ts` per i
  file con un ambiente; costa qualche secondo di installazione. Il job `database` installa con `--ignore-scripts`, come la
  copia del database.

Nessuna modifica allo schema del database. Resta nel piano gratuito, e nella repo pubblica i minuti di Actions non si
pagano.

## Risks / Trade-offs

- [Un permesso della chiave nuova non basta, perché il server finto non riproduce i controlli veri di Cloudflare] → la
  chiave vecchia si revoca solo dopo un'anteprima di PR, una cancellazione e un giro di `main` riusciti.
- [Con il ruolo Admin la chiave può cancellare il Worker di anteprima] → contiene solo dati finti e si ricrea.
- [Una chiave per singolo Worker non può creare il Worker] → se un giorno va ricreato serve una chiave temporanea con
  Workers Admin; lo dice la guida.

## Migration Plan

1. Creare le due chiavi e l'ambiente, sostituire `CLOUDFLARE_API_TOKEN_ANTEPRIMA`.
2. La PR di questa change prova la chiave nuova con la sua anteprima. Poi il merge prova il job `database`, la
   pubblicazione di `main` e la cancellazione dell'anteprima.
3. Revocare la chiave vecchia.

Tra il punto 1 e il merge un'altra PR unita darebbe rosso sulle migrazioni dell'anteprima; si risolve da solo al giro
successivo. Per tornare indietro si rimette una chiave con Workers e D1 e si annulla la PR.
