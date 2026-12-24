// Cosa vede ogni connessione (design "Vista per ruolo"): giocatori e proiettore non ricevono la risposta giusta di
// una domanda finché il server accetta risposte, né punti e posizione che la lascino capire (change quiz-sicuro); la
// regia riceve tutto tranne gettoni e identificativi dei telefoni.
import { classifica, distribuzione, riconoscimenti } from './classifica';
import { inTempo } from './punti';
import type { Fase, Modalita, Riconoscimento, RigaClassifica, StatoPartita } from './tipi';

export interface DomandaVista {
  indice: number;
  categoria: string;
  testo: string;
  opzioni: string[];
  /** Tempo che resta, calcolato dal server al momento dell'invio (gli orologi dei telefoni non contano). */
  restaMs: number | null;
  /** Solo dopo la rivelazione (o sempre per la regia). */
  corretta?: number;
  nota?: string;
  distribuzione?: number[];
}

export interface VistaComune {
  partitaId: number;
  titolo: string;
  fase: Fase;
  modalita: Modalita;
  secondi: number;
  totaleDomande: number;
  giocatori: number;
  risposteDate: number;
  domanda: DomandaVista | null;
  classifica: RigaClassifica[] | null;
  riconoscimenti: Riconoscimento[] | null;
}

export interface VistaGiocatore extends VistaComune {
  ruolo: 'giocatore';
  /** Prima della partenza, gli ultimi arrivati (al massimo 12) da mettere in fila sul sentiero. */
  compagni: { id: string; nome: string; avatar: string }[];
  io: {
    id: string;
    nome: string;
    avatar: string;
    meta: string;
    punti: number;
    posizione: number;
    /** La mia risposta alla domanda mostrata, se c'è. */
    risposta: { scelta: number; giusta?: boolean; punti?: number } | null;
    /** Modalità libera: ho finito tutte le domande. */
    finito: boolean;
  } | null;
}

export interface VistaSchermo extends VistaComune {
  ruolo: 'schermo';
  /** Chi è in sala, per la schermata d'attesa. */
  presenti: { id: string; nome: string; avatar: string }[];
}

export interface VistaRegia extends VistaComune {
  ruolo: 'regia';
  presenti: {
    id: string;
    nome: string;
    avatar: string;
    meta: string;
    punti: number;
    collegato: boolean;
    rispostoOra: boolean;
  }[];
  domande: { categoria: string; testo: string; opzioni: string[]; corretta: number; nota: string }[];
  indice: number;
}

export type Vista = VistaGiocatore | VistaSchermo | VistaRegia;

const resta = (s: StatoPartita, aperta: number | null, adesso: number): number | null =>
  aperta === null ? null : Math.max(0, aperta + s.secondi * 1000 - adesso);

function domandaVista(s: StatoPartita, indice: number, aperta: number | null, adesso: number, svela: boolean) {
  const d = s.domande[indice];
  if (!d) return null;
  const vista: DomandaVista = {
    indice,
    categoria: d.categoria,
    testo: d.testo,
    opzioni: d.opzioni,
    restaMs: s.fase === 'domanda' ? resta(s, aperta, adesso) : null,
  };
  if (svela) {
    vista.corretta = d.corretta;
    vista.nota = d.nota;
    vista.distribuzione = distribuzione(s, indice);
  }
  return vista;
}

function comune(s: StatoPartita, adesso: number, svelaSempre: boolean): VistaComune {
  const mostraClassifica = s.fase === 'classifica' || s.fase === 'podio';
  const podio = s.fase === 'podio';
  // la classifica si calcola solo se qualcuno la vede: in sala questa vista parte a ogni risposta
  const righe = mostraClassifica || svelaSempre ? classifica(s) : null;
  const diretta = s.modalita === 'diretta' && s.indice >= 0 && s.fase !== 'attesa' && !podio;
  return {
    partitaId: s.partitaId,
    titolo: s.titolo,
    fase: s.fase,
    modalita: s.modalita,
    secondi: s.secondi,
    totaleDomande: s.domande.length,
    giocatori: Object.keys(s.giocatori).length,
    risposteDate: s.indice >= 0 ? Object.keys(s.risposte[s.indice] ?? {}).length : 0,
    domanda: diretta ? domandaVista(s, s.indice, s.apertaIl, adesso, svelaSempre || s.fase !== 'domanda') : null,
    classifica: righe,
    riconoscimenti: podio && righe ? riconoscimenti(s, righe) : null,
  };
}

/** Quello che le viste dei giocatori hanno in comune, da calcolare una volta per invio (change quiz-sala-piena). */
export interface Condiviso {
  base: VistaComune;
  /** Punti e posizione di un giocatore contando solo le domande svelate; chi ha svelato le stesse condivide il conto. */
  riga: (id: string, svelate: (indice: number) => boolean) => RigaClassifica | undefined;
}

