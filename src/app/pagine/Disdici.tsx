import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { titoloPagina, dataLunga } from '../../shared/titoli';
import { api, ErroreApi } from '../api';
import { Messaggio, Principale } from '../componenti/Pagina';
import { useTitolo } from '../titolo';

// Cancellazione dell'iscrizione di un ospite dal link personale delle email (change email-conferme-iscrizioni, spec
// iscrizioni-uscite "Disdetta dell'ospite con il link"). Aprire la pagina non cambia nulla: serve il pulsante, perché
// i filtri antispam aprono da soli i link delle email. Il link resta solo in memoria: appena letto sparisce
// dall'indirizzo, così non finisce nella cronologia.

interface IscrizioneOspite {
  titolo: string;
  data: string;
  ora: string | null;
  stato: string;
  in_attesa: boolean;
  nome: string;
  passata: boolean;
}

type Stato =
  | { fase: 'verifica' }
  | { fase: 'pronto'; i: IscrizioneOspite }
  | { fase: 'fatto'; i: IscrizioneOspite; email: boolean }
  | { fase: 'errore'; testo: string }
  | { fase: 'senza-link' };

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete, riprova tra poco.');

export function Disdici() {
  useTitolo(titoloPagina('Cancella iscrizione'));
  const [params, setParams] = useSearchParams();
  const [token] = useState(() => params.get('t') ?? '');
  const [stato, setStato] = useState<Stato>(token ? { fase: 'verifica' } : { fase: 'senza-link' });
  const [invio, setInvio] = useState(false);
  const [errore, setErrore] = useState('');

  useEffect(() => {
    if (!token) return;
    const p = new URLSearchParams(params);
    p.delete('t');
    setParams(p, { replace: true });
    let vivo = true;
    api<IscrizioneOspite>(`/api/ospite/iscrizione?t=${encodeURIComponent(token)}`, { cache: 'no-store' })
      .then((i) => vivo && setStato({ fase: 'pronto', i }))
      .catch((e: unknown) => vivo && setStato({ fase: 'errore', testo: messaggioDi(e) }));
    return () => {
      vivo = false;
    };
    // si legge una volta sola, con il link aperto
  }, [token]);

  const cancella = async (i: IscrizioneOspite) => {
    setInvio(true);
    setErrore('');
    try {
      const r = await api<{ email?: boolean }>('/api/ospite/disdici', { method: 'POST', body: { t: token } });
      setStato({ fase: 'fatto', i, email: !!r.email });
    } catch (e) {
      setErrore(messaggioDi(e));
      setInvio(false);
    }
  };

  const quando = (i: IscrizioneOspite) => dataLunga(i.data) + (i.ora ? `, ore ${i.ora}` : '');

  return (
    <Principale classe="area">
      <div className="card disdici" style={{ maxWidth: 460, margin: '2rem auto' }}>
        {stato.fase === 'fatto' ? (
          <>
            <h2>Iscrizione cancellata</h2>
            <div role="status">
              <Messaggio
                ok
                testo={
                  stato.email
                    ? `L'iscrizione a ${stato.i.titolo} è cancellata. Ti abbiamo mandato un'email di conferma.`
                    : `L'iscrizione a ${stato.i.titolo} è cancellata.`
                }
              />
            </div>
            <p>Se è stato un errore puoi iscriverti di nuovo dalla pagina dell&apos;evento, finché ci sono posti.</p>
            <Link className="btn" to="/eventi">
              Guarda i prossimi eventi
            </Link>
          </>
        ) : (
          <>
            <h2>Cancella iscrizione</h2>
            {stato.fase === 'verifica' && <p className="meta">Controllo il link…</p>}
            {stato.fase === 'senza-link' && (
              <p>Apri il link che trovi nell&apos;email di conferma dell&apos;iscrizione.</p>
            )}
            {stato.fase === 'errore' && (
              <>
                <Messaggio testo={stato.testo} />
                <p>
                  Se pensi sia un errore scrivi a{' '}
                  <a href="mailto:trequintitrekking@gmail.com">trequintitrekking@gmail.com</a>.
                </p>
              </>
            )}
            {stato.fase === 'pronto' && (
              <>
                <p>
                  {stato.i.nome ? `Ciao ${stato.i.nome}, ` : ''}
                  {stato.i.in_attesa
                    ? "sei in lista d'attesa per questo evento."
                    : "hai un'iscrizione a questo evento."}
                </p>
                <div className="disdici-uscita">
                  <b>{stato.i.titolo}</b>
                  <span className="meta">{quando(stato.i)}</span>
                  {stato.i.stato && <span className="tag terra">{stato.i.stato}</span>}
                </div>
                {stato.i.passata ? (
                  <Messaggio testo="L'evento è già passato: non c'è più niente da cancellare." />
                ) : (
                  <>
                    <p>
                      {stato.i.in_attesa
                        ? 'Se lo cancelli esci dalla lista d’attesa.'
                        : 'Se lo cancelli il tuo posto passa a chi è in lista d’attesa.'}
                    </p>
                    {errore && <Messaggio testo={errore} />}
                    <div className="disdici-azioni">
                      <button className="btn" disabled={invio} onClick={() => void cancella(stato.i)}>
                        {invio ? 'Cancello…' : 'Cancella iscrizione'}
                      </button>
                      <Link className="btn sec" to="/eventi">
                        Lascia com&apos;è
                      </Link>
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>
    </Principale>
  );
}
