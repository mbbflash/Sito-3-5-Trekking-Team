// Contenuti fissi del sito (spec sito-pubblico, "Contenuti informativi fissi"), copiati dal sito storico.
// Si cambiano qui e si ripubblica. Le risposte delle FAQ possono contenere <b>: sono testi nostri, non dei soci.

export interface MembroDirettivo {
  nome: string;
  ruolo: string;
  /** Foto quadrata in public/img/ (es. 'direttivo/nome.jpg', 240 px); se manca si mostrano le iniziali. */
  foto?: string;
}
export const DIRETTIVO: MembroDirettivo[] = [
  { nome: 'Mattia Simonetti', ruolo: 'Presidente', foto: 'direttivo/mattia-simonetti.jpg' },
  { nome: 'Lorenzo Del Prete', ruolo: 'Vicepresidente', foto: 'direttivo/lorenzo-del-prete.jpg' },
  { nome: 'Matteo Busatti Bei', ruolo: 'Segretario', foto: 'direttivo/matteo-busatti-bei.jpg' },
  {
    nome: 'Veronica Iacopi',
    ruolo: 'Consigliera · Tesoriera · Promozione ed eventi',
    foto: 'direttivo/veronica-iacopi.jpg',
  },
];
export const FONDATORI: string[] = ['Edoardo Poggi', 'Andrea Crocetti'];

export interface Convenzione {
  nome: string;
  tipo: string;
  offerta: string;
  come: string;
  indirizzo?: string;
  tel?: string;
  link: [string, string][];
}
export const CONVENZIONI: Convenzione[] = [
  {
    nome: 'Rafting e non solo',
    tipo: 'Rafting e attività outdoor · Lucca, Pisa, Toscana',
    offerta: '10% su tutto il carrello (escluso il canyoning del Rio Silvano).',
    come: "Invia la foto della tessera all'email del sito su cui prenoti.",
    link: [
      ['luccarafting.it', 'https://www.luccarafting.it'],
      ['pisarafting.it', 'https://www.pisarafting.it'],
      ['tuscanyrafting.com', 'https://www.tuscanyrafting.com'],
    ],
  },
  {
    nome: 'Stop Pizza',
    tipo: 'Pizzeria e paninoteca · Diecimo (Borgo a Mozzano)',
    offerta: 'Pizza, bibita, dolce e caffè a 15 €.',
    come: 'Mostra la tessera quando ordini.',
    indirizzo: 'Via Salvatore Quasimodo 11, 55023 Borgo a Mozzano (LU)',
    tel: '0583 838325',
    link: [
      ['Instagram', 'https://www.instagram.com/stoppizzalucca'],
      ['Facebook', 'https://www.facebook.com/StopPizzaPizzeriaTaglioEAsportoDiecimoLu'],
    ],
  },
  {
    nome: 'Mediavalle Carni',
    tipo: 'Alimentari e macelleria · Borgo a Mozzano',
    offerta: '10% su panini e focaccine farcite: il pranzo da portare in escursione.',
    come: 'Mostra la tessera alla cassa.',
    indirizzo: 'Via Provinciale, 55023 Borgo a Mozzano (LU), accanto al Penny Market',
    tel: '0583 836213',
    link: [
      ['Instagram', 'https://www.instagram.com/ilcarnivoro.it'],
      ['Facebook', 'https://www.facebook.com/ilcarnivoro.it'],
    ],
  },
];

export const FAQ: [string, string][] = [
  [
    'Quando vengono presentate le escursioni?',
    "A fine mese pubblichiamo il programma del mese successivo. Le uscite sono di solito il sabato, la domenica o nei festivi. Nei primi giorni della settimana presentiamo l'escursione sul canale Telegram e sui social. Trovi sempre tutto nella pagina Uscite, che puoi anche aggiungere al tuo calendario.",
  ],
  [
    'Le escursioni hanno un costo?',
    "No, sono sempre gratuite. L'unico costo è la tessera annuale da socio partecipante (15 €), che comprende l'assicurazione.",
  ],
  [
    'Come mi iscrivo alle escursioni?',
    "Prima diventi socio dalla pagina Associazione. Nell'email di benvenuto ricevi le credenziali dell'area soci: da lì ti iscrivi alle uscite con un clic e indichi se porti l'auto.",
  ],
  [
    'Sarò in grado di partecipare?',
    'Le escursioni hanno tre livelli: facile, media e difficile. Quelle facili vanno bene per chi inizia. Per ogni percorso descriviamo le difficoltà tecniche e fisiche, ma ognuno deve valutare la propria preparazione. Nel dubbio, scrivici.',
  ],
  [
    'Come funzionano i punti di ritrovo e le auto?',
    "Quando le iscrizioni chiudono organizziamo ritrovi e passaggi in auto in base ai posti messi a disposizione dai partecipanti, nelle principali città di partenza. Vi contattiamo in privato o nella chat Telegram. Per chi non ha l'auto o fa fatica a raggiungere i ritrovi principali concordiamo punti secondari.",
  ],
  [
    'Posso portare un amico che non è socio?',
    'Le escursioni sono riservate ai soci, perché serve l\'assicurazione. Alcuni eventi, come la cena di fine anno, sono aperti a tutti: nella pagina Uscite sono segnati come "aperta a tutti".',
  ],
  [
    'Posso installare il sito come app?',
    "Sì, e funziona anche senza rete per calendario e pagine delle uscite già aperte. Su Android o computer usa il pulsante <b>Installa l'app</b> nel menu, oppure il menu del browser. Su iPhone apri il sito con Safari, tocca il pulsante Condividi e scegli <b>Aggiungi alla schermata Home</b>. Nell'area soci, senza rete, vedi l'ultima copia dei tuoi dati e delle tue uscite; iscrizioni e modifiche richiedono la connessione, e quando esci la copia viene cancellata dal telefono.",
  ],
];

