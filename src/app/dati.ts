// Contenuti fissi del sito (spec sito-pubblico, "Contenuti informativi fissi"), copiati da src/pagina.html.
// Si cambiano qui e si ripubblica. Le risposte delle FAQ possono contenere <b>: sono testi nostri, non dei soci.

export const DIRETTIVO: [string, string][] = [
  ['Mattia Simonetti', 'Presidente'],
  ['Lorenzo Del Prete', 'Vicepresidente'],
  ['Matteo Busatti Bei', 'Segretario'],
  ['Fabrizio Valentini', 'Tesoriere'],
  ['Veronica Iacopi', 'Consigliera · Promozione ed eventi'],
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
    "Sì, e funziona anche senza rete per calendario e pagine delle uscite già aperte. Su Android o computer usa il pulsante <b>Installa l'app</b> nel menu, oppure il menu del browser. Su iPhone apri il sito con Safari, tocca il pulsante Condividi e scegli <b>Aggiungi alla schermata Home</b>. L'area soci richiede sempre la connessione.",
  ],
];

export const TELEGRAM_CHAT = 'https://t.me/+UYGcBGLzDH_jbrRc';
