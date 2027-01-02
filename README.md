# Sito Tre Quinti Trekking Team

Sito pubblico e area soci di **Tre Quinti Trekking APS**, associazione escursionistica di Lucca.
Calendario degli eventi (escursioni, cene e altro), iscrizioni, richieste di adesione, area riservata ai soci e pannello del direttivo.
Gira su **Cloudflare Workers + D1 + R2**, nel piano gratuito.

> Questo README descrive il sito **com'è oggi** e va aggiornato nella stessa PR di ogni modifica a comportamento,
> architettura, comandi o pubblicazione (regola in [AGENTS.md](AGENTS.md)).

> La repo è **pubblica**. Il codice è distribuito con licenza [MIT](LICENSE); foto, logo, marchio e testi
> dell'associazione restano con tutti i diritti riservati (vedi [Licenza](#licenza)). Problemi di sicurezza: segnalali in privato come spiega
> [SECURITY.md](SECURITY.md), non in una issue.

> **Vuoi contribuire?** Leggi [CONTRIBUTING.md](CONTRIBUTING.md): si lavora con un assistente AI, si apre una PR,
> si guarda l'anteprima e si fa il merge da soli, senza approvazioni. Ogni nuova feature passa prima da una change **OpenSpec**.
> Regole complete in [AGENTS.md](AGENTS.md), versioni pubblicate in [CHANGELOG.md](CHANGELOG.md), storico di ogni PR in [REGISTRO.md](https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/registro/REGISTRO.md).

## Ultime versioni

<!-- versioni: inizio, scritto da npm run versione -->

