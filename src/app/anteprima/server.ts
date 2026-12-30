import { leggiPercorso, riallineaPagina, type DatiBox } from '../../shared/percorso';
import { pulisciBlocchi, pulisciPagina, type Blocco } from '../../shared/blocchi';
import { controllaPagina } from '../../shared/controlli-pagina';
import { applicaTocco, nomeBreve, statoVuoto, type StatoDiretta } from '../../shared/diretta';
import { PREFISSO_FUNZIONE, eFunzione, valoriFunzioni } from '../../shared/funzioni';
import { controllaModulo, numeroRicevuta, type DatiRicevuta, type RicevutaElenco } from '../../shared/ricevute-doc';
import {
  calendario as calendarioStagioni,
  controllaCalendario,
  ricorrenzaDelGiorno,
  type CalendarioSalvato,
} from '../../shared/stagioni';
import {
  GUIDA,
  GUIDA_PARTENZA,
  TITOLO_GUIDA,
  eGuida,
  eStagioneGuida,
  leggiGuida,
  slugGuida,
  versioneDellaGuida,
} from '../../shared/guida';
import {
  INDIRIZZI_RISERVATI,
  PAGINE_BASE,
  TITOLI_BASE,
  blocchiPredefiniti,
  eBase,
  indirizzoValido,
} from '../../shared/pagine-predefinite';
import type {
  Consumi,
  ConsumiGithub,
  DifferenzaWrapped,
  SessioneAperta,
  StatoComunicazioni,
  StatoCopie,
  VoceConsumo,
} from '../../shared/tipi';
import type { Presenza } from '../../shared/statistiche';
import { avvisiUscita } from '../../shared/uscite';
import { controllaCalendarioDirettivo } from '../../shared/calendario-direttivo';
import { controllaLimiteEmail, LIMITE_EMAIL_PREDEFINITO } from '../../shared/limite-email';
import { controllaAvvisiTecnici, GUIDA_CHIAVI, type AvvisiTecnici } from '../../shared/avvisi-tecnici';
import { ZAINO_PREDEFINITO, listeDa, type ListeZaino } from '../../shared/zaino';
import { messaggioApertura, nonAncoraAperte, romaInUtc } from '../../shared/apertura';
import { inRegola } from '../../shared/tessera';
import { passwordMinima } from '../../shared/accesso';
import { esitoUnione } from '../../shared/unione';
import { avatarNormale } from '../../shared/quiz/avatar';
import type { Avviso, Documento, EventoPubblico, Proposta, Richiesta, RichiestaDati, Socio } from '../tipi';
import { TIPI_RICHIESTA, type TipoRichiesta } from '../../shared/richieste-dati';
import { oggiRoma } from '../../shared/testo';
import { nomePaypal, type MioRinnovo, type RinnovoDirettivo } from '../../shared/ricevute';

/** Sessioni di esempio per "Dispositivi collegati" (change sessioni-protette). */
/** Modifiche di un assistente ancora annullabili (change connettore-mcp-direttivo). */
const ANNULLABILI = [
  {
    id: 1,
    persona: 'Anna Direttivo',
    strumento: 'aggiorna_iscritto',
    titolo: 'Presenza, nota e auto di un iscritto',
    scade: Date.now() + 7 * 60 * 1000,
  },
];

/** Assistenti AI collegati di esempio (change connettore-mcp-direttivo). */
const ASSISTENTI: {
  client_id: string;
  client: string;
  permesso: 'lettura' | 'modifiche';
  creato: number;
  ultimo_uso: number | null;
}[] = [
  {
    client_id: 'esempio-claude',
    client: 'Claude',
    permesso: 'lettura',
    creato: Date.now() - 3 * 86_400_000,
    ultimo_uso: Date.now() - 12 * 60_000,
  },
];

/** Data e ora "AAAA-MM-GG HH:MM:SS" in UTC, a `minuti` da adesso, come nel registro del database. */
const oraSql = (minuti: number) => new Date(Date.now() + minuti * 60_000).toISOString().slice(0, 19).replace('T', ' ');

const SESSIONI: SessioneAperta[] = [
  {
    id: 3,
    dispositivo: 'Chrome su Mac',
    metodo: 'password',
    creata: Date.now() - 2 * 864e5,
    ultimo_uso: Date.now() - 60e3,
    questa: true,
  },
  {
    id: 2,
    dispositivo: 'Safari su iPhone',
    metodo: 'google',
    creata: Date.now() - 9 * 864e5,
    ultimo_uso: Date.now() - 5 * 3600e3,
    questa: false,
  },
  {
    id: 1,
    dispositivo: 'Firefox su Windows',
    metodo: 'password',
    creata: Date.now() - 20 * 864e5,
    ultimo_uso: Date.now() - 12 * 864e5,
    questa: false,
  },
];

// Anteprima del sito con dati di esempio (change migrazione-stack, task 3.2; spec anteprima).
// Si include solo con `npm run build:anteprima`: intercetta le chiamate a /api/* e risponde da dati in memoria,
// senza Worker, database o service worker. Ricaricando la pagina i dati tornano quelli iniziali.
// Stessi dati dell'anteprima storica (anteprima/index.html), con nomi inventati.

type Ev = Omit<EventoPubblico, 'ha_pagina' | 'iscritti' | 'in_attesa'> & {
  pagina?: Blocco[];
  pagina_bozza?: Blocco[] | null;
  pagina_pubblicata?: number;
};
type Iscrizione = {
  id: number;
  evento_id: number;
  utente_id: number | null;
  auto: number;
  posti_auto: number;
  note: string;
  nome_ospite?: string;
  email_ospite?: string;
  telefono_ospite?: string;
  /** change lista-attesa */
  in_attesa?: number;
  subentrato?: string | null;
  conferma_entro?: string | null;
  /** ospite da confermare dall'email (change ospite-conferma-posto) */
  da_verificare?: number;
  verifica_entro?: string | null;
  creato?: string;
  /** strumenti del direttivo (change strumenti-direttivo); 1 = assente nel registro presenze (change registro-presenze) */
  assente?: number;
  nota_direttivo?: string | null;
  disdetto?: string | null;
  partenza?: number;
  passaggio_id?: number | null;
};
export type Corpo = Record<string, unknown>;

export const EMAIL_DEMO = 'demo@trequinti.it';
export const PASSWORD_DEMO = 'sentieri';

const oggi = new Date();
const giorno = (n: number) => {
  const d = new Date(oggi);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('sv-SE');
};
const oggiS = () => new Date().toLocaleDateString('sv-SE');
/** Anno della prima escursione e della prima presenza passate, come /api/numeri (change numeri-dal-anno). */
function numeriDal(passati: Set<number>) {
  const anno = (date: string[]) => date.sort()[0]?.slice(0, 4) ?? null;
  const ev = S.eventi.filter((e) => passati.has(e.id));
  return {
    uscite_dal: anno(ev.filter((e) => e.tipo === 'escursione').map((e) => e.data)),
    presenze_dal: anno(
      ev.filter((e) => S.iscrizioni.some((i) => i.evento_id === e.id && !i.in_attesa)).map((e) => e.data),
    ),
  };
}
const ora = () => new Date().toISOString().replace('T', ' ').slice(0, 19);
const anno = oggi.getFullYear();
const s = (v: unknown) => (typeof v === 'string' ? v : v === undefined || v === null ? '' : String(v));
const n = (v: unknown) => (v === '' || v === undefined || v === null ? null : Number(v));

/** Account Google di un socio con un id finto, il posto nell'elenco (change accessi-chiusi-insieme). */
const googleDi = (u: Socio) =>
  u.google ? (u.google_email ?? '').split(', ').map((email, i) => ({ id: i + 1, email })) : [];
const togliGoogle = (u: Socio, ids: unknown) => {
  if (!Array.isArray(ids) || !ids.length) return;
  const restano = googleDi(u).filter((g) => !ids.includes(g.id));
  u.google = restano.length ? 1 : 0;
  u.google_email = restano.map((g) => g.email).join(', ') || null;
};

const socio = (u: Partial<Socio> & Pick<Socio, 'id' | 'email' | 'nome' | 'cognome'>): Socio => ({
  telefono: '',
  ruolo: 'socio',
  quota_anno: anno,
  tessera: 'partecipante',
  attivo: 1,
  cambio_password: 0,
  ha_password: 1,
  google: 0,
  google_email: null,
  socio: 1,
  volontario: 0,
  volontario_foglio: 0,
  email_altre: [],
  // strumenti del direttivo (change strumenti-direttivo): dati inventati
  numero_tessera: String(100 + u.id),
  scadenza: giorno(200),
  tessera_preparata: 1,
  tessera_consegnata: 1,
  nota: null,
  ...u,
});
const evento = (e: Partial<Ev> & Pick<Ev, 'id' | 'titolo' | 'tipo' | 'data'>): Ev => ({
  ora: null,
  ritrovo: null,
  difficolta: null,
  km: null,
  dislivello: null,
  descrizione: null,
  posti: null,
  aperto_non_soci: 0,
  prezzo: null,
  scadenza: null,
  lista_attesa: 'no',
  conferma_subentro: 0,
  ...e,
});

const PAGINA_ESEMPIO: Blocco[] = [
  { tipo: 'foto', nome: 'Foto di copertina', url: '', didascalia: '' },
  { tipo: 'dati', nome: 'Dati tecnici', durata: '4,30 h', quota_max: '1335', quota_min: '1040' },
  { tipo: 'titolo', nome: 'Titolo sezione', testo: 'Difficoltà lungo il sentiero', icona: 'attenzione', allinea: '' },
  {
    tipo: 'testo',
    nome: 'Difficoltà lungo il sentiero',
    testo:
      'Percorso di media lunghezza con dislivello modesto. Nessun tratto esposto, alcuni brevi tratti con buona pendenza.\n\nConsigliate scarpe o scarponcini da trekking con suola antiscivolo.',
    allinea: '',
    dim: '',
  },
  { tipo: 'titolo', nome: 'Titolo sezione', testo: 'Necessario', icona: 'zaino', allinea: '' },
  {
    tipo: 'testo',
    nome: 'Necessario',
    testo:
      "- Scarpe o scarponcini da trekking (**obbligatorio**)\n- Almeno 2 litri d'acqua\n- Pranzo al sacco e spuntini\n- Abbigliamento invernale a strati\n- K-way per vento o pioggia\n- Crema solare, cappello e occhiali da sole",
    allinea: '',
    dim: '',
  },
  { tipo: 'titolo', nome: 'Titolo sezione', testo: 'Descrizione del percorso', icona: 'sentiero', allinea: '' },
  {
    tipo: 'testo',
    nome: 'Descrizione del percorso',
    testo:
      'Partenza e arrivo: San Pellegrino in Alpe (LU).\n\nDal paese saliamo fino al Giro del Diavolo, poi seguiamo il crinale di confine tra Toscana ed Emilia. Scendiamo nelle faggete e ci fermiamo per la merenda al Rifugio Burigone, prima di rientrare a San Pellegrino.',
    allinea: '',
    dim: '',
  },
  {
    tipo: 'riquadro',
    nome: 'Avviso meteo',
    stile: 'attenzione',
    icona: 'pioggia',
    testo:
      "In caso di meteo incerto gli organizzatori possono annullare l'escursione o farla comunque con chi se la sente.",
  },
  { tipo: 'titolo', nome: 'Titolo sezione', testo: 'Auto e punti di ritrovo', icona: 'auto', allinea: '' },
  {
    tipo: 'testo',
    nome: 'Auto e punti di ritrovo',
    testo:
      "- Ritrovo principale: Penny Market di Borgo a Mozzano, ore 9:00\n- Partenza dell'escursione: San Pellegrino in Alpe, ore 10:00\n- Rientro previsto: ore 16:00",
    allinea: '',
    dim: '',
  },
  { tipo: 'grafica', nome: 'montagne' },
  { tipo: 'titolo', nome: 'Titolo sezione', testo: "Com'è andata", icona: 'foto', allinea: '' },
  { tipo: 'galleria', nome: "Foto dell'uscita", foto: [] },
];

