import { plurale } from '../../../shared/formatta';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { StatoFoglioSoci } from '../../../shared/tipi';
import { api, ErroreApi } from '../../api';
import { useConferma } from '../../componenti/Conferma';
import { Messaggio } from '../../componenti/Pagina';
import { CopiaFogli } from './CopiaFogli';
import { StoricoPresenze } from './StoricoPresenze';
import { testoSenzaQuota } from './SociDirettivo';

// Scheda "Foglio soci" del direttivo (change sincronizzazione-soci): comanda il foglio Google; le modifiche nate
// sul sito arrivano al foglio solo dopo l'approvazione qui. La guida è in docs/foglio-soci.md.

const quando = (utc: string) =>
  new Date(utc.replace(' ', 'T') + 'Z').toLocaleString('it-IT', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export function FoglioSoci() {
  return (
    <>
      <LibroSoci />
      <StoricoPresenze />
      <CopiaFogli />
    </>
  );
}

function LibroSoci() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['foglio-soci'], queryFn: () => api<StatoFoglioSoci>('/api/admin/foglio-soci') });
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [occupato, setOccupato] = useState(false);
  const chiedi = useConferma();
  const esegui = async (url: string, fatto: string, body?: Record<string, unknown>) => {
    setOccupato(true);
    try {
      const r = await api<{ errore?: string }>(url, { method: 'POST', ...(body ? { body } : {}) });
      setMsg(r.errore ? { testo: 'Sincronizzazione non riuscita: ' + r.errore } : { testo: fatto, ok: true });
    } catch (e) {
      setMsg({ testo: e instanceof ErroreApi ? e.message : 'Errore di rete' });
    }
    setOccupato(false);
    await qc.invalidateQueries({ queryKey: ['foglio-soci'] });
    await qc.invalidateQueries({ queryKey: ['admin', 'soci'] });
  };
  if (q.isPending) return <p className="meta">Caricamento…</p>;
  if (q.isError) return <Messaggio testo={q.error.message} />;
  const d = q.data;
  if (!d.configurato)
    return (
      <div className="card" style={{ maxWidth: 720 }}>
        <h3>Foglio soci</h3>
        <p>
          Il sito non è ancora collegato al foglio Google dei soci. Chi gestisce il sito deve salvare nei secret del
          Worker <code>FOGLIO_SOCI_ID</code> e <code>FOGLIO_SOCI_SCHEDA</code> e condividere il foglio con
          l&apos;account di servizio come Editor.
        </p>
        <p className="meta">Passi dalla dashboard nella guida docs/foglio-soci.md della repository.</p>
      </div>
    );
  const u = d.ultima;
  // la soglia di sicurezza ha fermato le disattivazioni (change soglia-foglio-soci): il direttivo, controllato il
  // foglio, può confermarle
  const fermate = !!u?.errore && u.errore.includes('Disattiva comunque');
  const disattivaComunque = async () => {
    const ok = await chiedi({
      titolo: 'Disattivare comunque i soci tolti dal foglio?',
      testo:
        'Fallo solo se hai controllato il foglio e quei soci vanno davvero tolti: non potranno più entrare e il loro contatto di emergenza si cancella dopo 30 giorni.',
      conferma: 'Disattiva comunque',
      pericolo: true,
    });
    if (ok) await esegui('/api/admin/foglio-soci/sincronizza', 'Sincronizzazione fatta.', { forza: true });
  };
  return (
    <>
      <div className="card" style={{ maxWidth: 720 }}>
        <h3>Foglio soci</h3>
        <p className="meta">
          Comanda il foglio Google: nome, cognome, email, telefono, tessera, quota, numero e scadenza della tessera si
          cambiano lì e il sito li legge ogni ora. Chi viene tolto dal foglio non può più entrare (il direttivo resta
          sempre attivo).
        </p>
        {u ? (
          <p>
            Ultima sincronizzazione: <b>{quando(u.quando)}</b>
            {u.errore ? (
              <>
                <br />
                <span className="tag errore">non riuscita</span> {u.errore}
              </>
            ) : (
              <>
                <br />
                {plurale(u.letti, 'socio', 'soci')} nel foglio; {plurale(u.creati, 'nuovo', 'nuovi')},{' '}
                {plurale(u.aggiornati, 'aggiornato', 'aggiornati')},{' '}
                {plurale(u.disattivati, 'disattivato', 'disattivati')},{' '}
                {plurale(u.scritti, 'modifica scritta', 'modifiche scritte')} nel foglio,{' '}
                {plurale(u.volontari, 'volontario', 'volontari')}.
              </>
            )}
          </p>
        ) : (
          <p>Nessuna sincronizzazione ancora.</p>
        )}
        {u && u.scartate.length > 0 && (
          <details>
            <summary>{plurale(u.scartate.length, 'riga del foglio non letta', 'righe del foglio non lette')}</summary>
            <ul>
              {u.scartate.map((s) => (
                <li key={s.riga}>
                  Riga {s.riga}: {s.motivo}
                </li>
              ))}
            </ul>
          </details>
        )}
        {d.avvisi.colonneMancanti.length > 0 && (
          <p className="msg attenzione">
            Nel foglio mancano le colonne {d.avvisi.colonneMancanti.map((c) => `"${c}"`).join(' e ')}: aggiungile,
            servono per scadenze e solleciti.
          </p>
        )}
        {d.avvisi.senzaScadenza.length > 0 && (
          <p className="msg attenzione">
            {d.avvisi.senzaScadenza.length === 1
              ? '1 socio senza data di scadenza nel Libro Soci'
              : `${d.avvisi.senzaScadenza.length} soci senza data di scadenza nel Libro Soci`}
            : aggiungila nel foglio ({d.avvisi.senzaScadenza.join(', ')}). Intanto vale il 31 dicembre dell&apos;anno di
            quota.
          </p>
        )}
        {d.avvisi.senzaQuota.length > 0 && (
          <p className="msg attenzione">
            {testoSenzaQuota(d.avvisi.senzaQuota.length)} ({d.avvisi.senzaQuota.join(', ')}): controllala nel foglio.
            Intanto lo stato della quota segue la data di scadenza.
          </p>
        )}
        {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
        <button
          className="btn pic"
          style={{ marginTop: '.7rem' }}
          disabled={occupato}
          onClick={() => void esegui('/api/admin/foglio-soci/sincronizza', 'Sincronizzazione fatta.')}
        >
          Sincronizza ora
        </button>
        {fermate && (
          <button
            className="btn sec pic"
            style={{ marginTop: '.7rem', marginLeft: '.5rem' }}
            disabled={occupato}
            onClick={() => void disattivaComunque()}
          >
            Disattiva comunque
          </button>
        )}
      </div>
      <div className="card" style={{ maxWidth: 720, marginTop: '1rem' }}>
        <h3>Modifiche da approvare</h3>
        <p className="meta">
          Cambi fatti dai soci sul sito. Approvati, vengono scritti nel foglio alla sincronizzazione successiva.
        </p>
        {d.modifiche.length === 0 && <p>Nessuna modifica in attesa.</p>}
        {d.modifiche.map((m) => (
          <div key={m.id} style={{ padding: '.6rem 0', borderTop: '1px solid var(--bordo)' }}>
            <b>
              {m.nome} {m.cognome}
            </b>{' '}
            <span className="meta">{m.email}</span>
            <br />
            {m.campo === 'telefono' ? (
              <>
                Telefono: {m.precedente || 'nessuno'} → <b>{m.valore || 'nessuno'}</b>
              </>
            ) : (
              'Socio nuovo da aggiungere al foglio'
            )}
            {m.stato === 'approvata' ? (
              <p className="meta">
                Approvata, ma la scrittura nel foglio non è riuscita: {m.errore}. Si riprova da sola.
              </p>
            ) : (
              <div style={{ display: 'flex', gap: '.5rem', marginTop: '.4rem' }}>
                <button
                  className="btn pic"
                  disabled={occupato}
                  onClick={() => void esegui(`/api/admin/modifiche-foglio/${m.id}/approva`, 'Modifica approvata.')}
                >
                  Approva
                </button>
                <button
                  className="btn sec pic"
                  disabled={occupato}
                  onClick={() => void esegui(`/api/admin/modifiche-foglio/${m.id}/rifiuta`, 'Modifica rifiutata.')}
                >
                  Rifiuta
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
