// Tipi delle righe del database e delle risposte delle API (vedi docs/api.md e schema.sql).

import type { StatoDiretta } from './diretta';

export type Ruolo = 'socio' | 'direttivo';
export type Tessera = 'partecipante' | 'sostenitore';

/** Utente collegato, come restituito da GET /api/me. */
export interface Utente {
  id: number;
  email: string;
  nome: string;
  cognome: string;
  telefono: string | null;
  ruolo: Ruolo;
  cambio_password: number;
  quota_anno: number | null;
  tessera: Tessera;
  /** codice dell'avatar da escursionista, null = iniziali; solo in /api/me (change area-socio-arricchita) */
  avatar?: string | null;
  /** preferenze per le auto del Profilo, per precompilare il modulo di iscrizione (solo in /api/me) */
  auto_abituale?: number;
  posti_abituali?: number | null;
  /** scadenza della tessera dal Libro Soci (AAAA-MM-GG), solo in /api/me (change quota-in-regola) */
  scadenza?: string | null;
  /** 1 = iscritto al Libro Soci, solo in /api/me (change rinnovo-con-ricevuta) */
  socio?: number;
  /** lunghezza minima della password per il ruolo, solo in /api/me (change sessioni-protette) */
  password_minima?: number;
}

/** Una sessione aperta dell'utente, per "Dispositivi collegati" del Profilo (change sessioni-protette). */
export interface SessioneAperta {
  id: number;
  dispositivo: string;
  metodo: 'password' | 'google' | null;
  creata: number | null;
  ultimo_uso: number | null;
  /** true per la sessione del dispositivo in uso */
  questa: boolean;
}

export interface RigaUtente extends Utente {
  hash: string;
  salt: string;
  attivo: number;
  creato: string;
  ha_password: number;
}

/** Metodi di accesso di un socio (change accesso-google): google è l'email del primo account collegato, o null. */
export interface MetodiAccesso {
  password: boolean;
  google: string | null;
  /** email di tutti gli account Google collegati (change persone-email-ruoli) */
  google_tutti: string[];
  /** gli stessi account con il loro id, per scegliere quali togliere (change accessi-chiusi-insieme) */
  google_elenco: { id: number; email: string }[];
  /** email secondarie della persona, oltre alla principale */
  email_altre: string[];
}

/** Risposta di GET /api/me. */
export interface RispostaMe {
  utente: Utente | null;
  /** true se l'accesso con Google è configurato sul sito */
  google: boolean;
  accesso: MetodiAccesso | null;
  /** chiave pubblica di Cloudflare Turnstile per i moduli pubblici, null se il controllo è spento (change moduli-anti-robot) */
  turnstile: string | null;
  /** come è entrato l'utente in questa sessione, null per le sessioni nate prima della change sessioni-protette */
  sessione: { metodo: 'password' | 'google' | null } | null;
}

export interface RigaEvento {
  id: number;
  titolo: string;
  tipo: 'escursione' | 'evento';
  data: string;
  prezzo: number | null;
  scadenza: string | null;
  pagina: string | null;
  pagina_pubblicata: number;
  ora: string | null;
  ritrovo: string | null;
  difficolta: string | null;
  km: number | null;
  dislivello: number | null;
  /** ore di cammino per il foglio Wrapped (change wrapped-dal-sito) */
  ore?: number | null;
  descrizione: string | null;
  posti: number | null;
  aperto_non_soci: number;
  lista_attesa: 'no' | 'tutti' | 'soci';
  conferma_subentro: number;
  /** '' | 'rimandata' | 'annullata' (change strumenti-direttivo) */
  stato: string;
  /** 1 = bozza visibile solo al direttivo (change uscite-guidate) */
  bozza: number;
  /** apertura delle iscrizioni, istante UTC; null = aperte (change avvisami-iscrizioni) */
  iscrizioni_dal?: string | null;
  /** box del percorso in JSON, solo nel pannello del direttivo (change uscita-dalle-box) */
  percorso_dati?: string | null;
  /** giorno in cui è stato premuto "Partiamo", vale se è uguale a `data` (change iscrizioni-e-presenze-ferme) */
  partiti?: string | null;
}

export interface RigaRichiesta {
  id: number;
  nome: string;
  cognome: string;
  email: string;
  telefono: string | null;
  tessera: Tessera;
  note: string | null;
  privacy: number;
  stato: 'nuova' | 'approvata' | 'rifiutata';
  creato: string;
  google_sub?: string | null;
  google_email?: string | null;
}

/** Credenziali temporanee restituite una sola volta al direttivo. */
export interface Credenziali {
  ok: true;
  email: string;
  nome: string;
  password: string;
  /** id del socio, per inviargli subito l'email di primo accesso (change email-primo-accesso) */
  id?: number;
}

/** Stato dell'ultimo invito di primo accesso di un socio (change email-primo-accesso). */
export type StatoInvito = 'in_coda' | 'inviato' | 'scaduto' | 'usato' | 'annullato' | 'errore';

