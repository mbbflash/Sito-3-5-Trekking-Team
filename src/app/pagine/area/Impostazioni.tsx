import { lazy, Suspense, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api';
import { useAvvisiTecnici } from '../../query';
import { inScadenza, quanteInScadenza } from '../../../shared/avvisi-tecnici';
import { AvvisiTecnici } from './AvvisiTecnici';
import { CalendarioDirettivo } from './CalendarioDirettivo';
import { FunzioniSito } from './FunzioniSito';
import { InterruttoreQuiz } from './InterruttoreQuiz';
import { StagioniSito } from './StagioniSito';
import { GuidaVersioni } from './GuidaVersioni';
import { LimiteEmail } from './LimiteEmail';
import { ListaZaino } from './ListaZaino';
import { ChiQuando, Stato, type VocePagina } from './PagineSito';

// card del connettore per assistenti AI, scaricata solo quando si apre la sua riga (change connettore-mcp-direttivo)
const ConnettoreAI = lazy(() => import('./ConnettoreAI'));

/** Una riga chiusa che si apre al tocco: le impostazioni si cambiano di rado (change direttivo-snello). */
function Riga({
  titolo,
  aiuto,
  children,
  aperta,
}: {
  titolo: string;
  aiuto: ReactNode;
  children: ReactNode;
  aperta?: (si: boolean) => void;
}) {
  return (
    <details className="card impostazione" onToggle={(e) => aperta?.(e.currentTarget.open)}>
      <summary>
        <span className="impostazione-titolo">{titolo}</span>
        <span className="meta">{aiuto}</span>
      </summary>
      <div className="impostazione-corpo">{children}</div>
    </details>
  );
}

/** Gestione › Impostazioni: tutte le impostazioni del sito in un posto solo. */
export function Impostazioni() {
  const [connettore, setConnettore] = useState(false);
  const q = useQuery({
    queryKey: ['admin', 'pagine-sito'],
    queryFn: () => api<VocePagina[]>('/api/admin/pagine-sito'),
  });
  const avvisi = useAvvisiTecnici(true).data;
  const nChiavi = avvisi ? inScadenza(avvisi) : 0;
  const statoDi = (slug: string) => {
    const p = q.data?.find((x) => x.slug === slug);
    if (!p || p.stato === 'originale') return <span className="meta guida-stato">Testo di partenza</span>;
    return (
      <span className="guida-stato">
        <Stato p={p} />
        <ChiQuando p={p} />
      </span>
    );
  };
  return (
    <div className="impostazioni">
      <Riga titolo="Funzioni del sito" aiuto="Accendi o spegni le parti del sito">
        <FunzioniSito />
      </Riga>
      <Riga titolo="Quiz della serata" aiuto="Pulsante Quiz nel menu">
        <InterruttoreQuiz />
      </Riga>
      <Riga titolo="Decorazioni di stagione" aiuto="Addobbi del sito nei periodi dell'anno">
        <StagioniSito />
      </Riga>
      <Riga titolo="Guida per la prima uscita" aiuto="Quale versione mostrare ai nuovi">
        <GuidaVersioni statoDi={statoDi} />
      </Riga>
      <Riga titolo="Lista dello zaino" aiuto="Cosa portare, per le pagine delle uscite">
        <ListaZaino />
      </Riga>
      <Riga
        titolo="Connettore per assistenti AI"
        aiuto="Il pannello da Claude o ChatGPT"
        aperta={(si) => si && setConnettore(true)}
      >
        {connettore && (
          <Suspense fallback={<p className="meta">Caricamento…</p>}>
            <ConnettoreAI />
          </Suspense>
        )}
      </Riga>
      <Riga titolo="Calendario del direttivo" aiuto="Le uscite in Google Calendar e chi è invitato">
        <CalendarioDirettivo />
      </Riga>
      <Riga titolo="Limite delle email" aiuto="Quante ne manda il sito al massimo in 24 ore">
        <LimiteEmail />
      </Riga>
      <Riga
        titolo="Avvisi tecnici"
        aiuto={
          nChiavi ? (
            <span className="tag attenzione">{quanteInScadenza(nChiavi)}</span>
          ) : (
            'Chiavi in scadenza e chi riceve le email'
          )
        }
      >
        <AvvisiTecnici />
      </Riga>
    </div>
  );
}
