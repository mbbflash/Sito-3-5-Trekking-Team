/**
 * Testi proposti per i post social di Tre Quinti Trekking (change post-social). Si scelgono nel generatore, si
 * modificano e si generano. Per aggiungerne: un oggetto in più qui sotto, con una PR.
 */
export type TipoPost = 'annuncio' | 'carosello' | 'curiosita' | 'consiglio';

export interface TestoScheda {
  titolo: string;
  testo: string;
  dettaglio?: string;
}

export interface ModelloPost {
  id: string;
  tipo: TipoPost;
  nome: string;
  schede: TestoScheda[];
  didascalia: string;
}

export const NOMI_TIPO: Record<TipoPost, string> = {
  annuncio: 'Annuncio',
  carosello: 'Carosello',
  curiosita: 'Curiosità',
  consiglio: 'Consiglio',
};

export const ETICHETTA_TIPO: Record<TipoPost, string> = {
  annuncio: 'Avviso',
  carosello: '',
  curiosita: 'Lo sapevi?',
  consiglio: 'Consiglio dello zaino',
};

/** Scheda finale dei caroselli. */
export const SCHEDA_FINALE: TestoScheda = {
  titolo: 'Cammina con noi',
  testo: 'Calendario delle uscite, iscrizioni e tessera sul nostro sito. Ci vediamo sul sentiero!',
  dettaglio: 'trequintitrekking.it',
};

const HASHTAG = '#trequintitrekking #trekking #garfagnana #alpiapuane #toscana';

/** Firma della guida (change firma-guida-curiosita): a scelta su curiosità, caroselli e consigli, mai sugli annunci. */
export const FIRMA_GUIDA = 'A cura di @simonettimattiaguida';
export const RUOLO_GUIDA = 'Guida Ambientale Escursionistica';
export const RIGA_GUIDA = 'A cura di @simonettimattiaguida, in collaborazione con Tre Quinti Trekking.';
/** Tipi di post che possono portare la firma della guida; gli annunci parlano solo per l'associazione. */
export const FIRMABILI: ReadonlySet<TipoPost> = new Set<TipoPost>(['curiosita', 'carosello', 'consiglio']);
/** La firma parte già spuntata solo sulle curiosità. */
export const firmaPredefinita = (t: TipoPost) => t === 'curiosita';

/** Aggiunge o toglie dalla didascalia la riga della guida, prima degli hashtag. */
export function didascaliaConFirma(testo: string, firma: boolean): string {
  const senza = testo
    .split('\n\n')
    .filter((b) => b.trim() !== RIGA_GUIDA)
    .join('\n\n');
  if (!firma) return senza;
  const blocchi = senza.split('\n\n');
  const ultimo = blocchi[blocchi.length - 1] ?? '';
  if (blocchi.length > 1 && ultimo.trim().startsWith('#')) blocchi.splice(blocchi.length - 1, 0, RIGA_GUIDA);
  else blocchi.push(RIGA_GUIDA);
  return blocchi.filter((b, i) => b.trim() || i < blocchi.length - 1).join('\n\n');
}

