# Come contribuire al sito

Questa guida è per tutti, anche per chi non ha mai scritto codice. Il codice lo scrive un assistente AI
(Claude, Codex, Cursor, Copilot...); tu dici cosa vuoi, controlli il risultato e lo pubblichi.

Non devi chiedere il permesso a nessuno: apri la tua proposta, guardi l'anteprima e, se i controlli sono verdi,
la unisci da solo. Le regole complete per l'AI sono in [AGENTS.md](AGENTS.md) e l'assistente le legge da solo.

## Le parole che servono

| Parola | Cosa vuol dire |
|---|---|
| **Repo** | La cartella con tutto il codice del sito, su GitHub |
| **Branch** | Una copia di lavoro tutta tua, dove puoi fare prove senza rompere niente |
| **main** | La versione ufficiale del codice. Non si modifica mai direttamente |
| **PR** (pull request) | La richiesta di portare le modifiche del tuo branch dentro `main`. Resta nello storico |
| **CI** | I controlli automatici che GitHub fa su ogni PR. Verde = tutto ok, rosso = c'è un errore |
| **Anteprima** | Una copia del sito con le tue modifiche, con dati finti, su un indirizzo tutto suo |
| **Explore** | Il primo passo di ogni modifica: l'AI ragiona con te sull'idea e legge il codice, senza ancora scrivere niente |
| **Change OpenSpec** | Una breve scheda che descrive cosa vuoi cambiare, scritta prima del codice |
| **Guide web moderne** | Le guide di Chrome, Edge, Firefox e MDN su come si scrive oggi il codice del browser (finestre, moduli, accessibilità, velocità). L'AI le legge prima di scrivere il codice delle pagine |
| **Impeccable** | La guida di design dell'AI: prima della PR controlla che le schermate toccate siano belle, leggibili e accessibili, seguendo [DESIGN.md](DESIGN.md) |
| **Skill Cloudflare** | Le guide di Cloudflare per la parte del sito che gira sul server (iscrizioni, email, dati) e per quiz e presenze in diretta. L'AI le legge prima di scrivere quel codice; sono già nella repo, non devi installare niente |
| **Humanizer** | La guida di scrittura dell'AI, consigliata per i testi nuovi: toglie le frasi che sembrano scritte da un programma |
| **Ponytail** | La guida dell'AI per scrivere meno codice, consigliata: prima riusa quello che c'è già, poi aggiunge il minimo che serve |
| **Security Audit** | La guida di sicurezza dell'AI: prima del merge controlla le modifiche che toccano accessi, permessi, database o dati dei soci. Quello che trova lo dice solo a te, mai nella PR, perché la repo è pubblica |
| **Merge** | Il momento in cui la tua PR entra in `main` |

## Il percorso in 6 passi

### 1. Apri l'ambiente di lavoro

Hai due strade, scegli la più comoda.

- **Claude Code sul web** (la più semplice): vai su [claude.ai/code](https://claude.ai/code), collega GitHub e
  scegli la repo `Sito-3-5-Trekking-Team`. Scrivi le richieste in italiano nella chat.
- **GitHub Codespaces** (se usi un altro assistente): sulla pagina della repo premi **Code**, poi **Codespaces**,
  poi **Create codespace on main**. Si apre un editor nel browser già pronto, senza installare niente.
  Il sito di prova si avvia con `npm run dev`.
- **Sul tuo computer** (solo se sai già come fare): segui [PREREQUISITI.md](PREREQUISITI.md), serve Node 24.

### 2. Ragiona con l'AI sull'idea, poi chiedile la proposta

Descrivi cosa vuoi come lo spiegheresti a una persona. L'AI parte sempre da **explore** (`/openspec-explore`): ragiona
con te sull'idea, legge il codice, ti propone le strade possibili e ti fa le domande che servono, senza ancora
scrivere niente. Quando l'idea è chiara scrive la **change OpenSpec** (cosa cambia,
perché, cosa resta fuori) e te la mostra. Leggila: se va bene, dille di andare avanti. Sei tu ad approvarla.

