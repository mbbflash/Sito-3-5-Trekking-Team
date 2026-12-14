import { pulisciPagina, type Blocco } from './blocchi';

// Contenuto di partenza delle pagine del sito (change pagine-modificabili): sono i testi che prima erano scritti
// nel codice (dati.ts, Home.tsx, Statiche.tsx). Finché il direttivo non pubblica una pagina dall'editor, il sito
// mostra questi blocchi; "Torna al contenuto originale" li rimette nella bozza.

export const TELEGRAM_CHAT = 'https://t.me/+UYGcBGLzDH_jbrRc';

/** Pagine di base: non si eliminano e hanno un posto fisso nel menu. */
export const PAGINE_BASE = ['home', 'associazione', 'convenzioni', 'faq', 'contatti'] as const;
export type PaginaBase = (typeof PAGINE_BASE)[number];
export const TITOLI_BASE: Record<PaginaBase, string> = {
  home: 'Home',
  associazione: 'Associazione',
  convenzioni: 'Convenzioni',
  faq: 'Domande frequenti',
  contatti: 'Contatti',
};
export const eBase = (slug: string): slug is PaginaBase => (PAGINE_BASE as readonly string[]).includes(slug);

/** Indirizzi che una pagina nuova non può usare: sono già del sito o delle sue API e dei suoi file. */
export const INDIRIZZI_RISERVATI = [
  ...PAGINE_BASE,
  'api',
  'area',
  'uscite',
  'eventi',
  'foto',
  'img',
  'fonts',
  'assets',
  'privacy',
  'statuto',
  'quiz',
  'primo-accesso',
  'sw',
  'manifest',
  'index',
  'favicon',
  'robots',
  'admin',
  'pagine',
  'menu',
  // vecchi indirizzi di Google Sites, rimandati alle pagine nuove (VECCHI_INDIRIZZI in src/worker/lib/dominio.ts)
  'home-page',
  'prossima-escursione',
  'cena-fine-anno',
  'archivio-escursioni',
];

/** Indirizzo valido per una pagina nuova: 2-40 tra lettere minuscole, cifre e trattini, non riservato. */
export const indirizzoValido = (s: unknown): s is string =>
  typeof s === 'string' &&
  s.length >= 2 &&
  s.length <= 40 &&
  /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) &&
  !INDIRIZZI_RISERVATI.includes(s);

const home: unknown[] = [
  {
    tipo: 'intestazione',
    titolo: 'Camminiamo insieme dal 2018. Vieni anche tu.',
    testo:
      'Siamo un gruppo di appassionati di montagna di Lucca e dintorni. Non siamo guide: siamo compagni di sentiero, e chi inizia da zero è il benvenuto.',
    foto: '/img/home.jpg',
    fuoco: '72% 40%',
    pulsanti: [
      { testo: 'Diventa socio', url: '/associazione#adesione' },
      { testo: 'Tutti gli eventi', url: '/eventi' },
    ],
    grande: true,
    cartello: true,
  },
  {
    tipo: 'punti',
    punti: [
      {
        icona: 'scarpone',
        titolo: 'Mai camminato in montagna?',
        testo:
          'Siamo nati per chi vuole iniziare e non ha compagni con cui farlo. Ti aiutiamo con attrezzatura, abbigliamento e tecnica in salita e in discesa.',
      },
      {
        icona: 'calendario',
        titolo: 'Escursioni gratuite',
        testo:
          'Ogni fine mese pubblichiamo il programma del mese dopo. Per i soci le uscite sono gratuite: serve solo la tessera annuale con assicurazione.',
      },
      {
        icona: 'idea',
        titolo: 'Proponi un percorso',
        testo:
          "I soci possono proporre un'escursione dall'[area soci](/area). Il direttivo la valuta e la mette in calendario.",
      },
    ],
  },
  { tipo: 'automatico', cosa: 'numeri', titolo: '' },
  { tipo: 'fascia', foto: '/img/fascia-valle.jpg', fuoco: '45% 62%', testo: '' },
  { tipo: 'automatico', cosa: 'successive', titolo: 'Gli eventi successivi' },
  { tipo: 'fascia', foto: '/img/fascia-crinale.jpg', fuoco: '40% 45%', testo: '' },
  { tipo: 'automatico', cosa: 'ultima', titolo: 'Ultima escursione' },
];