export const MODELLI: ModelloPost[] = [
  // ---------- curiosità ----------
  {
    id: 'cur-marmo',
    tipo: 'curiosita',
    nome: 'Il marmo delle Apuane',
    schede: [
      {
        titolo: 'Montagne di marmo',
        testo:
          'Le Alpi Apuane sono famose in tutto il mondo per il marmo, cavato fin dai tempi dei Romani. Quelle macchie bianche che vedi dalla costa non sono neve: sono cave!',
      },
    ],
    didascalia: `Lo sapevi? Quel bianco sulle cime delle Apuane spesso non è neve, ma marmo: lo si cava da oltre duemila anni. 🏔️\n\n${HASHTAG}`,
  },
  {
    id: 'cur-pania',
    tipo: 'curiosita',
    nome: 'La regina delle Apuane',
    schede: [
      {
        titolo: 'La regina delle Apuane',
        testo:
          'La Pania della Croce, quasi 1860 metri, è chiamata "la regina delle Apuane": dalla vetta, nelle giornate limpide, lo sguardo va dal mare alla Garfagnana.',
      },
    ],
    didascalia: `Lo sapevi? La Pania della Croce è soprannominata "la regina delle Apuane". Ci sei mai salito? 👑\n\n${HASHTAG}`,
  },
  {
    id: 'cur-forato',
    tipo: 'curiosita',
    nome: 'Il Monte Forato',
    schede: [
      {
        titolo: 'Il monte con il buco',
        testo:
          'Il Monte Forato ha un grande arco naturale di roccia tra le sue due cime. In alcuni giorni dell’anno il sole passa dentro l’arco: sembra tramontare due volte.',
      },
    ],
    didascalia: `Lo sapevi? Il Monte Forato ha un arco naturale così grande che, in certi giorni, il sole sembra tramontare due volte. ☀️\n\n${HASHTAG}`,
  },
  {
    id: 'cur-vagli',
    tipo: 'curiosita',
    nome: 'Il paese sotto il lago',
    schede: [
      {
        titolo: 'Il paese sotto il lago',
        testo:
          'Sotto il lago di Vagli c’è Fabbrica di Careggine, un paese sommerso quando fu costruita la diga. Riemerge solo quando il lago viene svuotato: l’ultima volta nel 1994.',
      },
    ],
    didascalia: `Lo sapevi? Sotto il lago di Vagli dorme un intero paese, Fabbrica di Careggine. 🌊\n\n${HASHTAG}`,
  },
  {
    id: 'cur-neccio',
    tipo: 'curiosita',
    nome: 'La farina di neccio',
    schede: [
      {
        titolo: 'Il pane dei boschi',
        testo:
          'In Garfagnana le castagne sono state per secoli il "pane" delle famiglie. Dalla loro farina, oggi DOP, nascono necci, castagnaccio e polenta dolce.',
      },
    ],
    didascalia: `Lo sapevi? La farina di neccio della Garfagnana è DOP. Dopo l’escursione… un neccio con la ricotta? 🌰\n\n${HASHTAG}`,
  },
  // ---------- consigli ----------
  {
    id: 'con-strati',
    tipo: 'consiglio',
    nome: 'Vestirsi a strati',
    schede: [
      {
        titolo: 'Vestiti a cipolla',
        testo:
          'Tre strati: maglia tecnica che asciuga in fretta, pile per il caldo, giacca antivento e antipioggia. In salita togli, in vetta e nelle soste rimetti.',
      },
    ],
    didascalia: `Consiglio dello zaino: a strati, sempre. Il cotone tienilo per la cena dopo l’uscita 😉\n\n${HASHTAG}`,
  },
  {
    id: 'con-acqua',
    tipo: 'consiglio',
    nome: 'Quanta acqua portare',
    schede: [
      {
        titolo: 'Acqua: non risparmiare',
        testo:
          'Per una giornata in montagna porta almeno un litro e mezzo, di più d’estate. Non contare sulle fonti: in quota possono essere secche.',
      },
    ],
    didascalia: `Consiglio dello zaino: l’acqua pesa, ma pesa di più restarne senza. 💧\n\n${HASHTAG}`,
  },
  {
    id: 'con-scarponi',
    tipo: 'consiglio',
    nome: 'Scarponi nuovi',
    schede: [
      {
        titolo: 'Scarponi nuovi? Prima rodali',
        testo:
          'Non inaugurarli su un’escursione lunga: usali qualche volta in città o su giri brevi. Calze tecniche e lacci ben stretti in discesa.',
      },
    ],
    didascalia: `Consiglio dello zaino: le vesciche si evitano a casa, non sul sentiero. 🥾\n\n${HASHTAG}`,
  },
  {
    id: 'con-meteo',
    tipo: 'consiglio',
    nome: 'Meteo e temporali',
    schede: [
      {
        titolo: 'Guarda il cielo (e il meteo)',
        testo:
          'Controlla le previsioni la sera prima e la mattina. D’estate i temporali arrivano spesso nel pomeriggio: si parte presto e si rientra presto.',
      },
    ],
    didascalia: `Consiglio dello zaino: in montagna il meteo decide l’itinerario, non il contrario. ⛈️\n\n${HASHTAG}`,
  },
  {
    id: 'con-emergenza',
    tipo: 'consiglio',
    nome: 'Kit di emergenza',
    schede: [
      {
        titolo: 'Il kit che speri di non usare',
        testo:
          'Frontale, fischietto, telo termico e un piccolo kit di primo soccorso. In caso di emergenza chiama il 112: l’app "Where ARE U" invia anche la tua posizione.',
      },
    ],
    didascalia: `Consiglio dello zaino: pochi grammi che possono fare la differenza. 🆘\n\n${HASHTAG}`,
  },
  // ---------- annunci ----------
  {
    id: 'ann-tessera',
    tipo: 'annuncio',
    nome: 'Tesseramento aperto',
    schede: [
      {
        titolo: 'Tesseramento aperto',
        dettaglio: 'Tessera del nuovo anno',
        testo:
          'Con la tessera partecipi a tutte le uscite con l’assicurazione inclusa. Iscriviti dal sito in due minuti.',
      },
    ],
    didascalia: `Il tesseramento è aperto! 🎫 Con la tessera cammini con noi tutto l’anno, assicurazione compresa. Link in bio.\n\n${HASHTAG}`,
  },
  {
    id: 'ann-cena',
    tipo: 'annuncio',
    nome: 'Cena sociale',
    schede: [
      {
        titolo: 'Cena sociale',
        dettaglio: 'Sabato … , ore 20:00',
        testo: 'Una serata tutti insieme per raccontarci le uscite dell’anno. Iscrizioni dal sito, posti limitati.',
      },
    ],
    didascalia: `A tavola! 🍝 Ci vediamo alla cena sociale: iscrizioni dal sito, posti limitati.\n\n${HASHTAG}`,
  },
  {
    id: 'ann-nuova-uscita',
    tipo: 'annuncio',
    nome: 'Nuova uscita in calendario',
    schede: [
      {
        titolo: 'Nuova uscita in calendario',
        dettaglio: 'Domenica … ',
        testo: 'Abbiamo aggiunto una nuova escursione: dettagli, difficoltà e iscrizioni sul sito.',
      },
    ],
    didascalia: `Nuova uscita in calendario! 🗓️ Trovi tutto sul sito, link in bio.\n\n${HASHTAG}`,
  },
  {
    id: 'ann-sito',
    tipo: 'annuncio',
    nome: 'Novità sul sito',
    schede: [
      {
        titolo: 'Il nostro sito si rinnova',
        testo:
          'Calendario, iscrizioni alle uscite e area soci: ora è tutto in un posto solo, anche dal telefono. Provalo!',
      },
    ],
    didascalia: `Novità! 📱 Il sito di Tre Quinti si rinnova: calendario, iscrizioni e area soci in un posto solo.\n\n${HASHTAG}`,
  },
  // ---------- caroselli ----------
  {
    id: 'car-zaino',
    tipo: 'carosello',
    nome: '5 cose da mettere nello zaino',
    schede: [
      { titolo: '5 cose da mettere nello zaino', testo: 'Per un’escursione di un giorno, senza esagerare.' },
      { titolo: '1. Acqua e cibo', testo: 'Almeno un litro e mezzo d’acqua, frutta secca e qualcosa di salato.' },
      { titolo: '2. Giacca impermeabile', testo: 'Anche se c’è il sole: in quota il tempo cambia in fretta.' },
      { titolo: '3. Strato caldo', testo: 'Un pile leggero per le soste e la vetta.' },
      { titolo: '4. Kit di emergenza', testo: 'Frontale, telo termico, cerotti e fischietto.' },
      { titolo: '5. Telefono carico', testo: 'Meglio con una batteria esterna. Emergenze: 112.' },
    ],
    didascalia: `Lo zaino giusto fa metà dell’escursione 🎒 Salva il post per la prossima uscita!\n\n${HASHTAG}`,
  },
  {
    id: 'car-difficolta',
    tipo: 'carosello',
    nome: 'Come leggere la difficoltà',
    schede: [
      { titolo: 'Che uscita fa per me?', testo: 'Come leggere la difficoltà delle nostre escursioni.' },
      { titolo: 'Facile', testo: 'Sentieri comodi e poco dislivello: perfetta per iniziare.' },
      { titolo: 'Medio-facile', testo: 'Qualche salita in più, alla portata di chi cammina ogni tanto.' },
      { titolo: 'Medio', testo: 'Giornata piena e buon dislivello: serve un po’ di allenamento.' },
      { titolo: 'Impegnativo', testo: 'Lunghe salite e tratti esposti: per escursionisti esperti.' },
    ],
    didascalia: `Non sai quale uscita scegliere? Ecco come leggere la difficoltà 👣 Nel dubbio, scrivici!\n\n${HASHTAG}`,
  },
  {
    id: 'car-socio',
    tipo: 'carosello',
    nome: 'Perché diventare socio',
    schede: [
      { titolo: 'Perché diventare socio', testo: 'Tre buoni motivi per camminare con noi.' },
      { titolo: 'Sei assicurato', testo: 'La tessera comprende l’assicurazione per le attività dell’associazione.' },
      { titolo: 'Non cammini mai da solo', testo: 'Uscite di gruppo, auto condivise e nuovi amici.' },
      { titolo: 'Scopri posti nuovi', testo: 'Ogni mese un calendario di escursioni tra Apuane e Garfagnana.' },
    ],
    didascalia: `Perché diventare socio di Tre Quinti? Scorri e scoprilo ➡️ Tesseramento dal sito, link in bio.\n\n${HASHTAG}`,
  },
];

