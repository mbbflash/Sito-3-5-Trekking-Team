import { useEffect, useRef, useState } from 'react';
import { intervalloEvento } from '../../shared/orari-evento';
import { oggiRoma } from '../date';
import { useFunzione } from '../query';
import { Icona } from './Icona';

// Pulsanti della pagina dell'evento: calendario, ritrovo su Maps, condividi (change pagina-evento-strumenti).

type Evento = {
  id: number;
  titolo: string;
  data: string;
  ora: string | null;
  ritrovo: string | null;
  stato?: string;
};

export const linkMaps = (luogo: string): string =>
  'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(luogo);

export function linkGoogleCalendar(e: Evento, pagina: string): string {
  const t = intervalloEvento(e.data, e.ora);
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.titolo,
    dates: `${t.inizio}/${t.fine}`,
    ctz: 'Europe/Rome',
    details: pagina,
  });
  if (e.ritrovo) p.set('location', e.ritrovo);
  return 'https://calendar.google.com/calendar/render?' + p.toString();
}

export function StrumentiEvento({ e }: { e: Evento }) {
  // interruttore del direttivo (change funzioni-attivabili)
  const acceso = useFunzione('evento_strumenti');
  if (!acceso) return null;
  return <Strumenti e={e} />;
}

function Strumenti({ e }: { e: Evento }) {
  // niente calendario né Maps per un'uscita annullata o rimandata (change uscite-annullate-chiare)
  const futura = e.data >= oggiRoma() && !e.stato;
  const pagina = `${location.origin}/eventi/${e.id}`;
  return (
    <div className="strumenti-ev">
      {futura && <MenuCalendario e={e} pagina={pagina} />}
      {futura && e.ritrovo && (
        <a className="btn sec pic" href={linkMaps(e.ritrovo)} target="_blank" rel="noopener noreferrer">
          <Icona nome="luogo" /> Ritrovo su Maps
        </a>
      )}
      <Condividi titolo={e.titolo} url={pagina} />
    </div>
  );
}

function MenuCalendario({ e, pagina }: { e: Evento; pagina: string }) {
  const rif = useRef<HTMLDetailsElement>(null);
  // si chiude toccando fuori o con Esc, come gli altri menu
  useEffect(() => {
    const fuori = (ev: Event) => {
      const d = rif.current;
      if (d?.open && !d.contains(ev.target as Node)) d.open = false;
    };
    const esc = (ev: KeyboardEvent) => {
      const d = rif.current;
      if (ev.key === 'Escape' && d?.open) {
        d.open = false;
        d.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('click', fuori);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('click', fuori);
      document.removeEventListener('keydown', esc);
    };
  }, []);
  const chiudi = () => {
    if (rif.current) rif.current.open = false;
  };
  return (
    <details className="menu-cal" ref={rif}>
      <summary className="btn sec pic">
        <Icona nome="calendario" /> Aggiungi al calendario
      </summary>
      <div className="menu-cal-voci">
        <a href={linkGoogleCalendar(e, pagina)} target="_blank" rel="noopener noreferrer" onClick={chiudi}>
          Google Calendar
        </a>
        <a href={`/eventi/${e.id}.ics`} download={`evento-${e.id}.ics`} onClick={chiudi}>
          Apple, Outlook e altri (.ics)
        </a>
      </div>
    </details>
  );
}

function Condividi({ titolo, url }: { titolo: string; url: string }) {
  const [copiato, setCopiato] = useState(false);
  useEffect(() => {
    if (!copiato) return;
    const t = setTimeout(() => setCopiato(false), 2500);
    return () => clearTimeout(t);
  }, [copiato]);
  const condividi = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: titolo, url });
      } catch {
        // condivisione chiusa dall'utente: niente da fare
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiato(true);
    } catch {
      prompt('Copia il link della pagina:', url);
    }
  };
  return (
    <button type="button" className="btn sec pic" onClick={() => void condividi()}>
      <Icona nome="condividi" /> <span aria-live="polite">{copiato ? 'Link copiato' : 'Condividi'}</span>
    </button>
  );
}
