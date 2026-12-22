// Forme delle risposte delle API usate dall'interfaccia (vedi docs/api.md).

import type { Blocco } from '../shared/blocchi';
import type { ChiaveFunzione } from '../shared/funzioni';
import type { TipoRichiesta } from '../shared/richieste-dati';
import type { Decorazione } from '../shared/decorazioni';
import type { StatoInvito } from '../shared/tipi';

export interface EventoPubblico {
  id: number;
  titolo: string;
  tipo: 'escursione' | 'evento';
  data: string;
  ora: string | null;
  ritrovo: string | null;
  difficolta: string | null;
  km: number | null;
  dislivello: number | null;
  /** ore di cammino, solo nelle risposte del pannello (change wrapped-dal-sito) */
  ore?: number | null;
  descrizione: string | null;
  posti: number | null;
  aperto_non_soci: number;
  prezzo: number | null;
  scadenza: string | null;
  ha_pagina: number;
  iscritti: number;
  /** change lista-attesa; facoltativi per le copie offline salvate prima */
  lista_attesa?: 'no' | 'tutti' | 'soci';
  conferma_subentro?: number;
  in_attesa?: number;
  /** '' | 'rimandata' | 'annullata' (change strumenti-direttivo) */
  stato?: string;
  /** 1 = bozza, solo nelle risposte del pannello (change uscite-guidate) */
  bozza?: number;
  /** foglio Google degli iscritti e ultimo errore, solo nel pannello (change fogli-iscritti-uscite) */
  foglio_id?: string | null;
  foglio_errore?: string | null;
  /** apertura delle iscrizioni, istante UTC; null = aperte (change avvisami-iscrizioni) */
  iscrizioni_dal?: string | null;
  /** contatto per il giorno dell'uscita, solo nel pannello (change giorno-uscita-zaino) */
  contatto_giorno?: string | null;
  /** box del percorso in JSON, solo nel pannello del direttivo (change uscita-dalle-box) */
  percorso_dati?: string | null;
}

export interface VoceArchivio {
  id: number;
  titolo: string;
  tipo: 'escursione' | 'evento';
  data: string;
  difficolta: string | null;
  km: number | null;
  dislivello: number | null;
  ha_pagina: number;
  /** '' | 'rimandata' | 'annullata' */
  stato?: string;
  partecipanti: number;
}

/** Impostazioni pubbliche del sito (change quiz-annuale). */
export interface Impostazioni {
  quizPulsante: boolean;
  quizIndirizzo: string;
  /** interruttori delle funzioni non essenziali (change funzioni-attivabili); assenti nelle copie offline vecchie */
  funzioni?: Partial<Record<ChiaveFunzione, boolean>>;
  /** nome paypal.me se il pagamento con PayPal è acceso, altrimenti null (change rinnovo-con-ricevuta) */
  paypal?: string | null;
  /** decorazione di stagione del giorno, o null (change tema-stagionale); assente nelle copie offline vecchie */
  stagione?: Decorazione | null;
}

export interface Numeri {
  soci: number;
  uscite: number;
  presenze: number;
  /** Anno della prima escursione e della prima presenza contate ("2023"), null se non ce ne sono (change numeri-dal-anno). */
  uscite_dal?: string | null;
  presenze_dal?: string | null;
}

export interface PaginaUscita {
  evento: EventoPubblico & { pagina_pubblicata: number };
  blocchi: Blocco[];
}

/** Dati facoltativi del Profilo (change area-socio-arricchita), da /api/profilo: solo i propri. */
export interface DatiProfilo {
  avatar: string | null;
  auto_abituale: number;
  posti_abituali: number | null;
  zona_partenza: string | null;
  emergenza_nome: string | null;
  emergenza_telefono: string | null;
  /** email non essenziali scelte dal socio (change area-soci-nuove-funzioni): 1 = la ricevo */
  email_promemoria?: number;
  email_novita?: number;
  /** richieste sui dati personali ancora da gestire */
  richieste?: { id: number; tipo: TipoRichiesta; creato: string }[];
}

