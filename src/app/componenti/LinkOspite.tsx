import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { dataLunga } from '../../shared/titoli';
import { api, ErroreApi } from '../api';
import { Messaggio } from './Pagina';

// Pezzi comuni alle due pagine aperte dal link personale delle email all'ospite, "Conferma il posto" e "Cancella
// iscrizione" (change ospite-conferma-posto). Aprire la pagina non cambia nulla: serve il pulsante, perché i filtri
// antispam aprono da soli i link delle email.

export interface IscrizioneOspite {
  titolo: string;
  data: string;
  ora: string | null;
  stato: string;
  in_attesa: boolean;
  da_confermare: boolean;
  nome: string;
  passata: boolean;
}

type Lettura =
  | { fase: 'verifica' }
  | { fase: 'pronto'; i: IscrizioneOspite }
  | { fase: 'errore'; testo: string }
  | { fase: 'senza-link' };

export const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete, riprova tra poco.');

/**
 * Legge l'iscrizione del link, una volta sola. Il link resta solo in memoria: appena letto sparisce dall'indirizzo,
 * così non finisce nella cronologia.
 */
export function useIscrizioneDelLink(): { token: string; lettura: Lettura } {
  const [params, setParams] = useSearchParams();
  const [token] = useState(() => params.get('t') ?? '');
  const [lettura, setLettura] = useState<Lettura>(token ? { fase: 'verifica' } : { fase: 'senza-link' });

  useEffect(() => {
    if (!token) return;
    const p = new URLSearchParams(params);
    p.delete('t');
    setParams(p, { replace: true });
    let vivo = true;
    api<IscrizioneOspite>(`/api/ospite/iscrizione?t=${encodeURIComponent(token)}`, { cache: 'no-store' })
      .then((i) => vivo && setLettura({ fase: 'pronto', i }))
      .catch((e: unknown) => vivo && setLettura({ fase: 'errore', testo: messaggioDi(e) }));
    return () => {
      vivo = false;
    };
    // si legge una volta sola, con il link aperto
  }, [token]);

  return { token, lettura };
}

/** Quello che si vede finché il link non è letto, o se non vale. */
export function AttesaLink({ lettura, senzaLink }: { lettura: Lettura; senzaLink: string }) {
  if (lettura.fase === 'verifica') return <p className="meta">Controllo il link…</p>;
  if (lettura.fase === 'senza-link') return <p>{senzaLink}</p>;
  if (lettura.fase === 'errore')
    return (
      <>
        <Messaggio testo={lettura.testo} />
        <p>
          Se pensi sia un errore scrivi a <a href="mailto:trequintitrekking@gmail.com">trequintitrekking@gmail.com</a>.
        </p>
      </>
    );
  return null;
}

/** Riquadro con titolo, data e stato dell'evento. */
export function RiquadroUscita({ i }: { i: IscrizioneOspite }) {
  return (
    <div className="disdici-uscita">
      <b>{i.titolo}</b>
      <span className="meta">{dataLunga(i.data) + (i.ora ? `, ore ${i.ora}` : '')}</span>
      {i.stato && <span className="tag">{i.stato}</span>}
    </div>
  );
}
