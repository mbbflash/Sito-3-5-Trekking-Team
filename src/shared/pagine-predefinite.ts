import { pulisciPagina, type Blocco } from './blocchi';
import { NOMI_VERSIONI, SLUG_VERSIONI, STAGIONI, TITOLO_GUIDA, type Stagione } from './guida';

// Contenuto di partenza delle pagine del sito (change pagine-modificabili): sono i testi che prima erano scritti
// nel codice (dati.ts, Home.tsx, Statiche.tsx). Finché il direttivo non pubblica una pagina dall'editor, il sito
// mostra questi blocchi; "Torna al contenuto originale" li rimette nella bozza.

export const TELEGRAM_CHAT = 'https://t.me/+UYGcBGLzDH_jbrRc';

/**
 * Pagine di base: non si eliminano. Le prime cinque hanno un posto fisso nel menu; le versioni della guida "La tua
 * prima uscita" (change guida-prima-uscita) non stanno nel menu e solo la generale ha un indirizzo pubblico.
 */
export const PAGINE_BASE = [
  'home',
  'associazione',
  'convenzioni',
  'faq',
  'contatti',
  SLUG_VERSIONI.generale,
  SLUG_VERSIONI.primavera,
  SLUG_VERSIONI.estate,
  SLUG_VERSIONI.autunno,
  SLUG_VERSIONI.inverno,
  // change sostienici-donazioni: pubblica solo con l'interruttore "donazioni" acceso
  'sostienici',
] as const;
export type PaginaBase = (typeof PAGINE_BASE)[number];
export const TITOLI_BASE: Record<PaginaBase, string> = {
  home: 'Home',
  associazione: 'Associazione',
  convenzioni: 'Convenzioni',
  faq: 'Domande frequenti',
  contatti: 'Contatti',
  [SLUG_VERSIONI.generale]: TITOLO_GUIDA,
  [SLUG_VERSIONI.primavera]: `${TITOLO_GUIDA} (${NOMI_VERSIONI.primavera.toLowerCase()})`,
  [SLUG_VERSIONI.estate]: `${TITOLO_GUIDA} (${NOMI_VERSIONI.estate.toLowerCase()})`,
  [SLUG_VERSIONI.autunno]: `${TITOLO_GUIDA} (${NOMI_VERSIONI.autunno.toLowerCase()})`,
  [SLUG_VERSIONI.inverno]: `${TITOLO_GUIDA} (${NOMI_VERSIONI.inverno.toLowerCase()})`,
  sostienici: 'Sostienici',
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
  'conferma-posto',
  'disdici',
  'mcp',
  'oauth',
  'tracce',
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
        r: "Prima diventi socio dalla pagina Associazione. Quando il direttivo approva la richiesta ricevi un'email per entrare nell'area soci: da lì ti iscrivi alle uscite con un clic e indichi se porti l'auto.",
      },
      {
        d: 'Sarò in grado di partecipare?',
        r: 'Le escursioni vanno da Facile a Difficile, con Medio-Facile, Medio e Medio-Difficile in mezzo. Quelle facili vanno bene per chi inizia. Per ogni percorso descriviamo le difficoltà tecniche e fisiche, ma ognuno deve valutare la propria preparazione. Nel dubbio, scrivici.',
      },
      {
        d: 'Come funzionano i punti di ritrovo e le auto?',
        r: "Quando le iscrizioni chiudono organizziamo ritrovi e passaggi in auto in base ai posti messi a disposizione dai partecipanti, nelle principali città di partenza. Vi contattiamo in privato o nella chat Telegram. Per chi non ha l'auto o fa fatica a raggiungere i ritrovi principali concordiamo punti secondari.",
      },
      {
        d: 'Posso portare un amico che non è socio?',
        r: 'Le escursioni sono riservate ai soci, perché serve l\'assicurazione. Alcuni eventi, come la cena di fine anno, sono aperti a tutti: nella pagina Eventi li riconosci dalla scritta "aperta a tutti".',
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

// Guida "La tua prima uscita" (change guida-prima-uscita): la generale, e le stagioni con un riquadro di consigli in più
// dopo lo zaino. Testi presi dalle FAQ dove possibile.
const guida = (stagione?: Stagione): unknown[] => [
  {
    tipo: 'intestazione',
    titolo: TITOLO_GUIDA,
    testo:
      'Non hai mai camminato con noi? Ecco cosa aspettarti, cosa mettere nello zaino e come funziona una giornata in gruppo.',
    foto: '/img/fascia-crinale.jpg',
    fuoco: '40% 45%',
    pulsanti: [{ testo: 'Vedi i prossimi eventi', url: '/eventi' }],
  },
  { tipo: 'titolo', testo: 'Prima di partire', icona: 'calendario' },
  {
    tipo: 'punti',
    punti: [
      {
        icona: 'persone',
        titolo: 'Diventa socio',
        testo:
          "Le escursioni sono riservate ai soci perché serve l'assicurazione. La tessera costa 15 € l'anno e la richiedi dalla pagina [Associazione](/associazione#adesione).",
      },
      {
        icona: 'sentiero',
        titolo: 'Scegli un percorso facile',
        testo:
          "Il livello di ogni uscita va da Facile a Difficile. La prima volta scegline una facile e leggi bene la pagina dell'evento, dove trovi lunghezza, dislivello e durata.",
      },
      {
        icona: 'idea',
        titolo: "Iscriviti dall'area soci",
        testo:
          "Ti iscrivi con un clic dall'[area soci](/area) e indichi se porti l'auto. Se poi non puoi venire disdici, così il posto passa a chi è in lista d'attesa.",
      },
    ],
  },
  { tipo: 'titolo', testo: 'Cosa mettere nello zaino', icona: 'zaino' },
  {
    tipo: 'testo',
    testo: [
      '- Scarpe da trekking con la suola scolpita, già provate prima',
      '- Uno zaino da 20-30 litri',
      "- Almeno un litro e mezzo d'acqua",
      '- Pranzo al sacco e qualcosa di energetico, come frutta secca o cioccolato',
      "- Giacca antivento e impermeabile, anche se c'è il sole",
      '- Una maglia e un paio di calze di ricambio',
      '- Documento, tessera sanitaria e telefono carico',
      '- Le tue medicine e qualche cerotto per le vesciche',
    ].join('\n'),
  },
  {
    tipo: 'riquadro',
    icona: 'scarpone',
    stile: 'consiglio',
    testo:
      'Vestiti a strati. Si parte con il fresco, in salita si scalda e in cima spesso tira vento: meglio poter togliere qualcosa che restare senza.',
  },
  ...(stagione ? [CONSIGLI_STAGIONE[stagione]] : []),
  { tipo: 'titolo', testo: "Il giorno dell'uscita", icona: 'orologio' },
  {
    tipo: 'punti',
    punti: [
      {
        icona: 'auto',
        titolo: 'Ritrovo e auto',
        testo:
          'Quando le iscrizioni chiudono organizziamo ritrovi e passaggi in auto in base ai posti messi a disposizione. Ti contattiamo in privato o nella chat Telegram.',
      },
      {
        icona: 'orologio',
        titolo: 'Puntuali al ritrovo',
        testo: "Arriva qualche minuto prima dell'orario: si parte tutti insieme.",
      },
      {
        icona: 'montagna',
        titolo: 'Sul sentiero',
        testo:
          'Si cammina in gruppo e ci si aspetta nelle salite. Se sei stanco o hai un problema dillo subito a chi accompagna il gruppo.',
      },
    ],
  },
  {
    tipo: 'riquadro',
    icona: 'attenzione',
    stile: 'attenzione',
    testo:
      'Siamo accompagnatori, non guide. Ognuno valuta la propria preparazione; nel dubbio [scrivici](/contatti) prima di iscriverti.',
  },
  { tipo: 'titolo', testo: "Dopo l'uscita", icona: 'cuore' },
  {
    tipo: 'testo',
    testo:
      "Nell'area soci ritrovi le uscite a cui hai partecipato e puoi proporre un percorso. Per altre domande leggi le [domande frequenti](/faq).",
  },
  {
    tipo: 'invito',
    titolo: 'Pronto a partire?',
    testo: 'Guarda il calendario e scegli la tua prima escursione.',
    pulsante: 'Vedi gli eventi',
    url: '/eventi',
  },
];

const CONSIGLI_STAGIONE: Record<Stagione, unknown> = {
  primavera: {
    tipo: 'riquadro',
    icona: 'pioggia',
    stile: 'info',
    testo:
      "**In primavera** il tempo cambia in fretta: tieni sempre nello zaino la giacca impermeabile e un pile leggero. Dopo la pioggia i sentieri sono fangosi. Nell'erba alta ci sono le zecche, quindi pantaloni lunghi e un controllo a fine giornata.",
  },
  estate: {
    tipo: 'riquadro',
    icona: 'sole',
    stile: 'info',
    testo:
      "**In estate** si parte presto per evitare le ore più calde. Porta almeno due litri d'acqua, cappello, occhiali da sole e crema solare. Nel pomeriggio in montagna possono arrivare i temporali.",
  },
  autunno: {
    tipo: 'riquadro',
    icona: 'montagna',
    stile: 'info',
    testo:
      "**In autunno** le giornate si accorciano: metti nello zaino una pila frontale anche per un'uscita breve. Foglie bagnate e sassi umidi scivolano, quindi scarpe con una buona suola e, se li hai, i bastoncini.",
  },
  inverno: {
    tipo: 'riquadro',
    icona: 'neve',
    stile: 'info',
    testo:
      "**In inverno** vestiti a strati con una maglia tecnica a contatto con la pelle (niente cotone), un pile e la giacca. Porta guanti, berretto e un thermos con qualcosa di caldo. Se la pagina dell'evento chiede ramponcini o ciaspole sono obbligatori; se non li hai scrivici prima.",
  },
};

// Pagina Sostienici (change sostienici-donazioni). Il testo fiscale dice solo quanto verificato sull'art. 83 del
// D.Lgs. 117/2017: chi lo cambia dall'editor resti su queste condizioni.
const sostienici: unknown[] = [
  {
    tipo: 'intestazione',
    titolo: 'Sostienici',
    testo:
      'Siamo una piccola associazione senza scopo di lucro: anche pochi euro fanno la differenza per le nostre escursioni e attività.',
    foto: '/img/fascia-crinale.jpg',
    fuoco: '50% 50%',
  },
  { tipo: 'titolo', testo: 'Come donare' },
  {
    tipo: 'testo',
    testo:
      "Se vuoi scaricare la donazione dalle tasse, fai un bonifico sul conto dell'associazione, di qualsiasi importo. Nella causale metti codice fiscale (CF), nome e cognome di chi fa il bonifico, cioè dell'intestatario o di un cointestatario del conto: la ricevuta va a quella persona.",
  },
  {
    tipo: 'donazione',
    causale: 'Donazione liberale - CF - Nome Cognome',
    nota: 'Dona anche chi non è socio. La quota associativa è un’altra cosa e si paga a parte.',
  },
  {
    tipo: 'testo',
    testo: [
      'Se la detrazione non ti interessa puoi donare anche in contanti, di persona a uno di noi del direttivo.',
      'Le donazioni con PayPal e con la carta arriveranno in futuro.',
    ].join('\n\n'),
  },
  { tipo: 'titolo', testo: 'Le donazioni con bonifico si scaricano dalle tasse' },
  {
    tipo: 'testo',
    testo: [
      'Tre Quinti Trekking è un’associazione di promozione sociale iscritta al RUNTS (repertorio n. 131120). Per questo chi ci dona con un bonifico può scegliere, nella dichiarazione dei redditi, tra due agevolazioni previste dall’art. 83 del Codice del Terzo settore (D.Lgs. 117/2017).',
      '**Detrazione del 30%** dall’IRPEF, su donazioni fino a 30.000 € l’anno.',
      '**Deduzione dal reddito** fino al 10% del reddito complessivo dichiarato. Vale anche per aziende ed enti.',
      'Le due agevolazioni non si sommano sulla stessa donazione e valgono nei limiti di legge.',
    ].join('\n\n'),
  },
  {
    tipo: 'riquadro',
    icona: 'attenzione',
    stile: 'attenzione',
    testo:
      'Le agevolazioni valgono solo per le donazioni fatte con bonifico. Le donazioni in contanti e la quota associativa non si possono detrarre né dedurre.',
  },
  { tipo: 'titolo', testo: 'Il tuo 5 per mille' },
  {
    tipo: 'testo',
    testo:
      'Non costa nulla: nella dichiarazione dei redditi firma nel riquadro per il sostegno degli enti del Terzo settore e scrivi il nostro codice fiscale **92073950468**.',
  },
  { tipo: 'titolo', testo: 'La ricevuta' },
  {
    tipo: 'testo',
    testo:
      'Conserva la contabile del bonifico. Se ti serve la ricevuta dell’associazione per la dichiarazione dei redditi, scrivici a [trequintitrekking@gmail.com](mailto:trequintitrekking@gmail.com) con nome, codice fiscale, importo e data del bonifico.',
  },
];

const GREZZE: Record<PaginaBase, unknown[]> = {
  home,
  associazione,
  convenzioni,
  faq,
  contatti,
  sostienici,
  [SLUG_VERSIONI.generale]: guida(),
  ...(Object.fromEntries(STAGIONI.map((s) => [SLUG_VERSIONI[s], guida(s)])) as Record<
    (typeof SLUG_VERSIONI)[Stagione],
    unknown[]
  >),
};

/** Blocchi di partenza di una pagina di base, passati dalle stesse regole dei blocchi salvati. */
export const blocchiPredefiniti = (slug: PaginaBase): Blocco[] => pulisciPagina(slug, GREZZE[slug]);
