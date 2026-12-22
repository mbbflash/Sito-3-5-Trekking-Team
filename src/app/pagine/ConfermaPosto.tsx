import { useState } from 'react';
import { Link } from 'react-router';
import { titoloPagina } from '../../shared/titoli';
import { api } from '../api';
import { AttesaLink, RiquadroUscita, messaggioDi, useIscrizioneDelLink } from '../componenti/LinkOspite';
import { Messaggio, Principale } from '../componenti/Pagina';
import { useTitolo } from '../titolo';

// L'ospite conferma il posto dal link personale della prima email (change ospite-conferma-posto, spec
// iscrizioni-uscite "Conferma del posto dell'ospite").

export function ConfermaPosto() {
  useTitolo(titoloPagina('Conferma il posto'));
  const { token, lettura } = useIscrizioneDelLink();
  const [esito, setEsito] = useState<{ in_attesa: boolean } | null>(null);
  const [invio, setInvio] = useState(false);
  const [errore, setErrore] = useState('');
  const i = lettura.fase === 'pronto' ? lettura.i : null;
  const fatto = esito ?? (i && !i.da_confermare ? i : null);

  const conferma = async () => {
    setInvio(true);
    setErrore('');
    try {
      setEsito(await api<{ in_attesa: boolean }>('/api/ospite/conferma', { method: 'POST', body: { t: token } }));
    } catch (e) {
      setErrore(messaggioDi(e));
    }
    setInvio(false);
  };

  return (
    <Principale classe="area">
      <div className="card disdici" style={{ maxWidth: 460, margin: '2rem auto' }}>
        <h2>{fatto ? 'Posto confermato' : 'Conferma il posto'}</h2>
        <AttesaLink
          lettura={lettura}
          senzaLink="Apri il link che trovi nell'email ricevuta dopo l'iscrizione. Hai 48 ore, poi il posto può passare a un'altra persona."
        />
        {lettura.fase === 'errore' && (
          <p>
            Se sono passate più di 48 ore il posto si è liberato, puoi iscriverti di nuovo dalla{' '}
            <Link to="/eventi">pagina degli eventi</Link>.
          </p>
        )}
        <div role="status">
          {fatto && (
            <Messaggio
              ok
              testo={
                fatto.in_attesa
                  ? "Sei in lista d'attesa. Se si libera un posto ti scriviamo."
                  : 'Il posto è tuo. Ci vediamo lì!'
              }
            />
          )}
        </div>
        {i && !fatto && <p>Premi il pulsante per confermare che ci sei.</p>}
        {i && <RiquadroUscita i={i} />}
        {i && !fatto && i.passata && <Messaggio testo="L'evento è già passato." />}
        {errore && <Messaggio testo={errore} />}
        {i && !(i.passata && !fatto) && (
          <div className="disdici-azioni">
            {fatto ? (
              <Link className="btn" to="/eventi">
                Guarda i prossimi eventi
              </Link>
            ) : (
              <button className="btn" disabled={invio} onClick={() => void conferma()}>
                {invio ? 'Confermo…' : 'Conferma il posto'}
              </button>
            )}
          </div>
        )}
        {i && !fatto && !i.passata && (
          <p className="meta">
            Se non vieni più puoi usare il pulsante &quot;Cancella iscrizione&quot; dell&apos;email.
          </p>
        )}
      </div>
    </Principale>
  );
}
