import { useCallback, useEffect, useRef, useState } from 'react';
import type { DalServer, Vista } from '../shared/quiz';

// Connessione WebSocket alla partita (change quiz-annuale, design "Interfaccia"): si ricollega da sola con attesa
// crescente e dice se è collegata. Alcuni codici di chiusura fermano i tentativi (change quiz-robusto).

/** Chiusure definitive decise dal server. */
export const FINE = {
  /** la partita è finita */
  partita: 4000,
  /** la regia ha tolto il giocatore */
  tolto: 4001,
  /** chi conduce non può più farlo */
  regia: 4003,
  /** il codice della serata è cambiato */
  codice: 4004,
  /** troppe pagine del quiz aperte dallo stesso telefono: resta l'ultima */
  altrove: 4005,
} as const;
const DEFINITIVE: readonly number[] = Object.values(FINE);

export interface Connessione<V extends Vista> {
  vista: V | null;
  collegato: boolean;
  errore: string | null;
  /** Codice di chiusura definitiva (FINE), se il server ha deciso che da qui non si continua. */
  fine: number | null;
  manda: (messaggio: unknown) => void;
  /** Ultimo "benvenuto" ricevuto (giocatore entrato o ripreso). */
  benvenuto: { giocatore: string; gettone: string } | null;
  pulisciErrore: () => void;
}

/**
 * `alRifiuto` si chiama quando il collegamento non riesce nemmeno ad aprirsi: il browser non dice perché, quindi la pagina
 * chiede al sito se l'accesso vale ancora (per esempio codice cambiato mentre il telefono era in tasca).
 */
export function useConnessione<V extends Vista>(
  percorso: string | null,
  alCollegamento?: () => void,
  alRifiuto?: () => void,
): Connessione<V> {
  const [vista, setVista] = useState<V | null>(null);
  const [collegato, setCollegato] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const [fine, setFine] = useState<number | null>(null);
  const [benvenuto, setBenvenuto] = useState<{ giocatore: string; gettone: string } | null>(null);
  const ws = useRef<WebSocket | null>(null);
  const richiamo = useRef(alCollegamento);
  richiamo.current = alCollegamento;
  const rifiuto = useRef(alRifiuto);
  rifiuto.current = alRifiuto;

  useEffect(() => {
    if (!percorso) return;
    let attesa = 1000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let finito = false;
    const apri = () => {
      const s = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${percorso}`);
      ws.current = s;
      let aperto = false;
      s.onopen = () => {
        aperto = true;
        attesa = 1000;
        setCollegato(true);
        richiamo.current?.();
      };
      s.onmessage = (e) => {
        const m = JSON.parse(String(e.data)) as DalServer;
        if (m.tipo === 'stato') setVista(m.vista as V);
        else if (m.tipo === 'benvenuto') setBenvenuto({ giocatore: m.giocatore, gettone: m.gettone });
        else setErrore(m.testo);
      };
      s.onclose = (e) => {
        setCollegato(false);
        if (DEFINITIVE.includes(e.code)) {
          finito = true;
          setFine(e.code);
          return;
        }
        if (e.code === 4002) setBenvenuto(null);
        if (!finito && !aperto) rifiuto.current?.();
        if (!finito) timer = setTimeout(apri, attesa);
        attesa = Math.min(attesa * 2, 10_000);
      };
    };
    apri();
    const torna = () => {
      if (document.visibilityState === 'visible' && ws.current?.readyState === WebSocket.CLOSED && !finito) {
        clearTimeout(timer);
        apri();
      }
    };
    document.addEventListener('visibilitychange', torna);
    return () => {
      finito = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', torna);
      ws.current?.close(1000);
    };
  }, [percorso]);

  const manda = useCallback((m: unknown) => {
    if (ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify(m));
    else setErrore('Connessione persa: mi ricollego…');
  }, []);
  const pulisciErrore = useCallback(() => setErrore(null), []);

  return { vista, collegato, errore, fine, manda, benvenuto, pulisciErrore };
}

/** Secondi che restano, contati sul telefono a partire dal valore mandato dal server. */
export function useRimasti(restaMs: number | null | undefined, chiave: unknown): number | null {
  const [adesso, setAdesso] = useState(() => Date.now());
  const [arrivo, setArrivo] = useState(() => Date.now());
  useEffect(() => {
    setArrivo(Date.now());
  }, [restaMs, chiave]);
  useEffect(() => {
    if (restaMs == null) return;
    const t = setInterval(() => setAdesso(Date.now()), 250);
    return () => clearInterval(t);
  }, [restaMs, chiave]);
  if (restaMs == null) return null;
  return Math.max(0, Math.ceil((restaMs - (adesso - arrivo)) / 1000));
}