/** Esito di "Invia email primo accesso" su un socio. */
export interface EsitoInvito {
  ok: true;
  stato: 'inviato' | 'in_coda' | 'errore';
}

/** Esito di "Invia email di prova" (change email-di-prova): se non parte, cosa ha detto Google. */
export type EsitoEmailProva =
  | { ok: true }
  | {
      ok: false;
      passo: 'chiave' | 'token' | 'gmail' | 'rete';
      codice: string;
      dettaglio: string;
      suggerimento: string;
    };

/** Riepilogo degli inviti per il pannello Soci. */
export interface RiepilogoInviti {
  configurato: boolean;
  in_coda: number;
  inviati_24h: number;
  errori: number;
  limite: number;
  da_invitare: number;
}

/** Avvisi email di un'uscita nella finestra degli iscritti (change avvisi-email-iscritti). */
export interface RiepilogoAvvisi {
  configurato: boolean;
  inviati: number;
  in_coda: number;
  errori: number;
}

/** Partecipante a cui andrebbe una comunicazione dal sito: solo il nome, mai l'indirizzo (change comunicazioni-dal-sito). */
export interface DestinatarioComunicazione {
  nome: string;
  ospite: boolean;
}

/** GET /api/admin/eventi/:id/comunicazioni (change comunicazioni-dal-sito). */
export interface StatoComunicazioni {
  /** interruttore "Invio dal sito delle comunicazioni ai partecipanti" */
  attiva: boolean;
  /** invio con Gmail configurato */
  configurato: boolean;
  /** email che possono ancora partire nelle 24 ore */
  margine: number;
  /** email spedite per ogni giro */
  per_invio: number;
  destinatari: DestinatarioComunicazione[];
  inviate: {
    id: number;
    creato: string;
    oggetto: string;
    autore: string;
    inviate: number;
    in_coda: number;
    errori: number;
    saltate: number;
  }[];
}

/** Uscita di oggi nella card "Presenze al ritrovo" (change uscita-senza-rete): solo nomi, mai contatti o note. */
export interface PresenzeOggi {
  id: number;
  titolo: string;
  ora: string | null;
  ritrovo: string | null;
  iscritti: { id: number; nome: string; presente: boolean }[];
  /** arrivi in diretta del giorno, con la funzione "Presenze in diretta" accesa (change presenze-in-diretta) */
  diretta?: StatoDiretta;
}

/** Registro presenze di un'uscita nella finestra degli iscritti (change registro-presenze). */
export interface StatoPresenze {
  /** vero dal giorno dell'uscita: prima le presenze non si segnano */
  attivo: boolean;
  /** quando il direttivo ha premuto "Presenze a posto" (UTC, formato SQLite), null se non ancora */
  controllate: string | null;
  /** nome di chi l'ha premuto */
  da: string | null;
  /** iscritti non in coda e non disdetti */
  validi: number;
  presenti: number;
  /** foglio Wrapped collegato al sito e uscita che ci va (change wrapped-dal-sito) */
  wrapped?: boolean;
  /** ore di cammino dell'uscita: se mancano, "Presenze a posto" le chiede */
  ore?: number | null;
  /** esito della scrittura nel foglio dopo "Presenze a posto" */
  foglio?: { scritte: number } | { rimandato: true; motivo: string } | null;
}

/** Una differenza tra foglio Wrapped e sito (change wrapped-dal-sito). Solo nel pannello del direttivo. */
export interface DifferenzaWrapped {
  /** chiave stabile, per applicarla o ignorarla */
  chiave: string;
  /** presenza solo nel foglio, presenza solo sul sito, ore/km/dislivello diversi */
  tipo: 'solo_foglio' | 'solo_sito' | 'numeri';
  data: string;
  titolo: string;
  /** evento del sito; null se nel foglio c'è un'uscita che sul sito manca */
  evento_id: number | null;
  nome?: string;
  utente_id?: number;
  /** soci con lo stesso nome e cognome (solo_foglio) */
  candidati?: { id: number; nome: string }[];
  /** ore, km e dislivello del foglio, per l'uscita creata sul sito quando manca (solo_foglio senza evento) */
  numeri?: { ore: number | null; km: number | null; dislivello: number | null };
  campo?: 'ore' | 'km' | 'dislivello';
  foglio?: number;
  sito?: number | null;
}

export interface DifferenzeWrapped {
  /** funzione accesa e foglio configurato */
  attivo: boolean;
  differenze: DifferenzaWrapped[];
  messaggio?: string;
}

/** Risposta di POST /api/primo-accesso/verifica con un link valido. */
export interface RispostaPrimoAccesso {
  ok: true;
  nome: string;
  email: string;
  /** vero se si può scegliere "Continua con Google" */
  google: boolean;
  /** lunghezza minima della password per il ruolo dell'invitato (change sessioni-protette) */
  password_minima: number;
}

/** Esito dell'approvazione di una richiesta avviata con Google: nessuna password temporanea. */
export interface CredenzialiGoogle {
  ok: true;
  email: string;
  nome: string;
  google: true;
}

export interface Errore {
  errore: string;
}

