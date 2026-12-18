// Nuova uscita: dati del percorso, controlli dei passi e campi comuni.
// Diviso da NuovaUscita.tsx senza cambiare nulla (change componenti-divisi).
import { utcInRoma } from '../../../../shared/apertura';
import { leggiPercorso } from '../../../../shared/percorso';
import { type ReactNode } from 'react';
import { durataDa, NOMI_DIFFICOLTA, type UscitaNota } from '../../../../shared/assistente';
import type { Blocco } from '../../../../shared/blocchi';
import { ErroreApi } from '../../../api';
import { Icona } from '../../../componenti/Icona';
import { oggiRoma } from '../../../date';
import type { EventoPubblico } from '../../../tipi';
import { CHIAVE_NUOVA_USCITA } from '../bozza-locale';

export type Partenza = 'scheda' | 'rifai' | 'zero';

export type Coda = 'no' | 'tutti' | 'soci';

export interface Lavoro {
  partenza: Partenza | null;
  /** nome della scheda tecnica o id dell'uscita da rifare */
  scelta: string;
  tipo: 'escursione' | 'evento';
  titolo: string;
  data: string;
  ora: string;
  ritrovo: string;
  difficolta: string;
  km: string;
  dislivello: string;
  durata: string;
  quota_max: string;
  quota_min: string;
  /** località di partenza del sentiero, dalla scheda tecnica */
  inizio: string;
  /** descrizione lunga del percorso, per la pagina */
  percorso: string;
  /** descrizione breve, nel calendario */
  descrizione: string;
  posti: string;
  aperto_non_soci: boolean;
  lista_attesa: Coda;
  conferma_subentro: boolean;
  prezzo: string;
  scadenza: string;
  /** nome e telefono per il giorno dell'uscita, solo agli iscritti (change giorno-uscita-zaino) */
  contatto_giorno: string;
  /** apertura delle iscrizioni in ora italiana, "AAAA-MM-GGTHH:MM" (change avvisami-iscrizioni) */
  iscrizioni_dal: string;
  /** box del percorso (change uscita-dalle-box); la località di partenza è `inizio` */
  ora_partenza: string;
  rientro: string;
  traccia: string;
  pagina: Blocco[] | null;
  /** passo a cui si era arrivati, per riprendere da lì */
  passo?: number;
}

export const VUOTO: Lavoro = {
  partenza: null,
  scelta: '',
  tipo: 'escursione',
  titolo: '',
  data: '',
  ora: '',
  ritrovo: '',
  difficolta: '',
  km: '',
  dislivello: '',
  durata: '',
  quota_max: '',
  quota_min: '',
  inizio: '',
  percorso: '',
  descrizione: '',
  posti: '',
  aperto_non_soci: false,
  lista_attesa: 'no',
  conferma_subentro: false,
  prezzo: '',
  scadenza: '',
  contatto_giorno: '',
  iscrizioni_dal: '',
  ora_partenza: '',
  rientro: '',
  traccia: '',
  pagina: null,
};

export function leggiSalvato(): Lavoro | null {
  try {
    const v = JSON.parse(localStorage.getItem(CHIAVE_NUOVA_USCITA) ?? 'null') as Partial<Lavoro> | null;
    return v && typeof v === 'object' && v.partenza ? { ...VUOTO, ...v } : null;
  } catch {
    return null;
  }
}

export const NOMI_PASSI = ['Da dove parti', 'Quando e dove', 'Iscrizioni', 'Pagina e anteprima'];

export const LIVELLI = [...new Set(Object.values(NOMI_DIFFICOLTA))];

export const testoDi = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === 0 ? '' : String(v);

export const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');

/** Due giorni prima dell'uscita: la scadenza proposta. */
export const dueGiorniPrima = (data: string) => {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 2);
  return d.toISOString().slice(0, 10);
};

/** Dati di un'uscita esistente, come li modifica il percorso. */
export function daEvento(e: EventoPubblico): Lavoro {
  return {
    ...VUOTO,
    partenza: 'zero',
    tipo: e.tipo,
    titolo: e.titolo,
    data: e.data,
    ora: testoDi(e.ora),
    ritrovo: testoDi(e.ritrovo),
    difficolta: testoDi(e.difficolta),
    km: testoDi(e.km),
    dislivello: testoDi(e.dislivello),
    // la durata salvata è in ore di cammino (change wrapped-dal-sito)
    durata: e.ore ? durataDa(e.ore) : '',
    descrizione: testoDi(e.descrizione),
    posti: testoDi(e.posti),
    aperto_non_soci: !!e.aperto_non_soci,
    lista_attesa: e.lista_attesa ?? 'no',
    conferma_subentro: !!e.conferma_subentro,
    prezzo: testoDi(e.prezzo),
    scadenza: testoDi(e.scadenza),
    contatto_giorno: testoDi(e.contatto_giorno),
    iscrizioni_dal: utcInRoma(e.iscrizioni_dal),
    ...(() => {
      const p = leggiPercorso(e.percorso_dati);
      return { inizio: p.partenza, ora_partenza: p.ora_partenza, rientro: p.rientro, traccia: p.traccia };
    })(),
  };
}

