// Scheda Proponi dei soci: idee per nuove uscite.
// Diviso da Schede.tsx senza cambiare nulla (change componenti-divisi).
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../../../api';
import { Messaggio } from '../../../componenti/Pagina';
import { useFunzione } from '../../../query';
import { useInLinea } from '../../../pwa/rete';
import { IdeeDeiSoci, LeTueProposte } from '../Idee';
import { messaggioDi, SenzaRete } from './comuni';

export function Proponi() {
  const qc = useQueryClient();
  const idee = useFunzione('idee_soci');
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const inLinea = useInLinea();
  const invia = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    try {
      await api('/api/proposte', { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      form.reset();
      setMsg({ testo: 'Proposta inviata al direttivo.', ok: true });
      await qc.invalidateQueries({ queryKey: ['idee'] });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  return (
    <>
      <p>
        <Link to="/area/uscite">← Torna agli eventi</Link>
      </p>
      {/* idee dei soci da votare e stato delle proprie proposte (change area-soci-nuove-funzioni) */}
      <div className="profilo-griglia">
        <div className="profilo-colonna">
          <div className="card">
            <h3>Proponi un&apos;escursione o un&apos;attività</h3>
            <p className="meta">
              Il direttivo legge tutte le proposte e ti ricontatta.
              {idee && ' Può anche mostrarle agli altri soci per raccogliere voti, sempre senza il tuo nome.'}
            </p>
            <form onSubmit={invia}>
              <label htmlFor="pr-titolo">Dove / che cosa *</label>
              <input id="pr-titolo" name="titolo" required maxLength={150} placeholder="Es. Anello del Monte Forato" />
              <label htmlFor="pr-periodo">Periodo indicativo</label>
              <input id="pr-periodo" name="periodo" maxLength={100} placeholder="Es. primavera, un sabato di maggio" />
              <label htmlFor="pr-desc">Descrizione *</label>
              <textarea
                id="pr-desc"
                name="descrizione"
                required
                maxLength={3000}
                placeholder="Percorso, km e dislivello se li conosci, perché ti piace…"
              />
              {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
              {!inLinea && <SenzaRete cosa="inviare la proposta" />}
              <button className="btn" style={{ marginTop: '.8rem' }} disabled={!inLinea}>
                Invia proposta
              </button>
            </form>
          </div>
          <LeTueProposte />
        </div>
        <div className="profilo-colonna">
          <IdeeDeiSoci />
        </div>
      </div>
    </>
  );
}
