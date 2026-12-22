// Contenuti fissi del sito (spec sito-pubblico, "Contenuti informativi fissi"): informativa privacy e statuto.
// Si cambiano qui e si ripubblica. I testi possono contenere <b> e link: sono testi nostri, non dei soci.

// Direttivo, convenzioni, FAQ e contatti sono diventati pagine a blocchi (change pagine-modificabili): il loro
// contenuto di partenza è in src/shared/pagine-predefinite.ts.
export { TELEGRAM_CHAT } from '../shared/pagine-predefinite';

// Informativa privacy e sintesi dello statuto (change privacy-e-statuto). Testi fissi come FAQ e convenzioni.
export const INFORMATIVA_AGGIORNATA = '21 dicembre 2026';
export const INFORMATIVA: [string, string[]][] = [
  [
    'Chi tratta i tuoi dati',
    [
      'Titolare del trattamento è <b>Tre Quinti Trekking APS</b>, 55100 Lucca, C.F. 92073950468. Per qualsiasi domanda sui tuoi dati scrivi a <a href="mailto:trequintitrekking@gmail.com">trequintitrekking@gmail.com</a> oppure alla PEC <a href="mailto:trequintitrekking@pec.it">trequintitrekking@pec.it</a>.',
    ],
  ],
  [
    "Iscrizione all'associazione",
    [
      'Con il modulo di adesione raccogliamo nome, cognome, email, telefono, luogo e data di nascita, indirizzo, CAP, comune e provincia di residenza, codice fiscale, tipo di tessera, dichiarazione di maggiore età, le tue scelte su foto e pubblicazione e, se la carichi, la ricevuta del pagamento.',
      "Servono a gestire l'adesione e le quote, a tenere il libro soci, agli adempimenti del Registro unico nazionale del Terzo settore (RUNTS) e ad attivare l'assicurazione AICS dei soci partecipanti. La base giuridica è il rapporto associativo che chiedi di avviare (art. 6.1.b del GDPR) e gli obblighi di legge (art. 6.1.c). Senza questi dati non possiamo iscriverti.",
      'I dati sono salvati nel database del sito; la ricevuta in un archivio che vede solo il direttivo. Una copia finisce nel foglio Google delle iscrizioni, che il sito compila tramite un account di servizio Google e che possono aprire solo i componenti del direttivo.',
      "Sul sito restano al massimo <b>12 mesi</b> dopo l'approvazione o il rifiuto della richiesta: poi le richieste rifiutate vengono cancellate e di quelle approvate restano solo nome, cognome, email e tessera. Nel foglio del direttivo restano per tutta la durata dell'adesione e poi per il tempo previsto dalla legge per il libro soci.",
      "Per rinnovare la tessera dall'area soci puoi caricare la ricevuta del pagamento (bonifico o PayPal): contiene il nome di chi paga, l'importo e i dati del conto. Serve al direttivo per registrare il rinnovo (art. 6.1.b), si conserva nello stesso archivio che vede solo il direttivo e viene cancellata <b>12 mesi</b> dopo che il direttivo ha registrato o scartato il rinnovo.",
      // ricevute di donazione e di quota (change ricevute-direttivo)
      'Se chiedi una ricevuta per una donazione o per la quota associativa, il direttivo la prepara dal sito e conserva i dati stampati sopra: nome e cognome, codice fiscale, indirizzo se indicato, numero di tessera, importo, data e mezzo del pagamento. Codice fiscale e indirizzo vengono letti dal libro soci nel momento in cui si prepara la ricevuta, oppure scritti a mano per chi non è socio. Le ricevute sono documenti contabili che l\'associazione deve tenere (art. 6.1.c): restano <b>10 anni</b> dall\'emissione e le vede solo il direttivo. Anche una ricevuta annullata resta, con la scritta ANNULLATA, perché il suo numero non si riusa. In "Scarica i miei dati" trovi le ricevute intestate a te.',
      "Prima di scrivere nel libro soci il sito ne fa una copia di sicurezza nel Drive condiviso dell'associazione, che vedono solo i componenti del direttivo che lo gestiscono: le copie restano tutte per 60 giorni, poi una al mese, e al massimo <b>24 mesi</b>. Una richiesta di cancellazione vale anche per le copie, che scadono da sole.",
    ],
  ],
  [
    'Foto e video',
    [
      'Durante le attività possiamo scattare foto e girare video se lo autorizzi nel modulo; la pubblicazione sul sito e sui social di foto e video in cui sei riconoscibile richiede un consenso a parte (art. 6.1.a). Entrambi sono facoltativi, non cambiano nulla per la tua iscrizione e si possono revocare in ogni momento scrivendoci: la foto viene tolta.',
    ],
  ],
  [
    'Ospiti delle uscite aperte a tutti',
    [
      "Per iscriverti come ospite a un'uscita aperta chiediamo nome, email, telefono ed eventuali note, per organizzare la partecipazione e contattarti se serve (art. 6.1.b). Questi dati vengono cancellati dal sito <b>12 mesi dopo l'uscita</b>. Una copia va nel foglio Google degli iscritti dell'uscita, che tiene il direttivo, e lì resta finché il direttivo non la cancella.",
    ],
  ],
  [
    'Area soci e proposte',
    [
      'Per l\'area soci usiamo email, nome, cognome, telefono, tipo di tessera e anno della quota, le iscrizioni alle uscite con gli eventuali posti in auto e le note, e le proposte di escursione che invii. La password è salvata solo in forma cifrata e non leggibile. Se scegli di entrare con Google, Google ci comunica nome, cognome, email e un identificativo dell\'account, che usiamo solo per riconoscerti; non riceviamo la tua password Google e non conserviamo altri dati del tuo account. Registriamo la data e il modo (password o Google) del tuo ultimo accesso, che vede solo il direttivo per aiutarti se hai problemi a entrare. Le iscrizioni dei soci restano per lo storico di "I miei eventi".',
      "Nel Profilo puoi aggiungere, se vuoi, alcuni dati facoltativi: un <b>avatar</b> disegnato (un escursionista, mai una foto), le <b>preferenze per le auto</b> (se di solito porti l'auto e quanti posti hai), la <b>zona da cui parti</b> e un <b>contatto di emergenza</b>. Servono a precompilare le iscrizioni e ad aiutare il direttivo a formare le auto e a gestire un imprevisto durante un'uscita (art. 6.1.a e 6.1.f). Avatar, zona e contatto li vedono solo il direttivo e tu (la zona compare anche nel foglio degli iscritti delle uscite a cui ti iscrivi, che apre solo il direttivo); si cambiano o si tolgono dal Profilo in ogni momento.",
      "Il contatto di emergenza è il nome e il telefono di un'altra persona: indicalo solo se quella persona è d'accordo e avvisala che l'hai lasciato. Lo vede il direttivo negli elenchi delle uscite a cui sei iscritto. Viene cancellato in automatico 30 giorni dopo che non sei più socio.",
      // change gradimento-uscite
      "Nei 14 giorni dopo un'uscita a cui hai partecipato puoi dire com'è andata con un <b>voto da 1 a 5</b> e una nota facoltativa. Il direttivo vede la media e le note <b>senza il tuo nome</b>, per scegliere i percorsi da ripetere (art. 6.1.f). Il sito tiene il collegamento tra voto e socio solo per evitare che si voti due volte e lo cancella 30 giorni dopo l'uscita; da lì restano solo voto e nota anonimi. Con pochi voti una nota può comunque far capire chi l'ha scritta: scrivi solo quello che diresti di persona.",
      // change area-soci-nuove-funzioni
      'Il direttivo può mostrare agli altri soci una proposta che hai inviato, <b>senza il tuo nome</b>, perché possano votarla. I voti sono anonimi: si vede solo il totale, e nessuno, nemmeno il direttivo, vede chi ha votato. Nel Profilo scegli se ricevere il <b>promemoria la sera prima</b> e il riepilogo <b>Nuovi eventi</b> del lunedì (spento finché non lo accendi); conferme, disdette, cambi di programma e comunicazioni sulle uscite arrivano sempre perché servono a partecipare.',
      'In "I miei eventi" puoi scrivere un <b>diario</b>, una nota per ogni uscita fatta: la leggi solo tu, il direttivo non la vede, ed entra nel file di "Scarica i miei dati". Con il link <b>Porta un amico</b> il sito ricorda quale socio ha invitato un ospite o chi chiede di diventare socio (art. 6.1.f), per mostrare a quel socio solo quanti amici sono venuti o diventati soci, mai chi sono. Il codice del link non contiene dati del socio e resta nel browser di chi lo apre per 90 giorni.',
      'Questi dati facoltativi restano solo nel database del sito: non vanno nel foglio soci né negli altri fogli Google.',
      // change avvisami-iscrizioni
      "Se per un evento che apre più avanti premi <b>Avvisami per email</b>, il sito salva solo che hai chiesto l'avviso per quell'evento e ti manda una sola email l'ora prima dell'apertura delle iscrizioni (art. 6.1.b). Puoi toglierlo in ogni momento; la richiesta si cancella da sola dopo l'evento.",
      // change giorno-uscita-zaino
      "Per un'uscita il direttivo può indicare un <b>contatto per il giorno dell'uscita</b>, di solito nome e telefono di chi accompagna, che lo sceglie lui: lo vedono solo gli iscritti a quell'uscita, nella Bacheca, dal pomeriggio prima. Le spunte della <b>lista dello zaino</b> restano solo sul tuo telefono e si cancellano dopo l'uscita.",
      // change uscita-senza-rete
      'Per farti trovare tutto anche senza segnale, il telefono salva le pagine, le tracce GPX e le prime foto delle uscite a cui sei iscritto nei 7 giorni successivi, e le modifiche fatte senza rete (per esempio una nota del diario) finché non tornano online. La <b>posizione GPS</b> di "Dove sono?" e di "Manda la mia posizione" è letta solo sul telefono e non arriva mai al sito: l\'SMS lo mandi tu, a chi scegli. Per segnare le presenze al ritrovo, sul telefono del direttivo restano per il solo giorno dell\'uscita i nomi degli iscritti, senza contatti. Tutto questo si cancella quando esci dall\'account.',
      'Dopo ogni uscita il sito salva chi ha viaggiato in auto con chi tra i soci (mai gli ospiti), per mostrarti in "I miei eventi" con chi hai viaggiato più spesso (art. 6.1.f). Un altro socio vede il tuo nome con l\'iniziale del cognome solo se avete viaggiato insieme, e nessuno vede le auto delle singole uscite. Nel Profilo puoi scegliere di non comparire: al tuo posto gli altri vedranno "un\'altra persona". Questi dati restano solo nel database del sito, non vanno nei fogli Google e si cancellano con il tuo account.',
      "I componenti del direttivo, autorizzati al trattamento, vedono i dati che servono a organizzare le uscite, per esempio chi porta l'auto e il numero di telefono. Per ogni uscita il sito compila anche un foglio Google con gli iscritti (nome, telefono, email, zona da cui parti, ritrovo, auto, posti offerti e note), in un Drive condiviso dell'associazione che possono aprire solo i componenti del direttivo; chi si disiscrive resta nel foglio con la riga barrata. Il contatto di emergenza non va mai nei fogli.",
      "Per gestire l'associazione il direttivo tiene anche, per ogni socio, la consegna della tessera cartacea, la scadenza della tessera, i solleciti di rinnovo, il ritrovo e il passaggio abituali, brevi note interne e, per ogni uscita, conferme, disdette e passaggi in auto (art. 6.1.b e 6.1.f). Le presenze alle escursioni servono anche per le statistiche interne dell'associazione. Ogni modifica del direttivo resta in un registro con chi l'ha fatta e quando, senza il testo delle note: solleciti e registro vengono cancellati dopo <b>24 mesi</b>. Anche le versioni pubblicate delle pagine del sito, con il nome di chi le ha pubblicate, restano <b>24 mesi</b> (le ultime 10 di ogni pagina sempre), così il direttivo può tornare a una versione precedente. Una copia di questi dati di gestione viene scritta nei fogli Google del direttivo, che possono aprire solo i suoi componenti, come riserva in caso di problemi al sito. Per non perdere i dati in caso di guasto o di errore, ogni settimana il sito fa anche una copia di sicurezza completa del database, conservata nell'archivio privato su Cloudflare e nel Drive condiviso dell'associazione, che possono aprire solo i componenti del direttivo: ogni copia viene cancellata dopo <b>8 settimane</b>, quindi un dato cancellato dal sito sparisce anche dalle copie entro due mesi.",
      // change connettore-mcp-direttivo
      "Un componente del direttivo può consultare il pannello del direttivo anche da un <b>assistente di intelligenza artificiale</b> (per esempio Claude o ChatGPT), collegandolo con il proprio account del sito: l'assistente vede solo quello che quel componente vede nel pannello, e i tuoi contatti solo quando li chiede espressamente. Il fornitore dell'assistente tratta quei dati per conto del componente del direttivo che lo usa, secondo i propri termini. Il sito registra ogni consultazione (chi, con quale assistente, cosa ha chiesto, senza i dati restituiti) e cancella il registro dopo <b>12 mesi</b>.",
    ],
  ],
  [
    'Quiz della serata',
    [
      "Il quiz che si gioca durante le serate dell'associazione, su quiz.trequintitrekking.it, ha una sua informativa, che trovi in fondo a ogni schermata del quiz alla voce <b>Privacy</b>.",
    ],
  ],
  [
    'Cookie e dati sul dispositivo',
    [
      "Il sito usa un solo cookie tecnico, <b>__Host-tq_sessione</b>, che ti tiene collegato all'area soci finché lo usi: scade dopo 30 giorni senza accessi (7 giorni per il direttivo, che comunque rientra almeno ogni 30 giorni). Per ogni accesso il sito conserva il tipo di dispositivo e di browser (per esempio \"Chrome su Android\"), se sei entrato con la password o con Google e l'ora dell'ultimo uso, senza indirizzo IP, per mostrarteli nel Profilo alla voce Dispositivi collegati; spariscono quando esci o la sessione scade. Se entri con Google si aggiungono per pochi minuti cookie tecnici temporanei che proteggono l'accesso. Non usiamo cookie di profilazione. Per sapere quante persone visitano il sito e quali pagine guardano usiamo <b>Cloudflare Web Analytics</b>, che conta le visite in forma aggregata e anonima senza cookie e senza salvare nulla sul dispositivo. Quando una pagina va in errore il browser manda al sito solo il messaggio tecnico e il percorso della pagina, ripuliti da email e numeri e senza indirizzo IP né dati del tuo account; il direttivo li usa per correggere i problemi e li cancella dopo 90 giorni. Caratteri e immagini arrivano dal sito stesso. Se installi l'app, il telefono conserva una copia delle pagine già aperte per farle funzionare senza rete. Sul dispositivo restano anche la scelta del tema chiaro o scuro e, per il direttivo, l'ora dell'ultimo controllo delle novità (con le notifiche attive) e l'uscita che sta preparando finché non la salva, cancellate quando esci dall'account.",
    ],
  ],
  [
    'A chi affidiamo i dati',
    [
      "<b>Cloudflare</b> ospita il sito, il database, le foto e le ricevute e fornisce le statistiche anonime delle visite e il controllo anti-robot <b>Turnstile</b> dei moduli di adesione e di iscrizione alle uscite, che legge dal browser dati tecnici come l'indirizzo IP per distinguere le persone dai programmi automatici, senza cookie di profilazione; il sito conta per un'ora gli invii dei moduli da ogni indirizzo IP per frenare gli abusi. Cloudflare agisce come responsabile del trattamento, con clausole contrattuali standard per gli eventuali trasferimenti fuori dall'Unione europea. <b>Google</b> ospita i fogli del direttivo (iscrizioni all'associazione e alle uscite, libro soci, statistiche e copia dei dati di gestione) e, se lo scegli, verifica la tua identità quando entri con Google. Con <b>Gmail</b> di Google Workspace l'associazione ti manda l'email con il link per il primo accesso all'area soci, quando il direttivo la richiede: a Google arrivano solo il tuo nome e la tua email, sempre come responsabile del trattamento. Del link il sito conserva solo un'impronta non riutilizzabile, cancellata dopo 12 mesi. Se sei iscritto a un'uscita, o in lista d'attesa, ricevi allo stesso modo un'email quando si libera un posto per te o quando l'uscita viene annullata, rimandata o cambia data, ora o ritrovo; il sito tiene traccia di questi avvisi per 30 giorni, senza copiare indirizzi o testi. Allo stesso modo il direttivo può mandarti dal sito una comunicazione sull'uscita: il sito ne conserva oggetto, testo e chi l'ha scritta per 30 giorni, mai il tuo indirizzo. Sempre con Gmail ricevi la conferma quando ti iscrivi, modifichi o cancelli l'iscrizione a un'uscita e quando mandi la richiesta di adesione, e un promemoria la sera prima dell'uscita; agli ospiti l'email porta un link personale per cancellare l'iscrizione. Per le conferme di cancellazione e di adesione il sito conserva indirizzo e testo solo finché l'email non parte, e la traccia dell'invio per 30 giorni. I dati non vengono venduti né usati per pubblicità.",
    ],
  ],
  [
    'I tuoi diritti',
    [
      "Puoi chiedere in ogni momento di vedere i tuoi dati, correggerli, cancellarli, limitarne l'uso, opporti al trattamento, riceverli in un formato leggibile e revocare i consensi dati, senza effetti su quanto fatto prima. Basta scrivere a uno degli indirizzi qui sopra.",
      "Se sei socio puoi farlo anche dal tuo <b>Profilo</b> nell'area soci: con <b>Scarica i miei dati</b> ricevi subito un file con i dati che il sito conserva su di te, e con una <b>richiesta al direttivo</b> puoi chiedere la cancellazione, la correzione o una copia completa, compresi i dati di gestione del direttivo. Il direttivo vede la richiesta con il tuo nome, ti risponde e conserva solo quello che la legge chiede (per esempio il libro soci). Le richieste gestite si cancellano dopo <b>24 mesi</b>.",
      'Se ritieni che i tuoi dati non siano trattati correttamente puoi presentare reclamo al Garante per la protezione dei dati personali (<a href="https://www.garanteprivacy.it" target="_blank" rel="noopener">garanteprivacy.it</a>).',
    ],
  ],
];
export const STATUTO_SINTESI: string[] = [
  "Tre Quinti Trekking è un'associazione di promozione sociale (APS) senza scopo di lucro, con sede a Lucca. Organizza escursioni ed eventi per conoscere il territorio e camminare insieme, in sicurezza.",
  "Possono diventare soci i maggiorenni che ne condividono gli scopi. La tessera dura 365 giorni: <b>partecipante</b> (15 €, con l'assicurazione AICS, per partecipare alle escursioni) oppure <b>sostenitore</b> (10 €, senza assicurazione).",
  'Il testo completo dello statuto e il regolamento delle escursioni sono documenti Google, sempre nella versione in vigore.',
];
export const STATUTO_URL =
  'https://docs.google.com/document/d/1W1FM-DuQcvyUgh9p5uenlS2LqenDhaz6a8hCsEzb6Lk/edit?usp=sharing';
export const REGOLAMENTO_URL =
  'https://docs.google.com/document/d/1Aikr2rhjlsvY_1Y5bPUmxMGgahzxJuCxY3qjMxFFZPg/edit?usp=sharing';