/** Comunicazioni "inviate" dal sito per uscita nell'anteprima (change comunicazioni-dal-sito). */
const comunicazioniInviate = new Map<number, StatoComunicazioni['inviate']>();
/** Avvisi email "spediti" per uscita nell'anteprima (change avvisi-email-iscritti). */
const avvisiEmail = new Map<number, number>();
// uscite per cui la persona demo ha chiesto "Avvisami" (change avvisami-iscrizioni)
const avvisami = new Set<number>();
// registro presenze: chi ha premuto "Presenze a posto" e quando (change registro-presenze)
const presenzeControllate = new Map<number, { controllate: string; da: string }>();
// arrivi al ritrovo in diretta (change presenze-in-diretta): in memoria, senza WebSocket
const dirette = new Map<number, StatoDiretta>();
const S = {
  io: null as Socio | null,
  /** liste dello zaino salvate dal direttivo, null = quelle di partenza (change giorno-uscita-zaino) */
  zaino: null as ListeZaino | null,
  /** pulsante "Quiz" del sito (change quiz-annuale) */
  quizPulsante: true,
  /** guida per la prima uscita (change guida-prima-uscita) */
  guida: GUIDA_PARTENZA,
  // nell'anteprima il foglio Wrapped è collegato, per vedere avvisi e differenze (change wrapped-dal-sito)
  // nell'anteprima la pagina Sostienici si vede, sul sito vero parte spenta (change sostienici-donazioni)
  funzioni: [
    { chiave: 'funzione:wrapped', valore: '1' },
    { chiave: 'funzione:donazioni', valore: '1' },
    // ricevute di donazione e di quota (change ricevute-direttivo): accese per provarle
    { chiave: 'funzione:ricevute', valore: '1' },
  ] as { chiave: string; valore: string }[],
  calendario: null as string | null,
  /** calendario delle decorazioni di stagione (change tema-stagionale) */
  stagioni: {} as CalendarioSalvato,
  /** chiavi in scadenza e destinatari inventati (change avvisi-chiavi-in-scadenza) */
  limiteEmail: LIMITE_EMAIL_PREDEFINITO,
  calendarioDirettivo: { calendario: '', invitati: [] as string[] },
  avvisiTecnici: {
    chiavi: [
      {
        nome: 'GH_BILLING_TOKEN',
        scade: giorno(-1),
        testi: {
          serve: 'Token di GitHub per leggere minuti e spesa di Actions',
          dove: 'Cloudflare, Worker di produzione',
          senza: 'Si ferma la sezione GitHub Actions della scheda Consumi',
          rinnovo: `${GUIDA_CHIAVI}#rinnovare-un-token-github`,
        },
      },
      {
        nome: 'CHIAVE_DELLE_MAPPE',
        scade: giorno(12),
        testi: { serve: 'Mappe delle uscite, di esempio', dove: '', senza: '', rinnovo: '' },
      },
      { nome: 'CLOUDFLARE_API_TOKEN_ANTEPRIMA', scade: giorno(290) },
    ],
    destinatari: ['tecnico@esempio.it'],
    senzaScadenza: [
      {
        nome: 'GMAIL_SA_EMAIL, GMAIL_SA_KEY',
        testi: {
          serve: 'Account di servizio che spedisce le email',
          dove: 'Cloudflare, Worker di produzione',
          senza: 'Non parte nessuna email, restano in coda',
          rinnovo: `${GUIDA_CHIAVI}#rinnovare-la-chiave-di-un-account-di-servizio-google`,
        },
      },
    ],
    impostazioniSegrete: [
      {
        nome: 'QUIZ_FOGLIO_ID',
        testi: { serve: 'Foglio delle domande del quiz', dove: '', senza: '', rinnovo: '' },
      },
      {
        nome: 'FOGLIO_SOCI_ID, FOGLIO_SOCI_SCHEDA, FOGLIO_VOLONTARI_SCHEDA',
        testi: { serve: 'Foglio soci e nomi delle sue schede', dove: '', senza: '', rinnovo: '' },
      },
    ],
  } as AvvisiTecnici,
  /** rinnovo con ricevuta e PayPal (change rinnovo-con-ricevuta): PayPal senza nome, come sul sito vero */
  paypalNome: null as string | null,
  rinnovi: [
    {
      id: 1,
      utente_id: 2,
      nome: 'Giulia',
      cognome: 'Esempio',
      numero_tessera: '102',
      scadenza: giorno(10),
      quota_anno: oggi.getFullYear(),
      tessera: 'partecipante',
      pagamento: 'bonifico',
      stato: 'da_controllare',
      ricevuta: true,
      creato: `${giorno(-1)} 18:40:00`,
      deciso: null,
      deciso_da_nome: null,
    },
    // rinnovo già registrato, per provare "Prepara ricevuta" (change ricevute-direttivo)
    {
      id: 2,
      utente_id: 3,
      nome: 'Luca',
      cognome: 'Prova',
      numero_tessera: '103',
      scadenza: giorno(360),
      quota_anno: oggi.getFullYear(),
      tessera: 'sostenitore',
      pagamento: 'bonifico',
      stato: 'registrato',
      ricevuta: true,
      creato: `${giorno(-4)} 09:10:00`,
      deciso: `${giorno(-3)} 20:15:00`,
      deciso_da_nome: 'Demo Direttivo',
    },
  ] as RinnovoDirettivo[],
  /** ricevute emesse (change ricevute-direttivo): dati inventati, firma disegnata finta */
  ricevute: [
    {
      id: 1,
      dati: {
        tipo: 'donazione',
        numero: 1,
        emessa: giorno(-12),
        versamento: giorno(-14),
        importo_cent: 5000,
        mezzo: 'bonifico',
        nome: 'Giulia',
        cognome: 'Esempio',
        codice_fiscale: 'SMPGLI85M41E715T',
        indirizzo: 'Via dei Sentieri 3, 55100 Lucca (LU)',
        numero_tessera: null,
        tessera: null,
        anno_sociale: null,
        altri_soci: [],
        delibera: null,
        presidente: 'Presidente di Esempio',
        annullata: false,
      },
      emessa_da_nome: 'Demo Direttivo',
      motivo: null,
      annullata_da_nome: null,
    },
    {
      id: 2,
      dati: {
        tipo: 'quota',
        numero: 1,
        emessa: giorno(-5),
        versamento: giorno(-6),
        importo_cent: 1500,
        mezzo: 'bonifico',
        nome: 'Luca',
        cognome: 'Prova',
        codice_fiscale: null,
        indirizzo: null,
        numero_tessera: '103',
        tessera: 'partecipante',
        anno_sociale: `${oggi.getFullYear()}/${String((oggi.getFullYear() + 1) % 100).padStart(2, '0')}`,
        altri_soci: [],
        delibera: '2023-12-21',
        presidente: 'Presidente di Esempio',
        annullata: false,
      },
      emessa_da_nome: 'Demo Direttivo',
      motivo: null,
      annullata_da_nome: null,
    },
  ] as {
    id: number;
    dati: DatiRicevuta;
    emessa_da_nome: string;
    motivo: string | null;
    annullata_da_nome: string | null;
  }[],
  ricevutePresidente: 'Presidente di Esempio',
  ricevuteDelibera: '2023-12-21',
  /** firma JPEG caricata nell'anteprima; null = quella disegnata finta */
  ricevuteFirma: null as Uint8Array<ArrayBuffer> | null,
  ricevuteSenzaFirma: false,
  /** scelta del socio di prova di non comparire tra i compagni di viaggio (change area-socio-arricchita) */
  nascondiCompagni: false,
  /** voti di gradimento dati nell'anteprima (change gradimento-uscite) */
  gradimenti: [] as { evento_id: number; voto: number; nota: string }[],
  /** foto non usate finte (change manutenzione-codice) */
  fotoNonUsate: ['fascia-crinale.jpg', 'fascia-pianoro.jpg', 'fascia-valle.jpg'],
  /** ora dell'ultima "Copia ora" nella scheda Foglio soci (change strumenti-direttivo) */
  copiaFogli: null as string | null,
  nid: 100,
  /** coppie segnate come "non doppioni" (change doppioni-scartati) */
  doppioniScartati: [] as { a: number; b: number }[],
  utenti: [
    socio({
      id: 1,
      email: EMAIL_DEMO,
      nome: 'Demo',
      cognome: 'Direttivo',
      ruolo: 'direttivo',
      // una persona con più email e tre ruoli (change persone-email-ruoli)
      email_altre: ['demo.personale@esempio.it'],
      volontario: 1,
      ultimo_accesso: ora(),
      ultimo_metodo: 'password',
    }),
    // stessa persona su due righe, da unire (change persone-email-ruoli)
    socio({
      id: 6,
      email: 'paolo.lavoro@esempio.it',
      nome: 'Paolo',
      cognome: 'Doppio',
      ruolo: 'direttivo',
      socio: 0,
      quota_anno: null,
      google: 1,
      google_email: 'paolo.lavoro@esempio.it',
      ultimo_accesso: `${giorno(-1)} 21:10:00`,
      ultimo_metodo: 'google',
    }),
    socio({
      id: 7,
      email: 'paolo.doppio@esempio.it',
      nome: 'Paolo',
      cognome: 'Doppio',
      telefono: '333 1111111',
      volontario: 1,
      volontario_foglio: 1,
      ha_password: 0,
      google: 1,
      google_email: 'paolo.doppio@esempio.it',
    }),
    socio({
      id: 2,
      email: 'giulia.r@esempio.it',
      nome: 'Giulia',
      cognome: 'Esempio',
      telefono: '333 0000000',
      google: 1,
      google_email: 'giulia.esempio@gmail.com',
      scadenza: giorno(10),
      tessera_consegnata: 0,
      nota: 'Porta sempre la torta per la cena sociale',
      // avatar da escursionista, visto dal direttivo nell'elenco iscritti (change area-socio-arricchita)
      avatar: 'v3:f:2:curly:3:none:sun:cap:1:2:risata:piccolo:3:1:borraccia:vetta:corti:2:1',
      // preferenze e contatto di emergenza inventati, visti dal direttivo nell'elenco iscritti
      auto_abituale: 1,
      posti_abituali: 3,
      zona_partenza: 'Lucca centro',
      emergenza_nome: 'Familiare di prova',
      emergenza_telefono: '333 9999999',
      ultimo_accesso: `${giorno(-3)} 18:20:00`,
      ultimo_metodo: 'google',
    }),
    socio({
      id: 4,
      email: 'marta.c@esempio.it',
      nome: 'Marta',
      cognome: 'Campione',
      // stesso telefono di Giulia ma persona diversa: doppione da scartare (change doppioni-scartati)
      telefono: '333 0000000',
      // data di tesseramento non leggibile ma tessera valida: in regola, con l'avviso (change quota-in-regola)
      quota_anno: null,
      ha_password: 0,
      google: 1,
      google_email: 'marta.campione@gmail.com',
      ultimo_accesso: `${giorno(-12)} 08:05:00`,
      ultimo_metodo: 'google',
    }),
    socio({
      id: 3,
      email: 'luca.b@esempio.it',
      nome: 'Luca',
      cognome: 'Prova',
      quota_anno: anno - 1,
      tessera: 'sostenitore',
      cambio_password: 1,
      scadenza: giorno(-20),
      tessera_preparata: 0,
      tessera_consegnata: 0,
      sollecito_data: `${giorno(-20)} 10:00:00`,
      sollecito_canale: 'whatsapp',
      sollecito_autore: 'Demo Direttivo',
    }),
    // socio in regola mai entrato, con l'email di primo accesso già inviata (change email-primo-accesso)
    socio({
      id: 5,
      email: 'giulia.n@esempio.it',
      nome: 'Giulia',
      cognome: 'Nuova',
      cambio_password: 1,
      // nessuna data di scadenza nel Libro Soci: avviso e scadenza provvisoria
      scadenza: null,
      numero_tessera: '128',
      tessera_preparata: 0,
      tessera_consegnata: 0,
      invito_stato: 'inviato',
      invito_data: `${giorno(-2)} 09:00:00`,
    }),
  ],
  eventi: [
    evento({
      id: 1,
      titolo: 'Cena di fine anno',
      tipo: 'evento',
      data: giorno(5),
      ora: '21:30',
      ritrovo: 'Pizzeria di esempio, Pisa',
      descrizione:
        'Giropizza e birra incluse. Quiz e brindisi a un altro anno di avventure.\nIscrizione una per persona; indica nelle note eventuali esigenze alimentari.',
      aperto_non_soci: 1,
      prezzo: 20,
      scadenza: giorno(3),
    }),
    evento({
      id: 2,
      titolo: 'Il Giro del Diavolo',
      tipo: 'escursione',
      data: giorno(12),
      ora: '09:00',
      ritrovo: 'Penny Market, Borgo a Mozzano',
      difficolta: 'Medio-facile',
      km: 10,
      dislivello: 400,
      descrizione: 'Da San Pellegrino in Alpe lungo il crinale tra Toscana ed Emilia.',
      scadenza: giorno(10),
      posti: 2,
      lista_attesa: 'soci',
      conferma_subentro: 1,
      pagina_pubblicata: 1,
      pagina: PAGINA_ESEMPIO,
    }),
    evento({
      id: 3,
      titolo: 'Via Francigena: Lucca – Altopascio',
      tipo: 'escursione',
      data: giorno(26),
      ora: '08:00',
      ritrovo: 'Porta San Gervasio, Lucca',
      difficolta: 'Facile',
      km: 18,
      dislivello: 120,
      descrizione: 'Tappa in piano adatta a chi inizia.',
      posti: 25,
      // iscrizioni che aprono tra due giorni alle 20, con "Avvisami" (change avvisami-iscrizioni)
      iscrizioni_dal: romaInUtc(`${giorno(2)}T20:00`),
    }),
    evento({
      id: 4,
      titolo: 'Monte Fiocca',
      tipo: 'escursione',
      data: giorno(-18),
      difficolta: 'Media',
      km: 11,
      dislivello: 850,
    }),
    // evento di tre giorni fa della persona demo, per la domanda "Com'è andata?" (change gradimento-uscite)
    evento({ id: 10, titolo: 'Pulizia del sentiero 3', tipo: 'evento', data: giorno(-3), ora: '09:00' }),
    // uscite passate della persona demo, per storico e traguardi di "Le mie uscite" (change area-socio-arricchita)
    ...(
      [
        [5, 'Anello del Monte Forato', -40, 'EE', 13, 1150],
        [6, 'Sentiero dei mulini', -130, 'Facile', 9, 300],
        [7, 'Crinale delle Apuane', -220, 'Media', 15, 900],
        [8, 'Lago Santo al tramonto', -320, 'Media', 12, 700],
        [9, 'Ciaspolata alla Foce', -400, 'Media', 8, 450],
      ] as const
    ).map(([id, titolo, n, difficolta, km, dislivello]) =>
      evento({ id, titolo, tipo: 'escursione', data: giorno(n), ora: '08:00', difficolta, km, dislivello }),
    ),
    // uscita di oggi annullata, prima di quella in programma: in home la striscia sopra il cartello, nelle card lo
    // stato (change uscite-annullate-chiare)
    evento({
      id: 13,
      titolo: 'Monte Prana al tramonto',
      tipo: 'escursione',
      data: giorno(0),
      ora: '15:00',
      ritrovo: 'Piazza di esempio, Camaiore',
      difficolta: 'Facile',
      km: 7,
      dislivello: 450,
      posti: 20,
      stato: 'annullata',
    }),
    // escursione di oggi della persona demo, per la scheda "Il giorno dell'uscita" in Bacheca (change
    // giorno-uscita-zaino): contatto e numero inventati
    evento({
      id: 12,
      titolo: 'Anello del Monte Matanna',
      tipo: 'escursione',
      data: giorno(0),
      ora: '08:00',
      ritrovo: 'Parcheggio di esempio, Camaiore',
      difficolta: 'Media',
      km: 12,
      dislivello: 750,
      contatto_giorno: 'Marco 333 000 0000',
    }),
    // uscita di ieri con le presenze da segnare (change registro-presenze)
    evento({
      id: 11,
      titolo: 'Anello delle Panie',
      tipo: 'escursione',
      data: giorno(-1),
      ora: '08:00',
      ritrovo: 'Piazzale di esempio, Lucca',
      difficolta: 'Media',
      km: 14,
      dislivello: 900,
      aperto_non_soci: 1,
    }),
  ],
  iscrizioni: [
    { id: 1, evento_id: 2, utente_id: 2, auto: 1, posti_auto: 3, note: 'Parto da Lucca centro' },
    { id: 2, evento_id: 2, utente_id: 3, auto: 0, posti_auto: 0, note: '' },
    { id: 3, evento_id: 4, utente_id: 2, auto: 0, posti_auto: 0, note: '' },
    { id: 4, evento_id: 5, utente_id: 1, auto: 1, posti_auto: 3, note: '' },
    { id: 5, evento_id: 6, utente_id: 1, auto: 0, posti_auto: 0, note: '' },
    { id: 6, evento_id: 7, utente_id: 1, auto: 1, posti_auto: 2, note: '' },
    { id: 7, evento_id: 8, utente_id: 1, auto: 0, posti_auto: 0, note: '', partenza: 1 },
    { id: 8, evento_id: 9, utente_id: 1, auto: 0, posti_auto: 0, note: '' },
    { id: 9, evento_id: 10, utente_id: 1, auto: 0, posti_auto: 0, note: '' },
    { id: 10, evento_id: 11, utente_id: 2, auto: 1, posti_auto: 3, note: '' },
    { id: 11, evento_id: 11, utente_id: 3, auto: 0, posti_auto: 0, note: '' },
    { id: 12, evento_id: 11, utente_id: 4, auto: 0, posti_auto: 0, note: '' },
    {
      id: 13,
      evento_id: 11,
      utente_id: null,
      nome_ospite: 'Paolo Ospite',
      email_ospite: 'paolo.ospite@esempio.it',
      auto: 0,
      posti_auto: 0,
      note: '',
    },
    { id: 14, evento_id: 12, utente_id: 1, auto: 1, posti_auto: 2, note: '' },
    // compagni dell'escursione di oggi, per la card "Presenze al ritrovo" (change uscita-senza-rete)
    { id: 15, evento_id: 12, utente_id: 2, auto: 0, posti_auto: 0, note: '' },
    { id: 16, evento_id: 12, utente_id: 3, auto: 0, posti_auto: 0, note: '' },
    { id: 17, evento_id: 12, utente_id: 4, auto: 0, posti_auto: 0, note: '' },
    { id: 18, evento_id: 13, utente_id: 1, auto: 0, posti_auto: 0, note: '' },
    { id: 19, evento_id: 13, utente_id: 3, auto: 0, posti_auto: 0, note: '' },
  ] as Iscrizione[],
  richieste: [
    {
      id: 1,
      nome: 'Sara',
      cognome: 'Esempio',
      email: 'sara.v@esempio.it',
      telefono: '',
      tessera: 'partecipante',
      note: 'Vi ho conosciuto su Instagram, cammino ogni tanto.',
      stato: 'nuova',
      creato: ora(),
    },
    {
      // partecipante approvata, da inserire sul portale AICS (change attivazione-assicurazione-aics): dati inventati
      id: 2,
      nome: 'Laura',
      cognome: 'Prova',
      email: 'laura.prova@esempio.it',
      telefono: '377 123 4567',
      tessera: 'partecipante',
      note: null,
      stato: 'approvata',
      creato: ora(),
      luogo_nascita: 'Lucca',
      data_nascita: '1990-01-01',
      indirizzo: 'Via del Sentiero 1',
      cap: '55100',
      comune: 'Lucca',
      provincia: 'LU',
      codice_fiscale: 'PRVLRA90A41E715K',
      foto_riprese: 1,
      pubblicazione: 1,
      aics: null,
    },
  ] as Richiesta[],
  avvisi: [
    {
      id: 1,
      titolo: 'Programma del mese online',
      testo: 'Trovate le prossime uscite nella scheda Uscite. Iscrivetevi entro il giovedì precedente.',
      creato: ora(),
    },
  ] as Avviso[],
  documenti: [
    {
      id: 1,
      titolo: 'Statuto',
      url: 'https://www.trequintitrekking.it/associazione',
      categoria: 'Statuto e regolamento',
      creato: ora(),
    },
  ] as Documento[],
  // idee dei soci (change area-soci-nuove-funzioni): proposte inventate, alcune già mostrate ai soci e votate
  proposte: [
    {
      id: 901,
      utente_id: 2,
      titolo: 'Anello delle Apuane al tramonto',
      periodo: 'giugno, un venerdì sera',
      descrizione: 'Partenza nel pomeriggio, cena al sacco in vetta e rientro con le frontali. Circa 9 km e 700 m.',
      autore: 'Giulia Esempio',
      email: 'giulia.r@esempio.it',
      telefono: '333 0000000',
      creato: `${giorno(-20)} 10:00:00`,
      stato: 'pubblicata',
      deciso: `${giorno(-18)} 09:00:00`,
    },
    {
      id: 902,
      utente_id: 4,
      titolo: 'Via Francigena: tappa Lucca - Altopascio',
      periodo: 'primavera',
      descrizione: 'Tappa pianeggiante, adatta a chi inizia. Rientro in treno.',
      autore: 'Marta Campione',
      email: 'marta.c@esempio.it',
      telefono: null,
      creato: `${giorno(-35)} 18:30:00`,
      stato: 'pubblicata',
      deciso: `${giorno(-30)} 09:00:00`,
    },
    {
      id: 903,
      utente_id: 1,
      titolo: 'Ciaspolata al Lago Santo',
      periodo: 'gennaio',
      descrizione: 'Con le ciaspole a noleggio al rifugio. Percorso facile, adatto anche ai principianti.',
      autore: 'Demo Socio',
      email: 'demo@trequinti.it',
      telefono: null,
      creato: `${giorno(-60)} 12:00:00`,
      stato: 'realizzata',
      deciso: `${giorno(-10)} 12:00:00`,
    },
  ] as (Proposta & { utente_id: number })[],
  votiIdee: new Set<string>(['901:4', '901:7', '901:9', '902:2']),
  diario: new Map<string, string>(),
  emailSocio: new Map<number, { promemoria: number; novita: number }>(),
  // richieste sui dati personali (change area-socio-arricchita): una aperta di un socio inventato
  richiesteDati: [
    {
      id: 1,
      utente_id: 2,
      tipo: 'correzione',
      testo: 'Il mio telefono è cambiato, vi scrivo il nuovo numero in privato.',
      stato: 'aperta',
      creato: '2026-12-10 18:30:00',
      gestita: null,
      gestita_da: null,
      socio: 'Giulia Esempio',
    },
  ] as (RichiestaDati & { utente_id: number })[],
};

// foglio statistiche e schede tecniche finti (change strumenti-direttivo, gruppo 4): nomi e percorsi inventati
const ESCURSIONISTI = ['Giulia Esempio', 'Marta Campione', 'Paolo Doppio', 'Luca Sentiero', 'Anna Bosco', 'Sara Vetta'];
const PERCORSI = [
  ['Monte Esempio', 'Medio', '12 km', '850 m', '5h30', '1350 m', 'Penny Market Borgo a Mozzano'],
  ['Colle dei Prati', 'Facile', '8 km', '400 m', '3 h', '700 m', "McDonald's Lammari"],
  ['Cresta del Vento', 'Difficile', '15 km', '1300 m', '7 h', '1850 m', 'Stadio di Camaiore'],
  ['Lago Nascosto', 'Medio-Facile', '10 km', '550 m', '4 h', '1100 m', 'Stazione di Diecimo'],
  ['Pizzo Prova', 'Medio-Difficile', '13 km', '1000 m', '6 h', '1600 m', "McDonald's Lucca"],
  ['Borgo Antico', 'Facile', '7 km', '300 m', '3 h', '500 m', 'Bar Millibar'],
];
const PRESENZE: Presenza[] = [];
[365, 300, 240, 180, 120, 60, 30].forEach((g, n) => {
  const p = PERCORSI[n % PERCORSI.length] ?? [];
  const data = giorno(-g);
  ESCURSIONISTI.slice(0, 3 + (n % 4)).forEach((socio) =>
    PRESENZE.push({
      anno: Number(data.slice(0, 4)),
      socio,
      data,
      nome: p[0] ?? '',
      ore: parseFloat(p[4] ?? '0'),
      km: parseFloat(p[2] ?? '0'),
      disl: parseFloat(p[3] ?? '0'),
    }),
  );
});
// differenze finte del foglio Wrapped (change wrapped-dal-sito): una per tipo, nomi inventati
const DIFF_WRAPPED: DifferenzaWrapped[] = [
  {
    chiave: 'foglio|a',
    tipo: 'solo_foglio',
    data: giorno(-30),
    titolo: 'Pizzo Prova',
    evento_id: 9003,
    nome: 'Sara Vetta',
    candidati: [{ id: 4, nome: 'Sara Vetta' }],
  },
  {
    chiave: 'foglio|b',
    tipo: 'solo_foglio',
    data: giorno(-30),
    titolo: 'Pizzo Prova',
    evento_id: 9003,
    nome: 'Ospite Amico',
    candidati: [],
  },
  {
    chiave: 'sito|a',
    tipo: 'solo_sito',
    data: giorno(-30),
    titolo: 'Pizzo Prova',
    evento_id: 9003,
    nome: 'Luca Sentiero',
    utente_id: 5,
  },
  {
    chiave: 'numeri|a',
    tipo: 'numeri',
    data: giorno(-60),
    titolo: 'Lago Nascosto',
    evento_id: 9004,
    campo: 'km',
    foglio: 10.5,
    sito: 10,
  },
];
const SCHEDE = PERCORSI.map(([nome, difficolta, km, disl, durata, quota, ritrovo]) => ({
  Anno: String(new Date().getFullYear() - 1),
  Escursione: nome ?? '',
  Difficoltà: difficolta ?? '',
  Lunghezza: km ?? '',
  Dislivello: disl ?? '',
  Durata: durata ?? '',
  'Quota max': quota ?? '',
  Ritrovo: ritrovo ?? '',
  Descrizione: 'Percorso di esempio per l’anteprima.',
}));