### 3. Lascia che scriva il codice e faccia i controlli

Se la modifica tocca le pagine del sito, prima di scrivere il codice l'AI legge le **guide web moderne** che
riguardano quello che sta facendo (per esempio come si fa una finestra o un modulo oggi) e le segue. È obbligatorio
come la change OpenSpec: se l'AI non le cita, chiediglielo.

Se la modifica tocca la parte che gira sul server, l'AI legge anche le **skill di Cloudflare**, obbligatorie allo stesso modo.

L'AI scrive il codice e lancia `npm run check`. Se qualcosa non passa, deve correggerlo lei; non accettare mai
che "salti" un test.

Se la modifica cambia qualcosa che si vede (pagine, pulsanti, colori, testi dell'interfaccia), l'AI fa anche la
**revisione di design con Impeccable** su quelle schermate, da telefono e da computer, e corregge i problemi gravi.
È obbligatoria come la change OpenSpec: se l'AI non la propone, chiedigliela.

Se la modifica tocca accessi, permessi, database o dati dei soci, l'AI fa anche la **revisione di sicurezza**. Nella PR si
scrive solo che è stata fatta; se trova un problema che c'era già, avvisa chi cura la repo in privato
([SECURITY.md](SECURITY.md)).

### 4. Apri la PR

Chiedi all'AI di aprire la PR compilando il modulo. Se la modifica cambia qualcosa che è descritto nel
[README](README.md) (come funziona il sito, i comandi, gli indirizzi), l'AI deve aggiornarlo nella stessa PR. Controlla la sezione **"Cosa cambia"**: una o due frasi
chiare, perché finiscono nel registro dei cambiamenti che legge tutto il gruppo.

### 5. Guarda l'anteprima

Dopo qualche minuto nella PR compare un commento **"Anteprima pronta"** con un link. Aprilo dal telefono e dal
computer e prova la modifica. I dati sono finti, puoi fare tutte le prove che vuoi.
Se qualcosa non va, dillo all'AI: aggiorna la stessa PR e l'anteprima si aggiorna da sola allo stesso link.

### 6. Fai il merge

Il merge lo fa chi ha aperto la PR, senza aspettare nessuno. Di solito ci pensa l'AI: aspetta che i controlli
siano verdi, aggiorna la PR se nel frattempo su `main` è cambiato del codice, poi fa lo squash merge e cancella il branch.
Se vuoi guardare prima l'anteprima, diglielo all'inizio ("aspetta il mio ok prima del merge").

Se lo fai a mano: quando tutti i controlli in fondo alla PR sono verdi premi **Squash and merge**, poi
**Delete branch**. Fatto: la modifica è nello storico e nel registro.
Il merge non pubblica il sito vero. Per pubblicare chiedi all'AI "pubblica la nuova versione": prepara il numero e il
[changelog](CHANGELOG.md), unisce quella PR e lancia la pubblicazione. Lo fa solo se glielo chiedi tu.
Se la versione è già preparata puoi farlo a mano: GitHub > **Actions > Pubblica in produzione > Run workflow**, scrivi
`PUBBLICA`. Se manca, il workflow si ferma subito e te lo dice, senza toccare il sito.
In fondo al sito compaiono versione e data dell'ultima pubblicazione. Il tuo nome GitHub finisce nel changelog accanto
alle modifiche che hai fatto.

**Se un controllo è rosso non fare il merge.** Chiedi all'AI di leggere l'errore e correggerlo.

## Prompt pronti da copiare

Sostituisci le parti tra parentesi quadre.

**Iniziare una modifica**
```
Leggi PREREQUISITI.md, AGENTS.md e CONTRIBUTING.md e fai i controlli di PREREQUISITI.md. Voglio [descrivi cosa vuoi, per esempio: aggiungere nella pagina Convenzioni
il negozio X con lo sconto del 10%]. Parti da /openspec-explore: leggi il codice coinvolto, dimmi le strade
possibili e fammi le domande che servono. Quando siamo d'accordo crea un branch nuovo, scrivi la change OpenSpec
con /openspec-propose e mostramela spiegandomela in parole semplici prima di scrivere codice.
```

**Dopo aver letto la proposta**
```
La proposta va bene, procedi. Se tocchi il codice delle pagine, prima cerca e leggi le guide web moderne; se tocchi il
backend, prima leggi le skill di Cloudflare. Segui quello che dice AGENTS.md. Implementa seguendo tasks.md, poi lancia npm run check e correggi tutti gli errori senza disattivare test.
Alla fine spiegami cosa hai cambiato e quali guide hai seguito.
```

**Revisione di design (se la modifica si vede)**
```
Fai la revisione di design con Impeccable come dice AGENTS.md: /impeccable critique e /impeccable audit sulle
schermate che hai toccato (tutte quelle che mostrano un file che hai cambiato, anche se hai cambiato solo un testo),
da telefono e da computer, in tema chiaro e scuro. Correggi i problemi P0 e P1 e
spiegami in breve cosa hai trovato.
```

**Aprire la PR**
```
Apri la pull request compilando il template. Nella sezione "Cosa cambia" scrivi in una o due frasi semplici
il concetto della modifica, senza termini tecnici. Poi portala fino al merge come dice AGENTS.md
("Merge in autonomia"): aspetta i controlli, aggiorna da main se serve, squash merge e cancella il branch.
```

**Aprire la PR ma aspettare prima del merge**
```
Apri la pull request compilando il template e fermati prima del merge: voglio guardare l'anteprima.
Quando ti dico ok, fai il merge come dice AGENTS.md.
```

**L'anteprima ha un problema**
```
Nell'anteprima vedo questo problema: [descrivi cosa vedi, su che pagina e da che dispositivo].
Correggilo nella stessa PR e rilancia i controlli.
```

**Un controllo della CI è rosso**
```
Nella PR il controllo "[nome del controllo]" è rosso. Leggi l'errore, spiegami in breve cos'è e correggilo
senza disattivare test o regole.
```

**Correggere un errore piccolo (refuso, testo)**
```
Leggi PREREQUISITI.md e AGENTS.md. Nella pagina [nome] c'è scritto "[testo sbagliato]" invece di "[testo giusto]".
È una correzione di refuso, non serve una change OpenSpec: crea un branch, correggi e apri la PR.
```

**Segnalare un'idea senza farla subito**
```
Apri una issue su GitHub con il modello "Nuova idea" per questa proposta: [descrivi l'idea].
```

## La repo è pubblica

Tutto quello che scrivi su GitHub (PR, issue, commenti, messaggi dei commit) lo può leggere chiunque, anche chi non
fa parte dell'associazione. Se devi parlare di un problema legato a un socio, descrivilo in modo generico, senza nome,
email, telefono o numero di riga del foglio. Se trovi un problema di sicurezza non aprire una issue: segui
[SECURITY.md](SECURITY.md).

## Cose da non fare mai

- Lavorare o fare push direttamente su `main`.
- Fare merge con un controllo rosso.
- Incollare password, token o codici segreti nella chat dell'AI, nel codice o nella PR. Se succede per sbaglio,
  avvisa subito chi gestisce il sito: il codice va cambiato.
- Mettere nel codice, nell'anteprima, nelle PR o nelle issue dati veri dei soci (nomi, email, telefoni).
- Chiedere all'AI di toccare database, login o permessi "al volo": prima serve una change che lo dica.

## Dove guardare

- **Registro dei cambiamenti**: [REGISTRO.md sul branch registro](https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/registro/REGISTRO.md), si aggiorna da solo a ogni merge.
- **Idee e problemi aperti**: la scheda **Issues** della repo.
- **Versioni e controlli iniziali**: [PREREQUISITI.md](PREREQUISITI.md). **Regole complete**: [AGENTS.md](AGENTS.md). **Grafica**: [DESIGN.md](DESIGN.md).
- **Impostazioni, anteprime e segreti** (per chi gestisce la repo): [docs/contributi-e-segreti.md](docs/contributi-e-segreti.md).
