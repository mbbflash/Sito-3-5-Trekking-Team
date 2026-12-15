# Design

## Calcolo del metodo di accesso

Funzione pura `metodoAccesso(socio)` in `src/shared/`, usata dal pannello e dall'anteprima:

| Google collegato | `ha_password` | `cambio_password` | Etichetta |
|---|---|---|---|
| no | 1 | 1 | Mai entrato |
| no | 1 | 0 | Solo password |
| sì | 0 | qualsiasi | Solo Google |
| sì | 1 | 0 | Google + password |
| sì | 1 | 1 | Google, password temporanea |

Il primo collegamento Google di chi non era mai entrato mette già `cambio_password = 0` e `ha_password = 0`
(rotta Google), quindi "Mai entrato" con Google non esiste. Un socio senza Google e senza password non dovrebbe
esistere; se capita, l'etichetta è "Nessun accesso".

## Interfaccia

- La colonna "Accesso" sostituisce le etichette "password"/"Google" e "mai entrato" sotto nome e contatti; l'email
  Google resta visibile (title e testo piccolo).
- Riga dei conteggi sopra la tabella, solo soci attivi: "Solo password N · Solo Google N · Google + password N · Mai entrato N".
- Filtro `<select>` "Tutti i metodi" + un'opzione per etichetta, combinato con la ricerca testuale.
- Grafica come da `DESIGN.md`: classi `tag` esistenti, niente emoji.

## Ultimo accesso

- Colonne `utenti.ultimo_accesso TEXT` (UTC, `datetime('now')`) e `utenti.ultimo_metodo TEXT` (`'password'` | `'google'`).
- `creaSessione(env, utenteId, metodo, extra)`, unico punto in cui nasce una sessione (password e Google), dopo il
  batch della sessione esegue `UPDATE utenti SET ultimo_accesso = datetime('now'), ultimo_metodo = ? WHERE id = ?`
  in un `try`: se fallisce (per esempio l'`ALTER TABLE` non è ancora stato eseguito su quel database, compresa
  l'anteprima di una PR) il login riesce lo stesso e nel log finisce solo il messaggio tecnico. Fuori dal batch
  apposta: dentro, un errore annullerebbe anche la sessione e nessuno potrebbe entrare.
- Non si aggiorna a ogni richiesta (`utenteCorrente`): costerebbe una scrittura D1 per pagina aperta.
- Nell'elenco: data in ora italiana (`dd/mm/aaaa`) e metodo; "—" se vuoto. La colonna si ordina con il resto per cognome.
- Dato personale minimo, visibile solo al direttivo; resta finché resta l'account (come gli altri dati dell'utente).