/** Richiesta sui dati personali vista dal direttivo (scheda Richieste). */
export interface RichiestaDati {
  id: number;
  tipo: TipoRichiesta;
  testo: string | null;
  stato: 'aperta' | 'gestita';
  creato: string;
  gestita: string | null;
  socio: string;
  gestita_da: string | null;
}

/** Compagni di viaggio del socio (change area-socio-arricchita): nome null = "un'altra persona". */
export interface MieiCompagni {
  compagni: { nome: string | null; volte: number }[];
  /** soci diversi con cui ha viaggiato */
  diversi: number;
  /** la scelta del socio di non comparire tra i compagni degli altri */
  nascondi: boolean;
}

export interface MiaIscrizione {
  id: number;
  titolo: string;
  data: string;
  ora: string | null;
  ritrovo: string | null;
  auto: number;
  posti_auto: number;
  note: string | null;
  in_attesa?: number;
  posizione?: number | null;
  subentrato?: string | null;
  conferma_entro?: string | null;
  /** 1 = va direttamente alla partenza (change strumenti-direttivo) */
  partenza?: number;
  stato?: string;
  /** storico e traguardi (change area-socio-arricchita) */
  tipo?: string;
  difficolta?: string | null;
  km?: number | null;
  dislivello?: number | null;
  /** 1 = conta come uscita fatta, con la regola del direttivo */
  fatta?: number;
  /** 1 = il direttivo l'ha segnata come disdetta (change iscrizioni-rifiniture) */
  disdetto?: number;
  /** nota privata del diario (change area-soci-nuove-funzioni) */
  diario?: string | null;
  /** contatto per il giorno dell'uscita (change giorno-uscita-zaino) */
  contatto_giorno?: string | null;
}

export interface Avviso {
  id: number;
  titolo: string;
  testo: string;
  creato: string;
}

export interface Documento {
  id: number;
  titolo: string;
  url: string;
  categoria: string | null;
  creato: string;
}

export interface Richiesta {
  id: number;
  nome: string;
  cognome: string;
  email: string;
  telefono: string | null;
  tessera: string | null;
  note: string | null;
  stato: 'nuova' | 'approvata' | 'rifiutata';
  creato: string;
  /** richiesta avviata con Google (change accesso-google) */
  google_sub?: string | null;
  luogo_nascita?: string | null;
  data_nascita?: string | null;
  indirizzo?: string | null;
  cap?: string | null;
  comune?: string | null;
  provincia?: string | null;
  codice_fiscale?: string | null;
  foto_riprese?: number | null;
  pubblicazione?: number | null;
  ricevuta?: string | null;
  foglio_stato?: string | null;
  foglio_errore?: string | null;
  /** quando è stata segnata fatta su AICS (change attivazione-assicurazione-aics) */
  aics?: string | null;
  /** modo di pagamento scelto nel modulo (change rinnovo-con-ricevuta) */
  pagamento?: 'bonifico' | 'paypal';
}

/** Credenziali da consegnare: password temporanea, oppure google: true per un socio approvato con Google. */
export interface Credenziali {
  email: string;
  nome: string;
  password?: string;
  google?: boolean;
  /** id del socio creato, per l'email di primo accesso */
  id?: number;
}

