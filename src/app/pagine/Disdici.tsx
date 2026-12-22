import { useState } from 'react';
import { Link } from 'react-router';
import { titoloPagina } from '../../shared/titoli';
import { api } from '../api';
import {
  AttesaLink,
  RiquadroUscita,
  messaggioDi,
  useIscrizioneDelLink,
  type IscrizioneOspite,
} from '../componenti/LinkOspite';
import { Messaggio, Principale } from '../componenti/Pagina';
import { useTitolo } from '../titolo';

// Cancellazione dell'iscrizione di un ospite dal link personale delle email (change email-conferme-iscrizioni, spec
// iscrizioni-uscite "Disdetta dell'ospite con il link"). Lettura del link in componenti/LinkOspite.tsx.

export function Disdici() {
  useTitolo(titoloPagina('Cancella iscrizione'));
  const { token, lettura } = useIscrizioneDelLink();
  const [fatto, setFatto] = useState<{ i: IscrizioneOspite; email: boolean } | null>(null);
  const [invio, setInvio] = useState(false);
  const [errore, setErrore] = useState('');

  const cancella = async (i: IscrizioneOspite) => {
    setInvio(true);
    setErrore('');
    try {
      const r = await api<{ email?: boolean }>('/api/ospite/disdici', { method: 'POST', body: { t: token } });
      setFatto({ i, email: !!r.email });
    } catch (e) {
      setErrore(messaggioDi(e));
      setInvio(false);
    }
  };
  const i = lettura.fase === 'pronto' ? lettura.i : null;

  return (
    <Principale classe="area">
      <div className="card disdici" style={{ maxWidth: 460, margin: '2rem auto' }}>
        {fatto ? (
          <>
            <h2>Iscrizione cancellata</h2>
            <div role="status">
              <Messaggio
                ok
                testo={
                  fatto.email
                    ? `L'iscrizione a ${fatto.i.titolo} è cancellata. Ti abbiamo mandato un'email di conferma.`
                    : `L'iscrizione a ${fatto.i.titolo} è cancellata.`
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
            <AttesaLink lettura={lettura} senzaLink="Apri il link che trovi nell'email di conferma dell'iscrizione." />
            {i && (
              <>
                <p>
                  {i.nome ? `Ciao ${i.nome}, ` : ''}
                  {i.in_attesa ? "sei in lista d'attesa per questo evento." : "hai un'iscrizione a questo evento."}
                </p>
                <RiquadroUscita i={i} />
                {i.passata ? (
                  <Messaggio testo="L'evento è già passato: non c'è più niente da cancellare." />
                ) : (
                  <>
                    <p>
                      {i.in_attesa
                        ? 'Se lo cancelli esci dalla lista d’attesa.'
                        : 'Se lo cancelli il tuo posto passa a chi è in lista d’attesa.'}
                    </p>
                    {errore && <Messaggio testo={errore} />}
                    <div className="disdici-azioni">
                      <button className="btn" disabled={invio} onClick={() => void cancella(i)}>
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
