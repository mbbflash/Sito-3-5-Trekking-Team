// Funzioni non essenziali del sito che il direttivo accende o spegne con un interruttore (change funzioni-attivabili).
// Per aggiungerne una basta una voce qui: compare da sola nella card "Funzioni del sito" del direttivo, in
// /api/impostazioni (campo `funzioni`) e nel frontend con useFunzione(chiave). Il valore si salva nella tabella
// `impostazioni` con chiave `funzione:<chiave>`; finché il direttivo non lo cambia vale `predefinita`.

export interface Funzione {
  /** minuscole, cifre e trattini bassi; non cambiarla dopo la pubblicazione, il valore salvato la usa */
  chiave: string;
  /** nome breve dell'interruttore, come lo legge il direttivo */
  nome: string;
  /** una frase su cosa cambia per chi usa il sito */
  descrizione: string;
  predefinita: boolean;
}

export const FUNZIONI = [
  {
    chiave: 'evento_strumenti',
    nome: 'Calendario, Maps e Condividi nella pagina dell’evento',
    descrizione: 'Pulsanti "Aggiungi al calendario", "Ritrovo su Maps" e "Condividi" sotto il titolo di ogni evento.',
    predefinita: true,
  },
  {
    chiave: 'rinnovo',
    nome: 'Rinnovo della tessera dal sito con ricevuta',
    descrizione:
      'Nel Profilo dei soci la sezione "Quota e rinnovo" per caricare la ricevuta, e in Bacheca l’invito a rinnovare quando la tessera scade.',
    predefinita: true,
  },
  {
    chiave: 'paypal',
    nome: 'Pagamento con PayPal',
    descrizione:
      'Nel modulo di adesione e nel rinnovo il pulsante "Paga con PayPal" (Amici e familiari). Serve il nome paypal.me nella scheda Richieste.',
    predefinita: false,
  },
  {
    chiave: 'guida_prima_uscita',
    nome: 'Guida "La tua prima uscita"',
    descrizione:
      'Pagina /prima-uscita per chi arriva nuovo e link in fondo alle pagine. Spenta, la pagina non si vede; i testi restano salvati.',
    predefinita: true,
  },
  {
    // change anno-con-tre-quinti
    chiave: 'anno_socio',
    nome: 'Il tuo anno con 3/5',
    descrizione: 'Riepilogo personale dell’anno con immagine da condividere, in "I miei eventi" a dicembre e gennaio.',
    predefinita: true,
  },
  {
    // change livelli-badge-sfide
    chiave: 'gioco',
    nome: 'Livelli, badge e sfide',
    descrizione:
      'In "I miei eventi" e in Bacheca livelli, badge, sfide dell’anno e obiettivo di gruppo. Spento, tornano i Traguardi di prima; badge speciali e punti dati dal direttivo restano salvati.',
    predefinita: true,
  },
  {
    chiave: 'gioco_home',
    nome: 'Obiettivo di gruppo in home',
    descrizione:
      'Nella home pubblica la barra dei metri di salita fatti insieme nell’anno, solo totali e senza nomi. Serve anche "Livelli, badge e sfide" acceso e l’obiettivo dell’anno impostato.',
    predefinita: true,
  },
  {
    chiave: 'calendario_personale',
    nome: 'Calendario personale dei soci',
    descrizione:
      'In "I miei eventi" ogni socio può aggiungere al suo calendario solo le uscite a cui è iscritto. Spento, i link già creati smettono di funzionare.',
    predefinita: true,
  },
  {
    chiave: 'traccia_gpx',
    nome: 'Traccia GPX con profilo altimetrico',
    descrizione:
      'Blocco "Traccia GPX" nelle pagine degli eventi: profilo altimetrico, numeri del percorso e file da scaricare. Spento, il blocco non si vede e non si può aggiungere.',
    predefinita: true,
  },
  // change email-conferme-iscrizioni
  {
    chiave: 'email_conferme',
    nome: 'Email di conferma',
    descrizione:
      'Email a chi si iscrive, modifica o cancella l’iscrizione a un’uscita e a chi manda la richiesta di adesione.',
    predefinita: true,
  },
  {
    chiave: 'email_promemoria',
    nome: 'Promemoria la sera prima',
    descrizione: 'Email dalle 17 del giorno prima a chi è iscritto, con ora, ritrovo e link all’uscita.',
    predefinita: true,
  },
  {
    chiave: 'email_calendario',
    nome: 'File per il calendario nelle email',
    descrizione: 'L’email di conferma e quella del posto liberato portano l’uscita da aggiungere al calendario.',
    predefinita: true,
  },
  {
    // change gradimento-uscite
    chiave: 'gradimento',
    nome: 'Gradimento dopo le uscite',
    descrizione:
      'Nei 14 giorni dopo un’uscita chi c’era trova "Com’è andata?" con un voto da 1 a 5; il direttivo vede media e note senza nomi.',
    predefinita: true,
  },
  {
    // change manutenzione-codice
    chiave: 'foto_non_usate',
    nome: 'Foto non usate',
    descrizione:
      'Riquadro in "Pagine del sito" con le foto caricate che nessuna pagina usa più, da eliminare a mano per liberare spazio.',
    predefinita: true,
  },
  {
    // change errori-e-riepilogo
    chiave: 'errori_sito',
    nome: 'Registro e avviso degli errori',
    descrizione:
      'Il sito annota gli errori (senza dati dei soci) e manda un’email al direttivo quando ne compare uno nuovo. Spento, non si registra nulla.',
    predefinita: true,
  },
  {
    chiave: 'riepilogo_settimanale',
    nome: 'Riepilogo settimanale per email',
    descrizione:
      'Il lunedì mattina un’email al direttivo con errori, email non partite, fogli, copie del database e consumi della settimana.',
    predefinita: true,
  },
  {
    // change avvisi-chiavi-in-scadenza
    chiave: 'avvisi_scadenze',
    nome: 'Avvisi per le chiavi in scadenza',
    descrizione:
      'Un’email un mese e una settimana prima che scada una chiave del sito. Chiavi, date e indirizzi si scrivono qui sotto in "Avvisi tecnici". Spento, le email non partono e l’elenco resta.',
    predefinita: true,
  },
  {
    // change comunicazioni-dal-sito
    chiave: 'comunicazioni_sito',
    nome: 'Invio dal sito delle comunicazioni ai partecipanti',
    descrizione:
      'Nella finestra degli iscritti il pulsante "Invia dal sito", che manda il testo a ogni partecipante da "3/5 Trekking Team". Spento restano copia in CCN, posta e Telegram.',
    predefinita: true,
  },
  {
    // change registro-presenze
    chiave: 'promemoria_presenze',
    nome: 'Promemoria presenze dopo l’uscita',
    descrizione:
      'La mattina dopo ogni uscita un’email al direttivo per segnare chi c’era, e la card "Presenze da segnare" nella scheda Uscite. Il registro presenze resta anche da spento.',
    predefinita: true,
  },
  {
    chiave: 'wrapped',
    nome: 'Foglio Wrapped collegato al sito',
    descrizione:
      'A ogni "Presenze a posto" le presenze dei soci vanno da sole nel foglio Tre Quinti Wrapped, e il pannello avvisa se qualcuno cambia il foglio a mano. Accendila dopo aver importato lo storico dal foglio.',
    predefinita: false,
  },
  // change area-soci-nuove-funzioni
  {
    chiave: 'idee_soci',
    nome: 'Idee dei soci da votare',
    descrizione:
      'Le proposte che il direttivo mostra ai soci compaiono in "Proponi", senza il nome di chi le ha scritte, e ogni socio può dare un voto. Spenta, le idee non si vedono; proposte e voti restano salvati.',
    predefinita: true,
  },
  {
    chiave: 'email_novita',
    nome: 'Riepilogo "Nuovi eventi" per email',
    descrizione:
      'Il lunedì mattina un’email con gli eventi pubblicati nella settimana, solo ai soci che l’hanno chiesta nel Profilo e solo se ci sono novità.',
    predefinita: true,
  },
  {
    chiave: 'diario',
    nome: 'Diario delle uscite',
    descrizione:
      'In "I miei eventi" ogni socio scrive una nota privata per le uscite fatte, che legge solo lui. Spento, il diario non si vede; le note restano salvate.',
    predefinita: true,
  },
  {
    chiave: 'porta_amico',
    nome: 'Porta un amico',
    descrizione:
      'In "I miei eventi" un link personale da mandare a un amico; chi invita vede solo quanti amici sono venuti o diventati soci e prende il badge "Cicerone".',
    predefinita: true,
  },
  {
    // change giorno-uscita-zaino
    chiave: 'giorno_uscita',
    nome: 'Il giorno dell’uscita in Bacheca',
    descrizione:
      'Dalle 14 del giorno prima, in cima alla Bacheca di chi è iscritto, ora e ritrovo in grande, Maps, la propria auto e il contatto del giorno.',
    predefinita: true,
  },
  {
    chiave: 'zaino',
    nome: 'Lista dello zaino',
    descrizione:
      'Nella scheda del giorno di un’escursione la lista di cose da portare della stagione, da spuntare. Le liste si scrivono qui sotto in "Lista dello zaino".',
    predefinita: true,
  },
  {
    // change avvisami-iscrizioni
    chiave: 'avvisami',
    nome: 'Avvisami all’apertura delle iscrizioni',
    descrizione:
      'Sugli eventi con "Iscrizioni aperte dal" i soci possono chiedere un’email che parte l’ora prima dell’apertura. Spento, il pulsante sparisce e non partono email; l’ora di apertura vale lo stesso.',
    predefinita: true,
  },
  {
    // change tema-stagionale
    chiave: 'stagioni',
    nome: 'Decorazioni di stagione',
    descrizione:
      'Nella fascia bordeaux in alto lucine a Natale, neve d’inverno, foglie d’autunno e le altre ricorrenze del calendario qui sotto. Ognuno può spegnerle dal suo menu.',
    predefinita: true,
  },
  {
    // change filtri-eventi
    chiave: 'filtri_eventi',
    nome: 'Filtri nella pagina Eventi',
    descrizione:
      'Sopra i prossimi eventi e l’archivio i filtri per titolo, tipo, difficoltà, dislivello, posti liberi e mete nuove per i soci entrati.',
    predefinita: true,
  },
  // change sostienici-donazioni: spenta finché il direttivo non decide come rilasciare le ricevute
  {
    chiave: 'donazioni',
    nome: 'Donazioni (pagina Sostienici)',
    descrizione:
      'Pagina /sostienici con IBAN, causale e agevolazioni fiscali, e link "Sostienici" in fondo alle pagine. Spenta, la pagina non si vede; i testi restano salvati.',
    predefinita: false,
  },
  // change uscita-senza-rete
  {
    chiave: 'uscita_offline',
    nome: 'Uscita senza rete',
    descrizione:
      'Il telefono dei soci iscritti scarica da solo pagina e traccia delle prossime uscite; nella pagina dell’evento "Dove sono?" con il GPS, nella scheda del giorno "Se serve aiuto" e per il direttivo la card "Presenze al ritrovo" che funziona anche senza segnale.',
    predefinita: true,
  },
  // change presenze-in-diretta
  {
    chiave: 'presenze_diretta',
    nome: 'Presenze in diretta',
    descrizione:
      'Nella card "Presenze al ritrovo" (vale con "Uscita senza rete" accesa) si spunta chi arriva e chi del direttivo ha la card aperta vede ogni spunta comparire da sola, con "Ci sono tutti" e "Partiamo", che segna assenti nel registro i non arrivati. Spento, la card torna con tutti presenti di partenza.',
    predefinita: true,
  },
  // change calendario-direttivo
  {
    chiave: 'calendario_direttivo',
    nome: 'Inviti in calendario al direttivo',
    descrizione:
      'Ogni uscita pubblicata finisce in Google Calendar con l’invito agli indirizzi scritti qui sotto in "Calendario del direttivo", e si aggiorna da sola. Spento, gli eventi già creati restano ma non cambiano più.',
    predefinita: true,
  },
  // change connettore-mcp-direttivo
  {
    chiave: 'connettore_mcp',
    nome: 'Connettore per assistenti AI',
    descrizione:
      'Chi è nel direttivo può collegare Claude, ChatGPT o un altro assistente al pannello con il proprio account, dalla card "Connettore per assistenti AI" in Impostazioni. Spento, gli assistenti già collegati smettono di funzionare finché non si riaccende.',
    predefinita: false,
  },
  // change ricevute-direttivo
  {
    chiave: 'ricevute',
    nome: 'Ricevute di donazione e di quota',
    descrizione:
      'Nel pannello del direttivo la voce Soci > Ricevute per emettere a mano le ricevute delle erogazioni liberali e delle quote, in PDF con la firma del presidente. Spenta, la voce non si vede; le ricevute emesse restano salvate.',
    predefinita: false,
  },
] as const satisfies readonly Funzione[];

