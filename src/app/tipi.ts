// Forme delle risposte delle API usate dall'interfaccia (vedi docs/api.md).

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
  descrizione: string | null;
  posti: number | null;
  aperto_non_soci: number;
  prezzo: number | null;
  scadenza: string | null;
  ha_pagina: number;
  iscritti: number;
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
  partecipanti: number;
}

export interface Numeri {
  soci: number;
  uscite: number;
  presenze: number;
}

export interface PaginaUscita {
  evento: EventoPubblico & { pagina_pubblicata: number };
  blocchi: import('../shared/blocchi').Blocco[];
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