export interface SchedaPost {
  /** etichetta gialla in alto (es. "LO SAPEVI?"); vuota = niente */
  etichetta: string;
  titolo: string;
  testo: string;
  /** riga in evidenza sotto il titolo (data, luogo…) */
  dettaglio: string;
  /** "1/5" sulle schede del carosello */
  numero?: string;
  /** "Scorri" sulla copertina del carosello */
  scorri?: boolean;
  /** firma della guida in basso (es. "A cura di …"); mai sugli annunci né sulla scheda finale del carosello */
  firma?: string;
  /** seconda riga della firma (es. "Guida Ambientale Escursionistica") */
  ruolo?: string;
  /** logo della guida accanto alla firma */
  guida?: boolean;
  /** spazio per lo sticker link nella storia */
  link?: boolean;
}

/** Schede da disegnare: il carosello ha numero, "Scorri" sulla copertina e la scheda finale. */
export function schedeDaDisegnare(
  tipo: TipoPost,
  testi: TestoScheda[],
  firma: string,
  formato: 'post' | 'storia',
  ruolo = '',
  conFirma = firmaPredefinita(tipo),
): SchedaPost[] {
  // firma della guida solo se scelta e solo dove ha senso: gli annunci parlano per l'associazione
  const firmato = conFirma && FIRMABILI.has(tipo) && !!firma.trim();
  const tutte = tipo === 'carosello' ? [...testi, SCHEDA_FINALE] : testi.slice(0, 1);
  return tutte.map((t, i) => ({
    etichetta: tipo === 'carosello' ? '' : ETICHETTA_TIPO[tipo],
    titolo: t.titolo,
    testo: t.testo,
    dettaglio: t.dettaglio ?? '',
    numero: tipo === 'carosello' ? `${i + 1}/${tutte.length}` : undefined,
    scorri: tipo === 'carosello' && i === 0,
    ...firmaScheda(firmato && !(tipo === 'carosello' && i === tutte.length - 1), firma, ruolo),
    link: formato === 'storia' && (tipo === 'annuncio' || i === tutte.length - 1),
  }));
}

/** La scheda finale "Cammina con noi" del carosello è dell'associazione: lì la firma non va. */
function firmaScheda(si: boolean, firma: string, ruolo: string) {
  return si
    ? { firma: firma.trim(), ruolo: ruolo.trim() || undefined, guida: true }
    : { firma: undefined, ruolo: undefined, guida: false };
}