export type ChiaveFunzione = (typeof FUNZIONI)[number]['chiave'];

/**
 * Gruppi della card "Funzioni del sito" (change direttivo-ordinato): trenta interruttori in fila non si leggevano.
 * Ogni funzione nuova va messa in un gruppo, altrimenti il controllo dei tipi si ferma.
 */
export const GRUPPI_FUNZIONI = [
  'Pagine pubbliche ed eventi',
  'Area soci',
  'Quote e pagamenti',
  'Email ai soci',
  'Strumenti del direttivo',
] as const;
export type GruppoFunzione = (typeof GRUPPI_FUNZIONI)[number];

export const GRUPPO_DI: Record<ChiaveFunzione, GruppoFunzione> = {
  evento_strumenti: 'Pagine pubbliche ed eventi',
  guida_prima_uscita: 'Pagine pubbliche ed eventi',
  gioco_home: 'Pagine pubbliche ed eventi',
  traccia_gpx: 'Pagine pubbliche ed eventi',
  stagioni: 'Pagine pubbliche ed eventi',
  filtri_eventi: 'Pagine pubbliche ed eventi',
  avvisami: 'Pagine pubbliche ed eventi',
  anno_socio: 'Area soci',
  gioco: 'Area soci',
  calendario_personale: 'Area soci',
  gradimento: 'Area soci',
  idee_soci: 'Area soci',
  diario: 'Area soci',
  porta_amico: 'Area soci',
  giorno_uscita: 'Area soci',
  zaino: 'Area soci',
  uscita_offline: 'Area soci',
  rinnovo: 'Quote e pagamenti',
  paypal: 'Quote e pagamenti',
  donazioni: 'Quote e pagamenti',
  ricevute: 'Quote e pagamenti',
  email_conferme: 'Email ai soci',
  email_promemoria: 'Email ai soci',
  email_calendario: 'Email ai soci',
  email_novita: 'Email ai soci',
  comunicazioni_sito: 'Email ai soci',
  foto_non_usate: 'Strumenti del direttivo',
  errori_sito: 'Strumenti del direttivo',
  riepilogo_settimanale: 'Strumenti del direttivo',
  avvisi_scadenze: 'Strumenti del direttivo',
  promemoria_presenze: 'Strumenti del direttivo',
  wrapped: 'Strumenti del direttivo',
  presenze_diretta: 'Strumenti del direttivo',
  calendario_direttivo: 'Strumenti del direttivo',
  connettore_mcp: 'Strumenti del direttivo',
};

export const PREFISSO_FUNZIONE = 'funzione:';

export const eFunzione = (k: unknown): k is ChiaveFunzione => FUNZIONI.some((f) => f.chiave === k);

/** Valori di tutte le funzioni dalle righe salvate (`chiave` con il prefisso, `valore` '1' o '0'). */
export function valoriFunzioni(righe: { chiave: string; valore: string }[]): Record<ChiaveFunzione, boolean> {
  const salvati = new Map(righe.map((r) => [r.chiave, r.valore]));
  return Object.fromEntries(
    FUNZIONI.map((f) => {
      const v = salvati.get(PREFISSO_FUNZIONE + f.chiave);
      return [f.chiave, v === undefined ? f.predefinita : v === '1'];
    }),
  ) as Record<ChiaveFunzione, boolean>;
}