export function condiviso(s: StatoPartita, adesso: number): Condiviso {
  const conti = new Map<string, Map<string, RigaClassifica>>();
  return {
    base: comune(s, adesso, false),
    riga(id, svelate) {
      const quali = s.domande.map((_, i) => svelate(i));
      const chiave = quali.map(Number).join('');
      let righe = conti.get(chiave);
      if (!righe) {
        righe = new Map(classifica(s, (i) => quali[i] === true).map((r) => [r.id, r]));
        conti.set(chiave, righe);
      }
      return righe.get(id);
    },
  };
}

/** `insieme`: da passare quando si preparano le viste di molti giocatori, con lo stesso stato e la stessa ora. */
export function vistaGiocatore(
  s: StatoPartita,
  id: string | null,
  adesso: number,
  insieme: Condiviso = condiviso(s, adesso),
): VistaGiocatore {
  const { base } = insieme;
  const g = id ? s.giocatori[id] : undefined;
  const compagni =
    s.fase === 'attesa'
      ? Object.values(s.giocatori)
          .slice(-12)
          .map((x) => ({ id: x.id, nome: x.nome, avatar: x.avatar }))
      : [];
  if (!g) return { ...base, ruolo: 'giocatore', compagni, io: null };
  // punti e posizione del giocatore non contano le domande la cui risposta non gli è ancora stata svelata: nel
  // messaggio direbbero se ha indovinato prima della rivelazione
  const svelate = (i: number): boolean =>
    s.modalita === 'diretta'
      ? !(s.fase === 'domanda' && i === s.indice)
      : i < g.indiceLibero ||
        Boolean(s.risposte[i]?.[g.id]) ||
        (i === g.indiceLibero && g.apertaLibera !== null && !inTempo(adesso - g.apertaLibera, s.secondi)) ||
        s.fase === 'podio' ||
        s.fase === 'classifica';
  const riga = insieme.riga(g.id, svelate);
  let domanda = base.domanda;
  let indiceMio = s.indice;
  if (s.modalita === 'libera' && s.fase === 'domanda') {
    indiceMio = g.indiceLibero;
    const mia = s.risposte[indiceMio]?.[g.id];
    // svelata solo quando il server non accetta più risposte (con la stessa tolleranza), non appena il tempo segna 0
    const scaduta = g.apertaLibera !== null && !inTempo(adesso - g.apertaLibera, s.secondi);
    domanda = domandaVista(s, indiceMio, g.apertaLibera, adesso, Boolean(mia) || scaduta);
    if (domanda && (mia || scaduta)) domanda.restaMs = null;
  }
  const r = indiceMio >= 0 ? s.risposte[indiceMio]?.[g.id] : undefined;
  const svelata = domanda?.corretta !== undefined;
  return {
    ...base,
    ruolo: 'giocatore',
    compagni,
    domanda,
    io: {
      id: g.id,
      nome: g.nome,
      avatar: g.avatar,
      meta: g.meta,
      punti: riga?.punti ?? 0,
      posizione: riga?.posizione ?? 0,
      risposta:
        r && domanda ? (svelata ? { scelta: r.scelta, giusta: r.giusta, punti: r.punti } : { scelta: r.scelta }) : null,
      finito: s.modalita === 'libera' && g.indiceLibero >= s.domande.length,
    },
  };
}

export function vistaSchermo(s: StatoPartita, adesso: number): VistaSchermo {
  return {
    ...comune(s, adesso, false),
    ruolo: 'schermo',
    presenti: Object.values(s.giocatori).map((g) => ({ id: g.id, nome: g.nome, avatar: g.avatar })),
  };
}

/** `collegati`: giocatori con almeno una connessione aperta, contati dal Durable Object. */
export function vistaRegia(s: StatoPartita, adesso: number, collegati: ReadonlySet<string> = new Set()): VistaRegia {
  const date = s.risposte[s.indice] ?? {};
  const base = comune(s, adesso, true);
  const punti = new Map((base.classifica ?? []).map((r) => [r.id, r.punti]));
  return {
    ...base,
    ruolo: 'regia',
    indice: s.indice,
    presenti: Object.values(s.giocatori).map((g) => ({
      id: g.id,
      nome: g.nome,
      avatar: g.avatar,
      meta: g.meta,
      punti: punti.get(g.id) ?? 0,
      collegato: collegati.has(g.id),
      rispostoOra: Boolean(date[g.id]),
    })),
    domande: s.domande.map((d) => ({ ...d })),
  };
}
