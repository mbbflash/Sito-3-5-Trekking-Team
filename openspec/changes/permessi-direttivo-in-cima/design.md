## Context

`index.ts` registra le rotte in un ordine preciso: pubbliche, `richiediLogin`, soci, poi `rotteSoci` chiude le API con un middleware sul ruolo e tutto quello che segue è del direttivo. Le rotte di `iscrizione.ts` (`/api/admin/richieste/...`) e quelle del collegamento del connettore stanno prima e controllano da sole.

## Decisions

- **Controllo in cima, non in fondo**: un middleware `app.use('/api/admin/*')` registrato subito dopo il controllo di origine. Hono esegue i middleware nell'ordine di registrazione, quindi copre ogni rotta `/api/admin/*` registrata dopo, cioè tutte. I controlli che ci sono già restano (difesa in profondità), ma non sono più l'unica barriera.
- **Una sola lettura della sessione**: il controllo mette l'utente in `c.var.io`; `richiediLogin` lo usa se c'è. Le rotte del pannello non fanno quindi una query in più.
- **Password temporanea**: stesso messaggio e stesso 403 del controllo che segue il login, così il comportamento per chi deve cambiarla non cambia.
- **Test del giro completo**: l'elenco delle rotte viene da `appSito().routes`, come nel test del catalogo del connettore. I parametri dei percorsi si sostituiscono con `1`. Le rotte pubbliche sono un elenco scritto nel test: aggiungerne una è una scelta esplicita, visibile nella PR.

## Risks / Trade-offs

- [Una rotta `/api/admin/*` pensata per i non direttivo] → oggi non ce ne sono; se servisse, va spostata sotto un altro prefisso. Il test lo rende evidente.
- [Status diverso per chi chiama senza sessione le due rotte delle ricevute] → 401 invece di 403, coerente con il resto delle API.
