import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api';
import { FunzioniSito } from './FunzioniSito';
import { InterruttoreQuiz } from './InterruttoreQuiz';
import { StagioniSito } from './StagioniSito';
import { GuidaVersioni } from './GuidaVersioni';
import { ListaZaino } from './ListaZaino';
import { ChiQuando, Stato, type VocePagina } from './PagineSito';

/** Una riga chiusa che si apre al tocco: le impostazioni si cambiano di rado (change direttivo-snello). */
function Riga({ titolo, aiuto, children }: { titolo: string; aiuto: string; children: ReactNode }) {
  return (
    <details className="card impostazione">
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
  const q = useQuery({
    queryKey: ['admin', 'pagine-sito'],
    queryFn: () => api<VocePagina[]>('/api/admin/pagine-sito'),
  });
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
    </div>
  );
}
