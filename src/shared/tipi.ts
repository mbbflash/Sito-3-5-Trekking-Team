// Tipi delle righe del database e delle risposte delle API (vedi docs/api.md e schema.sql).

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
}

export interface RigaUtente extends Utente {
  hash: string;
  salt: string;
  attivo: number;
  creato: string;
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
  descrizione: string | null;
  posti: number | null;
  aperto_non_soci: number;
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
}

/** Credenziali temporanee restituite una sola volta al direttivo. */
export interface Credenziali {
  ok: true;
  email: string;
  nome: string;
  password: string;
}

export interface Errore {
  errore: string;
}