/** Iscritti con il posto e un'email, uno per indirizzo, come nel Worker. */
function destinatariComunicazione(id: number): StatoComunicazioni['destinatari'] {
  const visti = new Set<string>();
  const fuori: StatoComunicazioni['destinatari'] = [];
  for (const i of S.iscrizioni) {
    if (i.evento_id !== id || i.in_attesa || i.disdetto) continue;
    const u = S.utenti.find((x) => x.id === i.utente_id);
    const email = (u ? u.email : (i.email_ospite ?? '')).toLowerCase();
    if (!email.includes('@') || visti.has(email)) continue;
    visti.add(email);
    fuori.push({ nome: u ? `${u.nome} ${u.cognome}` : (i.nome_ospite ?? ''), ospite: !u });
  }
  return fuori.sort((a, z) => a.nome.localeCompare(z.nome));
}
const nIsc = (id: number) => S.iscrizioni.filter((i) => i.evento_id === id && !i.in_attesa && !i.disdetto).length;
const coda = (id: number) => S.iscrizioni.filter((i) => i.evento_id === id && i.in_attesa);
const pub = (e: Ev) => {
  const r: Omit<Ev, 'pagina' | 'pagina_bozza'> & { pagina?: unknown; pagina_bozza?: unknown } = { ...e };
  delete r.pagina;
  delete r.pagina_bozza;
  // il contatto del giorno va solo agli iscritti, da /api/mie (change giorno-uscita-zaino)
  delete r.contatto_giorno;
  return {
    ...r,
    ha_pagina: e.pagina_pubblicata ? 1 : 0,
    iscritti: nIsc(e.id),
    partecipanti: nIsc(e.id),
    in_attesa: coda(e.id).length,
    // foglio Google degli iscritti (change fogli-iscritti-uscite): link finto per le uscite pubblicate; l'uscita 2
    // mostra un aggiornamento non riuscito finché non si preme Riprova, la 3 non ha il foglio finché non si crea
    foglio_id: e.bozza || (e.id === 3 && !foglioRiprovato.has(e.id)) ? null : `anteprima-${e.id}`,
    foglio_errore: e.id === 2 && !foglioRiprovato.has(e.id) ? 'Google Fogli: errore 503' : null,
  };
};
const foglioRiprovato = new Set<number>();
/** Coda come nel Worker (src/worker/lista-attesa.ts), semplificata: conferma entro 24 ore senza il limite serale. */
const piena = (e: Ev | undefined) => !!e?.posti && nIsc(e.id) >= e.posti;
const promuovi = (id: number) => {
  const e = S.eventi.find((x) => x.id === id);
  if (!e || e.lista_attesa === 'no' || !e.lista_attesa) return;
  for (const i of coda(id)) {
    if (piena(e)) break;
    i.in_attesa = 0;
    i.subentrato = ora();
    i.conferma_entro =
      e.conferma_subentro && i.utente_id
        ? new Date(Date.now() + 864e5).toISOString().replace('T', ' ').slice(0, 19)
        : null;
  }
};
const posizione = (i: Iscrizione) => (i.in_attesa ? coda(i.evento_id).indexOf(i) + 1 : null);
const ris = (d: unknown, stato = 200) =>
  new Response(JSON.stringify(d), { status: stato, headers: { 'content-type': 'application/json' } });
const err = (m: string, stato = 400) => ris({ errore: m }, stato);
const pw = () => 'demo-' + Math.random().toString(36).slice(2, 6) + '-' + Math.random().toString(36).slice(2, 6);
/** Persona con questa email, principale o secondaria (change persone-email-ruoli). */
const perEmail = (email: string) => {
  const e = email.trim().toLowerCase();
  return S.utenti.find((u) => u.email === e || (u.email_altre ?? []).includes(e));
};
const trova = <T extends { id: number }>(lista: T[], id: string | undefined) => lista.find((x) => String(x.id) === id);

// Pagine del sito a blocchi (change pagine-modificabili): stesse regole di src/worker/rotte/pagine.ts, in memoria.
type PaginaFinta = {
  titolo: string;
  bozza: Blocco[] | null;
  pubblicata: Blocco[] | null;
  nel_menu: boolean;
  ordine: number;
  versione: number;
  modificata: string | null;
  pubblicata_il: string | null;
};
const PAGINE = new Map<string, PaginaFinta>();
/** Come nel Worker la versione segue il contenuto: qui basta il testo intero, senza impronta. */
const versioneUscita = (e: Ev): string => JSON.stringify(e.pagina_bozza ?? e.pagina ?? []);
const ALTRI = 'Qualcun altro ha modificato questa pagina. Ricarica per vedere la versione più recente.';
const visibileDi = (slug: string): Blocco[] | null =>
  PAGINE.get(slug)?.pubblicata ?? (eBase(slug) ? blocchiPredefiniti(slug) : null);
const paginaDi = (slug: string): PaginaFinta | null => {
  const r = PAGINE.get(slug);
  if (r || !eBase(slug)) return r ?? null;
  const nuova = {
    titolo: TITOLI_BASE[slug],
    bozza: null,
    pubblicata: null,
    nel_menu: true,
    ordine: 0,
    versione: 0,
    modificata: null,
    pubblicata_il: null,
  };
  PAGINE.set(slug, nuova);
  return nuova;
};

// Storico delle versioni (change storico-pagine): stesse regole di src/worker/rotte/storico.ts, in memoria.
type VersioneFinta = {
  id: number;
  tipo: 'pagina' | 'uscita';
  rif: string;
  titolo: string;
  blocchi: Blocco[];
  nota: string | null;
  creato: string;
  autore: string | null;
};
// livelli, badge e sfide (change livelli-badge-sfide): badge speciali, riconoscimenti e obiettivi di esempio
const GIOCO = {
  nid: 10,
  badge: [
    { id: 1, nome: 'Apripista', descrizione: 'Per chi apre il sentiero davanti al gruppo', icona: 'segnavia' },
  ] as {
    id: number;
    nome: string;
    descrizione: string;
    icona: string;
  }[],
  ric: [
    {
      id: 2,
      utente_id: 1,
      badge_id: 1,
      punti: null,
      motivo: 'Ha aperto il sentiero sulla Pania con la neve',
      creato: `${giorno(-20)} 10:00:00`,
      da: 'Demo D.',
    },
    {
      id: 3,
      utente_id: 1,
      badge_id: null,
      punti: 20,
      motivo: 'Foto per il calendario 2027',
      creato: `${giorno(-40)} 10:00:00`,
      da: 'Demo D.',
    },
  ] as {
    id: number;
    utente_id: number;
    badge_id: number | null;
    punti: number | null;
    motivo: string;
    creato: string;
    da: string | null;
  }[],
  obiettivi: new Map<string, number>([[`gioco:obiettivo:${anno}`, 177000]]),
};
const riconoscimentiDi = (id: number) =>
  GIOCO.ric
    .filter((r) => r.utente_id === id)
    .map((r) => {
      const b = GIOCO.badge.find((x) => x.id === r.badge_id);
      return {
        id: r.id,
        badge_id: r.badge_id,
        nome: b?.nome ?? null,
        descrizione: b?.descrizione ?? null,
        icona: b?.icona ?? null,
        punti: r.punti,
        motivo: r.motivo,
        creato: r.creato,
        da: r.da,
      };
    })
    .reverse();
let VERSIONI: VersioneFinta[] = [];
const nomeIo = () => (S.io ? `${S.io.nome} ${S.io.cognome}`.trim() : null);
const salvaVersione = (tipo: VersioneFinta['tipo'], rif: string, titolo: string, blocchi: Blocco[], nota: unknown) =>
  VERSIONI.push({
    id: VERSIONI.length + 1,
    tipo,
    rif,
    titolo,
    blocchi: structuredClone(blocchi),
    nota: s(nota).slice(0, 200) || null,
    creato: ora(),
    autore: nomeIo(),
  });
const elencoVersioni = (tipo: VersioneFinta['tipo'], rif: string) =>
  ris(
    VERSIONI.filter((v) => v.tipo === tipo && v.rif === rif)
      .reverse()
      .map(({ id, titolo, nota, creato, autore }) => ({ id, titolo, nota, creato, autore })),
  );

function rispondiVersioni(p: string, m: string, b: Corpo): Response | null {
  const x = p.match(/^\/api\/admin\/versioni\/(\d+)(\/ripristina)?$/);
  if (!x) return null;
  if (S.io?.ruolo !== 'direttivo') return err('Riservato al direttivo.', 403);
  const v = VERSIONI.find((z) => String(z.id) === x[1]);
  if (!v) return err('Versione non trovata.', 404);
  if (!x[2]) return ris({ ...v, blocchi: structuredClone(v.blocchi) });
  if (m !== 'POST') return err('Metodo non permesso.', 405);
  const blocchi = structuredClone(v.blocchi);
  if (v.tipo === 'pagina') {
    const r = paginaDi(v.rif);
    if (!r) return err('Pagina non trovata.', 404);
    if (Number(b.versione) !== r.versione) return err(ALTRI, 409);
    const visibile = visibileDi(v.rif);
    r.bozza = visibile && JSON.stringify(visibile) === JSON.stringify(blocchi) ? null : blocchi;
    r.versione++;
    r.modificata = ora();
    return ris({ ok: true, versione: r.versione, blocchi, modifiche: !!r.bozza });
  }
  const e = trova(S.eventi, v.rif);
  if (!e) return err('Uscita non trovata.', 404);
  if (b.versione !== versioneUscita(e)) return err(ALTRI, 409);
  const uguale = !!e.pagina && JSON.stringify(e.pagina) === JSON.stringify(blocchi);
  e.pagina_bozza = uguale ? null : blocchi;
  return ris({ ok: true, blocchi, versione: versioneUscita(e), modifiche: !uguale });
}

function rispondiPagine(p: string, m: string, b: Corpo): Response | null {
  let x: RegExpMatchArray | null;
  const versioni = rispondiVersioni(p, m, b);
  if (versioni) return versioni;
  if (p === `/api/pagine/${GUIDA}`) {
    if (!valoriFunzioni(S.funzioni).guida_prima_uscita) return err('Pagina non trovata.', 404);
    const versione = versioneDellaGuida(S.guida, oggiRoma());
    return ris({ slug: GUIDA, titolo: TITOLO_GUIDA, versione, blocchi: visibileDi(slugGuida(versione)) ?? [] });
  }
  if (p === '/api/admin/zaino') {
    if (S.io?.ruolo !== 'direttivo') return err('Riservato al direttivo.', 403);
    if (m === 'PUT') S.zaino = listeDa((b as { liste?: unknown }).liste ?? {});
    return ris({ liste: S.zaino ?? ZAINO_PREDEFINITO, salvate: !!S.zaino });
  }
  if (p === '/api/admin/guida') {
    if (S.io?.ruolo !== 'direttivo') return err('Riservato al direttivo.', 403);
    if (m === 'PUT') {
      const g = leggiGuida(b, true);
      if (typeof g === 'string') return err(g);
      S.guida = g;
    }
    return ris({ impostazioni: S.guida, online: versioneDellaGuida(S.guida, oggiRoma()), oggi: oggiRoma() });
  }
  if ((x = p.match(/^\/api\/pagine\/([a-z0-9-]+)$/))) {
    const slug = x[1] ?? '';
    if (eStagioneGuida(slug)) return err('Pagina non trovata.', 404);
    // pagina Sostienici solo con l'interruttore "donazioni" acceso (change sostienici-donazioni)
    if (slug === 'sostienici' && !valoriFunzioni(S.funzioni).donazioni) return err('Pagina non trovata.', 404);
    const blocchi = visibileDi(slug);
    return blocchi ? ris({ slug, titolo: PAGINE.get(slug)?.titolo ?? slug, blocchi }) : err('Pagina non trovata.', 404);
  }
  if (p === '/api/menu')
    return ris(
      [...PAGINE.entries()]
        .filter(([slug, r]) => !eBase(slug) && r.nel_menu && r.pubblicata)
        .sort((a, c) => a[1].ordine - c[1].ordine)
        .map(([slug, r]) => ({ slug, titolo: r.titolo })),
    );
  if (!p.startsWith('/api/admin/pagine-sito') && p !== '/api/admin/menu') return null;
  if (S.io?.ruolo !== 'direttivo') return err('Riservato al direttivo.', 403);
  if (p === '/api/admin/menu') {
    (Array.isArray(b.ordine) ? (b.ordine as string[]) : []).forEach((slug, i) => {
      const r = PAGINE.get(slug);
      if (r && !eBase(slug)) r.ordine = i + 1;
    });
    return ris({ ok: true });
  }
  if (p === '/api/admin/pagine-sito' && m === 'GET') {
    const nuove = [...PAGINE.keys()]
      .filter((k) => !eBase(k))
      .sort((a, c) => (PAGINE.get(a)?.ordine ?? 0) - (PAGINE.get(c)?.ordine ?? 0));
    return ris(
      [...PAGINE_BASE, ...nuove].map((slug) => {
        const r = PAGINE.get(slug);
        const base = eBase(slug);
        const blocchi = r?.bozza ?? visibileDi(slug) ?? [];
        const testa = blocchi.find((z) => z.tipo === 'intestazione');
        return {
          slug,
          titolo: r?.titolo ?? (base ? TITOLI_BASE[slug] : slug),
          di_base: base,
          nel_menu: (base && !eGuida(slug)) || !!r?.nel_menu,
          ordine: r?.ordine ?? 0,
          stato: r?.bozza
            ? r.pubblicata || base
              ? 'modifiche'
              : 'bozza'
            : r?.pubblicata
              ? 'pubblicata'
              : base
                ? 'originale'
                : 'bozza',
          versione: r?.versione ?? 0,
          modificata: r?.modificata ?? null,
          modificata_da: r?.modificata ? 'Demo Direttivo' : null,
          pubblicata_il: r?.pubblicata_il ?? null,
          pubblicata_da: r?.pubblicata_il ? 'Demo Direttivo' : null,
          foto: testa?.tipo === 'intestazione' ? testa.foto : '',
        };
      }),
    );
  }
  if (p === '/api/admin/pagine-sito' && m === 'POST') {
    const slug = s(b.slug).toLowerCase();
    if (!s(b.titolo)) return err('Scrivi il titolo della pagina.');
    if (INDIRIZZI_RISERVATI.includes(slug)) return err('Questo indirizzo è già usato dal sito.');
    if (!indirizzoValido(slug))
      return err("L'indirizzo può avere solo lettere minuscole, numeri e trattini, da 2 a 40 caratteri.");
    if (PAGINE.has(slug)) return err('Questo indirizzo è già usato da un’altra pagina.');
    PAGINE.set(slug, {
      titolo: s(b.titolo).slice(0, 80),
      bozza: pulisciPagina(slug, [
        { tipo: 'intestazione', titolo: s(b.titolo), testo: '', foto: '/img/fascia-crinale.jpg', fuoco: '40% 45%' },
        { tipo: 'testo', testo: '' },
      ]),
      pubblicata: null,
      nel_menu: b.nel_menu === true,
      ordine: PAGINE.size + 1,
      versione: 1,
      modificata: ora(),
      pubblicata_il: null,
    });
    return ris({ ok: true, slug });
  }
  if (!(x = p.match(/^\/api\/admin\/pagine-sito\/([a-z0-9-]+)(?:\/(bozza|pubblica|scarta|originale|versioni))?$/)))
    return null;
  const slug = x[1] ?? '';
  const azione = x[2];
  const r = paginaDi(slug);
  if (!r) return err('Pagina non trovata.', 404);
  if (!azione && m === 'DELETE') {
    if (eBase(slug)) return err('Questa pagina non si può eliminare.');
    PAGINE.delete(slug);
    VERSIONI = VERSIONI.filter((v) => v.tipo !== 'pagina' || v.rif !== slug);
    return ris({ ok: true });
  }
  if (!azione && m === 'PATCH') {
    if (eBase(slug)) return err('Titolo e menu delle pagine di base sono fissi.');
    if (b.titolo !== undefined) r.titolo = s(b.titolo).slice(0, 80) || r.titolo;
    if (b.nel_menu !== undefined) r.nel_menu = b.nel_menu === true;
    return ris({ ok: true });
  }
  if (azione === 'bozza' && m === 'GET')
    return ris({
      slug,
      titolo: r.titolo,
      di_base: eBase(slug),
      nel_menu: (eBase(slug) && !eGuida(slug)) || r.nel_menu,
      blocchi: r.bozza ?? visibileDi(slug) ?? [],
      pubblicati: visibileDi(slug),
      modifiche: !!r.bozza,
      mai_pubblicata: !eBase(slug) && !r.pubblicata,
      versione: r.versione,
      modificata: r.modificata,
      in_modifica: null,
    });
  if (azione === 'versioni') return elencoVersioni('pagina', slug);
  if (Number(b.versione) !== r.versione) return err(ALTRI, 409);
  if (azione === 'originale') {
    r.bozza = r.pubblicata ? blocchiPredefiniti(slug as (typeof PAGINE_BASE)[number]) : null;
    r.versione++;
    return ris({ ok: true, versione: r.versione });
  }
  if (azione === 'scarta') {
    r.bozza = null;
    r.versione++;
    return ris({ ok: true, versione: r.versione });
  }
  if (azione === 'bozza') {
    const blocchi = pulisciPagina(slug, b.blocchi);
    const visibile = visibileDi(slug);
    r.bozza =
      visibile && JSON.stringify(visibile) === JSON.stringify(blocchi) && (r.pubblicata || eBase(slug))
        ? null
        : blocchi;
    r.versione++;
    r.modificata = ora();
    return ris({ ok: true, versione: r.versione, blocchi, modifiche: !!r.bozza });
  }
  const blocchi = r.bozza ?? visibileDi(slug) ?? [];
  const { errori } = controllaPagina(blocchi);
  if (errori[0]) return err(`Prima di pubblicare sistema: ${errori[0].testo}.`);
  if (eBase(slug) && !r.pubblicata) {
    salvaVersione('pagina', slug, r.titolo, blocchiPredefiniti(slug), 'Contenuto originale del sito');
    const originale = VERSIONI[VERSIONI.length - 1];
    if (originale) originale.autore = null;
  }
  salvaVersione('pagina', slug, r.titolo, blocchi, b.nota);
  r.pubblicata = blocchi;
  r.bozza = null;
  r.versione++;
  r.pubblicata_il = ora();
  return ris({ ok: true, versione: r.versione });
}