const associazione: unknown[] = [
  {
    tipo: 'intestazione',
    titolo: 'Diventa socio e cammina con noi',
    testo:
      "La tessera dura un anno: copre l'assicurazione per le uscite e ti dà accesso agli sconti dei partner e all'area soci.",
    foto: '/img/associazione.jpg',
    fuoco: '62% 45%',
    pulsanti: [{ testo: 'Vai al modulo', url: '#adesione' }],
  },
  {
    tipo: 'adesione',
    riquadri: [
      {
        titolo: 'Cosa comprende la tessera',
        testo: [
          '- Partecipazione a tutte le escursioni, gratuite',
          '- Assicurazione RC e infortuni (tessera partecipante)',
          '- Sconti AICS su viaggi e negozi',
          '- Prezzi speciali dai nostri [partner convenzionati](/convenzioni)',
          '- Possibilità di proporre escursioni',
          '- Consulenza gratuita sul trekking',
          "- Eventi riservati ai soci e accesso all'area soci",
        ].join('\n'),
      },
      {
        titolo: 'Dubbi?',
        testo: 'Leggi le [domande frequenti](/faq) oppure scrivici a trequintitrekking@gmail.com.',
      },
    ],
  },
  { tipo: 'titolo', testo: 'Perché in gruppo' },
  {
    tipo: 'testo',
    testo:
      "Chi conosce il sentiero lo spiega a chi non c'è mai stato, ci si aspetta sulle salite e si organizzano i passaggi in auto.",
  },
  { tipo: 'titolo', testo: 'La nostra missione' },
  {
    tipo: 'testo',
    testo:
      "Valorizzare il territorio toscano e non solo, promuovere l'educazione ambientale e l'escursionismo come strada per il benessere. In futuro vogliamo recuperare vecchi sentieri insieme a enti pubblici e privati. Siamo accompagnatori, non guide ambientali o alpine.",
  },
  { tipo: 'titolo', testo: 'La nostra storia' },
  {
    tipo: 'testo',
    testo: [
      'Tutto comincia il **21 aprile 2018**: Edo, Delpi e Busi salgono sul Monte Corchia, 1200 metri di dislivello. Seguono altre uscite; gli amici vedono le foto e chiedono di venire, poi arrivano gli amici degli amici.',
      "Da lì nasce l'idea: un gruppo per chi non sa da dove iniziare o con chi camminare. Negli anni abbiamo percorso la Via degli Dei, la Via Francigena, le Alpi Apuane e l'Appennino, di giorno e di notte, con il sole e con la pioggia.",
      "Oggi siamo un'associazione di promozione sociale riconosciuta, iscritta al RUNTS.",
    ].join('\n\n'),
  },
  {
    tipo: 'persone',
    titolo: 'Comitato direttivo',
    persone: [
      { nome: 'Mattia Simonetti', ruolo: 'Presidente', foto: '/img/direttivo/mattia-simonetti.jpg' },
      { nome: 'Lorenzo Del Prete', ruolo: 'Vicepresidente', foto: '/img/direttivo/lorenzo-del-prete.jpg' },
      { nome: 'Matteo Busatti Bei', ruolo: 'Segretario', foto: '/img/direttivo/matteo-busatti-bei.jpg' },
      {
        nome: 'Veronica Iacopi',
        ruolo: 'Consigliera · Tesoriera · Promozione ed eventi',
        foto: '/img/direttivo/veronica-iacopi.jpg',
      },
    ],
    nota: 'Soci fondatori: i membri del direttivo e Edoardo Poggi e Andrea Crocetti.',
  },
];

const convenzioni: unknown[] = [
  {
    tipo: 'intestazione',
    titolo: 'Convenzioni',
    testo: "Riservate ai soci con tessera valida. Sei un'attività e vuoi diventare partner? [Scrivici](/contatti).",
    foto: '/img/fascia-pianoro.jpg',
    fuoco: '75% 55%',
  },
  {
    tipo: 'convenzioni',
    schede: [
      {
        nome: 'Rafting e non solo',
        tipo: 'Rafting e attività outdoor · Lucca, Pisa, Toscana',
        offerta: '10% su tutto il carrello (escluso il canyoning del Rio Silvano).',
        come: "Invia la foto della tessera all'email del sito su cui prenoti.",
        link: [
          { testo: 'luccarafting.it', url: 'https://www.luccarafting.it' },
          { testo: 'pisarafting.it', url: 'https://www.pisarafting.it' },
          { testo: 'tuscanyrafting.com', url: 'https://www.tuscanyrafting.com' },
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
          { testo: 'Instagram', url: 'https://www.instagram.com/stoppizzalucca' },
          { testo: 'Facebook', url: 'https://www.facebook.com/StopPizzaPizzeriaTaglioEAsportoDiecimoLu' },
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
          { testo: 'Instagram', url: 'https://www.instagram.com/ilcarnivoro.it' },
          { testo: 'Facebook', url: 'https://www.facebook.com/ilcarnivoro.it' },
        ],
      },
    ],
  },
];