/** Pagina di un'uscita già fatta, pronta per la nuova: senza racconto e foto della volta scorsa. */
export function paginaDaRifare(blocchi: Blocco[]): Blocco[] {
  return structuredClone(blocchi).map((b) => {
    if (b.tipo === 'galleria' && /uscita|evento/i.test(b.nome ?? '')) return { ...b, foto: [] };
    if (b.tipo === 'testo' && /racconto/i.test(b.nome ?? '')) return { ...b, testo: '' };
    return b;
  });
}

export interface DatiAssistente {
  schede: { configurato: boolean; messaggio?: string; righe: Record<string, string>[] };
  uscite: UscitaNota[];
}

/** Errori che impediscono di andare avanti: [campo, messaggio]. */
export function erroriDel(passo: number, l: Lavoro, nuova: boolean): [string, string][] {
  const e: [string, string][] = [];
  if (passo === 1) {
    if (!l.partenza) e.push(['partenza', 'Scegli da dove partire.']);
    else if (l.partenza === 'scheda' && !l.scelta) e.push(['scelta', 'Scegli una scheda tecnica.']);
    else if (l.partenza === 'rifai' && !l.scelta) e.push(['scelta', "Scegli l'uscita da rifare."]);
  }
  if (passo === 2) {
    if (!l.titolo.trim()) e.push(['titolo', 'Manca il titolo.']);
    if (!l.data) e.push(['data', 'Manca la data.']);
    else if (nuova && l.data < oggiRoma()) e.push(['data', 'La data è già passata.']);
  }
  if (passo === 3) {
    if (l.scadenza && l.data && l.scadenza > l.data)
      e.push(['scadenza', "Le iscrizioni devono chiudersi entro il giorno dell'uscita."]);
    // l'apertura deve venire prima della chiusura (change avvisami-iscrizioni)
    const apre = l.iscrizioni_dal.slice(0, 10);
    if (apre && l.data && apre > l.data)
      e.push(['iscrizioni_dal', "Le iscrizioni devono aprirsi prima del giorno dell'uscita."]);
    else if (apre && l.scadenza && apre > l.scadenza)
      e.push(['iscrizioni_dal', 'Le iscrizioni devono aprirsi prima della scadenza.']);
  }
  return e;
}

export const erroreDi = (errori: [string, string][], campo: string) => errori.find(([c]) => c === campo)?.[1];

export function Campo({
  id,
  etichetta,
  aiuto,
  errore,
  children,
}: {
  id: string;
  etichetta: string;
  aiuto?: string;
  errore?: string;
  children: ReactNode;
}) {
  return (
    <div className={'nu-campo' + (errore ? ' con-errore' : '')}>
      <label htmlFor={id}>{etichetta}</label>
      {children}
      {errore ? (
        <span className="nu-errore" id={`${id}-errore`}>
          {errore}
        </span>
      ) : (
        aiuto && <span className="meta nu-aiuto">{aiuto}</span>
      )}
    </div>
  );
}

// ---------- passo 1: da dove parti ----------

export function Scelta({
  on,
  icona,
  titolo,
  testo,
  scegli,
}: {
  on: boolean;
  icona: string;
  titolo: string;
  testo: string;
  scegli: () => void;
}) {
  return (
    <button type="button" role="radio" aria-checked={on} className={'nu-scelta' + (on ? ' on' : '')} onClick={scegli}>
      <span className="tondo">
        <Icona nome={icona} />
      </span>
      <span>
        <b>{titolo}</b>
        <span className="meta">{testo}</span>
      </span>
    </button>
  );
}

export function Voce({
  on,
  titolo,
  dati,
  punti,
  nota,
  scegli,
}: {
  on: boolean;
  titolo: string;
  dati: (string | null | undefined | false)[];
  punti?: number;
  nota?: string;
  scegli: () => void;
}) {
  return (
    <li role="option" aria-selected={on}>
      <button type="button" className={'nu-voce' + (on ? ' on' : '')} onClick={scegli}>
        <span className="radio" aria-hidden="true" />
        <span className="corpo">
          <b>{titolo}</b>
          <span className="meta">{dati.filter(Boolean).join(', ')}</span>
        </span>
        <span className="punti">
          {punti !== undefined && <b>{punti}</b>}
          {nota && <span className="meta">{nota}</span>}
        </span>
      </button>
    </li>
  );
}

// ---------- passo 2: quando e dove ----------