export async function rispondi(p: string, m: string, b: Corpo, corpo: BodyInit | null | undefined): Promise<Response> {
  let x: RegExpMatchArray | null;
  const pagina = rispondiPagine(p, m, b);
  if (pagina) return pagina;
  if (p === '/api/eventi')
    return ris(
      S.eventi
        .filter((e) => e.data >= oggiS() && !e.bozza)
        .sort((a, c) => a.data.localeCompare(c.data))
        .map(pub),
    );
  if (p === '/api/archivio')
    return ris(
      S.eventi
        .filter((e) => e.data < oggiS() && !e.bozza)
        .sort((a, c) => c.data.localeCompare(a.data))
        .map(pub),
    );
  if ((x = p.match(/^\/api\/eventi\/(\d+)\/pagina$/))) {
    const e = trova(S.eventi, x[1]);
    if (!e || ((!e.pagina_pubblicata || e.bozza) && S.io?.ruolo !== 'direttivo'))
      return err('Pagina non trovata.', 404);
    return ris({ evento: { ...pub(e), pagina_pubblicata: e.pagina_pubblicata || 0 }, blocchi: e.pagina || [] });
  }
  if (p === '/api/richiesta') {
    // il modulo invia FormData: la ricevuta resta solo nel browser
    const f = corpo instanceof FormData ? corpo : null;
    const v: Corpo = f ? Object.fromEntries([...f.entries()].filter(([, val]) => typeof val === 'string')) : b;
    const ric = f?.get('ricevuta');
    const ricevuta = ric instanceof File && ric.size ? URL.createObjectURL(ric) : null;
    S.richieste.unshift({
      id: ++S.nid,
      nome: s(v.nome),
      cognome: s(v.cognome),
      email: s(v.email),
      telefono: s(v.telefono),
      tessera: s(v.tessera),
      note: s(v.note),
      luogo_nascita: s(v.luogo_nascita),
      data_nascita: s(v.data_nascita),
      indirizzo: s(v.indirizzo),
      cap: s(v.cap),
      comune: s(v.comune),
      provincia: s(v.provincia).toUpperCase(),
      codice_fiscale: s(v.codice_fiscale).toUpperCase(),
      foto_riprese: v.foto_riprese === 'si' ? 1 : 0,
      pubblicazione: v.pubblicazione === 'si' ? 1 : 0,
      ricevuta,
      foglio_stato: 'errore',
      foglio_errore: 'foglio non configurato (anteprima)',
      stato: 'nuova',
      creato: ora(),
    });
    return ris({
      ok: true,
      causale: (v.tessera === 'sostenitore' ? 'Sostenitore' : 'Partecipante') + ' - ' + s(v.nome) + ' ' + s(v.cognome),
      intestatario: 'Tre Quinti Trekking APS',
      iban: 'IT28D0503470110000000001860',
      emailRicevute: 'trequintitrekking@gmail.com',
      ricevuta_caricata: !!ricevuta,
      email: true,
    });
  }
  if ((x = p.match(/^\/api\/eventi\/(\d+)\/ospite$/))) {
    const e = S.eventi.find((e) => e.id === Number(x?.[1]));
    if (e?.stato) return err(`Uscita ${e.stato}: le iscrizioni sono chiuse.`);
    if (e?.iscrizioni_dal && nonAncoraAperte(e)) return err(messaggioApertura(e.iscrizioni_dal));
    const attesa = piena(e) && e?.lista_attesa === 'tutti' && !!b.attesa;
    if (piena(e) && !attesa) return err('Posti esauriti.');
    S.iscrizioni.push({
      in_attesa: attesa ? 1 : 0,
      creato: ora(),
      id: ++S.nid,
      evento_id: Number(x[1]),
      utente_id: null,
      nome_ospite: s(b.nome),
      email_ospite: s(b.email),
      telefono_ospite: s(b.telefono),
      auto: 0,
      posti_auto: 0,
      note: s(b.note),
      partenza: b.partenza ? 1 : 0,
      da_verificare: 1,
    });
    // l'anteprima fa finta che l'email con il pulsante per confermare sia partita (change ospite-conferma-posto)
    return ris({ ok: true, da_confermare: true, email: true, ...(attesa ? { in_attesa: true } : {}) });
  }
  // Cancellazione dell'ospite dal link delle email (change email-conferme-iscrizioni): nell'anteprima qualsiasi
  // link vale per la prima iscrizione di un ospite a un evento futuro.
  if (p === '/api/ospite/iscrizione' || p === '/api/ospite/disdici' || p === '/api/ospite/conferma') {
    const i = S.iscrizioni.find(
      (i) => !i.utente_id && (S.eventi.find((e) => e.id === i.evento_id)?.data ?? '') >= oggiS(),
    );
    // senza ospiti nei dati di esempio, un ospite immaginario al primo evento futuro aperto ai non soci
    const e =
      (i && S.eventi.find((e) => e.id === i.evento_id)) ??
      S.eventi.find((e) => e.aperto_non_soci && e.data >= oggiS()) ??
      S.eventi.find((e) => e.data >= oggiS());
    if (!e || !s(b.t)) return err("Il link non è valido o l'iscrizione è già stata cancellata.", 404);
    if (p === '/api/ospite/conferma') {
      if (i) i.da_verificare = 0;
      return ris({ ok: true, in_attesa: !!i?.in_attesa });
    }
    if (p === '/api/ospite/disdici') {
      if (i) S.iscrizioni = S.iscrizioni.filter((x) => x !== i);
      return ris({ ok: true, email: true });
    }
    return ris({
      titolo: e.titolo,
      data: e.data,
      ora: e.ora,
      stato: e.stato,
      in_attesa: !!i?.in_attesa,
      da_confermare: i ? !!i.da_verificare : true,
      nome: i ? (s(i.nome_ospite).split(' ')[0] ?? '') : 'Luca',
      passata: false,
    });
  }
  if (p === '/api/impostazioni')
    return ris({
      quizPulsante: S.quizPulsante,
      quizIndirizzo: '/quiz',
      funzioni: valoriFunzioni(S.funzioni),
      paypal: valoriFunzioni(S.funzioni).paypal ? S.paypalNome : null,
      stagione: valoriFunzioni(S.funzioni).stagioni
        ? (ricorrenzaDelGiorno(oggiS(), calendarioStagioni(S.stagioni))?.decorazione ?? null)
        : null,
    });
  // totali del gruppo (change livelli-badge-sfide): solo somme, come il server vero
  if (p === '/api/gruppo') {
    const a = new Date().getFullYear();
    const mesi = new Map<string, { presenze: number; salita: number }>();
    for (const i of S.iscrizioni) {
      const e = S.eventi.find((e) => e.id === i.evento_id);
      if (!e || e.stato || e.data >= oggiS() || i.in_attesa || i.disdetto || e.data < `${a - 1}-01-01`) continue;
      const k = e.data.slice(0, 7);
      const v = mesi.get(k) ?? { presenze: 0, salita: 0 };
      v.presenze++;
      if (e.tipo === 'escursione') v.salita += Number(e.dislivello) || 0;
      mesi.set(k, v);
    }
    const elenco = [];
    for (const y of [a - 1, a])
      for (let mm = 1; mm <= 12; mm++) {
        const k = `${y}-${String(mm).padStart(2, '0')}`;
        const ob = GIOCO.obiettivi.get(`gioco:mese:${k}`) ?? null;
        const v = mesi.get(k);
        if (v || ob) elenco.push({ mese: k, presenze: v?.presenze ?? 0, obiettivo: ob });
      }
    const dellAnno = [...mesi].filter(([k]) => k.startsWith(String(a)));
    // nell'anteprima il gruppo ha già camminato parecchio: ai pochi dati di esempio si aggiunge una base fissa
    return ris({
      anno: a,
      obiettivo: GIOCO.obiettivi.get(`gioco:obiettivo:${a}`) ?? null,
      salita: 98000 + dellAnno.reduce((t, [, v]) => t + v.salita, 0),
      presenze: 190 + dellAnno.reduce((t, [, v]) => t + v.presenze, 0),
      mesi: elenco,
    });
  }
  if (p === '/api/numeri') {
    const passati = new Set(S.eventi.filter((e) => e.data < oggiS()).map((e) => e.id));
    return ris({
      soci: S.utenti.filter((u) => u.attivo).length,
      uscite: S.eventi.filter((e) => e.tipo === 'escursione' && passati.has(e.id)).length,
      presenze: S.iscrizioni.filter((i) => passati.has(i.evento_id) && !i.in_attesa).length,
      ...numeriDal(passati),
    });
  }
  if (p === '/api/setup') return m === 'GET' ? ris({ serve: false }) : err('Configurazione già fatta.', 403);
  if (p === '/api/login') {
    const u = perEmail(s(b.email));
    if (!u || b.password !== PASSWORD_DEMO)
      return err(`Email o password non corretti. Nell'anteprima usa ${EMAIL_DEMO} / ${PASSWORD_DEMO}`, 401);
    S.io = u;
    u.ultimo_accesso = ora();
    u.ultimo_metodo = 'password';
    return ris({ ok: true });
  }
  if (p === '/api/logout') {
    S.io = null;
    return ris({ ok: true });
  }
  // l'accesso con Google è una navigazione verso Google: nell'anteprima statica resta spento (change accesso-google)
  if (p === '/api/me')
    return ris({
      utente: S.io ? { ...S.io, password_minima: passwordMinima(S.io.ruolo) } : null,
      google: false,
      // niente controllo anti-robot nell'anteprima statica (change moduli-anti-robot)
      turnstile: null,
      sessione: S.io ? { metodo: 'password' } : null,
      accesso: S.io
        ? {
            password: S.io.ha_password !== 0,
            google: S.io.google ? (S.io.google_email?.split(', ')[0] ?? '') : null,
            google_tutti: googleDi(S.io).map((g) => g.email),
            google_elenco: googleDi(S.io),
            email_altre: S.io.email_altre ?? [],
          }
        : null,
    });

  // segnalazioni degli errori del browser (change errori-e-riepilogo): nell'anteprima non si registra nulla
  if (p === '/api/errori') return new Response(null, { status: 204 });

  // connettore per assistenti AI (change connettore-mcp-direttivo): un assistente collegato e qualche chiamata
  if (p === '/api/collega' && m === 'GET')
    return ris({ client: 'Claude', dominio: null, indirizzo: 'claude.ai', locale: false });
  if (p === '/api/collega' && m === 'POST') {
    if (s(b.scelta) !== 'annulla') {
      const i = ASSISTENTI.findIndex((x) => x.client_id === 'esempio-nuovo');
      if (i >= 0) ASSISTENTI.splice(i, 1);
      ASSISTENTI.unshift({
        client_id: 'esempio-nuovo',
        client: 'Claude',
        permesso: s(b.scelta) === 'modifiche' ? 'modifiche' : 'lettura',
        creato: Date.now(),
        ultimo_uso: null,
      });
    }
    return ris({ vai: '/area/profilo' });
  }
  // conferma nel sito di un'azione irreversibile preparata dall'assistente: una comunicazione di esempio
  if (p.startsWith('/api/conferme-connettore/') && m === 'GET')
    return ris({
      titolo: 'Invia una comunicazione agli iscritti',
      riepilogo:
        'Email a 14 persone che partecipano a "Anello del Monte Prana" del 21/12/2026.\n\nOggetto: Ritrovo spostato\n\n' +
        'Ciao a tutti,\nil ritrovo di domenica è alle 7:45 al parcheggio di Pedona invece che alle 8.\nPortate i ramponcini: in cima c’è ghiaccio.\n\nA domenica!',
      client: 'Claude',
      scade: Date.now() + 9 * 60_000,
      definitiva: true,
    });
  if (p.startsWith('/api/conferme-connettore/') && m === 'POST')
    return ris({
      messaggio: s(b.azione) === 'annulla' ? 'Annullata: non è partito nulla.' : 'Fatto: 14 email in partenza.',
    });
  if (p === '/api/collegamenti' && m === 'GET') return ris(ASSISTENTI);
  if (p === '/api/collegamenti' && m === 'PUT') {
    const a = ASSISTENTI.find((x) => x.client_id === s(b.client_id));
    if (!a) return err('Collegamento non trovato.', 404);
    a.permesso = s(b.permesso) === 'modifiche' ? 'modifiche' : 'lettura';
    return ris({ ok: true });
  }
  if ((p === '/api/collegamenti' || p === '/api/admin/connettore/collegamenti') && m === 'DELETE') {
    const i = ASSISTENTI.findIndex((x) => x.client_id === s(b.client));
    if (i < 0) return err('Collegamento non trovato.', 404);
    ASSISTENTI.splice(i, 1);
    return ris({ ok: true });
  }
  if (p.startsWith('/api/admin/connettore/modifiche/') && m === 'POST') {
    const i = ANNULLABILI.findIndex((x) => p === `/api/admin/connettore/modifiche/${x.id}/annulla`);
    if (i < 0) return err('Questa modifica è già stata annullata.', 409);
    const [x] = ANNULLABILI.splice(i, 1);
    return ris({ ok: true, messaggio: `Annullata: "${x?.titolo ?? ''}" è tornato com'era prima.` });
  }
  if (p === '/api/admin/connettore')
    return ris({
      annullabili: ANNULLABILI,
      attivo: true,
      indirizzo: 'https://trequintitrekking.it/mcp',
      collegamenti: ASSISTENTI.map((a) => ({ ...a, utente_id: 1, persona: 'Anna Direttivo' })),
      chiamate: [
        {
          id: 4,
          persona: 'Anna Direttivo',
          client: 'Claude',
          strumento: 'aggiorna_iscritto',
          titolo: 'Presenza, nota e auto di un iscritto',
          parametri: '{"evento_id":3,"iscrizione_id":7,"nota_direttivo":"porta i bastoncini"}',
          esito: 'ok',
          creato: oraSql(-3),
        },
        {
          id: 3,
          persona: 'Anna Direttivo',
          client: 'Claude',
          strumento: 'evento_dettaglio',
          titolo: 'Dettaglio di un evento',
          parametri: '{"id":3,"vista":"iscritti"}',
          esito: 'ok',
          creato: oraSql(-12),
        },
        {
          id: 2,
          persona: 'Anna Direttivo',
          client: 'Claude',
          strumento: 'eventi_elenco',
          titolo: 'Elenco degli eventi',
          parametri: '{}',
          esito: 'ok',
          creato: oraSql(-14),
        },
        {
          id: 1,
          persona: 'Anna Direttivo',
          client: 'Claude',
          strumento: 'adesioni_e_rinnovi',
          titolo: 'Adesioni, rinnovi e richieste sui dati',
          parametri: '{"vista":"rinnovi"}',
          esito: 'ok',
          creato: oraSql(-90),
        },
      ],
    });

  // dispositivi collegati del Profilo (change sessioni-protette): tre sessioni di esempio
  if (p === '/api/sessioni') return ris(SESSIONI);
  const esci = /^\/api\/sessioni\/(\d+)\/esci$/.exec(p);
  if (esci) {
    const i = SESSIONI.findIndex((x) => x.id === Number(esci[1]) && !x.questa);
    if (i < 0) return err('Sessione non trovata.', 404);
    SESSIONI.splice(i, 1);
    return ris({ ok: true });
  }

  // primo accesso dal link dell'email (change email-primo-accesso): nell'anteprima vale il link
  // #/primo-accesso?t=esempio, per Giulia Nuova
  if (p === '/api/primo-accesso/verifica' || p === '/api/primo-accesso') {
    const u = S.utenti.find((x) => x.id === 5);
    if (s(b.token) !== 'esempio' || !u || u.invito_stato !== 'inviato')
      return ris(
        { ok: false, codice: 'non-valido', errore: 'Questo link non è valido (nell’anteprima prova con t=esempio).' },
        400,
      );
    if (p === '/api/primo-accesso/verifica')
      return ris({ ok: true, nome: u.nome, email: u.email, google: false, password_minima: passwordMinima(u.ruolo) });
    if (s(b.password).length < passwordMinima(u.ruolo))
      return err(`La password deve avere almeno ${passwordMinima(u.ruolo)} caratteri.`);
    Object.assign(u, { cambio_password: 0, ha_password: 1, invito_stato: 'usato', invito_data: ora() });
    u.ultimo_accesso = ora();
    u.ultimo_metodo = 'password';
    S.io = u;
    return ris({ ok: true });
  }

  const io = S.io;
  if (!io) return err('Accesso richiesto.', 401);
  // rinnovo della tessera dal Profilo (change rinnovo-con-ricevuta): la ricevuta resta solo nel browser
  if (p === '/api/rinnovo') {
    const mio = (): MioRinnovo | null => {
      const r = S.rinnovi.filter((x) => x.utente_id === io.id).sort((a, c) => c.id - a.id)[0];
      return r
        ? {
            creato: r.creato,
            tessera: r.tessera,
            pagamento: r.pagamento,
            stato: r.stato,
            ricevuta_caricata: r.ricevuta,
          }
        : null;
    };
    if (m === 'GET') return ris({ rinnovo: mio() });
    if (!valoriFunzioni(S.funzioni).rinnovo) return err('Il rinnovo dal sito è sospeso: scrivi al direttivo.', 403);
    const f = corpo instanceof FormData ? corpo : null;
    const ric = f?.get('ricevuta');
    if (!(ric instanceof File) || !ric.size) return err('Carica la ricevuta del pagamento.');
    S.rinnovi = S.rinnovi.filter((x) => !(x.utente_id === io.id && x.stato === 'da_controllare'));
    S.rinnovi.unshift({
      id: ++S.nid,
      utente_id: io.id,
      nome: io.nome,
      cognome: io.cognome,
      numero_tessera: io.numero_tessera ?? null,
      scadenza: io.scadenza ?? null,
      quota_anno: io.quota_anno,
      tessera: f?.get('tessera') === 'sostenitore' ? 'sostenitore' : 'partecipante',
      pagamento:
        f?.get('pagamento') === 'paypal' && valoriFunzioni(S.funzioni).paypal && S.paypalNome ? 'paypal' : 'bonifico',
      stato: 'da_controllare',
      ricevuta: true,
      creato: ora(),
      deciso: null,
      deciso_da_nome: null,
    });
    return ris({ ok: true, ricevuta_caricata: true, rinnovo: mio() });
  }
  if (p === '/api/sessioni/esci-altre') {
    if (io.ha_password === 0 && Array.isArray(b.scollega) && b.scollega.length >= googleDi(io).length)
      return err('Google è il tuo unico metodo di accesso: imposta prima una password, poi potrai scollegarlo.');
    togliGoogle(io, b.scollega);
    ASSISTENTI.length = 0;
    const prima = SESSIONI.length;
    SESSIONI.splice(0, SESSIONI.length, ...SESSIONI.filter((x) => x.questa));
    return ris({ ok: true, chiuse: prima - SESSIONI.length });
  }
  if (p === '/api/password') {
    io.cambio_password = 0;
    io.ha_password = 1;
    togliGoogle(io, b.scollega);
    ASSISTENTI.length = 0;
    SESSIONI.splice(0, SESSIONI.length, ...SESSIONI.filter((x) => x.questa));
    return ris({ ok: true });
  }
  if (p === '/api/collegamenti/google' && m === 'DELETE') {
    if (io.ha_password === 0) return err('Google è il tuo unico metodo di accesso: imposta prima una password.');
    io.google = 0;
    io.google_email = null;
    return ris({ ok: true });
  }
  if (p === '/api/profilo' && m === 'POST') {
    io.telefono = s(b.telefono);
    return ris({ ok: true });
  }
  if (p === '/api/profilo' && m === 'GET')
    return ris({
      avatar: io.avatar ?? null,
      auto_abituale: io.auto_abituale ?? 0,
      posti_abituali: io.posti_abituali ?? null,
      zona_partenza: io.zona_partenza ?? null,
      emergenza_nome: io.emergenza_nome ?? null,
      emergenza_telefono: io.emergenza_telefono ?? null,
      email_promemoria: S.emailSocio.get(io.id)?.promemoria ?? 1,
      email_novita: S.emailSocio.get(io.id)?.novita ?? 0,
      richieste: S.richiesteDati
        .filter((r) => r.utente_id === io.id && r.stato === 'aperta')
        .map((r) => ({ id: r.id, tipo: r.tipo, creato: r.creato })),
    });
  // scarico dei propri dati: nel server finto solo una parte, con le stesse sezioni
  if (p === '/api/profilo/dati')
    return ris({
      scaricato: new Date().toISOString(),
      anagrafica: { email: io.email, nome: io.nome, cognome: io.cognome, telefono: io.telefono ?? null },
      profilo: { avatar: io.avatar ?? null, zona_partenza: io.zona_partenza ?? null },
      iscrizioni: S.iscrizioni.filter((i) => i.utente_id === io.id).map((i) => ({ evento: i.evento_id, note: i.note })),
      richieste_sui_dati: S.richiesteDati.filter((r) => r.utente_id === io.id),
    });
  if (p === '/api/profilo/richiesta-dati') {
    const tipo = TIPI_RICHIESTA.find((t) => t === b.tipo);
    if (!tipo) return err('Scegli il tipo di richiesta.');
    if (S.richiesteDati.some((r) => r.utente_id === io.id && r.tipo === tipo && r.stato === 'aperta'))
      return err('Hai già una richiesta di questo tipo in attesa.');
    S.richiesteDati.push({
      id: S.richiesteDati.length + 1,
      utente_id: io.id,
      tipo: tipo as TipoRichiesta,
      testo: s(b.testo).slice(0, 1000) || null,
      stato: 'aperta',
      creato: new Date().toISOString().slice(0, 19).replace('T', ' '),
      gestita: null,
      gestita_da: null,
      socio: `${io.nome} ${io.cognome}`,
    });
    return ris({ ok: true });
  }
  if (p === '/api/profilo/preferenze') {
    io.auto_abituale = b.auto ? 1 : 0;
    io.posti_abituali = b.auto ? Math.max(0, Math.min(8, parseInt(s(b.posti), 10) || 0)) : null;
    io.zona_partenza = s(b.zona).slice(0, 60) || null;
    return ris({ ok: true });
  }
  if (p === '/api/profilo/emergenza') {
    const nome = s(b.nome).slice(0, 80);
    const tel = s(b.telefono).slice(0, 30);
    if (nome && !tel) return err('Scrivi anche il telefono del contatto di emergenza.');
    io.emergenza_nome = nome || null;
    io.emergenza_telefono = tel || null;
    return ris({ ok: true });
  }
  if (p === '/api/profilo/avatar') {
    io.avatar = typeof b.avatar === 'string' && b.avatar.trim() ? avatarNormale(b.avatar) : null;
    return ris({ ok: true, avatar: io.avatar });
  }
  if (p === '/api/profilo/compagni') {
    S.nascondiCompagni = !!b.nascondi;
    return ris({ ok: true, nascondi: S.nascondiCompagni });
  }
  // gradimento dopo le uscite (change gradimento-uscite): uscite fatte tra 1 e 14 giorni fa, non ancora votate
  const daVotare = () =>
    S.iscrizioni
      .filter((i) => i.utente_id === io.id && !i.in_attesa && !i.disdetto)
      .flatMap((i) => {
        const e = S.eventi.find((e) => e.id === i.evento_id);
        return e && !e.stato && e.data < giorno(0) && e.data >= giorno(-14) ? [e] : [];
      })
      .filter((e) => !S.gradimenti.some((g) => g.evento_id === e.id));
  if (p === '/api/mie/gradimento')
    return ris(
      valoriFunzioni(S.funzioni).gradimento
        ? daVotare().map((e) => ({ id: e.id, titolo: e.titolo, data: e.data }))
        : [],
    );
  if ((x = p.match(/^\/api\/eventi\/(\d+)\/gradimento$/))) {
    const id = Number(x[1]);
    const voto = Number(b.voto);
    if (!daVotare().some((e) => e.id === id)) return err('Puoi dare un voto solo alle uscite a cui hai partecipato.');
    if (!Number.isInteger(voto) || voto < 1 || voto > 5) return err('Scegli un voto da 1 a 5.');
    S.gradimenti.push({ evento_id: id, voto, nota: s(b.nota).slice(0, 500) });
    return ris({ ok: true });
  }
  // totali del gruppo di un anno (change anno-storia-animata): solo somme, come il server vero
  if (p === '/api/mie/anno-gruppo') {
    const a = Number(s(b.anno));
    if (!(a >= 2020 && a <= new Date().getFullYear())) return err('Anno non valido.');
    const tot = { anno: a, escursioni: 0, presenze: 0, persone: 0, km: 0, salita: 0 };
    const chi = new Set<string>();
    const fatte = new Set<number>();
    for (const i of S.iscrizioni) {
      const e = S.eventi.find((e) => e.id === i.evento_id);
      if (!e || e.stato || e.data >= oggiS() || i.in_attesa || i.disdetto || !e.data.startsWith(String(a))) continue;
      tot.presenze++;
      chi.add(String(i.utente_id ?? i.nome_ospite ?? ''));
      if (e.tipo === 'escursione') {
        fatte.add(e.id);
        tot.km += Number(e.km) || 0;
        tot.salita += Number(e.dislivello) || 0;
      }
    }
    // il gruppo finto è piccolo: i totali si gonfiano come se ci fossero altri soci, per vedere la schermata piena
    return ris({
      ...tot,
      escursioni: fatte.size + 24,
      presenze: tot.presenze + 380,
      persone: chi.size + 80,
      km: Math.round(tot.km) + 4200,
      salita: tot.salita + 210000,
    });
  }
  // compagni di viaggio finti: il secondo ha scelto di non comparire
  if (p === '/api/mie/compagni')
    return ris({
      compagni: [
        { nome: 'Giulia R.', volte: 3 },
        { nome: null, volte: 2 },
        { nome: 'Paolo B.', volte: 1 },
      ],
      diversi: 4,
      nascondi: S.nascondiCompagni,
    });
  if (p === '/api/mie/riconoscimenti') return ris(riconoscimentiDi(io.id));
  if ((x = p.match(/^\/api\/eventi\/(\d+)\/conferma$/))) {
    const i = S.iscrizioni.find((i) => i.evento_id === Number(x?.[1]) && i.utente_id === io.id);
    if (!i?.conferma_entro) return err('Non hai un posto da confermare per questa uscita.');
    i.conferma_entro = null;
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/eventi\/(\d+)\/iscrivi$/))) {
    const id = Number(x[1]);
    const e = S.eventi.find((e) => e.id === id);
    const gia = S.iscrizioni.find((i) => i.evento_id === id && i.utente_id === io.id);
    if (m === 'DELETE') {
      S.iscrizioni = S.iscrizioni.filter((i) => i !== gia);
      if (gia && !gia.in_attesa) promuovi(id);
      // come se l'email di conferma fosse partita (change email-conferme-iscrizioni)
      return ris(gia ? { ok: true, email: true } : { ok: true });
    }
    if (e?.stato) return err(`Uscita ${e.stato}: le iscrizioni sono chiuse.`);
    if (e?.iscrizioni_dal && (!gia || gia.disdetto) && nonAncoraAperte(e))
      return err(messaggioApertura(e.iscrizioni_dal));
    const dati = {
      auto: b.auto ? 1 : 0,
      posti_auto: b.auto ? Number(b.posti_auto) || 0 : 0,
      note: s(b.note),
      partenza: b.partenza ? 1 : 0,
    };
    if (gia) Object.assign(gia, dati);
    else {
      const attesa = piena(e) && e?.lista_attesa !== 'no' && !!b.attesa;
      if (piena(e) && !attesa) return err('Posti esauriti.');
      S.iscrizioni.push({
        id: ++S.nid,
        evento_id: id,
        utente_id: io.id,
        in_attesa: attesa ? 1 : 0,
        creato: ora(),
        ...dati,
      });
    }
    const mia = S.iscrizioni.find((i) => i.evento_id === id && i.utente_id === io.id);
    return mia?.in_attesa
      ? ris({ ok: true, in_attesa: true, posizione: posizione(mia), email: true })
      : ris({ ok: true, email: true });
  }
  // calendario personale (change calendario-personale): nell'anteprima il link è finto
  if (p === '/api/calendario-personale') {
    if (m === 'POST')
      S.calendario = `${(globalThis as { location?: { origin: string } }).location?.origin ?? ''}/calendario/${'x'.repeat(43)}.ics`;
    if (m === 'DELETE') S.calendario = null;
    return ris({ url: S.calendario });
  }
  if (p === '/api/mie')
    return ris(
      S.iscrizioni
        .filter((i) => i.utente_id === io.id)
        .flatMap((i) => {
          const e = S.eventi.find((e) => e.id === i.evento_id);
          return e
            ? [
                {
                  ...pub(e),
                  auto: i.auto,
                  posti_auto: i.posti_auto,
                  note: i.note,
                  in_attesa: i.in_attesa ?? 0,
                  posizione: posizione(i),
                  subentrato: i.subentrato ?? null,
                  conferma_entro: i.conferma_entro ?? null,
                  partenza: i.partenza ?? 0,
                  contatto_giorno: e.contatto_giorno ?? null,
                  // stessa regola del Worker, semplificata: passata, non annullata, né in coda né disdetta
                  fatta: e.data < giorno(0) && !e.stato && !i.in_attesa && !i.disdetto ? 1 : 0,
                  diario: S.diario.get(`${io.id}:${e.id}`) ?? null,
                },
              ]
            : [];
        })
        .sort((a, c) => c.data.localeCompare(a.data)),
    );
  if (p === '/api/documenti') return ris(S.documenti);
  if (p === '/api/avvisi') return ris(S.avvisi);
  // "Avvisami" all'apertura delle iscrizioni (change avvisami-iscrizioni)
  if (p === '/api/mie/avvisami') return ris(valoriFunzioni(S.funzioni).avvisami ? [...avvisami] : []);
  if ((x = p.match(/^\/api\/eventi\/(\d+)\/avvisami$/))) {
    const e = trova(S.eventi, x[1]);
    if (!e) return err('Uscita non trovata.', 404);
    if (m === 'DELETE') avvisami.delete(e.id);
    else {
      if (!valoriFunzioni(S.funzioni).avvisami) return err('L’avviso all’apertura delle iscrizioni non è attivo.', 403);
      if (!nonAncoraAperte(e)) return err('Le iscrizioni sono già aperte: puoi iscriverti.');
      avvisami.add(e.id);
    }
    return ris({ ok: true });
  }
  // ----- idee votabili, preferenze email, diario, Porta un amico (change area-soci-nuove-funzioni) -----
  const fz = valoriFunzioni(S.funzioni);
  const votiDi = (id: number) => [...S.votiIdee].filter((k) => k.startsWith(`${id}:`)).length;
  if (p === '/api/idee') {
    const idee = fz.idee_soci
      ? S.proposte
          .filter((x) => x.stato === 'pubblicata' || x.stato === 'realizzata')
          .map((x) => ({
            id: x.id,
            titolo: x.titolo,
            periodo: x.periodo,
            descrizione: x.descrizione,
            stato: x.stato,
            creato: x.creato,
            deciso: x.deciso ?? null,
            voti: votiDi(x.id),
            votata: S.votiIdee.has(`${x.id}:${io.id}`) ? 1 : 0,
            mia: x.utente_id === io.id ? 1 : 0,
          }))
          .sort((a, c) => (a.stato === c.stato ? c.voti - a.voti : a.stato === 'pubblicata' ? -1 : 1))
      : [];
    const mie = S.proposte
      .filter((x) => x.utente_id === io.id)
      .map((x) => ({
        id: x.id,
        titolo: x.titolo,
        stato: x.stato ?? 'nuova',
        creato: x.creato,
        deciso: x.deciso ?? null,
        voti: votiDi(x.id),
      }));
    return ris({ acceso: fz.idee_soci, idee, mie });
  }
  if ((x = p.match(/^\/api\/idee\/(\d+)\/voto$/))) {
    if (!fz.idee_soci) return err('Le idee dei soci non sono attive.', 403);
    const idea = S.proposte.find((q) => q.id === Number(x?.[1]));
    if (!idea || idea.stato !== 'pubblicata') return err('Questa idea non si può votare.', 404);
    if (idea.utente_id === io.id) return err('Non puoi votare una tua idea.');
    if (b.voto) S.votiIdee.add(`${idea.id}:${io.id}`);
    else S.votiIdee.delete(`${idea.id}:${io.id}`);
    return ris({ ok: true, votata: !!b.voto, voti: votiDi(idea.id) });
  }
  if (p === '/api/profilo/email') {
    S.emailSocio.set(io.id, { promemoria: b.promemoria ? 1 : 0, novita: b.novita ? 1 : 0 });
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/mie\/(\d+)\/diario$/))) {
    if (!fz.diario) return err('Il diario non è attivo.', 403);
    const ev = S.eventi.find((e) => e.id === Number(x?.[1]));
    const iscr = S.iscrizioni.find((i) => i.evento_id === ev?.id && i.utente_id === io.id && !i.in_attesa);
    if (!ev || !iscr) return err('Puoi scrivere nel diario solo delle uscite a cui eri iscritto.', 404);
    if (ev.data > giorno(0)) return err('Il diario si scrive dal giorno dell’uscita.');
    const t = s(b.testo).trim().slice(0, 500);
    if (t) S.diario.set(`${io.id}:${ev.id}`, t);
    else S.diario.delete(`${io.id}:${ev.id}`);
    return ris({ ok: true, testo: t || null });
  }
  if (p === '/api/mie/amici')
    return ris(
      fz.porta_amico
        ? { acceso: true, codice: 'K7M2QX9P', venuti: 2, soci: [giorno(-40)] }
        : { acceso: false, codice: null, venuti: 0, soci: [] },
    );
  // lista dello zaino (change giorno-uscita-zaino)
  if (p === '/api/zaino')
    return ris(
      valoriFunzioni(S.funzioni).zaino
        ? { attivo: true, liste: S.zaino ?? ZAINO_PREDEFINITO }
        : { attivo: false, liste: { inverno: [], primavera: [], estate: [], autunno: [] } },
    );
  if (p === '/api/proposte') {
    S.proposte.unshift({
      utente_id: io.id,
      stato: 'nuova',
      id: ++S.nid,
      titolo: s(b.titolo),
      periodo: s(b.periodo),
      descrizione: s(b.descrizione),
      autore: io.nome + ' ' + io.cognome,
      email: io.email,
      telefono: io.telefono,
      creato: ora(),
    });
    return ris({ ok: true });
  }

  if (io.ruolo !== 'direttivo') return err('Riservato al direttivo.', 403);
  if (p === '/api/admin/rinnovi') return ris(S.rinnovi);
  // la ricevuta caricata nell'anteprima resta nel browser: qui non c'è un file da aprire
  if (/^\/api\/admin\/rinnovi\/\d+\/ricevuta$/.test(p)) return err('Nell’anteprima le ricevute non si salvano.', 404);
  if ((x = p.match(/^\/api\/admin\/rinnovi\/(\d+)$/))) {
    const r = S.rinnovi.find((q) => q.id === Number(x?.[1]));
    if (!r) return err('Rinnovo non trovato.', 404);
    if (r.stato !== 'da_controllare') return err('Questo rinnovo è già stato deciso.');
    r.stato = b.stato === 'scartato' ? 'scartato' : 'registrato';
    r.deciso = ora();
    r.deciso_da_nome = `${io.nome} ${io.cognome}`;
    return ris({ ok: true });
  }
  // ricevute (change ricevute-direttivo): stesse regole e stesso PDF del Worker, nulla esce dal browser
  if (p.startsWith('/api/admin/ricevute')) {
    if (!valoriFunzioni(S.funzioni).ricevute) return err('Non trovato', 404);
    return rispondiRicevute(p, m, b, corpo, `${io.nome} ${io.cognome}`);
  }
  if (p === '/api/admin/impostazioni/paypal') {
    if (m === 'GET') return ris({ nome: S.paypalNome, attivo: valoriFunzioni(S.funzioni).paypal });
    const t = s(b.nome);
    const nome = t ? nomePaypal(t) : '';
    if (nome === null)
      return err('Il nome paypal.me può avere solo lettere e numeri, fino a 20 (oppure incolla il link).');
    S.paypalNome = nome || null;
    return ris({ nome: S.paypalNome });
  }
  if (p === '/api/admin/impostazioni/funzioni') {
    if (!eFunzione(b.chiave)) return err('Funzione sconosciuta.');
    const chiave = PREFISSO_FUNZIONE + b.chiave;
    S.funzioni = [...S.funzioni.filter((f) => f.chiave !== chiave), { chiave, valore: b.acceso ? '1' : '0' }];
    return ris({ funzioni: valoriFunzioni(S.funzioni) });
  }
  if (p === '/api/admin/impostazioni/stagioni') {
    if (m !== 'GET') {
      const c = controllaCalendario(b.calendario);
      if ('errore' in c) return err(c.errore);
      S.stagioni = c.calendario;
    }
    const cal = calendarioStagioni(S.stagioni);
    return ris({ calendario: cal, oggi: oggiS(), attiva: ricorrenzaDelGiorno(oggiS(), cal)?.chiave ?? null });
  }
  if (p === '/api/admin/avvisi-tecnici') {
    if (m !== 'GET') {
      const c = controllaAvvisiTecnici(b);
      if ('errore' in c) return err(c.errore);
      S.avvisiTecnici = c.dati;
    }
    return ris({ ...S.avvisiTecnici, oggi: oggiS(), riserva: ['associazione@esempio.it'] });
  }
  if (p === '/api/admin/calendario-direttivo') {
    if (m !== 'GET') {
      const c = controllaCalendarioDirettivo(b);
      if ('errore' in c) return err(c.errore);
      S.calendarioDirettivo = c.dati;
    }
    const uscite = S.eventi.filter((e) => e.data >= oggiS() && !e.bozza && e.stato !== 'annullata').length;
    return ris({
      ...S.calendarioDirettivo,
      configurato: true,
      uscite,
      in_calendario: S.calendarioDirettivo.calendario ? uscite : 0,
      errore: null,
    });
  }
  if (p === '/api/admin/impostazioni/email') {
    if (m !== 'GET') {
      const c = controllaLimiteEmail(b.limite);
      if ('errore' in c) return err(c.errore);
      S.limiteEmail = c.limite;
    }
    return ris({ limite: S.limiteEmail, inviate_24h: 38, in_coda: 0 });
  }
  if (p === '/api/admin/impostazioni/quiz') {
    S.quizPulsante = Boolean(b.acceso);
    return ris({ quizPulsante: S.quizPulsante });
  }
  if (p === '/api/admin/richieste') return ris(S.richieste);
  if ((x = p.match(/^\/api\/admin\/richieste\/(\d+)\/aics$/))) {
    const r = trova(S.richieste, x[1]);
    if (!r) return err('Richiesta non trovata.', 404);
    if (b.azione === 'fatto') r.aics = new Date().toISOString().replace('T', ' ').slice(0, 19);
    if (b.azione === 'annulla') r.aics = null;
    return ris({ ok: true, aics: r.aics ?? null });
  }
  if (p.match(/^\/api\/admin\/richieste\/\d+\/foglio$/))
    return ris({ ok: false, errore: 'foglio non configurato (anteprima)' });
  if ((x = p.match(/^\/api\/admin\/richieste\/(\d+)\/(approva|rifiuta)$/))) {
    const r = trova(S.richieste, x[1]);
    if (!r) return err('Richiesta non trovata.', 404);
    if (x[2] === 'rifiuta') {
      r.stato = 'rifiutata';
      return ris({ ok: true });
    }
    if (S.utenti.some((u) => u.email === r.email)) return err('Esiste già un socio con questa email.');
    r.stato = 'approvata';
    S.utenti.push(
      socio({
        id: ++S.nid,
        email: r.email,
        nome: r.nome,
        cognome: r.cognome,
        telefono: r.telefono,
        tessera: r.tessera === 'sostenitore' ? 'sostenitore' : 'partecipante',
        cambio_password: 1,
      }),
    );
    return ris({ ok: true, email: r.email, nome: r.nome, password: pw(), id: S.nid });
  }
  // traccia GPX (change traccia-gpx): nell'anteprima il file non si salva, il link resta finto
  if (p === '/api/admin/tracce') return ris({ ok: true, url: '/tracce/anteprima.gpx' });
  // foto non usate finte (change manutenzione-codice): foto del sito al posto di quelle dell'archivio R2
  if (p === '/api/admin/foto-non-usate') {
    const foto = S.fotoNonUsate.map((nome, i) => ({
      nome,
      url: `/img/${nome.replace(/\.jpg$/, '')}-800.jpg`,
      dimensione: 420_000 + i * 90_000,
      caricata: new Date(Date.now() - (40 + i * 12) * 86_400_000).toISOString(),
    }));
    return ris({ configurato: true, foto, totale: foto.length, spazio: foto.reduce((s, f) => s + f.dimensione, 0) });
  }
  if ((x = p.match(/^\/api\/admin\/foto\/([a-z0-9-]+\.(?:jpg|png|webp))$/)) && m === 'DELETE') {
    const nome = x[1];
    if (!S.fotoNonUsate.includes(nome ?? '')) return err('Foto non trovata.');
    S.fotoNonUsate = S.fotoNonUsate.filter((f) => f !== nome);
    return ris({ ok: true });
  }
  if (p === '/api/admin/foto')
    return corpo instanceof Blob ? ris({ ok: true, url: URL.createObjectURL(corpo) }) : err('Foto non valida.');
  if (p === '/api/admin/consumi') return ris(consumiFinti());
  // copie settimanali del database (change copie-database): due copie finte, Drive collegato
  if (p === '/api/admin/copie-database') {
    const giorno = (n: number) => new Date(Date.now() - n * 86_400_000);
    const nome = (d: Date) => `tre-quinti-db-${d.toISOString().slice(0, 10)}.sql.gz`;
    return ris({
      r2: [3, 10].map((n) => ({ nome: nome(giorno(n)), dimensione: 1_840_000, data: giorno(n).toISOString() })),
      drive: { configurato: true, esito: { quando: giorno(3).toISOString(), file: nome(giorno(3)) } },
      avviso: false,
    } satisfies StatoCopie);
  }
  if (p === '/api/admin/consumi-github')
    return ris({
      configurato: true,
      aggiornato: new Date().toISOString(),
      minuti: 1240,
      spesa: 0,
    } satisfies ConsumiGithub);
  // scheda Foglio soci (change sincronizzazione-soci): un foglio inventato già collegato
  if (p === '/api/admin/copia-fogli') {
    const adesso = new Date().toISOString().slice(0, 19).replace('T', ' ');
    if (m === 'POST') S.copiaFogli = adesso;
    return ris({ configurato: true, ultima: S.copiaFogli ?? adesso, tentativo: S.copiaFogli ?? adesso });
  }
  // storico delle presenze (change storico-presenze): anteprima e importazione simulate, dati inventati
  if (p === '/api/admin/storico-presenze/anteprima')
    return ris({
      escursioni: [
        {
          data: giorno(-60),
          giorni: 1,
          titolo: 'Il Giro del Diavolo',
          km: 11,
          dislivello: 650,
          evento: { id: 1, titolo: 'Il Giro del Diavolo' },
          diverso: null,
          partecipanti: 6,
          abbinati: 5,
        },
        {
          data: giorno(-40),
          giorni: 2,
          titolo: 'Traversata di prova',
          km: 22,
          dislivello: 950,
          evento: null,
          diverso: null,
          partecipanti: 4,
          abbinati: 3,
        },
      ],
      presenze: 12,
      abbinate: 8,
      nuoviEventi: 1,
      daScegliere: [
        {
          chiave: 'luca prova',
          nome: 'Luca Prova',
          righe: 2,
          candidati: S.utenti
            .filter((u) => u.nome === 'Luca')
            .map((u) => ({ id: u.id, nome: `${u.nome} ${u.cognome}`, attivo: u.attivo, numero_tessera: null })),
        },
        { chiave: 'amico ospite', nome: 'Amico Ospite', righe: 1, candidati: [] },
      ],
      scartate: 0,
    });
  if (p === '/api/admin/storico-presenze/importa')
    return ris({ salvate: 8, giaPresenti: 0, nuoviEventi: 1, saltati: 1, daControllare: 1 });
  if (p === '/api/admin/foglio-soci')
    return ris({
      configurato: true,
      ultima: ultimaSincro(),
      modifiche: modificheFoglio,
      // dati inventati: un socio senza data di scadenza nel foglio (change strumenti-direttivo)
      avvisi: {
        colonneMancanti: [],
        senzaScadenza: ['n° 128'],
        senzaQuota: S.utenti
          .filter((u) => u.attivo && u.socio !== 0 && u.quota_anno == null)
          .map((u) => (u.numero_tessera ? `n° ${u.numero_tessera}` : `${u.nome} ${u.cognome}`)),
      },
    });
  if (p === '/api/admin/foglio-soci/sincronizza') return ris(ultimaSincro());
  if ((x = p.match(/^\/api\/admin\/modifiche-foglio\/(\d+)\/(approva|rifiuta)$/))) {
    const id = Number(x[1]);
    modificheFoglio = modificheFoglio.filter((mf) => mf.id !== id);
    return ris({ ok: true });
  }
  if (p === '/api/admin/pagine')
    return ris(
      S.eventi
        .filter((e) => (e.pagina_bozza ?? e.pagina ?? []).length)
        .map((e) => ({
          id: e.id,
          titolo: e.titolo,
          tipo: e.tipo,
          data: e.data,
          pagina_pubblicata: e.pagina_pubblicata ?? 0,
        })),
    );
  // il pannello vede anche il contatto del giorno (change giorno-uscita-zaino)
  const conContatto = (e: Ev) => ({ ...pub(e), contatto_giorno: e.contatto_giorno ?? null });
  // elenco del pannello con le bozze (change uscite-guidate)
  if (p === '/api/admin/eventi' && m === 'GET')
    return ris(
      (b.passate
        ? S.eventi.toSorted((a, c) => c.data.localeCompare(a.data))
        : S.eventi.filter((e) => e.data >= oggiS()).sort((a, c) => a.data.localeCompare(c.data))
      ).map(conContatto),
    );
  // crea o riprova il foglio degli iscritti (change fogli-iscritti-uscite): nell'anteprima riesce sempre, tranne le bozze
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/foglio$/)) && m === 'POST') {
    const e = trova(S.eventi, x[1]);
    if (!e) return err('Uscita non trovata.', 404);
    if (e.bozza) return err("Pubblica prima l'uscita: il foglio iscritti si crea solo per le uscite pubblicate.");
    foglioRiprovato.add(e.id);
    return ris({ ok: true, foglio_id: `anteprima-${e.id}` });
  }
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/pubblica$/))) {
    const e = trova(S.eventi, x[1]);
    if (!e) return err('Uscita non trovata.', 404);
    e.bozza = 0;
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/bozza$/))) {
    const e = trova(S.eventi, x[1]);
    if (!e) return err('Uscita non trovata.', 404);
    return ris({
      blocchi: structuredClone(e.pagina_bozza ?? e.pagina ?? []),
      pubblicata: !!e.pagina_pubblicata,
      pubblicati: e.pagina_pubblicata ? structuredClone(e.pagina ?? []) : null,
      modifiche: !!e.pagina_bozza,
      versione: versioneUscita(e),
      in_modifica: null,
    });
  }
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/versioni$/))) {
    if (!trova(S.eventi, x[1])) return err('Uscita non trovata.', 404);
    return elencoVersioni('uscita', x[1] ?? '');
  }
  // bozza separata dalla pagina pubblicata, come nel Worker (src/worker/rotte/pagine.ts, rottePagineUscite)
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/pagina\/(bozza|pubblica|scarta|nascondi)$/))) {
    const e = trova(S.eventi, x[1]);
    if (!e) return err('Uscita non trovata.', 404);
    if (x[2] !== 'nascondi' && b.versione !== versioneUscita(e)) return err(ALTRI, 409);
    if (x[2] === 'bozza') {
      const blocchi = pulisciBlocchi(b.blocchi);
      const uguale = !!e.pagina && JSON.stringify(blocchi) === JSON.stringify(e.pagina);
      e.pagina_bozza = uguale ? null : blocchi;
      return ris({ ok: true, blocchi, versione: versioneUscita(e), modifiche: !uguale });
    }
    if (x[2] === 'pubblica') {
      const blocchi = e.pagina_bozza ?? e.pagina ?? [];
      const { errori } = controllaPagina(blocchi);
      if (errori[0]) return err(`Prima di pubblicare sistema: ${errori[0].testo}.`);
      e.pagina = blocchi;
      e.pagina_bozza = null;
      e.pagina_pubblicata = 1;
      salvaVersione('uscita', String(e.id), e.titolo, blocchi, b.nota);
    } else if (x[2] === 'scarta') {
      if (!e.pagina) return err('Questa pagina non è mai stata pubblicata: non c’è una versione a cui tornare.');
      e.pagina_bozza = null;
    } else e.pagina_pubblicata = 0;
    return ris({ ok: true, versione: versioneUscita(e) });
  }
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/pagina$/))) {
    const e = trova(S.eventi, x[1]);
    if (!e) return err('Uscita non trovata.', 404);
    e.pagina = (Array.isArray(b.blocchi) ? b.blocchi : []) as Blocco[];
    e.pagina_pubblicata = b.pubblicata ? 1 : 0;
    return ris({ ok: true, blocchi: e.pagina });
  }
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/iscritti$/))) {
    const id = Number(x[1]);
    return ris(
      S.iscrizioni
        .filter((i) => i.evento_id === id)
        .map((i) => {
          const u = S.utenti.find((u) => u.id === i.utente_id);
          return {
            id: i.id,
            nome: u ? u.nome + ' ' + u.cognome : i.nome_ospite,
            telefono: u ? u.telefono : i.telefono_ospite,
            email: u ? u.email : i.email_ospite,
            ospite: u ? 0 : 1,
            auto: i.auto,
            posti_auto: i.posti_auto,
            note: i.note,
            in_attesa: i.in_attesa ?? 0,
            posizione: posizione(i),
            subentrato: i.subentrato ?? null,
            conferma_entro: i.conferma_entro ?? null,
            da_verificare: i.da_verificare ?? 0,
            verifica_entro: i.verifica_entro ?? null,
            creato: i.creato ?? ora(),
            utente_id: i.utente_id,
            assente: i.assente ?? 0,
            nota_direttivo: i.nota_direttivo ?? null,
            disdetto: i.disdetto ?? null,
            partenza: i.partenza ?? 0,
            passaggio_id: i.passaggio_id ?? null,
            socio: u ? (u.socio ?? 1) : null,
            scadenza: u?.scadenza ?? null,
            quota_anno: u?.quota_anno ?? null,
            numero_tessera: u?.numero_tessera ?? null,
            ritrovo_abituale: u?.ritrovo_abituale ?? null,
            avatar: u?.avatar ?? null,
            zona_partenza: u?.zona_partenza ?? null,
            emergenza_nome: u?.emergenza_nome ?? null,
            emergenza_telefono: u?.emergenza_telefono ?? null,
            passaggio_abituale: u?.passaggio_abituale ?? null,
            uscite_fatte: S.iscrizioni.filter(
              (k) =>
                (u ? k.utente_id === u.id : k.email_ospite === i.email_ospite) &&
                !k.in_attesa &&
                !k.disdetto &&
                (S.eventi.find((e) => e.id === k.evento_id)?.data ?? '9') < oggiS(),
            ).length,
          };
        })
        .sort((a, c) => a.in_attesa - c.in_attesa || Number(!!a.disdetto) - Number(!!c.disdetto)),
    );
  }
  if (p === '/api/admin/eventi') {
    const e = evento({
      id: b.id ? Number(b.id) : ++S.nid,
      titolo: s(b.titolo),
      tipo: b.tipo === 'evento' ? 'evento' : 'escursione',
      data: s(b.data),
      ora: s(b.ora) || null,
      ritrovo: s(b.ritrovo) || null,
      difficolta: s(b.difficolta) || null,
      km: n(b.km),
      dislivello: n(b.dislivello),
      descrizione: s(b.descrizione) || null,
      posti: n(b.posti),
      prezzo: n(b.prezzo),
      aperto_non_soci: b.aperto_non_soci ? 1 : 0,
      scadenza: s(b.scadenza) || null,
      lista_attesa: b.lista_attesa === 'tutti' || b.lista_attesa === 'soci' ? b.lista_attesa : 'no',
      conferma_subentro: b.conferma_subentro ? 1 : 0,
    });
    // apertura delle iscrizioni: cambia solo se la richiesta la porta (change avvisami-iscrizioni)
    const apre = b.iscrizioni_dal === undefined ? undefined : romaInUtc(b.iscrizioni_dal);
    // contatto del giorno: cambia solo se la richiesta lo porta (change giorno-uscita-zaino)
    const contatto = b.contatto_giorno === undefined ? undefined : s(b.contatto_giorno).slice(0, 120) || null;
    const bozza = b.bozza === undefined || b.bozza === null ? undefined : b.bozza ? 1 : 0;
    // box del percorso (change uscita-dalle-box): salvate e riportate nella pagina
    const percorso =
      b.percorso_dati && typeof b.percorso_dati === 'object' ? leggiPercorso(b.percorso_dati) : undefined;
    const box = (x: Ev, percorso: DatiBox['percorso']): DatiBox => ({
      descrizione: x.descrizione ?? '',
      ritrovo: x.ritrovo ?? '',
      ora: x.ora ?? '',
      durata: '',
      percorso,
    });
    const vecchio = S.eventi.find((x) => x.id === e.id);
    if (b.id && !vecchio) return err('Uscita non trovata.', 404);
    if (vecchio) {
      if (bozza && nIsc(vecchio.id)) return err("L'uscita ha già degli iscritti: non può tornare bozza.");
      Object.assign(vecchio, {
        ...e,
        pagina:
          percorso && vecchio.pagina
            ? riallineaPagina(vecchio.pagina, box(vecchio, leggiPercorso(vecchio.percorso_dati)), box(e, percorso))
            : vecchio.pagina,
        percorso_dati: percorso ? JSON.stringify(percorso) : vecchio.percorso_dati,
        pagina_pubblicata: vecchio.pagina_pubblicata,
        bozza: bozza ?? vecchio.bozza ?? 0,
        contatto_giorno: contatto === undefined ? vecchio.contatto_giorno : contatto,
        iscrizioni_dal: apre === undefined ? vecchio.iscrizioni_dal : apre,
      });
    } else {
      const pagina = Array.isArray(b.pagina) ? (b.pagina as Blocco[]) : [];
      S.eventi.push({
        ...e,
        percorso_dati: percorso ? JSON.stringify(percorso) : null,
        bozza: bozza ?? 0,
        pagina,
        pagina_pubblicata: pagina.length ? 1 : 0,
        contatto_giorno: contatto ?? null,
        iscrizioni_dal: apre ?? null,
      });
    }
    promuovi(e.id);
    return ris({ ok: true, id: e.id });
  }
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)$/))) {
    S.eventi = S.eventi.filter((e) => String(e.id) !== x?.[1]);
    VERSIONI = VERSIONI.filter((v) => v.tipo !== 'uscita' || v.rif !== x?.[1]);
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/admin\/iscrizioni\/(\d+)\/conferma$/))) {
    const i = trova(S.iscrizioni, x[1]);
    if (i) Object.assign(i, { conferma_entro: null, da_verificare: 0, verifica_entro: null });
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/admin\/iscrizioni\/(\d+)$/))) {
    const tolta = S.iscrizioni.find((i) => String(i.id) === x?.[1]);
    S.iscrizioni = S.iscrizioni.filter((i) => i !== tolta);
    if (tolta && !tolta.in_attesa) promuovi(tolta.evento_id);
    return ris({ ok: true });
  }
  // strumenti del direttivo (change strumenti-direttivo)
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/stato$/))) {
    const e = trova(S.eventi, x[1]);
    if (!e) return err('Uscita non trovata.', 404);
    const prima = e.stato;
    e.stato = b.stato === 'rimandata' || b.stato === 'annullata' ? b.stato : '';
    // avvisi email agli iscritti, spediti subito nell'anteprima (change avvisi-email-iscritti)
    const avvisati =
      e.stato && e.stato !== prima ? S.iscrizioni.filter((i) => i.evento_id === e.id && !i.disdetto).length : 0;
    avvisiEmail.set(e.id, (avvisiEmail.get(e.id) ?? 0) + avvisati);
    return ris({ ok: true, stato: e.stato, avvisati });
  }
  // comunicazioni inviate dal sito, "spedite" subito nell'anteprima (change comunicazioni-dal-sito)
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/comunicazioni(\/continua)?$/))) {
    const id = Number(x[1]);
    if (x[2]) return ris({ in_coda: 0 });
    const persone = destinatariComunicazione(id);
    if (m === 'POST') {
      if (!valoriFunzioni(S.funzioni).comunicazioni_sito) return err("L'invio dal sito è spento.", 403);
      const oggetto = s(b.oggetto).trim();
      const testo = s(b.testo).trim();
      if (!oggetto || !testo) return err("Scrivi l'oggetto e il testo.", 400);
      if (!persone.length) return err('Nessun iscritto con un indirizzo email a cui scrivere.', 400);
      const elenco = comunicazioniInviate.get(id) ?? [];
      elenco.unshift({
        id: elenco.length + 1,
        creato: new Date().toISOString().slice(0, 19).replace('T', ' '),
        oggetto,
        autore: nomeIo() ?? '',
        inviate: persone.length,
        in_coda: 0,
        errori: 0,
        saltate: 0,
      });
      comunicazioniInviate.set(id, elenco);
      // modello Annullamento su un'uscita in programma: l'uscita passa ad Annullata (change annullamento-che-annulla)
      const e = trova(S.eventi, x[1]);
      const stato_uscita = (b.segna === 'annullata' || b.segna === 'rimandata') && e && !e.stato ? b.segna : null;
      if (stato_uscita && e) e.stato = stato_uscita;
      return ris({ ok: true, id: elenco.length, destinatari: persone.length, stato_uscita });
    }
    return ris({
      attiva: valoriFunzioni(S.funzioni).comunicazioni_sito,
      configurato: true,
      margine: 400,
      per_invio: 15,
      destinatari: persone,
      inviate: comunicazioniInviate.get(id) ?? [],
    } satisfies StatoComunicazioni);
  }
  // registro presenze (change registro-presenze)
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/presenze$/))) {
    const e = trova(S.eventi, x[1]);
    if (!e) return err('Uscita non trovata.', 404);
    const validi = () => S.iscrizioni.filter((i) => i.evento_id === e.id && !i.in_attesa && !i.disdetto);
    if (m === 'POST') {
      if (e.data > oggiS()) return err("Le presenze si segnano dal giorno dell'uscita.");
      if (b.tutti_presenti === true) for (const i of validi()) i.assente = 0;
      if (b.a_posto === true) presenzeControllate.set(e.id, { controllate: ora(), da: 'Mario Rossi' });
      const ore = Number(String(b.ore ?? '').replace(',', '.'));
      if (b.a_posto === true && ore > 0 && ore <= 48) e.ore = ore;
    }
    const c = presenzeControllate.get(e.id);
    const wrapped = e.tipo === 'escursione' && !e.stato && !!valoriFunzioni(S.funzioni).wrapped;
    const presenti = validi().filter((i) => !i.assente).length;
    return ris({
      attivo: e.data <= oggiS(),
      controllate: c?.controllate ?? null,
      da: c?.da ?? null,
      validi: validi().length,
      presenti,
      wrapped,
      ore: e.ore ?? null,
      foglio: m === 'POST' && b.a_posto === true && wrapped ? { scritte: presenti } : null,
    });
  }
  // card "Presenze al ritrovo" (change uscita-senza-rete): solo nomi delle uscite di oggi
  if (p === '/api/admin/presenze-oggi') {
    if (!valoriFunzioni(S.funzioni).uscita_offline) return ris([]);
    return ris(
      S.eventi
        .filter((e) => !e.bozza && !e.stato && nIsc(e.id) > 0 && e.data === oggiS())
        .map((e) => ({
          id: e.id,
          titolo: e.titolo,
          ora: e.ora ?? null,
          ritrovo: e.ritrovo ?? null,
          iscritti: S.iscrizioni
            .filter((i) => i.evento_id === e.id && !i.in_attesa && !i.disdetto)
            .map((i) => {
              const u = S.utenti.find((x) => x.id === i.utente_id);
              return { id: i.id, nome: u ? `${u.nome} ${u.cognome}` : (i.nome_ospite ?? ''), presente: !i.assente };
            })
            .sort((a, z) => a.nome.localeCompare(z.nome)),
          ...(valoriFunzioni(S.funzioni).presenze_diretta ? { diretta: dirette.get(e.id) ?? statoVuoto(oggiS()) } : {}),
        })),
    );
  }
  // l'anteprima non ha WebSocket: la card resta "Non in diretta" con i dati che ha (change presenze-in-diretta)
  if (/^\/api\/admin\/eventi\/\d+\/diretta$/.test(p)) return err('Serve un WebSocket.', 426);
  // arrivi e "Partiamo" della card in diretta (change presenze-in-diretta)
  const arrivi = /^\/api\/admin\/eventi\/(\d+)\/(arrivi|partiamo)$/.exec(p);
  if (arrivi && m === 'POST') {
    const f = valoriFunzioni(S.funzioni);
    if (!f.uscita_offline || !f.presenze_diretta) return err('Non trovato.', 404);
    const id = Number(arrivi[1]);
    const e = S.eventi.find((x) => x.id === id && x.data === oggiS() && !x.bozza && !x.stato);
    if (!e) return err('Gli arrivi si segnano solo il giorno dell’uscita.');
    const s0 = dirette.get(id) ?? statoVuoto(oggiS());
    const da = nomeBreve(S.io?.nome ?? '', S.io?.cognome ?? '');
    const quando = typeof b.quando === 'number' ? b.quando : Date.now();
    const valide = S.iscrizioni.filter((i) => i.evento_id === id && !i.in_attesa && !i.disdetto);
    if (arrivi[2] === 'partiamo') {
      const s = s0.partiti ? s0 : { ...s0, partiti: { da, quando: Math.min(quando, Date.now()) } };
      dirette.set(id, s);
      for (const i of valide) i.assente = s.arrivi[i.id]?.arrivato ? 0 : 1;
      return ris(s);
    }
    if (s0.partiti) return err('Siete già partiti: per correggere usa il registro completo.', 409);
    const isc = valide.find((i) => i.id === b.iscrizione);
    if (!isc) return err('Questo iscritto non ha il posto in questa uscita.');
    const s = applicaTocco(s0, isc.id, { arrivato: b.arrivato === true, da, quando }, Date.now());
    dirette.set(id, s);
    return ris(s);
  }
  if (p === '/api/admin/presenze-da-segnare') {
    if (!valoriFunzioni(S.funzioni).promemoria_presenze) return ris([]);
    const da = giorno(-14);
    return ris(
      S.eventi
        .filter(
          (e) =>
            !e.bozza &&
            !e.stato &&
            e.data <= oggiS() &&
            e.data >= da &&
            !presenzeControllate.has(e.id) &&
            nIsc(e.id) > 0,
        )
        .sort((a, c) => c.data.localeCompare(a.data))
        .map(pub),
    );
  }
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/avvisi-email$/)))
    return ris({ configurato: true, inviati: avvisiEmail.get(Number(x[1])) ?? 0, in_coda: 0, errori: 0 });
  if ((x = p.match(/^\/api\/admin\/iscrizioni\/(\d+)\/direttivo$/))) {
    const i = trova(S.iscrizioni, x[1]);
    if (!i) return err('Iscrizione non trovata.', 404);
    if (b.presente !== undefined) {
      const e = S.eventi.find((e) => e.id === i.evento_id);
      if (e && e.data > oggiS()) return err("Le presenze si segnano dal giorno dell'uscita.");
      i.assente = b.presente ? 0 : 1;
    }
    if (b.nota_direttivo !== undefined) i.nota_direttivo = s(b.nota_direttivo).trim() || null;
    if (b.partenza !== undefined) i.partenza = b.partenza ? 1 : 0;
    if (b.passaggio_id !== undefined) i.passaggio_id = n(b.passaggio_id);
    if (b.disdetto !== undefined) {
      const prima = i.disdetto;
      i.disdetto = b.disdetto ? (prima ?? ora()) : null;
      if (b.disdetto && !prima && !i.in_attesa) promuovi(i.evento_id);
    }
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/admin\/eventi\/(\d+)\/avvisi$/))) {
    const e = trova(S.eventi, x[1]);
    if (!e) return err('Uscita non trovata.', 404);
    const righe = S.iscrizioni
      .filter((i) => i.evento_id === e.id && !i.in_attesa && !i.disdetto)
      .map((i) => {
        const u = S.utenti.find((u) => u.id === i.utente_id);
        const diSocio = u ? null : S.utenti.find((x) => x.email === i.email_ospite);
        return {
          id: i.id,
          nome: u ? `${u.nome} ${u.cognome}` : (i.nome_ospite ?? ''),
          utente_id: i.utente_id,
          email: u ? u.email : (i.email_ospite ?? null),
          socio: u ? (u.socio ?? 1) : null,
          scadenza: u?.scadenza ?? null,
          quota_anno: u?.quota_anno ?? null,
          tessera_consegnata: u?.tessera_consegnata ?? null,
          email_di_socio: diSocio ? diSocio.attivo : null,
        };
      });
    return ris(avvisiUscita(righe, e.data, oggiS()));
  }
  if ((x = p.match(/^\/api\/admin\/soci\/(\d+)\/scheda$/))) {
    const u = trova(S.utenti, x[1]);
    if (!u) return err('Socio non trovato.', 404);
    if (b.tessera_preparata !== undefined) {
      u.tessera_preparata = b.tessera_preparata ? 1 : 0;
      if (!b.tessera_preparata) u.tessera_consegnata = 0;
    }
    if (b.tessera_consegnata !== undefined) {
      u.tessera_consegnata = b.tessera_consegnata ? 1 : 0;
      if (b.tessera_consegnata) u.tessera_preparata = 1;
    }
    if (b.nota !== undefined) u.nota = s(b.nota).trim() || null;
    if (b.ritrovo_abituale !== undefined) u.ritrovo_abituale = s(b.ritrovo_abituale).trim() || null;
    if (b.passaggio_abituale !== undefined) u.passaggio_abituale = n(b.passaggio_abituale);
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/admin\/soci\/(\d+)\/solleciti$/))) {
    const u = trova(S.utenti, x[1]);
    if (!u) return err('Socio non trovato.', 404);
    u.sollecito_data = ora();
    u.sollecito_canale = s(b.canale);
    u.sollecito_autore = 'Demo Direttivo';
    return ris({ ok: true });
  }
  if (p === '/api/admin/solleciti/gruppo') {
    const ids = Array.isArray(b.ids) ? b.ids.map(Number) : [];
    for (const u of S.utenti.filter((u) => ids.includes(u.id))) {
      u.sollecito_data = ora();
      u.sollecito_canale = 'email_gruppo';
      u.sollecito_autore = 'Demo Direttivo';
    }
    return ris({ ok: true, registrati: ids.length });
  }
  // livelli, badge e sfide del direttivo (change livelli-badge-sfide)
  if (p === '/api/admin/gioco') {
    const a = new Date().getFullYear();
    return ris({
      badge: GIOCO.badge.map((b) => ({ ...b, assegnati: GIOCO.ric.filter((r) => r.badge_id === b.id).length })),
      anno: a,
      obiettivo: GIOCO.obiettivi.get(`gioco:obiettivo:${a}`) ?? null,
      mesi: Array.from(
        { length: 12 },
        (_, i) => GIOCO.obiettivi.get(`gioco:mese:${a}-${String(i + 1).padStart(2, '0')}`) ?? null,
      ),
    });
  }
  if (p === '/api/admin/badge-speciali' && m === 'POST') {
    if (!s(b.nome).trim()) return err('Scrivi il nome del badge.');
    GIOCO.badge.push({
      id: ++GIOCO.nid,
      nome: s(b.nome).slice(0, 40),
      descrizione: s(b.descrizione),
      icona: s(b.icona),
    });
    return ris({ ok: true, id: GIOCO.nid });
  }
  if ((x = p.match(/^\/api\/admin\/badge-speciali\/(\d+)$/))) {
    const id = Number(x[1]);
    if (m === 'DELETE') {
      const tolti = GIOCO.ric.filter((r) => r.badge_id === id).length;
      GIOCO.badge = GIOCO.badge.filter((b) => b.id !== id);
      GIOCO.ric = GIOCO.ric.filter((r) => r.badge_id !== id);
      return ris({ ok: true, tolti });
    }
    const v = GIOCO.badge.find((b) => b.id === id);
    if (!v) return err('Badge non trovato.', 404);
    Object.assign(v, { nome: s(b.nome).slice(0, 40), descrizione: s(b.descrizione), icona: s(b.icona) });
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/admin\/soci\/(\d+)\/riconoscimenti$/))) {
    const id = Number(x[1]);
    if (m === 'POST') {
      if (!s(b.motivo).trim()) return err('Scrivi il motivo: il socio lo vedrà nella sua area.');
      const badge = n(b.badge);
      const punti = n(b.punti);
      if (badge !== null && GIOCO.ric.some((r) => r.utente_id === id && r.badge_id === badge))
        return err('Il socio ha già questo badge.');
      if (badge === null && (punti === null || punti < 1 || punti > 500)) return err('I punti vanno da 1 a 500.');
      GIOCO.ric.push({
        id: ++GIOCO.nid,
        utente_id: id,
        badge_id: badge,
        punti: badge === null ? punti : null,
        motivo: s(b.motivo).slice(0, 200),
        creato: ora(),
        da: S.io ? `${S.io.nome} ${S.io.cognome.charAt(0)}.` : null,
      });
    }
    return ris(m === 'POST' ? { ok: true, riconoscimenti: riconoscimentiDi(id) } : riconoscimentiDi(id));
  }
  if ((x = p.match(/^\/api\/admin\/riconoscimenti\/(\d+)$/))) {
    GIOCO.ric = GIOCO.ric.filter((r) => r.id !== Number(x?.[1]));
    return ris({ ok: true });
  }
  if (p === '/api/admin/gioco/obiettivi') {
    const a = Number(b.anno);
    const metti = (k: string, v: unknown) => {
      const num = Number(v);
      if (num > 0) GIOCO.obiettivi.set(k, num);
      else GIOCO.obiettivi.delete(k);
    };
    metti(`gioco:obiettivo:${a}`, b.obiettivo);
    const mesi = Array.isArray(b.mesi) ? (b.mesi as unknown[]) : [];
    for (let i = 0; i < 12; i++) metti(`gioco:mese:${a}-${String(i + 1).padStart(2, '0')}`, mesi[i]);
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/admin\/soci\/(\d+)\/curriculum$/))) {
    const id = Number(x[1]);
    const oggiIso = oggiS();
    const uscite = S.iscrizioni
      .filter((i) => i.utente_id === id && !i.in_attesa)
      .map((i) => S.eventi.find((e) => e.id === i.evento_id))
      .filter((e): e is Ev => !!e && e.data < oggiIso)
      .map((e) => ({ id: e.id, titolo: e.titolo, data: e.data, km: e.km, dislivello: e.dislivello, ore: e.ore }));
    const u = trova(S.utenti, x[1]);
    return ris({
      uscite,
      // totali dal database (change wrapped-dal-sito)
      totali: {
        ore: uscite.reduce((t, e) => t + (e.ore ?? 0), 0),
        km: uscite.reduce((t, e) => t + (e.km ?? 0), 0),
        disl: uscite.reduce((t, e) => t + (e.dislivello ?? 0), 0),
      },
      emergenza: u?.emergenza_telefono ? { nome: u.emergenza_nome ?? null, telefono: u.emergenza_telefono } : null,
    });
  }
  if (p === '/api/admin/registro')
    return ris({
      pagina: 1,
      altre: false,
      voci: [
        {
          id: 3,
          creato: oggiS() + ' 09:12:00',
          azione: 'tessera',
          oggetto: 'Mario Rossi',
          dettaglio: 'consegnata',
          autore: 'Demo Direttivo',
        },
        {
          id: 2,
          creato: oggiS() + ' 08:40:00',
          azione: 'nota',
          oggetto: 'Anna Bianchi',
          dettaglio: null,
          autore: 'Demo Direttivo',
        },
        {
          id: 1,
          creato: oggiS() + ' 08:05:00',
          azione: 'sollecito',
          oggetto: 'Luca Verdi',
          dettaglio: 'WhatsApp',
          autore: 'Demo Direttivo',
        },
        {
          id: 4,
          creato: '2026-11-04 17:20:00',
          azione: 'vecchia_app',
          oggetto: 'uscita-3|riga 5',
          dettaglio: 'conferma: SI · di Persona Inventata',
          autore: null,
        },
      ],
    });
  if (p === '/api/admin/novita')
    return ris({
      adesso: new Date().toISOString().slice(0, 19).replace('T', ' '),
      iscrizioni: [],
      richieste: 0,
      proposte: 0,
      dati: 0,
      rinnovi: 0,
    });
  if (p === '/api/admin/richieste-dati') return ris(S.richiesteDati);
  if ((x = p.match(/^\/api\/admin\/richieste-dati\/(\d+)\/gestita$/))) {
    const r = S.richiesteDati.find((q) => q.id === Number(x?.[1]) && q.stato === 'aperta');
    if (!r) return err('Richiesta non trovata o già gestita.', 404);
    r.stato = 'gestita';
    r.gestita = new Date().toISOString().slice(0, 19).replace('T', ' ');
    r.gestita_da = `${io.nome} ${io.cognome}`;
    return ris({ ok: true });
  }
  // gradimento finto, più i voti dati nell'anteprima (change gradimento-uscite)
  if (p === '/api/admin/gradimento') {
    const veri = S.eventi
      .filter((e) => S.gradimenti.some((g) => g.evento_id === e.id))
      .map((e) => {
        const g = S.gradimenti.filter((g) => g.evento_id === e.id);
        return {
          id: e.id,
          titolo: e.titolo,
          data: e.data,
          media: Math.round((g.reduce((t, x) => t + x.voto, 0) / g.length) * 10) / 10,
          voti: g.length,
          note: g
            .map((x) => x.nota)
            .filter(Boolean)
            .sort(),
        };
      });
    return ris([
      ...veri,
      {
        id: 9001,
        titolo: 'Monte Esempio',
        data: giorno(-30),
        media: 4.6,
        voti: 9,
        note: ['Bellissima la cresta finale', 'Ritmo giusto, si poteva partire prima'],
      },
      { id: 9002, titolo: 'Colle dei Prati', data: giorno(-60), media: 3.8, voti: 5, note: [] },
    ]);
  }
  if (p === '/api/admin/statistiche')
    return ris({ configurato: true, righe: PRESENZE, anni: [...new Set(PRESENZE.map((r) => r.anno))] });
  // foglio Wrapped (change wrapped-dal-sito): differenze finte, applicate o ignorate tolgono la riga
  if (p === '/api/admin/wrapped/differenze') {
    if (!valoriFunzioni(S.funzioni).wrapped) return ris({ attivo: false, differenze: [] });
    if (m === 'POST') {
      const scelte = Array.isArray(b.scelte) ? (b.scelte as Corpo[]) : [];
      if (!scelte.length) return err('Nessuna scelta.');
      let applicate = 0;
      let ignorate = 0;
      for (const c of scelte) {
        const i = DIFF_WRAPPED.findIndex((d) => d.chiave === c.chiave);
        if (i < 0) continue;
        DIFF_WRAPPED.splice(i, 1);
        if (c.azione === 'ignora') ignorate++;
        else applicate++;
      }
      return ris({ applicate, ignorate, saltate: 0, attivo: true, differenze: DIFF_WRAPPED });
    }
    return ris({ attivo: true, differenze: DIFF_WRAPPED });
  }
  if (p === '/api/admin/wrapped/avviso')
    return ris({ differenze: valoriFunzioni(S.funzioni).wrapped ? DIFF_WRAPPED.length : 0 });
  if (p === '/api/admin/assistente')
    return ris({
      schede: { configurato: true, titolo: 'Schede tecniche (esempio)', righe: SCHEDE },
      statistiche: true,
      uscite: [
        ...[...new Set(PRESENZE.map((r) => `${r.data}|${r.nome}`))].map((k) => {
          const [data = '', nome = ''] = k.split('|');
          return { data, nome, presenti: PRESENZE.filter((r) => r.data === data).length, stato: null };
        }),
        ...S.eventi.map((e) => ({
          data: e.data,
          nome: e.titolo,
          presenti: null,
          stato: e.stato || null,
          iscritti: nIsc(e.id),
        })),
      ],
    });
  if (p === '/api/admin/soci' && m === 'GET')
    return ris(S.utenti.toSorted((a, c) => a.cognome.localeCompare(c.cognome)));
  if (p === '/api/admin/soci') {
    const email = s(b.email).toLowerCase();
    if (perEmail(email)) return err('Esiste già un socio con questa email.');
    S.utenti.push(
      socio({
        id: ++S.nid,
        email,
        nome: s(b.nome),
        cognome: s(b.cognome),
        telefono: s(b.telefono),
        cambio_password: 1,
      }),
    );
    return ris({ ok: true, email, nome: s(b.nome), password: pw(), id: S.nid });
  }
  if ((x = p.match(/^\/api\/admin\/soci\/(\d+)\/collegamenti\/google$/))) {
    const u = trova(S.utenti, x[1]);
    if (!u) return err('Socio non trovato.', 404);
    u.google = 0;
    u.google_email = null;
    u.ha_password = 1;
    u.cambio_password = 1;
    return ris({ ok: true, email: u.email, nome: u.nome, password: pw() });
  }
  // email di primo accesso (change email-primo-accesso): nell'anteprima l'invio è simulato
  const daInvitare = () =>
    S.utenti.filter(
      (u) =>
        u.attivo &&
        u.cambio_password &&
        !u.google &&
        inRegola({ scadenza: u.scadenza ?? null, quota_anno: u.quota_anno }, oggiS()) &&
        u.invito_stato !== 'in_coda' &&
        u.invito_stato !== 'inviato',
    );
  if (p === '/api/admin/inviti')
    return ris({
      configurato: true,
      in_coda: 0,
      inviati_24h: S.utenti.filter((u) => u.invito_stato === 'inviato' && (u.invito_data ?? '') > `${giorno(-1)}`)
        .length,
      errori: 0,
      limite: S.limiteEmail,
      da_invitare: daInvitare().length,
    });
  if (p === '/api/admin/inviti/tutti') {
    const lista = daInvitare();
    if (m === 'GET') return ris({ quanti: lista.length, oggi: lista.length, configurato: true });
    for (const u of lista) Object.assign(u, { invito_stato: 'inviato', invito_data: ora() });
    return ris({ ok: true, in_coda: lista.length });
  }
  // email di prova (change email-di-prova): un indirizzo con "errore" mostra il caso della delega mancante
  if (p === '/api/admin/email-prova') {
    const a = s(b.a);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a)) return err('Scrivi un indirizzo email valido.');
    if (!a.includes('errore')) return ris({ ok: true });
    return ris({
      ok: false,
      passo: 'token',
      codice: 'token-401',
      dettaglio:
        'unauthorized_client: Client is unauthorized to retrieve access tokens using this method, or client not authorized for any of the scopes requested.',
      suggerimento:
        "Google non concede il token: controlla nell'admin Workspace (Sicurezza > Controllo API > Delega a livello di dominio) che l'ID client dell'account di servizio sia autorizzato con lo scope https://www.googleapis.com/auth/gmail.send. Le modifiche possono richiedere qualche minuto.",
    });
  }
  if ((x = p.match(/^\/api\/admin\/soci\/(\d+)\/invito$/))) {
    const u = trova(S.utenti, x[1]);
    if (!u) return err('Socio non trovato.', 404);
    if (!u.attivo || u.google || !u.cambio_password)
      return err('Questo socio ha già un accesso suo, oppure non è attivo: nessuna email inviata.', 409);
    Object.assign(u, { invito_stato: 'inviato', invito_data: ora() });
    return ris({ ok: true, stato: 'inviato' });
  }
  if ((x = p.match(/^\/api\/admin\/soci\/(\d+)\/reset$/))) {
    const u = trova(S.utenti, x[1]);
    if (!u) return err('Socio non trovato.', 404);
    Object.assign(u, { cambio_password: 1, ha_password: 1, google: 0, google_email: null });
    return ris({ ok: true, email: u.email, nome: u.nome, password: pw() });
  }
  // email e unione di una persona (change persone-email-ruoli), con le stesse regole del Worker
  if ((x = p.match(/^\/api\/admin\/soci\/(\d+)\/email(\/principale)?$/))) {
    const u = trova(S.utenti, x[1]);
    if (!u) return err('Socio non trovato.', 404);
    const email = s(b.email).toLowerCase();
    const altre = u.email_altre ?? [];
    if (x[2]) {
      if (!altre.includes(email)) return err('Questa email non è tra le sue email secondarie.', 404);
      u.email_altre = [...altre.filter((e) => e !== email), u.email].sort();
      u.email = email;
    } else if (m === 'DELETE') {
      if (!altre.includes(email))
        return err("Email non trovata tra le secondarie: la principale si toglie dopo averne scelta un'altra.", 404);
      u.email_altre = altre.filter((e) => e !== email);
      if (u.cambio_password) return ris({ ok: true, email: u.email, nome: u.nome, password: pw() });
    } else {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err('Scrivi un indirizzo email valido.');
      const di = perEmail(email);
      if (di === u) return err('Questa email è già sua.');
      if (di) return err("Questa email è già di un'altra persona: se è la stessa, usa Unisci.");
      u.email_altre = [...altre, email].sort();
    }
    return ris({ ok: true });
  }
  if (p === '/api/admin/doppioni-scartati') {
    if (m === 'GET') return ris(S.doppioniScartati);
    if (m === 'DELETE') {
      S.doppioniScartati = [];
      return ris({ ok: true });
    }
    const scelti = (Array.isArray(b.ids) ? b.ids : []).map(n).filter((v): v is number => v !== null);
    const ids = [...new Set(scelti)].sort((i, j) => i - j);
    if (ids.length < 2) return err('Scegli almeno due righe diverse.');
    for (const [i, a] of ids.entries())
      for (const c of ids.slice(i + 1))
        if (!S.doppioniScartati.some((d) => d.a === a && d.b === c)) S.doppioniScartati.push({ a, b: c });
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/admin\/soci\/(\d+)\/unisci$/))) {
    const u = trova(S.utenti, x[1]);
    const a = S.utenti.find((v) => v.id === n(b.altro));
    if (!u || !a || u === a) return err('Scegli due righe diverse.');
    if (a === io)
      return err('Questa è la riga con cui sei collegato: tienila come principale e unisci l’altra dentro di lei.');
    const google = [u.google_email, a.google_email].filter(Boolean).join(', ');
    const quotaAltra = (a.quota_anno ?? 0) > (u.quota_anno ?? 0);
    Object.assign(u, {
      email_altre: [...(u.email_altre ?? []), a.email, ...(a.email_altre ?? [])].sort(),
      ...esitoUnione(u, a),
      socio: u.socio || a.socio ? 1 : 0,
      volontario: u.volontario || a.volontario ? 1 : 0,
      volontario_foglio: u.volontario_foglio || a.volontario_foglio ? 1 : 0,
      quota_anno: quotaAltra ? a.quota_anno : u.quota_anno,
      tessera: quotaAltra ? a.tessera : u.tessera,
      telefono: u.telefono || a.telefono,
      google: google ? 1 : 0,
      google_email: google || null,
      ha_password: u.ha_password || a.ha_password ? 1 : 0,
    });
    S.utenti = S.utenti.filter((v) => v !== a);
    for (const i of S.iscrizioni) if (i.utente_id === a.id) i.utente_id = u.id;
    S.doppioniScartati = S.doppioniScartati.filter((d) => d.a !== a.id && d.b !== a.id);
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/admin\/soci\/(\d+)$/))) {
    const u = trova(S.utenti, x[1]);
    if (!u) return err('Socio non trovato.', 404);
    const ruoli = {
      socio: b.socio === undefined ? u.socio !== 0 : !!b.socio,
      direttivo: b.direttivo === undefined ? u.ruolo === 'direttivo' : !!b.direttivo,
      volontario: b.volontario === undefined ? !!u.volontario : !!b.volontario,
    };
    if (u === io && (!ruoli.direttivo || b.attivo === 0))
      return err('Non puoi togliere a te stesso il ruolo o disattivarti.');
    if (!ruoli.socio && !ruoli.direttivo && !ruoli.volontario) return err('Serve almeno un ruolo.');
    if (b.volontario === false && u.volontario_foglio)
      return err('È nella scheda dei volontari del foglio soci: toglilo da lì e sincronizza.');
    Object.assign(u, {
      tessera: b.tessera ?? u.tessera,
      quota_anno: b.quota_anno === undefined ? u.quota_anno : n(b.quota_anno),
      attivo: b.attivo === undefined ? u.attivo : b.attivo ? 1 : 0,
      disattivato_da: b.attivo === undefined ? u.disattivato_da : b.attivo ? null : 'direttivo',
      socio: ruoli.socio ? 1 : 0,
      ruolo: ruoli.direttivo ? 'direttivo' : 'socio',
      volontario: ruoli.volontario ? 1 : 0,
    });
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/admin\/proposte\/(\d+)\/stato$/))) {
    const pr = S.proposte.find((q) => String(q.id) === x?.[1]);
    const stato = (['nuova', 'pubblicata', 'chiusa', 'realizzata'] as const).find((t) => t === b.stato);
    if (!pr || !stato) return err('Stato non valido.');
    pr.stato = stato;
    pr.deciso = ora();
    return ris({ ok: true, stato });
  }
  if ((x = p.match(/^\/api\/admin\/proposte(?:\/(\d+))?$/))) {
    if (m === 'DELETE') S.proposte = S.proposte.filter((q) => String(q.id) !== x?.[1]);
    return ris(S.proposte.map((q) => ({ ...q, voti: votiDi(q.id) })));
  }
  if ((x = p.match(/^\/api\/admin\/avvisi(?:\/(\d+))?$/))) {
    if (m === 'DELETE') S.avvisi = S.avvisi.filter((q) => String(q.id) !== x?.[1]);
    else S.avvisi.unshift({ id: ++S.nid, titolo: s(b.titolo), testo: s(b.testo), creato: ora() });
    return ris({ ok: true });
  }
  if ((x = p.match(/^\/api\/admin\/documenti(?:\/(\d+))?$/))) {
    if (m === 'DELETE') S.documenti = S.documenti.filter((q) => String(q.id) !== x?.[1]);
    else
      S.documenti.unshift({
        id: ++S.nid,
        titolo: s(b.titolo),
        url: s(b.url),
        categoria: s(b.categoria) || 'Varie',
        creato: ora(),
      });
    return ris({ ok: true });
  }
  return err("Non disponibile nell'anteprima", 404);
}