export interface Socio {
  id: number;
  email: string;
  nome: string;
  cognome: string;
  telefono: string | null;
  ruolo: 'socio' | 'direttivo';
  quota_anno: number | null;
  tessera: 'partecipante' | 'sostenitore';
  attivo: number;
  /** chi l'ha disattivato, vuoto se attivo (change disattivazioni-del-direttivo) */
  disattivato_da?: 'direttivo' | 'foglio' | null;
  cambio_password: number;
  /** avatar da escursionista: in /api/me per il socio stesso, nell'anteprima anche per l'elenco iscritti */
  avatar?: string | null;
  /** preferenze e contatto di emergenza del Profilo, usati dal server finto dell'anteprima */
  auto_abituale?: number;
  posti_abituali?: number | null;
  zona_partenza?: string | null;
  emergenza_nome?: string | null;
  emergenza_telefono?: string | null;
  /** metodi di accesso (change accesso-google) */
  ha_password?: number;
  google?: number;
  google_email?: string | null;
  /** ultimo login riuscito, UTC, e metodo usato (change accessi-soci-direttivo) */
  ultimo_accesso?: string | null;
  ultimo_metodo?: 'password' | 'google' | null;
  /** ultimo invito di primo accesso: stato e data (change email-primo-accesso) */
  invito_stato?: StatoInvito | null;
  invito_data?: string | null;
  /** Volontario: dalla scheda dei volontari del foglio soci (change sincronizzazione-soci) o spuntato dal sito. */
  volontario?: number;
  /** 1 se il segno di volontario viene dalla scheda del foglio, che comanda (change persone-email-ruoli). */
  volontario_foglio?: number;
  /** 1 = iscritto al Libro Soci; il permesso del pannello è ruolo = 'direttivo' (change persone-email-ruoli). */
  socio?: number;
  /** email secondarie, oltre alla principale `email` */
  email_altre?: string[];
  /** Strumenti del direttivo (change strumenti-direttivo). */
  scadenza?: string | null;
  numero_tessera?: string | null;
  ritrovo_abituale?: string | null;
  passaggio_abituale?: number | null;
  tessera_preparata?: number;
  tessera_consegnata?: number;
  nota?: string | null;
  sollecito_data?: string | null;
  sollecito_canale?: string | null;
  sollecito_autore?: string | null;
}

export interface Proposta {
  id: number;
  titolo: string;
  periodo: string | null;
  descrizione: string;
  creato: string;
  autore: string;
  email: string;
  telefono: string | null;
  /** idee dei soci (change area-soci-nuove-funzioni) */
  stato?: StatoProposta;
  deciso?: string | null;
  voti?: number;
}

// ----- idee dei soci e "Porta un amico" (change area-soci-nuove-funzioni) -----
export type StatoProposta = 'nuova' | 'pubblicata' | 'chiusa' | 'realizzata';

/** Idea vista da un socio: mai il nome di chi l'ha proposta. */
export interface Idea {
  id: number;
  titolo: string;
  periodo: string | null;
  descrizione: string;
  stato: StatoProposta;
  creato: string;
  deciso: string | null;
  voti: number;
  /** 1 = l'ho votata io */
  votata: number;
  /** 1 = è una mia proposta */
  mia: number;
}

export interface MiaProposta {
  id: number;
  titolo: string;
  stato: StatoProposta;
  creato: string;
  deciso: string | null;
  voti: number;
}

export interface IdeeSoci {
  acceso: boolean;
  idee: Idea[];
  mie: MiaProposta[];
}

export interface MieiAmici {
  acceso: boolean;
  codice: string | null;
  venuti: number;
  /** AAAA-MM-GG in cui gli amici sono diventati soci */
  soci: string[];
}

export interface Iscritto {
  id: number;
  nome: string;
  telefono: string | null;
  email: string | null;
  ospite: number;
  auto: number;
  posti_auto: number;
  note: string | null;
  in_attesa?: number;
  posizione?: number | null;
  subentrato?: string | null;
  conferma_entro?: string | null;
  /** 1 = ospite che non ha ancora confermato il posto dall'email (change ospite-conferma-posto) */
  da_verificare?: number;
  verifica_entro?: string | null;
  creato?: string;
  /** Strumenti del direttivo (change strumenti-direttivo). */
  utente_id?: number | null;
  /** 1 = segnato assente nel registro presenze (change registro-presenze) */
  assente?: number;
  nota_direttivo?: string | null;
  disdetto?: string | null;
  partenza?: number;
  passaggio_id?: number | null;
  socio?: number | null;
  scadenza?: string | null;
  quota_anno?: number | null;
  numero_tessera?: string | null;
  ritrovo_abituale?: string | null;
  passaggio_abituale?: number | null;
  uscite_fatte?: number;
  /** avatar, zona di partenza e contatto di emergenza del socio, visti solo dal direttivo (change area-socio-arricchita) */
  avatar?: string | null;
  zona_partenza?: string | null;
  emergenza_nome?: string | null;
  emergenza_telefono?: string | null;
}

/** Pagina del sito a blocchi (change pagine-modificabili). */
export interface PaginaSito {
  slug: string;
  titolo: string;
  blocchi: Blocco[];
}
