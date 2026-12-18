import { avvisa } from '../../componenti/Avvisi';
import { useEffect, useState } from 'react';
import { se, useConferma } from '../../componenti/Conferma';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { Icona } from '../../componenti/Icona';
import { Messaggio } from '../../componenti/Pagina';
import { useFunzione } from '../../query';

// Card "Il tuo calendario" in I miei eventi (change calendario-personale, spec area-soci).

type Risposta = { url: string | null };
const CHIAVE = ['calendario-personale'];

export function CalendarioPersonale() {
  const acceso = useFunzione('calendario_personale');
  if (!acceso) return null;
  return <Card />;
}

function Card() {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const q = useQuery({ queryKey: CHIAVE, queryFn: () => api<Risposta>('/api/calendario-personale') });
  const [lavoro, setLavoro] = useState(false);
  const [copiato, setCopiato] = useState(false);
  useEffect(() => {
    if (!copiato) return;
    const t = setTimeout(() => setCopiato(false), 2500);
    return () => clearTimeout(t);
  }, [copiato]);

  const chiama = async (method: 'POST' | 'DELETE') => {
    setLavoro(true);
    try {
      qc.setQueryData(CHIAVE, await api<Risposta>('/api/calendario-personale', { method }));
    } catch (e) {
      avvisa(e instanceof Error ? e.message : 'Errore di rete');
    } finally {
      setLavoro(false);
    }
  };
  const url = q.data?.url ?? null;
  const webcal = url?.replace(/^https?:/, 'webcal:') ?? '';
  const copia = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiato(true);
    } catch {
      prompt('Copia il link del tuo calendario:', url);
    }
  };

  return (
    <div className="card cal-personale">
      <h3>
        <Icona nome="calendario" /> Il tuo calendario
      </h3>
      {q.isError ? (
        <Messaggio testo={q.error.message} />
      ) : !q.data ? (
        <p className="meta">Caricamento…</p>
      ) : !url ? (
        <>
          <p>
            Aggiungi al calendario del telefono solo le uscite a cui sei iscritto. Si aggiorna da solo quando ti iscrivi
            o disdici.
          </p>
          <button type="button" className="btn" disabled={lavoro} onClick={() => void chiama('POST')}>
            Crea il mio calendario
          </button>
        </>
      ) : (
        <>
          <p>Aggiungilo una volta sola: le uscite a cui ti iscrivi compaiono da sole.</p>
          <div className="cal-personale-azioni">
            <a
              className="btn"
              href={'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(webcal)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Calendar
            </a>
            <a className="btn sec" href={webcal}>
              Apple e Outlook
            </a>
            <button type="button" className="btn sec" onClick={() => void copia()}>
              <span aria-live="polite">{copiato ? 'Link copiato' : 'Copia link'}</span>
            </button>
          </div>
          <p className="meta">
            Il link è personale: chi lo ha vede le tue uscite. Google Calendar lo aggiorna ogni qualche ora.{' '}
            <button
              type="button"
              className="link"
              disabled={lavoro}
              onClick={() =>
                void chiedi({
                  titolo: 'Cambiare il link del calendario?',
                  testo: 'Quello vecchio smette subito di funzionare e nel calendario va aggiunto il nuovo.',
                  conferma: 'Cambia link',
                }).then(se(() => chiama('POST')))
              }
            >
              Cambia link
            </button>{' '}
            ·{' '}
            <button
              type="button"
              className="link"
              disabled={lavoro}
              onClick={() =>
                void chiedi({
                  titolo: 'Disattivare il calendario personale?',
                  testo: 'Il link smette subito di funzionare; potrai crearne uno nuovo quando vuoi.',
                  conferma: 'Disattiva',
                  pericolo: true,
                }).then(se(() => chiama('DELETE')))
              }
            >
              Disattiva
            </button>
          </p>
        </>
      )}
    </div>
  );
}