/** Esito inventato dell'ultima sincronizzazione con il foglio soci. */
function ultimaSincro() {
  return {
    quando: new Date().toISOString().slice(0, 19).replace('T', ' '),
    letti: 42,
    creati: 0,
    aggiornati: 1,
    disattivati: 0,
    scritti: 0,
    volontari: 1,
    scartate: [{ riga: 17, motivo: 'email mancante o non valida' }],
    errore: null,
  };
}

let modificheFoglio = [
  {
    id: 1,
    campo: 'telefono' as const,
    valore: '333 000 0000',
    precedente: '333 111 1111',
    stato: 'in_attesa' as const,
    errore: null,
    nome: 'Giulia',
    cognome: 'Esempio',
    email: 'giulia@esempio.it',
  },
];

/** Consumi inventati per la scheda Consumi (change controllo-consumi), con una voce oltre l'80%. */
function consumiFinti(): Consumi {
  const v = (
    chiave: VoceConsumo['chiave'],
    nome: string,
    uso: number,
    limite: number,
    periodo: VoceConsumo['periodo'],
    unita: VoceConsumo['unita'] = 'numero',
  ): VoceConsumo => ({
    chiave,
    nome,
    uso,
    limite,
    unita,
    periodo,
    percentuale: Math.round((uso / limite) * 1000) / 10,
  });
  return {
    configurato: true,
    aggiornato: new Date().toISOString(),
    voci: [
      v('workers', 'Richieste al sito (Workers)', 3480, 100_000, 'oggi'),
      v('d1_lette', 'Righe lette dal database (D1)', 4_250_000, 5_000_000, 'oggi'),
      v('d1_scritte', 'Righe scritte nel database (D1)', 640, 100_000, 'oggi'),
      v('d1_spazio', 'Spazio del database (D1)', 3_400_000, 5e9, 'totale', 'byte'),
      v('r2_spazio', 'Spazio foto e ricevute (R2)', 1_240_000_000, 10e9, 'totale', 'byte'),
      v('r2_classe_a', 'Caricamenti ed elenchi R2 (classe A)', 1830, 1_000_000, 'mese'),
      v('r2_classe_b', 'Letture R2 (classe B)', 52_400, 10_000_000, 'mese'),
      v('kv_lette', 'Letture KV (collegamenti degli assistenti)', 1_240, 100_000, 'oggi'),
      v('kv_scritte', 'Scritture KV', 36, 1_000, 'oggi'),
      v('kv_cancellate', 'Cancellazioni KV', 4, 1_000, 'oggi'),
      v('kv_elenchi', 'Elenchi KV', 1, 1_000, 'oggi'),
      v('kv_spazio', 'Spazio KV', 48_000, 1e9, 'totale', 'byte'),
    ],
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Ricevute (change ricevute-direttivo)
// ---------------------------------------------------------------------------------------------------------------

const elencoRicevuta = (r: (typeof S.ricevute)[number]): RicevutaElenco => ({
  id: r.id,
  tipo: r.dati.tipo,
  numero: numeroRicevuta(r.dati.numero ?? 0, Number(r.dati.emessa.slice(0, 4)), r.dati.tipo),
  nome: r.dati.nome,
  cognome: r.dati.cognome,
  importo_cent: r.dati.importo_cent,
  emessa: r.dati.emessa,
  mezzo: r.dati.mezzo,
  emessa_da_nome: r.emessa_da_nome,
  annullata: r.dati.annullata ? r.dati.emessa : null,
  annullata_da_nome: r.annullata_da_nome,
  motivo: r.motivo,
});

/** Solo quello che serve della tela del browser: il file gira anche nei test, senza DOM. */
interface TelaFinta {
  width: number;
  height: number;
  getContext(t: '2d'): {
    fillStyle: string;
    strokeStyle: string;
    lineWidth: number;
    lineCap: string;
    fillRect(x: number, y: number, l: number, a: number): void;
    beginPath(): void;
    moveTo(x: number, y: number): void;
    bezierCurveTo(a: number, b: number, c: number, d: number, e: number, f: number): void;
    stroke(): void;
  } | null;
  toBlob(fatto: (b: Blob | null) => void, tipo: string, qualita: number): void;
}

/** Firma disegnata finta per l'anteprima: uno scarabocchio su fondo bianco, mai una firma vera. */
async function firmaFinta(): Promise<Uint8Array<ArrayBuffer> | null> {
  const doc = (globalThis as { document?: { createElement(t: 'canvas'): TelaFinta } }).document;
  if (!doc) return null;
  const tela = doc.createElement('canvas');
  tela.width = 360;
  tela.height = 150;
  const cx = tela.getContext('2d');
  if (!cx) return null;
  cx.fillStyle = '#fff';
  cx.fillRect(0, 0, 360, 150);
  cx.strokeStyle = '#1c2448';
  cx.lineWidth = 5;
  cx.lineCap = 'round';
  cx.beginPath();
  cx.moveTo(20, 110);
  cx.bezierCurveTo(60, 10, 90, 10, 100, 100);
  cx.bezierCurveTo(110, 140, 150, 20, 180, 80);
  cx.bezierCurveTo(200, 120, 230, 40, 260, 90);
  cx.bezierCurveTo(280, 120, 320, 60, 345, 70);
  cx.stroke();
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, 'image/jpeg', 0.9));
  return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
}