| Versione | Data | In breve | Di |
|---|---|---|---|
| 1.23.0 | 2 gennaio 2027 | Le uscite pubblicate possono finire nel Google Calendar del direttivo, il limite delle email si cambia dal pannello e gli avvisi di errore si capiscono meglio. | [mbbflash](https://github.com/mbbflash) |
| 1.22.1 | 27 dicembre 2026 | In Avvisi tecnici nomi e spiegazioni delle chiavi stanno tutti nel database. | [mbbflash](https://github.com/mbbflash) |
| 1.22.0 | 27 dicembre 2026 | In Avvisi tecnici il direttivo legge e modifica a cosa serve ogni chiave del sito. | [mbbflash](https://github.com/mbbflash) |
| 1.21.0 | 27 dicembre 2026 | Il sito avvisa per email prima che scadano le sue chiavi di servizio. | [mbbflash](https://github.com/mbbflash) |
| 1.20.2 | 27 dicembre 2026 | Gli assistenti AI con il collegamento scaduto o tolto chiedono di ricollegarsi. | [mbbflash](https://github.com/mbbflash) |

<details>
<summary>Le 56 versioni precedenti</summary>

| Versione | Data | In breve | Di |
|---|---|---|---|
| 1.20.1 | 27 dicembre 2026 | Risposta chiara agli assistenti AI quando il connettore è spento. | [mbbflash](https://github.com/mbbflash) |
| 1.20.0 | 27 dicembre 2026 | Revisione completa del sito: dati, email ed editor più affidabili. | [mbbflash](https://github.com/mbbflash) |
| 1.19.0 | 26 dicembre 2026 | Versioni leggibili e changelog con gli autori. | [mbbflash](https://github.com/mbbflash) |
| 1.18.3 | 26 dicembre 2026 | Calendario sempre aggiornato e componenti alle ultime versioni. | [mbbflash](https://github.com/mbbflash) |
| 1.18.2 | 24 dicembre 2026 | Sito e quiz più veloci. | [mbbflash](https://github.com/mbbflash) |
| 1.18.1 | 22 dicembre 2026 | Quiz più robusto. | [mbbflash](https://github.com/mbbflash) |
| 1.18.0 | 22 dicembre 2026 | Conferma del posto per gli ospiti e accessi più protetti. | [mbbflash](https://github.com/mbbflash) |
| 1.17.1 | 21 dicembre 2026 | Causale delle donazioni corretta. | [mbbflash](https://github.com/mbbflash) |
| 1.17.0 | 21 dicembre 2026 | Ricevute dal pannello del direttivo. | [mbbflash](https://github.com/mbbflash) |
| 1.16.0 | 20 dicembre 2026 | Pagina Sostienici e sito leggibile dagli assistenti AI. | [mbbflash](https://github.com/mbbflash) |
| 1.15.1 | 20 dicembre 2026 | Numeri della home più chiari. | [mbbflash](https://github.com/mbbflash) |
| 1.15.0 | 20 dicembre 2026 | Nuovo menu da telefono. | [mbbflash](https://github.com/mbbflash) |
| 1.14.0 | 20 dicembre 2026 | Finestre e menu più accessibili, apertura più rapida. | [mbbflash](https://github.com/mbbflash) |
| 1.13.0 | 18 dicembre 2026 | Uscite annullate e rimandate riconoscibili ovunque. | [mbbflash](https://github.com/mbbflash) |
| 1.12.1 | 18 dicembre 2026 | Annullamenti più coerenti e permessi più solidi. | [mbbflash](https://github.com/mbbflash) |
| 1.12.0 | 18 dicembre 2026 | Gli assistenti AI del direttivo possono anche fare modifiche. | [mbbflash](https://github.com/mbbflash) |
| 1.11.0 | 18 dicembre 2026 | Storia animata dell'anno, primo collegamento con gli assistenti AI e grafica rifinita. | [mbbflash](https://github.com/mbbflash) |
| 1.10.0 | 18 dicembre 2026 | Il sito funziona in montagna senza segnale. | [mbbflash](https://github.com/mbbflash) |
| 1.9.1 | 17 dicembre 2026 | Corretto l'elenco delle pagine nel pannello del direttivo. | [mbbflash](https://github.com/mbbflash) |
| 1.9.0 | 17 dicembre 2026 | Area soci compatta e curiosità firmate dalla guida. | [mattia307](https://github.com/mattia307) |
| 1.8.0 | 17 dicembre 2026 | Generatore di post per i social. | [mattia307](https://github.com/mattia307) |
| 1.7.0 | 17 dicembre 2026 | Pannello del direttivo più snello. | [mattia307](https://github.com/mattia307) |
| 1.6.1 | 17 dicembre 2026 | Correzioni dalla revisione completa del codice. | [mbbflash](https://github.com/mbbflash) |
| 1.6.0 | 16 dicembre 2026 | Calendario del mese per i social e uscite più rapide da creare. | [mattia307](https://github.com/mattia307), [petrux8](https://github.com/petrux8), [mbbflash](https://github.com/mbbflash) |
| 1.5.0 | 15 dicembre 2026 | Giorno dell'uscita, avvisi di apertura iscrizioni e idee da votare. | [mbbflash](https://github.com/mbbflash) |
| 1.4.0 | 15 dicembre 2026 | Livelli, badge e sfide per i soci. | [mbbflash](https://github.com/mbbflash) |
| 1.3.0 | 15 dicembre 2026 | Email di conferma, pagina dell'evento più completa e riepilogo dell'anno. | [mbbflash](https://github.com/mbbflash) |
| 1.2.0 | 15 dicembre 2026 | Email agli iscritti, nuovi soci nel Libro Soci e anteprime dei link. | [mbbflash](https://github.com/mbbflash) |
| 1.1.0 | 14 dicembre 2026 | Copia di sicurezza settimanale e pagine più veloci. | [mbbflash](https://github.com/mbbflash) |
| 1.0.0 | 14 dicembre 2026 | Il sito nuovo arriva su trequintitrekking.it. | [mbbflash](https://github.com/mbbflash) |
| 0.19.0 | 14 dicembre 2026 | Testi delle uscite più facili da completare. | [mbbflash](https://github.com/mbbflash) |
| 0.18.1 | 14 dicembre 2026 | Email più chiare. | [mbbflash](https://github.com/mbbflash) |
| 0.18.0 | 14 dicembre 2026 | Fogli Google degli iscritti e iscrizione più diretta. | [mbbflash](https://github.com/mbbflash), [mattia307](https://github.com/mattia307) |
| 0.17.0 | 14 dicembre 2026 | Testo per Telegram insieme alla copertina. | [mattia307](https://github.com/mattia307) |
| 0.16.0 | 14 dicembre 2026 | Copertine per i social. | [mattia307](https://github.com/mattia307) |
| 0.15.0 | 14 dicembre 2026 | Editor di tutte le pagine del sito, uscite guidate e area del socio più ricca. | [mbbflash](https://github.com/mbbflash) |
| 0.14.0 | 14 dicembre 2026 | Storico della vecchia app nel Registro del direttivo. | [mbbflash](https://github.com/mbbflash) |
| 0.13.0 | 14 dicembre 2026 | Doppioni dell'elenco soci più facili da gestire. | [mbbflash](https://github.com/mbbflash) |
| 0.12.1 | 13 dicembre 2026 | Interruttori al posto delle caselle. | [mbbflash](https://github.com/mbbflash) |
| 0.12.0 | 13 dicembre 2026 | Una sola scheda per persona e strumenti della vecchia app del direttivo. | [mbbflash](https://github.com/mbbflash) |
| 0.11.1 | 13 dicembre 2026 | Area soci più facile da trovare. | [mbbflash](https://github.com/mbbflash) |
| 0.11.0 | 13 dicembre 2026 | Email di primo accesso ai soci. | [mbbflash](https://github.com/mbbflash) |
| 0.10.1 | 12 dicembre 2026 | Parola segreta subito visibile. | [mbbflash](https://github.com/mbbflash) |
| 0.10.0 | 12 dicembre 2026 | Pagina "Vetta in costruzione" per il sito in prova. | [mbbflash](https://github.com/mbbflash) |
| 0.9.1 | 12 dicembre 2026 | Direttivo aggiornato con le foto e quiz più curato. | [mbbflash](https://github.com/mbbflash) |
| 0.9.0 | 12 dicembre 2026 | Il direttivo vede come e quando entrano i soci. | [mbbflash](https://github.com/mbbflash) |
| 0.8.0 | 12 dicembre 2026 | Il quiz della cena sociale entra nel sito. | [mbbflash](https://github.com/mbbflash) |
| 0.7.1 | 12 dicembre 2026 | Rinforzi di sicurezza. | [mbbflash](https://github.com/mbbflash) |
| 0.7.0 | 10 dicembre 2026 | Lista d'attesa per le uscite piene. | [mbbflash](https://github.com/mbbflash) |
| 0.6.0 | 10 dicembre 2026 | Il nuovo sito prende il posto di quello storico. | [mbbflash](https://github.com/mbbflash) |
| 0.5.1 | 10 dicembre 2026 | Caricamento più chiaro e rinnovi letti bene dal foglio soci. | [mbbflash](https://github.com/mbbflash) |
| 0.5.0 | 9 dicembre 2026 | Anche il nuovo sito si installa come app. | [mbbflash](https://github.com/mbbflash) |
| 0.4.0 | 9 dicembre 2026 | Si entra anche con Google. | [mbbflash](https://github.com/mbbflash), [mattia307](https://github.com/mattia307) |
| 0.3.0 | 9 dicembre 2026 | Foglio dei soci collegato al sito, archivio e foto del vecchio sito. | [mbbflash](https://github.com/mbbflash) |
| 0.2.0 | 9 dicembre 2026 | Versione in fondo al sito, consumi sotto controllo e accesso alla beta con password. | [mbbflash](https://github.com/mbbflash) |
| 0.1.0 | 9 dicembre 2026 | Primo sito pubblicato in prova, su beta.trequintitrekking.it. | [mattia307](https://github.com/mattia307), [mbbflash](https://github.com/mbbflash) |

</details>

Il quiz della serata ha un numero suo, che sale solo quando cambia il quiz. Ora è alla 0.2.0.

<details>
<summary>Le versioni del quiz</summary>

| Quiz | Data | Uscito con il sito | Cosa è cambiato | Di |
|---|---|---|---|---|
| 0.2.0 | 27 dicembre 2026 | 1.20.0 | Numero di versione suo in fondo alle pagine del quiz; le domande caricate dal foglio compaiono subito, anche nella partita già aperta; avviso prima di lasciare domande non salvate, e foglio delle domande che non resta mai vuoto | [mbbflash](https://github.com/mbbflash) |
| 0.1.8 | 24 dicembre 2026 | 1.18.2 | Più leggero con la sala piena | [mbbflash](https://github.com/mbbflash) |
| 0.1.7 | 22 dicembre 2026 | 1.18.1 | Regge meglio errori, rientri e cambi di codice | [mbbflash](https://github.com/mbbflash) |
| 0.1.6 | 22 dicembre 2026 | 1.18.0 | "Esci" toglie i dati dal dispositivo anche a chi conduce | [mbbflash](https://github.com/mbbflash) |
| 0.1.5 | 17 dicembre 2026 | 1.6.1 | Più difficile da imbrogliare | [mbbflash](https://github.com/mbbflash) |
| 0.1.4 | 15 dicembre 2026 | 1.4.0 | Conferma prima delle azioni che non si annullano | [mbbflash](https://github.com/mbbflash) |
| 0.1.3 | 13 dicembre 2026 | 0.11.0 | Informativa privacy sua | [mbbflash](https://github.com/mbbflash) |
| 0.1.2 | 12 dicembre 2026 | 0.10.0 | Podio con la cima del primo più alta | [mbbflash](https://github.com/mbbflash) |
| 0.1.1 | 12 dicembre 2026 | 0.9.1 | Escursionista a figura intera e accesso con Google per chi conduce; avvisi sempre nella parte di schermo che si guarda | [mbbflash](https://github.com/mbbflash) |
| 0.1.0 | 12 dicembre 2026 | 0.8.0 | Serata in diretta su un indirizzo suo, con codice d'ingresso, avatar e regia dall'area amministrativa | [mbbflash](https://github.com/mbbflash) |

</details>

<!-- versioni: fine -->

Tutte le versioni, con ogni modifica e chi l'ha creata, sono in **[CHANGELOG.md](CHANGELOG.md)**. Il numero online si legge in
fondo al sito.

## Dove si vede

| Ambiente | Indirizzo | Dati | Come si aggiorna |
|---|---|---|---|
| Produzione | https://trequintitrekking.it (`www.` e `beta.` rimandano qui) | veri | a mano: Actions > **Pubblica in produzione** > Run workflow, scrivendo `PUBBLICA` |
| Quiz della serata | https://quiz.trequintitrekking.it | stesso Worker del sito, partite in Durable Object, domande e risultati in D1 e nel foglio Google | insieme alla produzione; codice della serata deciso nell'area amministrativa |
| Anteprima di `main` | https://tre-quinti-trekking-anteprima.matteo-19a.workers.dev | finti | da sola a ogni merge su `main` che non tocca solo documenti |
| Anteprima di una PR | `https://pr-<numero>-tre-quinti-trekking-anteprima.matteo-19a.workers.dev` | finti (stesso database dell'anteprima, quiz separato) | da sola a ogni push (non per le PR di soli documenti) come Worker Preview di Cloudflare, link in un commento della PR; cancellata quando la PR si chiude |
| In locale | http://localhost:5173 | locali | `npm run dev` |

Il vecchio sito su Google Sites resta consultabile su `old.trequintitrekking.it` (change `dominio-principale`, passi in
[LEGGIMI.md](LEGGIMI.md#dominio-trequintitrekkingit)). I suoi vecchi indirizzi (`/home-page`, `/prossima-escursione`,
`/archivio-escursioni`, `/cena-fine-anno`, `/associazione/storia`, `/associazione/comitato-direttivo`) rimandano alle
pagine nuove; `/associazione`, `/convenzioni`, `/contatti` e `/faq` hanno lo stesso indirizzo. Su ogni ambiente il sito (frontend React) è su `/`, con indirizzi veri come `/eventi`, `/eventi/12`, `/area` (i vecchi `/uscite` rimandano a `/eventi`).

## Stack

| Parte | Tecnologia | Stato |
|---|---|---|
| Backend | [Hono](https://hono.dev) su Cloudflare Workers, TypeScript strict, input validati con Zod | completo (fase 1) |
| Database e file | Cloudflare D1 (SQLite, `schema.sql`), R2 per foto, ricevute e copie del database (come il database, nella giurisdizione UE), KV per i token del connettore per assistenti AI | |
| Frontend | React 19 + Vite + Tailwind 4 + TanStack Query, servito su `/` | in uso (il frontend storico `src/pagina.html` è stato rimosso nella fase 4) |
| App installabile | service worker generato dal build (`src/app/pwa/sw.ts`, Workbox) e manifest | attivo |
| Build e test | Vite con `@cloudflare/vite-plugin`, Vitest nel runtime Workers, Playwright con axe | |
| Strumenti | Node 24 con npm 11, OpenSpec, GitHub Actions | |

La migrazione a questo stack è finita il 10 dicembre 2026 (change archiviata in `openspec/changes/archive/2026-12-10-migrazione-stack/`).

## Funzionalità

| Area | Cosa fa | Spec |
|---|---|---|
| Sito pubblico | Da telefono (sito e app installata) menu in una barra bordeaux in basso con Home, Eventi, Area soci, Associazione e Altro (le altre pagine in un pannello dal basso), dal computer menu in alto. Home con la prossima uscita a "cartello" (salta le uscite annullate o rimandate, che compaiono sopra in una striscia; nelle card, nella pagina dell'evento e nel calendario `.ics` lo stato si vede subito e spariscono posti e scadenze), numeri della comunità, calendario e archivio degli eventi su `/eventi` con i filtri (titolo, tipo, difficoltà, dislivello, posti liberi, mete nuove per i soci; interruttore `filtri_eventi`), pagine Associazione, Convenzioni, FAQ, Contatti a blocchi (contenuto di partenza nel codice, modificabile dal direttivo) e pagine nuove. Ogni indirizzo ha titolo, anteprima dei link (WhatsApp, Telegram) e dati per Google scritti dal Worker, stato 404 per le pagine che non esistono e `/sitemap.xml`. Per i lettori AI e chi non esegue JavaScript il Worker scrive anche il testo delle pagine pubbliche nell'HTML, e pubblica `/llms.txt` e `/llms-full.txt` | [sito-pubblico](openspec/specs/sito-pubblico/spec.md) |
| Adesione | Modulo "Diventa socio" (anche precompilato con Google) con ricevuta del pagamento facoltativa e PayPal "Amici e familiari" quando il direttivo lo accende, approvazione dal direttivo con password temporanea o account Google già collegato, email di benvenuto precompilata o email di primo accesso inviata dal sito, email di ricevuta della richiesta con i dati del bonifico | [adesione-soci](openspec/specs/adesione-soci/spec.md) |
| Accesso | Login con email e password o "Continua con Google" sullo stesso account, collegamento e scollegamento di Google dal Profilo, sessioni che scadono dopo 30 giorni senza uso (7 per il direttivo, al massimo 30 dall'accesso), dispositivi collegati nel Profilo con "Esci", password di almeno 14 caratteri e consiglio di usare Google per il direttivo, blocco dopo 8 tentativi (30 l'ora per la stessa email, 60 errori l'ora per la stessa rete), Google collegato da solo soltanto per Gmail e Google Workspace, collegamento di Google solo dopo un accesso recente, chiusura di tutti gli accessi insieme (dispositivi, Google, inviti, assistenti AI) quando il direttivo dà una nuova password o disattiva una persona, cambio password obbligatorio, primo avvio, primo accesso del socio da un link via email (Google o password, 7 giorni, una volta sola) | [autenticazione](openspec/specs/autenticazione/spec.md) |
| Iscrizioni | Iscrizione dei soci con auto e posti offerti, iscrizione ospiti alle uscite aperte, scadenze e posti massimi, email automatiche a chi subentra dalla lista d'attesa e agli iscritti quando un'uscita è annullata, rimandata o cambia data, ora o ritrovo, email di conferma di iscrizione, modifica e cancellazione con il file per il calendario, conferma del posto dell'ospite dall'email entro 48 ore (pagina `/conferma-posto`), link per gli ospiti per cancellare l'iscrizione (pagina `/disdici`), promemoria la sera prima (il socio può spegnerlo dal Profilo), riepilogo "Nuovi eventi" del lunedì per i soci che lo chiedono, data e ora di apertura delle iscrizioni con il pulsante "Avvisami per email" per i soci (email nell'ora prima, interruttore `avvisami`) | [iscrizioni-uscite](openspec/specs/iscrizioni-uscite/spec.md) |
| Area soci | Bacheca avvisi e link Telegram, scheda "Il giorno dell'uscita" dal pomeriggio prima (ritrovo, Maps, la propria auto, contatto del giorno scritto dal direttivo) con la lista dello zaino della stagione da spuntare (liste in Gestione > Impostazioni, interruttori "Il giorno dell'uscita in Bacheca" e "Lista dello zaino"), menu a 4 voci Bacheca, Eventi, I miei eventi (iscrizioni, prime 10 con Mostra tutto, calendario personale, Porta un amico) e Traguardi (anno, statistiche in una scheda, livello, badge presi in vista e gli altri con Mostra tutti, sfide, passaporto), storico personale con km, dislivello, numeri sulle auto, compagni di viaggio, livelli con punti uguali per tutti, badge (anche speciali dati dal direttivo con il motivo), sfide dell'anno, passaporto con un timbro per mese e obiettivo di gruppo (interruttori "Livelli, badge e sfide" e "Obiettivo di gruppo in home"), riepilogo "Il tuo anno con 3/5" a dicembre e gennaio con storia animata a schermo intero, video verticale MP4 per le storie (registrato nel telefono) e immagine da condividere, domanda "Com'è andata?" con voto da 1 a 5 nei 14 giorni dopo l'uscita, proposte con le idee degli altri soci da votare (senza il nome di chi propone) e lo stato delle proprie, diario privato delle uscite, link "Porta un amico" con i soli numeri degli amici venuti o diventati soci (badge "Cicerone"), scelta delle email non essenziali nel Profilo, documenti, profilo a sezioni che si aprono (aperta solo "I tuoi dati") con avatar da escursionista, preferenze per le auto, contatto di emergenza, rinnovo della tessera con la ricevuta del pagamento (bonifico o PayPal), scarico dei propri dati e richieste sui dati personali | [area-soci](openspec/specs/area-soci/spec.md) |
| Direttivo | Menu a due livelli: gruppi Uscite (si entra qui, con la prossima uscita in evidenza), Soci (Richieste con il numero delle cose in attesa), Sito e Gestione (con la pagina Impostazioni). Richieste (adesioni, rinnovi della tessera da controllare con la ricevuta, nome paypal.me, richieste sui dati personali dei soci da segnare come gestite), soci (una riga per persona con più email e caselle Socio, Direttivo, Volontario, unione dei doppioni con il motivo e il pulsante "Non è un doppione", quota, tessera, reset password, metodo e ultimo accesso con conteggi e filtro, rimozione del collegamento Google, email di primo accesso al singolo socio o a tutti i soci in regola mai entrati, con Gmail di Google Workspace e al massimo 400 al giorno, email di prova a un indirizzo scelto con l'errore preciso di Google; cruscotto delle tessere attive, in scadenza e scadute con filtri, ordinamento e CSV, scheda del socio con contatti, curriculum, tessera cartacea, nota interna e solleciti di rinnovo anche di gruppo), importazione una tantum dello storico delle presenze da un foglio Google con anteprima e abbinamento dei nomi, uscite (rimandate o annullate), iscritti con nota del direttivo, disdetta, registro presenze dal giorno dell'uscita (tutti presenti di base, si spegne chi non c'era, "Tutti presenti" e "Presenze a posto", card "Presenze da segnare" già la mattina dell'uscita e promemoria email al direttivo il giorno dopo se non sono a posto), arrivi al ritrovo in diretta tra più telefoni del direttivo (si spunta chi arriva, "N su M arrivati", chi manca, chi del direttivo ha la lista aperta, "Ci sono tutti" con vibrazione, "Partiamo" che segna assenti nel registro i non arrivati; anche senza rete), uscite fatte, avvisi, auto formate in automatico, comunicazioni ai partecipanti da aprire in posta o da inviare dal sito con conferma e storico delle inviate, CSV, copertine social delle uscite (post e storia Instagram con foto scelta dal telefono e spazio per lo sticker link, testo pronto per Telegram) e calendario del mese con post, storia e testo per Telegram (uscite scelte a mano). Post social: annunci, caroselli, curiosità e consigli con testi proposti (firma della guida con il suo logo a scelta su curiosità, caroselli e consigli, già spuntata sulle curiosità; mai sugli annunci), proposte con voti e comandi per mostrarle ai soci, chiuderle o segnarle diventate un evento, avvisi, documenti | [gestione-direttivo](openspec/specs/gestione-direttivo/spec.md) |
| Connettore per assistenti AI | Il direttivo usa il pannello da Claude, ChatGPT o un altro assistente MCP con il proprio account del sito (OAuth, permesso "Solo lettura" o "Lettura e modifiche", collegamento di 30 giorni al massimo): letture, modifiche normali annullabili per 10 minuti e importanti con anteprima e codice, irreversibili (comunicazioni, cancellazioni, Partiamo, unione di soci) e quelle che toccano accessi, conto PayPal, email agli iscritti e contatti solo dopo "Conferma" nel sito con un link di 10 minuti e un'email di avviso al resto del direttivo, al massimo 30 modifiche all'ora e un invio di gruppo ogni 10 minuti, contatti solo su richiesta, risposte filtrate da una lista bianca dei campi, con email e telefoni nascosti anche dentro i testi e i testi dei soci marcati come dati, registro di ogni chiamata, assistenti visibili e scollegabili in Dispositivi collegati e nella card delle Impostazioni; interruttore `connettore_mcp`, spento di partenza ([docs/connettore-mcp.md](docs/connettore-mcp.md)) | [connettore-mcp](openspec/specs/connettore-mcp/spec.md) (change `connettore-mcp-direttivo` in corso) |
| Conferme | Ogni azione che non si può annullare (email a più persone, cancellazioni, unioni) chiede conferma con una finestra del sito, con "Annulla" già selezionato; per le più pesanti serve anche la spunta "Ho controllato e so che non si può annullare". Mai `confirm()` del browser (regola di lint) | [interfaccia](openspec/specs/interfaccia/spec.md) |
| Assicurazione AICS | Per i nuovi soci partecipanti approvati: "Compila AICS" copia i dati nel formato del portale AICS e il segnalibro compila il modulo Nuovo socio in una finestra nuova, senza mai premere Conferma; stato "da fare" o "fatto" nelle Richieste. Il sito non si collega mai ad AICS | [aics](openspec/changes/attivazione-assicurazione-aics/specs/aics/spec.md) (change in corso) |
| Pagine uscite | Nuova uscita guidata in 4 passi (da una scheda tecnica, da un'uscita già fatta o da zero) con la pagina già compilata e i testi ancora da completare scritti lì stesso (e segnati in arancione nell'editor), anteprima telefono/computer, bozza visibile solo al direttivo; editor grafico a blocchi, modello fisso, riuso di pagine precedenti, foto su R2, bozza della pagina separata dalla versione pubblicata, che due persone insieme non possono coprirsi a vicenda; blocco "Traccia GPX" con numeri del percorso, profilo altimetrico e file da scaricare con i soli punti e le quote (`/tracce/<nome>.gpx`) | [pagine-uscite](openspec/specs/pagine-uscite/spec.md) |
| Pagine del sito | Scheda "Pagine del sito" del direttivo: editor visuale comune con le uscite (vista telefono e computer, annulla e ripeti, salvataggio automatico della bozza, anteprima, controlli prima di pubblicare), pagine nuove e ordine del menu; storico delle versioni con nota, differenze e ripristino, avviso se un altro sta modificando la stessa pagina | pagine-sito (change `pagine-modificabili` e `storico-pagine` in corso) |
| Guida per la prima uscita | Pagina `/prima-uscita` per chi arriva nuovo, modificabile con l'editor delle pagine, in cinque versioni (generale, primavera, estate, autunno, inverno); da Gestione > Impostazioni il direttivo la accende o spegne, sceglie se cambiarla da sola con la stagione (periodi modificabili) o mostrarne sempre una | guida-prima-uscita (change `guida-prima-uscita` in corso) |
| Sostienici (donazioni) | Pagina `/sostienici` modificabile con l'editor delle pagine, con il riquadro per il bonifico (intestatario e IBAN dal codice, causale dall'editor) e le agevolazioni fiscali per chi dona; link nel piè di pagina. Si vede solo con l'interruttore "Donazioni" acceso in Funzioni del sito, spento di partenza | donazioni (change `sostienici-donazioni`) |
| Ricevute (direttivo) | Soci > Ricevute: ricevute in PDF per le donazioni (serie D, con le agevolazioni dell'art. 83 CTS) e per le quote associative (serie A), preparate a mano dal direttivo con i dati del Libro Soci, anteprima, numero progressivo per anno, annullamento con motivo, firma del presidente caricata in uno spazio privato, "Prepara ricevuta" dai rinnovi registrati. Interruttore "Ricevute di donazione e di quota" spento di partenza. Guida in [docs/ricevute.md](docs/ricevute.md) | ricevute (change `ricevute-direttivo`) |
| Decorazioni di stagione | Nella testata bordeaux, attorno al profilo delle montagne, la decorazione del giorno: Natale, Capodanno, inverno, Carnevale, Pasqua (date calcolate), primavera, estate, San Lorenzo, autunno, Giornata della montagna, compleanno del gruppo (21 aprile, prima uscita del 2018) e una ricorrenza a scelta. Ogni disegno si scarica a parte solo nel suo periodo e si ferma dopo 30 secondi (fermo con "riduci movimento"); interruttore nelle funzioni del sito e calendario con date modificabili in Gestione > Impostazioni; anteprima con `/?stagione=natale` | [sito-pubblico](openspec/specs/sito-pubblico/spec.md), [gestione-direttivo](openspec/specs/gestione-direttivo/spec.md) (change `tema-stagionale` in corso) |
| Foto non usate | Riquadro in "Pagine del sito" con le foto caricate da più di 7 giorni che nessuna pagina, uscita o versione usa più, da eliminare a mano (una o tutte); le foto vengono servite dalla cache di Cloudflare; spegnibile dalle funzioni del sito | pagine-uscite (change `manutenzione-codice` in corso) |
| Calendario | Feed `/calendario.ics` da sottoscrivere su Google Calendar o iPhone, scaricabile dal pulsante "Importa in Google, Apple, Outlook" della pagina Eventi; nella pagina di ogni evento "Aggiungi al calendario" (Google Calendar o file `/eventi/<id>.ics`), "Ritrovo su Maps" e "Condividi". Per il direttivo ogni uscita pubblicata finisce in un Google Calendar con l'invito agli indirizzi scritti in Gestione > Impostazioni > Calendario del direttivo, e si aggiorna o sparisce con l'uscita (interruttore "Inviti in calendario al direttivo", [docs/calendario-direttivo.md](docs/calendario-direttivo.md)) | [calendario-ics](openspec/specs/calendario-ics/spec.md), [calendario-direttivo](openspec/specs/calendario-direttivo/spec.md) |
| App installabile | Installazione su telefono e computer (nell'app installata le pagine si danno il cambio con una breve dissolvenza, nel browser no), calendario e pagine delle uscite consultabili offline, avviso di nuova versione, i propri dati dell'area soci offline per 30 giorni (7 per il direttivo), cancellati all'uscita anche nelle altre schede aperte; se si esce senza rete l'accesso si chiude alla prima apertura con la connessione. Uscita senza rete: pagina, traccia GPX e foto delle uscite a cui si è iscritti salvate in anticipo, "Dove sono?" con il GPS sulla traccia, "Se serve aiuto" (112 e SMS con la posizione), coda delle modifiche fatte offline (diario, presenze al ritrovo del direttivo) che partono da sole al ritorno della rete | [pwa](openspec/specs/pwa/spec.md) |
| Privacy | Informativa del sito e informativa separata del quiz, statuto con link da piè di pagina e moduli, caratteri e foto serviti solo dal sito (nessuna richiesta a terzi), pulizia giornaliera dei dati scaduti | [privacy](openspec/specs/privacy/spec.md) |
| Piattaforma | Infrastruttura, intestazioni di sicurezza, CSRF, gestione errori (registro degli errori del sito, avviso per email degli errori nuovi e riepilogo settimanale del lunedì per il direttivo, avviso un mese e una settimana prima che scada una chiave del sito, con chiavi, date e indirizzi in Gestione > Impostazioni > Avvisi tecnici, dove si legge e si modifica anche a cosa serve ogni secret; limite di email in 24 ore, 400 di partenza, da cambiare in Gestione > Impostazioni > Limite delle email, [docs/email.md](docs/email.md#avviso-degli-errori-e-riepilogo-settimanale)), copia settimanale del database in R2 e nel Drive condiviso (workflow **Copia del database**, ultime 8 copie, stato nella scheda Consumi, [docs/database.md](docs/database.md#copie-settimanali-del-database)) | [piattaforma-sicurezza](openspec/specs/piattaforma-sicurezza/spec.md) |
| Statistiche e prossima uscita | Statistiche delle presenze segnate sul sito, storico importato compreso (totali, grafico, classifica); con la funzione "Foglio Wrapped collegato al sito" accesa le presenze dei soci vanno da sole nel foglio "Tre Quinti Wrapped" a ogni "Presenze a posto" e il pannello avvisa delle modifiche fatte a mano al foglio, da applicare o ignorare, gradimento anonimo delle uscite (media e note) e assistente che propone il percorso della prossima uscita dalle schede tecniche con regole fisse, come nella vecchia app direttivo | [statistiche-uscite](openspec/specs/statistiche-uscite/spec.md), [assistente-uscite](openspec/specs/assistente-uscite/spec.md) |
| Registro, campanella e tema | Scheda Registro con chi ha cambiato cosa e quando (24 mesi, senza il testo delle note); campanella del direttivo con notifiche di nuove iscrizioni, richieste e proposte ogni 3 minuti e alla riapertura; tema chiaro, scuro o automatico dal menu utente, con decorazioni di stagione, animazioni e testo grande scelti da ognuno sul suo dispositivo; "/" porta nella ricerca | [registro-direttivo](openspec/specs/registro-direttivo/spec.md), [sito-pubblico](openspec/specs/sito-pubblico/spec.md) |
| Copia sui Fogli della vecchia app | Dopo ogni modifica del direttivo (e ogni ora se è cambiato altro, almeno una volta al giorno), copia completa di tessere, note, solleciti, conferme e registro nelle schede `Sito_*` del foglio della vecchia app direttivo (mai riletta); nella scheda Foglio soci ora dell'ultima copia e pulsante Copia ora | [registro-direttivo](openspec/specs/registro-direttivo/spec.md) |
| Fogli iscritti delle uscite | Per ogni uscita pubblicata il sito crea un foglio Google con gli iscritti in un Drive condiviso del Workspace, nello stile dei vecchi fogli delle risposte dei moduli Google ("Iscrizioni AAAA.MM.GG - Titolo (Risposte)", stesse domande più le colonne del sito), e lo aggiorna quando cambia un dato che mostra (iscrizione, modifica, disiscrizione con riga barrata, dati del socio iscritto, titolo o stato dell'uscita: lo segnano dei trigger del database) e ogni ora; le colonne aggiunte dal direttivo non si toccano, il contatto di emergenza non ci va mai; nel pannello "Apri foglio iscritti", oppure "Crea foglio iscritti" se manca (compilato con gli iscritti già presenti, in ordine di arrivo), e Riprova | fogli-iscritti-uscite (change `fogli-iscritti-uscite` in corso) |
| Foglio soci | Sincronizzazione oraria degli account con il foglio soci del direttivo su Google Drive, compresi numero e scadenza della tessera con avviso se mancano; all'approvazione di un socio nuovo il sito assegna il numero di tessera e scrive la riga nel Libro Soci, dopo una copia di sicurezza nel Drive condiviso | [sincronizzazione-soci](openspec/specs/sincronizzazione-soci/spec.md) |
| Anteprima | Versione dimostrativa con dati finti, dallo stesso codice | [anteprima](openspec/specs/anteprima/spec.md) |
| Archivio storico | Uscite e foto del vecchio sito (70 escursioni, importate il 10 dicembre 2026) | [import-dati](openspec/specs/import-dati/spec.md) |
| Quiz della serata | Quiz in diretta su `quiz.trequintitrekking.it` (o `/quiz`): codice dato alla serata, avatar da escursionista, tappe, salita, podio e Story sul dispositivo di ognuno; area amministrativa `/admin` per direttivo e organizzatori con gestione della stanza; pulsante "Quiz" nel sito acceso dal direttivo; vista `/schermo` facoltativa (change `quiz-annuale`) | quiz-serata (change in corso) |
| Contributi | Come si propone, verifica, unisce e registra una modifica alla repo | [flusso-contributi](openspec/specs/flusso-contributi/spec.md) |

## Struttura della repo

```
src/worker/index.ts   Entry point del Worker (Hono): middleware, API, index.html per gli indirizzi del frontend, pulizia giornaliera
src/worker/rotte/     API per gruppo: pubbliche, autenticazione, soci, direttivo
src/worker/lib/       Password, sessioni, limiti delle richieste (corpo.ts), risposte JSON, feed .ics, rimandi al dominio principale (dominio.ts)
src/worker/iscrizione.ts, foglio.ts  Modulo d'iscrizione e copia nel foglio Google
src/worker/fogli-uscite.ts  Foglio Google degli iscritti di ogni uscita nel Drive condiviso
src/worker/meta-pagine.ts, sitemap.ts  Titolo, anteprima dei link e dati strutturati di ogni pagina; mappa del sito
src/worker/contenuti-pubblici.ts  Testo delle pagine pubbliche per chi non esegue JavaScript, /llms.txt e /llms-full.txt
src/worker/inviti.ts  Email di primo accesso: coda, limite giornaliero e link (invio con Gmail in lib/email.ts)
src/worker/avvisi.ts, conferme.ts  Avvisi, conferme e promemoria agli iscritti e ricevuta dell'adesione (testi in lib/email.ts, grafica in lib/email-layout.ts)
src/worker/calendario-direttivo.ts  Uscite pubblicate nel Google Calendar del direttivo con gli inviti
src/worker/comunicazioni.ts  Comunicazioni del direttivo ai partecipanti inviate dal sito (coda degli avvisi)
src/worker/pdf/       Generatore PDF delle ricevute (senza librerie), caratteri e fascia in risorse.ts
src/worker/mcp/       Connettore per assistenti AI: catalogo delle rotte del pannello, OAuth, server MCP, guide
src/shared/           Schemi Zod degli input, tipi, blocchi delle pagine e contenuto di partenza delle pagine del sito, utilità di testo (usati da Worker e React)
src/app/              Frontend React: pagine/, componenti/, dati con TanStack Query, privacy e statuto in dati.ts
src/app/stili.css     Foglio di stile del sito (Tailwind senza reset, grafica di base, schermate); tema scuro in tema-scuro.css
src/app/pagine/area/editor/  Editor visuale delle pagine (uscite e sito): blocchi, pannelli, annulla/ripeti, salvataggio automatico
src/app/anteprima/    Server finto per l'anteprima statica del frontend React
index.html            Pagina d'ingresso del frontend React
quiz.html             Pagina dell'app del quiz della serata (React in src/quiz/, server in src/worker/quiz/, logica in src/shared/quiz/)
anteprima.html        Pagina d'ingresso dell'anteprima React con dati di esempio (vite.anteprima.config.ts)
scripts/              Controllo del peso del bundle, aggiornamento mensile delle skill (aggiorna-skill/), versioni e changelog (versione/) ed elenco dei componenti per le release (sbom/)
schema.sql            Tabelle del database D1 (fotografia completa dello schema)
migrations/           Migrazioni D1 applicate dai workflow, una volta per database
seed.sql              Contenuti iniziali presi dal vecchio sito
public/img/           Logo, icone dell'app e foto (servite come assets statici)
src/app/pwa/          Service worker della PWA (sw.ts, diventa /sw.js nel build), registrazione, copie offline, coda delle azioni senza rete e pulizia del dispositivo (dispositivo.ts)
public/manifest.webmanifest  Manifest dell'app installabile
public/_headers       Intestazioni di sicurezza dei file serviti senza passare dal Worker (/assets/, /img/, /fonts/)
public/robots.txt     Indicazioni per motori di ricerca e AI (Content-Signal tutto sì; fuori area soci, API e primo accesso; indirizzo della sitemap)
wrangler.jsonc        Configurazione Cloudflare: produzione su trequintitrekking.it (più www. e beta., che rimandano lì) e quiz.trequintitrekking.it, Durable Object PartitaQuiz e PresenzeUscita (arrivi al ritrovo in diretta), ambiente anteprima, D1, R2, KV OAUTH_KV del connettore per assistenti AI, cron
vite.config.ts        Build con Vite, React, Tailwind e @cloudflare/vite-plugin
tests/api/            Test delle API (Vitest nel runtime Workers)
tests/e2e/            Test end-to-end (Playwright)
openspec/             Spec del comportamento attuale e change in corso
docs/                 Documentazione tecnica
DESIGN.md             Regole grafiche
LEGGIMI.md            Guida alla pubblicazione e all'uso per il direttivo
AGENTS.md, CLAUDE.md  Regole per chi sviluppa (persone e agenti AI)
.claude/skills/       Skill per gli assistenti AI: OpenSpec, Impeccable (design), guide web moderne (codice del browser), skill di Cloudflare (backend: Workers e Durable Objects), Security Audit (sicurezza delle PR sensibili) e Ponytail (codice essenziale, consigliata), regole in AGENTS.md
CONTRIBUTING.md       Guida semplice per contribuire con un assistente AI
PREREQUISITI.md       Versioni, installazione e regole da seguire prima di lavorare (persone e agenti AI)
.devcontainer/        Ambiente pronto per GitHub Codespaces
.github/              CI, anteprime, pubblicazione in produzione, copia settimanale del database, aggiornamento mensile delle skill, registro dei cambiamenti, controllo del README, modelli di issue e PR
```

## Avvio in locale

Serve Node.js 24 (con npm 11 incluso), vedi [PREREQUISITI.md](PREREQUISITI.md). In alternativa si apre la repo in **GitHub Codespaces** (Code > Codespaces), già pronta.

```bash
npm ci
npm run db:local     # crea e popola il database D1 locale
echo 'SETUP_CODE="prova-locale"' > .dev.vars
npm run dev          # http://localhost:5173
```

Controlli (gli stessi della CI su ogni PR):

```bash
npm run check        # tipi, lint, test API, spec OpenSpec
npm run test:e2e     # test end-to-end con Playwright
npm run bundle:check # dopo `npm run build`: peso del primo caricamento del frontend React (avviso sopra 180 KB, limite 200 KB gzip; vale anche prima di pubblicare) e file salvati per l'uso senza rete
npm run versione     # prepara la prossima versione: PR nuove nel changelog, numero e tabella qui sopra
npm run sbom         # elenco dei componenti (SBOM CycloneDX) in sbom.cdx.json, lo stesso allegato alle release
npm run build:anteprima # anteprima del sito con dati di esempio, file statici in dist-anteprima/
```

Alla prima apertura di **Area soci** compare "Primo avvio" per creare l'account del direttivo.
L'anteprima con dati di esempio si genera con `npm run build:anteprima` e si apre servendo la cartella
`dist-anteprima/` con un qualsiasi server di file statici (area soci: `demo@trequinti.it` / `sentieri`).

## Pubblicazione

Il sito vero è su `https://trequintitrekking.it` e si pubblica solo a mano, da GitHub: Actions >
**Pubblica in produzione** > Run workflow, scrivendo `PUBBLICA` (o chiedendolo esplicitamente a un assistente AI, vedi
AGENTS.md). Parte solo da `main` e usa l'ambiente GitHub `produzione`. Il workflow esegue i controlli (li salta solo
se il commit arriva da una PR con **Esito CI** e **Test API** verdi e con gli stessi file di `main`), applica le migrazioni nuove di `migrations/` prima al database di anteprima e poi a quello
di produzione (niente SQL a mano, change `migrazioni-database`), fa il build e pubblica.
Prima di pubblicare si prepara la versione: `npm run versione` mette le PR nuove in `CHANGELOG.md`, calcola il numero `x.y.z` e
aggiorna questo README, poi si unisce la PR (change `versioni-semantiche`). Il workflow legge da lì il numero e si ferma
subito se la versione manca o è incompleta. Il quiz esce insieme al sito ma ha un numero suo, ricavato dalle voci "Quiz:" del
changelog e mostrato in fondo alla sua pagina (change `versione-del-quiz`).
Ogni pubblicazione mostra versione e data nel piè di pagina e crea una release GitHub (Watch > Custom > Releases per
l'avviso) con le novità di quella versione e, in allegato, l'elenco dei componenti di quella versione in formato CycloneDX (SBOM, change `sbom-release`). Passi della prima configurazione (database, bucket, token, codice del primo avvio) in
[LEGGIMI.md](LEGGIMI.md), tutti dalla dashboard. Se serve, il sito può mostrare alla prima visita la pagina "Vetta in costruzione" con un
pulsante OK, senza parola segreta, accesa o spenta dalla scheda `Sito` del foglio soci (change
`beta-avviso-costruzione`, passi in [LEGGIMI.md](LEGGIMI.md)). Il quiz su `quiz.trequintitrekking.it`
non mostra l'avviso: chiede il codice della serata deciso nell'area amministrativa (guida in
[docs/quiz/LEGGIMI.md](docs/quiz/LEGGIMI.md)).

Le anteprime non richiedono niente: si pubblicano da sole (vedi [Dove si vede](#dove-si-vede)). Configurazione e
segreti in [docs/contributi-e-segreti.md](docs/contributi-e-segreti.md).

Backup: `npx wrangler d1 export tre-quinti-db --remote --output=backup.sql`.

## Licenza

Il codice è distribuito con licenza [MIT](LICENSE): si può riusare mantenendo l'avviso di copyright.
La licenza **non** copre i contenuti dell'associazione, che restano di Tre Quinti Trekking APS con tutti i diritti
riservati e non si possono riusare senza permesso scritto:
- foto e immagini (cartella `public/img/`, foto caricate sul sito);
- nome, logo e marchio "Tre Quinti Trekking";
- testi dell'associazione (presentazione, statuto, informativa privacy, descrizioni delle uscite e delle pagine).

La skill di design in `.claude/skills/impeccable/` è di Paul Bakaus, con licenza Apache 2.0 (testo e provenienza nella
sua cartella). Le guide in `.claude/skills/modern-web-guidance/` vengono da
[Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) (team di Chrome, Edge, Firefox e MDN): codice
con licenza Apache 2.0, guide con licenza [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), non modificate
(provenienza nella sua cartella). Le skill in
`.claude/skills/ponytail/`, `ponytail-review/`, `ponytail-audit/` e `ponytail-debt/` vengono da
[Ponytail](https://github.com/DietrichGebert/ponytail) di Dietrich Gebert, con licenza MIT. La skill in
`.claude/skills/security-audit/` viene da [Security Audit](https://github.com/cloudflare/security-audit-skill) di
Cloudflare, con licenza MIT. Le skill in `.claude/skills/workers-best-practices/` e `.claude/skills/durable-objects/`
vengono da [cloudflare/skills](https://github.com/cloudflare/skills), con licenza Apache 2.0; le aggiunte nostre sono segnate
nei file.

*The MIT license covers the source code only. Photos and images, the "Tre Quinti Trekking" name, logo and marks,
and the association's texts are not licensed and remain all rights reserved.*

## Documentazione

- [docs/architettura.md](docs/architettura.md): come è fatto e come gira
- [docs/api.md](docs/api.md): elenco completo delle API
- [docs/database.md](docs/database.md): tabelle e campi
- [docs/contributi-e-segreti.md](docs/contributi-e-segreti.md): impostazioni GitHub, anteprime delle PR, registro, elenco dei segreti con uso, scadenze e rinnovo
- [docs/foglio-iscrizioni.md](docs/foglio-iscrizioni.md): collegare il modulo d'iscrizione al foglio Google (account di servizio e segreti)
- [docs/fogli-uscite.md](docs/fogli-uscite.md): un foglio Google degli iscritti per ogni uscita, nel Drive condiviso del Workspace
- [docs/foglio-soci.md](docs/foglio-soci.md): foglio soci collegato al sito, sincronizzato ogni ora (comanda il foglio)
- [docs/costi-github.md](docs/costi-github.md): minuti di GitHub Actions nella scheda Consumi (token Plan: Read, secret)
- [docs/email.md](docs/email.md): email di primo accesso ai soci, avvisi, conferme, promemoria e comunicazioni agli iscritti delle uscite con Gmail di Google Workspace (account di servizio, delega, secret, limiti)
- [docs/calendario-direttivo.md](docs/calendario-direttivo.md): uscite in Google Calendar con gli inviti al direttivo, passi da fare in Google e messaggi di errore
- [docs/quiz/LEGGIMI.md](docs/quiz/LEGGIMI.md): quiz della serata, dove sta il codice, prova in locale, passi dalla dashboard
- [docs/aics.md](docs/aics.md): inserire un nuovo socio sul portale AICS con il segnalibro "Compila AICS"
- [docs/anti-robot.md](docs/anti-robot.md): protezione dei moduli pubblici (campo trappola, limite per IP, Cloudflare Turnstile e come attivarlo)
- [docs/connettore-mcp.md](docs/connettore-mcp.md): connettore per assistenti AI del direttivo (MCP), come collegarlo, regole e catalogo delle rotte
- [docs/skill-agenti.md](docs/skill-agenti.md): le skill per gli assistenti AI (OpenSpec, Impeccable, Modern Web Guidance, Workers Best Practices, Durable Objects, Security Audit, Ponytail), da dove vengono e come si aggiornano ogni mese
- [docs/ricevute.md](docs/ricevute.md): ricevute di donazione e di quota dal pannello del direttivo, firma, diciture e conservazione
- [docs/punti-aperti.md](docs/punti-aperti.md): problemi noti e miglioramenti da valutare
- [SECURITY.md](SECURITY.md): come segnalare una falla di sicurezza in privato
- [LICENSE](LICENSE): MIT per il codice; foto, logo e testi esclusi (sezione [Licenza](#licenza))
- [DESIGN.md](DESIGN.md): colori, caratteri, componenti

## Come si lavora (OpenSpec)

Le spec in `openspec/specs/` descrivono cosa fa il sito oggi. Ogni modifica arriva su `main` da una PR,
senza approvazioni: chi la apre (persona o assistente AI) fa da solo squash merge e cancella il branch appena la CI
è verde, dopo aver aggiornato il branch se su `main` è cambiato del codice. Prima di iniziare: [PREREQUISITI.md](PREREQUISITI.md).

1. Si parte sempre da `/openspec-explore "cosa voglio fare"`: si ragiona sull'idea, si leggono il codice e le spec coinvolte, si confrontano le alternative e si chiariscono i dubbi, senza creare file né scrivere codice.
2. Su un branch nuovo, `/openspec-propose "cosa voglio fare"` crea `openspec/changes/<nome>/` con proposta, design, task e delta spec. La approva chi la scrive.
3. `/openspec-apply-change` implementa seguendo i task; se il codice gira nel browser, prima si cercano e si leggono le guide web moderne pertinenti (`.claude/skills/modern-web-guidance/INDICE.md`, obbligatorie come OpenSpec, mai con il comando `npx`); se cambia il backend, prima si leggono le skill di Cloudflare (`workers-best-practices`, e `durable-objects` per quiz e presenze in diretta). `npm run check` deve passare. Se cambia qualcosa che questo README descrive, si aggiorna anche il README. Se la modifica tocca l'interfaccia, prima della PR si fa la revisione di design con Impeccable (`/impeccable critique` e `/impeccable audit` sulle schermate toccate, cioè tutte quelle che mostrano un file cambiato), obbligatoria come OpenSpec. In più un test end-to-end (`tests/e2e/impaginazione.spec.ts`) fa il giro di tutte le schermate a 390 e 1440 px e ferma la CI se trova colonne schiacciate o pagine più larghe dello schermo.
4. Si apre la PR: compaiono i controlli della CI (circa un minuto e mezzo: controlli, test API e test end-to-end in 3 parti girano in parallelo; quello che conta è **Esito CI**, verde se nessun controllo è rosso) e il link all'anteprima su Cloudflare. Le PR di soli documenti (`*.md`, `docs/`, `openspec/`) fanno solo lockfile, lint e spec, senza test e senza anteprima.
5. A CI verde, merge in autonomia (`gh pr merge --squash --delete-branch`). Il [registro](https://github.com/mbbflash/Sito-3-5-Trekking-Team/blob/registro/REGISTRO.md) si aggiorna da solo.
6. `/openspec-archive-change` aggiorna le spec principali e archivia la change.

`npm run spec:validate` controlla spec e change; lo stesso controllo gira su GitHub Actions a ogni PR.
Dettagli ed eccezioni in [AGENTS.md](AGENTS.md), guida semplice in [CONTRIBUTING.md](CONTRIBUTING.md).