export const TELEGRAM_CHAT = 'https://t.me/+UYGcBGLzDH_jbrRc';

// Informativa privacy e sintesi dello statuto (change privacy-e-statuto). Testi fissi come FAQ e convenzioni.
export const INFORMATIVA_AGGIORNATA = '14 dicembre 2026';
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
      'Con il modulo di adesione raccogliamo nome, cognome, email, telefono, luogo e data di nascita, indirizzo, CAP, comune e provincia di residenza, codice fiscale, tipo di tessera, dichiarazione di maggiore età, le tue scelte su foto e pubblicazione e, se la carichi, la ricevuta del bonifico.',
      "Servono a gestire l'adesione e le quote, a tenere il libro soci, agli adempimenti del Registro unico nazionale del Terzo settore (RUNTS) e ad attivare l'assicurazione AICS dei soci partecipanti. La base giuridica è il rapporto associativo che chiedi di avviare (art. 6.1.b del GDPR) e gli obblighi di legge (art. 6.1.c). Senza questi dati non possiamo iscriverti.",
      'I dati sono salvati nel database del sito; la ricevuta in un archivio che vede solo il direttivo. Una copia finisce nel foglio Google delle iscrizioni, che il sito compila tramite un account di servizio Google e che possono aprire solo i componenti del direttivo.',
      "Sul sito restano al massimo <b>12 mesi</b> dopo l'approvazione o il rifiuto della richiesta: poi le richieste rifiutate vengono cancellate e di quelle approvate restano solo nome, cognome, email e tessera. Nel foglio del direttivo restano per tutta la durata dell'adesione e poi per il tempo previsto dalla legge per il libro soci.",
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
      "Per iscriverti come ospite a un'uscita aperta chiediamo nome, email, telefono ed eventuali note, per organizzare la partecipazione e contattarti se serve (art. 6.1.b). Questi dati vengono cancellati <b>12 mesi dopo l'uscita</b>.",
    ],
  ],
  [
    'Area soci e proposte',
    [
      'Per l\'area soci usiamo email, nome, cognome, telefono, tipo di tessera e anno della quota, le iscrizioni alle uscite con gli eventuali posti in auto e le note, e le proposte di escursione che invii. La password è salvata solo in forma cifrata e non leggibile. Se scegli di entrare con Google, Google ci comunica nome, cognome, email e un identificativo dell\'account, che usiamo solo per riconoscerti; non riceviamo la tua password Google e non conserviamo altri dati del tuo account. Registriamo la data e il modo (password o Google) del tuo ultimo accesso, che vede solo il direttivo per aiutarti se hai problemi a entrare. Le iscrizioni dei soci restano per lo storico di "Le mie uscite".',
      "I componenti del direttivo, autorizzati al trattamento, vedono i dati che servono a organizzare le uscite, per esempio chi porta l'auto e il numero di telefono.",
      "Per gestire l'associazione il direttivo tiene anche, per ogni socio, la consegna della tessera cartacea, la scadenza della tessera, i solleciti di rinnovo, il ritrovo e il passaggio abituali, brevi note interne e, per ogni uscita, conferme, disdette e passaggi in auto (art. 6.1.b e 6.1.f). Le presenze alle escursioni servono anche per le statistiche interne dell'associazione. Ogni modifica del direttivo resta in un registro con chi l'ha fatta e quando, senza il testo delle note: solleciti e registro vengono cancellati dopo <b>24 mesi</b>. Una copia di questi dati di gestione viene scritta nei fogli Google del direttivo, che possono aprire solo i suoi componenti, come riserva in caso di problemi al sito.",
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
      "Il sito usa un solo cookie tecnico, <b>tq_sessione</b>, che ti tiene collegato all'area soci per 30 giorni. Se entri con Google si aggiungono per pochi minuti cookie tecnici temporanei che proteggono l'accesso. Non usiamo cookie di profilazione né statistiche di terzi; caratteri e immagini arrivano dal sito stesso. Se installi l'app, il telefono conserva una copia delle pagine già aperte per farle funzionare senza rete. Sul dispositivo restano anche la scelta del tema chiaro o scuro e, per il direttivo, l'ora dell'ultimo controllo delle novità (con le notifiche attive) e l'uscita che sta preparando finché non la salva, cancellate quando esci dall'account.",
    ],
  ],
  [
    'A chi affidiamo i dati',
    [
      "<b>Cloudflare</b> ospita il sito, il database, le foto e le ricevute come responsabile del trattamento, con clausole contrattuali standard per gli eventuali trasferimenti fuori dall'Unione europea. <b>Google</b> ospita i fogli del direttivo (iscrizioni, libro soci, statistiche e copia dei dati di gestione) e, se lo scegli, verifica la tua identità quando entri con Google. <b>Resend</b> recapita l'email con il link per il primo accesso all'area soci, quando il direttivo te la manda: riceve solo il tuo nome e la tua email, come responsabile del trattamento e con clausole contrattuali standard. Del link il sito conserva solo un'impronta non riutilizzabile, cancellata dopo 12 mesi. I dati non vengono venduti né usati per pubblicità.",
    ],
  ],
  [
    'I tuoi diritti',
    [
      "Puoi chiedere in ogni momento di vedere i tuoi dati, correggerli, cancellarli, limitarne l'uso, opporti al trattamento, riceverli in un formato leggibile e revocare i consensi dati, senza effetti su quanto fatto prima. Basta scrivere a uno degli indirizzi qui sopra.",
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