async function firmaAnteprima(): Promise<Uint8Array<ArrayBuffer> | null> {
  if (S.ricevuteSenzaFirma) return null;
  S.ricevuteFirma ??= await firmaFinta();
  return S.ricevuteFirma;
}

async function pdfAnteprima(d: DatiRicevuta, anteprima = false): Promise<Uint8Array> {
  const [{ pdfRicevuta }, { infoJpeg }] = await Promise.all([
    import('../../worker/pdf/impagina'),
    import('../../worker/pdf/pdf'),
  ]);
  const f = await firmaAnteprima();
  const i = f ? infoJpeg(f) : null;
  return pdfRicevuta(d, f && i ? { bytes: f, larghezza: i.larghezza, altezza: i.altezza } : null, anteprima);
}

const rispostaPdf = (b: Uint8Array) =>
  // copia in un ArrayBuffer semplice, come vuole Blob

  new Response(new Blob([new Uint8Array(b)], { type: 'application/pdf' }), {
    headers: { 'content-type': 'application/pdf' },
  });

async function rispondiRicevute(
  p: string,
  m: string,
  b: Corpo,
  corpo: BodyInit | null | undefined,
  chi: string,
): Promise<Response> {
  let x: RegExpMatchArray | null;
  const oggiR = oggiS();
  const impostazioni = () => ({
    presidente: S.ricevutePresidente,
    delibera: S.ricevuteDelibera,
    firma: !S.ricevuteSenzaFirma,
  });
  if (p === '/api/admin/ricevute' && m === 'GET') {
    const richiesto = Number(b.anno);
    const anno = richiesto > 2000 ? richiesto : Number(oggiR.slice(0, 4));
    const anni = [...new Set([Number(oggiR.slice(0, 4)), ...S.ricevute.map((r) => Number(r.dati.emessa.slice(0, 4)))])];
    return ris({
      anno,
      anni: anni.sort((a, c) => c - a),
      ricevute: S.ricevute
        .filter((r) => r.dati.emessa.startsWith(String(anno)))
        .sort((a, c) => c.dati.emessa.localeCompare(a.dati.emessa) || c.id - a.id)
        .map(elencoRicevuta),
      impostazioni: impostazioni(),
      oggi: oggiR,
    });
  }
  if ((x = p.match(/^\/api\/admin\/ricevute\/socio\/(\d+)$/))) {
    const u = S.utenti.find((q) => q.id === Number(x?.[1]));
    if (!u) return err('Socio non trovato.', 404);
    // dati anagrafici inventati, come se venissero dal Libro Soci
    return ris({
      id: u.id,
      nome: u.nome,
      cognome: u.cognome,
      numero_tessera: u.numero_tessera ?? null,
      tessera: u.tessera,
      codice_fiscale: u.numero_tessera ? 'RSSMRA80A01H501U' : null,
      indirizzo: u.numero_tessera ? 'Via di Prova 1, 55100 Lucca (LU)' : null,
      avviso: u.numero_tessera
        ? 'Anteprima: codice fiscale e indirizzo sono inventati, sul sito arrivano dal Libro Soci.'
        : 'Il socio non ha un numero di tessera: scrivi a mano codice fiscale e indirizzo.',
    });
  }
  if (p === '/api/admin/ricevute/anteprima' || (p === '/api/admin/ricevute' && m === 'POST')) {
    const e = controllaModulo(b, oggiR);
    if ('errore' in e) return ris(e, 400);
    if (!S.ricevutePresidente) return err('Imposta prima il nome del presidente in "Firma e presidente".');
    const anno = Number(oggiR.slice(0, 4));
    const numero = p.endsWith('/anteprima')
      ? null
      : Math.max(
          0,
          ...S.ricevute
            .filter((r) => r.dati.tipo === e.ok.tipo && r.dati.emessa.startsWith(String(anno)))
            .map((r) => r.dati.numero ?? 0),
        ) + 1;
    const d: DatiRicevuta = {
      ...e.ok,
      numero,
      emessa: oggiR,
      delibera: e.ok.tipo === 'quota' ? S.ricevuteDelibera || null : null,
      presidente: S.ricevutePresidente,
      annullata: false,
    };
    if (numero === null) return rispostaPdf(await pdfAnteprima(d, true));
    const r = { id: ++S.nid, dati: d, emessa_da_nome: chi, motivo: null, annullata_da_nome: null };
    S.ricevute.push(r);
    return ris({ ricevuta: elencoRicevuta(r) });
  }
  if ((x = p.match(/^\/api\/admin\/ricevute\/(\d+)\/pdf$/))) {
    const r = S.ricevute.find((q) => q.id === Number(x?.[1]));
    if (!r) return err('Ricevuta non trovata.', 404);
    return rispostaPdf(await pdfAnteprima(r.dati));
  }
  if ((x = p.match(/^\/api\/admin\/ricevute\/(\d+)\/annulla$/))) {
    const r = S.ricevute.find((q) => q.id === Number(x?.[1]));
    if (!r) return err('Ricevuta non trovata.', 404);
    const motivo = s(b.motivo).trim().slice(0, 200);
    if (!motivo) return ris({ errore: 'Scrivi il motivo dell’annullamento.', campo: 'motivo' }, 400);
    if (r.dati.annullata) return err('Questa ricevuta è già annullata.');
    r.dati = { ...r.dati, annullata: true };
    r.motivo = motivo;
    r.annullata_da_nome = chi;
    return ris({ ok: true });
  }
  if (p === '/api/admin/ricevute/impostazioni') {
    if (m === 'PUT') {
      const presidente = s(b.presidente).trim().slice(0, 80);
      if (!presidente) return ris({ errore: 'Scrivi il nome del presidente.', campo: 'presidente' }, 400);
      S.ricevutePresidente = presidente;
      S.ricevuteDelibera = s(b.delibera).slice(0, 10);
    }
    return ris(impostazioni());
  }
  if (p === '/api/admin/ricevute/firma') {
    if (m === 'GET') {
      const f = await firmaAnteprima();
      return f ? new Response(new Blob([f], { type: 'image/jpeg' })) : err('Nessuna firma.', 404);
    }
    if (m === 'DELETE') {
      S.ricevuteSenzaFirma = true;
      return ris({ firma: false });
    }
    const dati = corpo instanceof Blob ? new Uint8Array(await corpo.arrayBuffer()) : null;
    if (!dati || dati[0] !== 0xff || dati[1] !== 0xd8) return err('La firma deve essere un’immagine JPEG.');
    S.ricevuteFirma = dati;
    S.ricevuteSenzaFirma = false;
    return ris({ firma: true });
  }
  return err('Non trovato', 404);
}