const faq: unknown[] = [
  {
    tipo: 'intestazione',
    titolo: 'Domande frequenti',
    testo: 'Come funzionano uscite, tessera e iscrizioni: le risposte alle domande che ci fanno più spesso.',
    foto: '/img/fascia-valle.jpg',
    fuoco: '45% 62%',
  },
  {
    tipo: 'domande',
    domande: [
      {
        d: 'Quando vengono presentate le escursioni?',
        r: "A fine mese pubblichiamo il programma del mese successivo. Le uscite sono di solito il sabato, la domenica o nei festivi. Nei primi giorni della settimana presentiamo l'escursione sul canale Telegram e sui social. Trovi sempre tutto nella pagina Eventi, che puoi anche aggiungere al tuo calendario.",
      },
      {
        d: 'Le escursioni hanno un costo?',
        r: "No, sono sempre gratuite. L'unico costo è la tessera annuale da socio partecipante (15 €), che comprende l'assicurazione.",
      },
      {
        d: 'Come mi iscrivo alle escursioni?',
        r: "Prima diventi socio dalla pagina Associazione. Nell'email di benvenuto ricevi le credenziali dell'area soci: da lì ti iscrivi alle uscite con un clic e indichi se porti l'auto.",
      },
      {
        d: 'Sarò in grado di partecipare?',
        r: 'Le escursioni hanno tre livelli: facile, media e difficile. Quelle facili vanno bene per chi inizia. Per ogni percorso descriviamo le difficoltà tecniche e fisiche, ma ognuno deve valutare la propria preparazione. Nel dubbio, scrivici.',
      },
      {
        d: 'Come funzionano i punti di ritrovo e le auto?',
        r: "Quando le iscrizioni chiudono organizziamo ritrovi e passaggi in auto in base ai posti messi a disposizione dai partecipanti, nelle principali città di partenza. Vi contattiamo in privato o nella chat Telegram. Per chi non ha l'auto o fa fatica a raggiungere i ritrovi principali concordiamo punti secondari.",
      },
      {
        d: 'Posso portare un amico che non è socio?',
        r: 'Le escursioni sono riservate ai soci, perché serve l\'assicurazione. Alcuni eventi, come la cena di fine anno, sono aperti a tutti: nella pagina Uscite sono segnati come "aperta a tutti".',
      },
      {
        d: 'Posso installare il sito come app?',
        r: "Sì, e funziona anche senza rete per calendario e pagine delle uscite già aperte. Su Android o computer usa il pulsante **Installa l'app** nel menu, oppure il menu del browser. Su iPhone apri il sito con Safari, tocca il pulsante Condividi e scegli **Aggiungi alla schermata Home**. Nell'area soci, senza rete, vedi l'ultima copia dei tuoi dati e delle tue uscite; iscrizioni e modifiche richiedono la connessione, e quando esci la copia viene cancellata dal telefono.",
      },
    ],
  },
  { tipo: 'testo', testo: 'Non trovi la risposta? [Contattaci](/contatti).', dim: 'piccolo' },
];

const contatti: unknown[] = [
  {
    tipo: 'intestazione',
    titolo: 'Contatti e social',
    testo: 'Scrivici o seguici sui canali: lì arrivano il programma del mese e le foto delle uscite.',
    foto: '/img/associazione.jpg',
    fuoco: '62% 45%',
  },
  {
    tipo: 'contatti',
    email: 'trequintitrekking@gmail.com',
    telefono: '+39 333 671 7844',
    pec: 'trequintitrekking@pec.it',
    nota: 'Tre Quinti Trekking APS, 55100 Lucca\nC.F. 92073950468',
    canali: [
      {
        icona: 'megafono',
        titolo: 'Canale news Telegram',
        testo: 'Solo annunci degli organizzatori: ogni nuova escursione arriva qui.',
        url: 'https://t.me/trequintitrek',
      },
      {
        icona: 'chat',
        titolo: 'Gruppo chat e foto',
        testo: 'Foto delle uscite, anticipazioni e accordi per i passaggi in auto.',
        url: TELEGRAM_CHAT,
      },
      { icona: 'foto', titolo: 'Instagram', testo: '@trequintitrek', url: 'https://www.instagram.com/trequintitrek/' },
      {
        icona: 'persone',
        titolo: 'Facebook',
        testo: 'Tre Quinti Trek',
        url: 'https://www.facebook.com/trequintitrek/',
      },
    ],
  },
];

const GREZZE: Record<PaginaBase, unknown[]> = { home, associazione, convenzioni, faq, contatti };

/** Blocchi di partenza di una pagina di base, passati dalle stesse regole dei blocchi salvati. */
export const blocchiPredefiniti = (slug: PaginaBase): Blocco[] => pulisciPagina(slug, GREZZE[slug]);