/** Una voce della scheda Consumi (change controllo-consumi). */
export interface VoceConsumo {
  chiave:
    | 'workers'
    | 'd1_lette'
    | 'd1_scritte'
    | 'd1_spazio'
    | 'r2_spazio'
    | 'r2_classe_a'
    | 'r2_classe_b'
    // spazio KV del connettore per assistenti AI (change connettore-mcp-direttivo)
    | 'kv_lette'
    | 'kv_scritte'
    | 'kv_cancellate'
    | 'kv_elenchi'
    | 'kv_spazio';
  nome: string;
  uso: number;
  limite: number;
  unita: 'numero' | 'byte';
  periodo: 'oggi' | 'mese' | 'totale';
  percentuale: number;
}

/** Risposta di GET /api/admin/consumi. */
export type Consumi =
  | { configurato: false }
  | { configurato: true; errore: string }
  | { configurato: true; aggiornato: string; voci: VoceConsumo[] };

/** Risposta di GET /api/admin/consumi-github (change consumi-github-actions): minuti e spesa in dollari del mese. */
export type ConsumiGithub =
  | { configurato: false }
  | { configurato: true; errore: string }
  | { configurato: true; aggiornato: string; minuti: number; spesa: number };

/** Scheda "Foglio soci" del direttivo (change sincronizzazione-soci), da GET /api/admin/foglio-soci. */
export interface StatoFoglioSoci {
  configurato: boolean;
  ultima: {
    quando: string;
    letti: number;
    creati: number;
    aggiornati: number;
    disattivati: number;
    scritti: number;
    volontari: number;
    scartate: { riga: number; motivo: string }[];
    errore: string | null;
  } | null;
  modifiche: {
    id: number;
    campo: 'nuovo' | 'telefono';
    valore: string | null;
    precedente: string | null;
    stato: 'in_attesa' | 'approvata';
    errore: string | null;
    nome: string;
    cognome: string;
    email: string;
  }[];
  /** Cose da sistemare nel foglio (change strumenti-direttivo). */
  avvisi: AvvisiFoglioSoci;
}

export interface AvvisiFoglioSoci {
  /** Colonne utili che il foglio non ha ("Data scadenza", "Tessera n°"). */
  colonneMancanti: string[];
  /** Soci attivi senza data di scadenza nel foglio: numero di tessera, o nome se manca anche quello. */
  senzaScadenza: string[];
  /** Soci attivi con la data di tesseramento vuota o non leggibile (change quota-in-regola), come sopra. */
  senzaQuota: string[];
}

/** Copie settimanali del database (change copie-database), per la scheda Consumi. */
export interface CopiaR2 {
  nome: string;
  dimensione: number;
  /** quando è stata caricata in R2 (ISO) */
  data: string;
}

export interface EsitoDrive {
  quando: string;
  file?: string;
  errore?: string;
}

export interface StatoCopie {
  /** copie in R2, dalla più recente */
  r2: CopiaR2[];
  drive: { configurato: boolean; esito: EsitoDrive | null };
  /** true se manca una copia o l'ultima ha più di 8 giorni */
  avviso: boolean;
}

/** Escursione del foglio dello storico nell'anteprima dell'import (change storico-presenze). */
export interface EscursioneStorico {
  /** primo giorno */
  data: string;
  /** giorni dell'uscita (le uscite di più giorni sono unite) */
  giorni: number;
  titolo: string;
  km: number | null;
  dislivello: number | null;
  /** evento del sito abbinato per data, null = verrà creato nell'archivio */
  evento: { id: number; titolo: string } | null;
  /** titolo di un evento dello stesso giorno che non si abbina perché non ha parole in comune */
  diverso: string | null;
  /** persone diverse nel foglio per questa escursione */
  partecipanti: number;
  /** quelle abbinate a un socio */
  abbinati: number;
}

/** Nome del foglio senza un solo socio corrispondente: lo sceglie il direttivo, oppure si salta. */
export interface NomeDaScegliere {
  /** chiave normalizzata del nome, da rimandare con la scelta */
  chiave: string;
  /** il nome come è scritto nel foglio (prima volta che compare) */
  nome: string;
  /** presenze nel foglio */
  righe: number;
  /** soci con lo stesso nome e cognome (più di uno = omonimi; vuoto = nessuno) */
  candidati: { id: number; nome: string; attivo: number; numero_tessera: string | null }[];
}

export interface AnteprimaStorico {
  escursioni: EscursioneStorico[];
  /** righe valide del foglio, escursioni passate */
  presenze: number;
  /** presenze abbinate a un socio, una per socio ed escursione */
  abbinate: number;
  nuoviEventi: number;
  daScegliere: NomeDaScegliere[];
  /** righe senza nome, titolo o data leggibile */
  scartate: number;
}

export interface EsitoStorico {
  salvate: number;
  giaPresenti: number;
  nuoviEventi: number;
  saltati: number;
  /** eventi lasciati da controllare nel registro presenze perché qualche nome del foglio non è abbinato */
  daControllare: number;
}
