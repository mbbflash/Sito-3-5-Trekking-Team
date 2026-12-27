import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { api, messaggioDi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { useTitolo } from '../../titolo';
import { titoloPagina } from '../../../shared/titoli';
import './connettore.css';

// Pagina di collegamento di un assistente AI (change connettore-mcp-direttivo, spec connettore-mcp "Collegamento con
// l'account del sito" e "Permesso scelto al collegamento"). Ci si arriva da /oauth/autorizza, già entrati
// nell'area soci con Google o password. Nome dell'app e indirizzo di ritorno arrivano dall'app che chiede: solo testo.

interface Descrizione {
  client: string;
  dominio: string | null;
  indirizzo: string;
  locale: boolean;
}

type Scelta = 'lettura' | 'modifiche';

export function Collega() {
  useTitolo(titoloPagina('Collega un assistente'));
  const [cerca] = useSearchParams();
  const h = cerca.get('h') ?? '';
  const [scelta, setScelta] = useState<Scelta>('lettura');
  const [occupato, setOccupato] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const d = useQuery({
    queryKey: ['collega', h],
    queryFn: () => api<Descrizione>(`/api/collega?h=${encodeURIComponent(h)}`),
    enabled: !!h,
    retry: false,
  });

  const invia = async (s: Scelta | 'annulla') => {
    setOccupato(true);
    setErrore(null);
    try {
      const r = await api<{ vai: string }>('/api/collega', { method: 'POST', body: { h, scelta: s } });
      window.location.assign(r.vai);
    } catch (e) {
      setErrore(messaggioDi(e, 'Errore di rete, riprova.'));
      setOccupato(false);
    }
  };

  if (!h || d.isError)
    return (
      <div className="card collega">
        <h2>Collega un assistente</h2>
        <Messaggio
          testo={
            h
              ? messaggioDi(d.error, 'Errore di rete, riprova.')
              : 'Richiesta incompleta: ricomincia il collegamento dall’assistente.'
          }
        />
        <Link className="btn sec" to="/area">
          Torna all&apos;area soci
        </Link>
      </div>
    );
  if (d.isPending)
    return (
      <div className="card collega">
        <p className="meta">Caricamento…</p>
      </div>
    );

  const app = d.data;
  return (
    <div className="card collega" data-testid="collega">
      <h2>Collegare {app.client} al pannello del direttivo?</h2>
      <p>
        {app.client} potrà leggere eventi, iscritti, soci, adesioni e statistiche del pannello con il tuo account. Email
        e telefoni li vede solo quando glieli chiedi. Ogni sua chiamata finisce nel registro del connettore.
      </p>
      <dl className="collega-dati">
        <dt>App</dt>
        <dd>
          {app.client}
          {app.dominio ? ` (${app.dominio})` : ' (nome indicato dall’app, non verificato)'}
        </dd>
        <dt>Torna a</dt>
        <dd>{app.indirizzo}</dd>
      </dl>
      {app.locale && (
        <Messaggio testo="L’app torna a un indirizzo di questo computer: collega solo un programma che hai installato tu." />
      )}
      <fieldset className="collega-permesso">
        <legend>Cosa può fare</legend>
        <div className="scelte-tessera">
          <label className="scelta">
            <input
              type="radio"
              name="permesso"
              value="lettura"
              checked={scelta === 'lettura'}
              onChange={() => setScelta('lettura')}
            />
            <span>
              <b>Solo lettura</b>
              <br />
              Legge i dati del pannello e non cambia nulla.
            </span>
          </label>
          <label className="scelta">
            <input
              type="radio"
              name="permesso"
              value="modifiche"
              checked={scelta === 'modifiche'}
              onChange={() => setScelta('modifiche')}
            />
            <span>
              <b>Lettura e modifiche</b>
              <br />
              Può anche modificare: le modifiche normali si annullano per 10 minuti, quelle importanti ti chiedono un sì
              in chat. Quelle irreversibili e quelle che toccano accessi, pagamenti o email le confermi tu nel sito.
            </span>
          </label>
        </div>
      </fieldset>
      <p className="meta">
        Il collegamento dura al massimo 30 giorni e si chiude dopo 7 giorni senza usarlo. Puoi cambiare il permesso o
        scollegarlo da Profilo, Dispositivi collegati.
      </p>
      {errore && <Messaggio testo={errore} />}
      <div className="azioni-modale">
        <button type="button" className="btn" disabled={occupato} onClick={() => void invia(scelta)}>
          Collega {app.client}
        </button>
        <button type="button" className="btn sec" disabled={occupato} onClick={() => void invia('annulla')}>
          Annulla
        </button>
      </div>
    </div>
  );
}
