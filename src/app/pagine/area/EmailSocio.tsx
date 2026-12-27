// "Le email che ricevi" nel Profilo (change area-soci-nuove-funzioni, spec area-soci): il socio sceglie le email non
// essenziali. Ogni interruttore si salva subito e compare solo se il direttivo ha acceso la funzione del sito.

import './area-soci-nuove.css';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, messaggioDi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { apiSocio } from '../../pwa/area-offline';
import { useFunzione } from '../../query';
import { useInLinea } from '../../pwa/rete';
import type { DatiProfilo } from '../../tipi';
import { INTERRUTTORE } from '../../componenti/interruttore';

export function EmailSocio() {
  const q = useQuery({ queryKey: ['profilo'], queryFn: () => apiSocio<DatiProfilo>('/api/profilo') });
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const promemoriaSito = useFunzione('email_promemoria');
  const novitaSito = useFunzione('email_novita');
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const promemoria = q.data?.email_promemoria !== 0;
  const novita = q.data?.email_novita === 1;
  const salva = async (scelte: { promemoria: boolean; novita: boolean }) => {
    setMsg(null);
    // subito, prima della risposta: toccando di seguito il secondo interruttore parte anche la scelta del primo
    qc.setQueryData<DatiProfilo>(['profilo'], (d) =>
      d ? { ...d, email_promemoria: scelte.promemoria ? 1 : 0, email_novita: scelte.novita ? 1 : 0 } : d,
    );
    try {
      await api('/api/profilo/email', { method: 'POST', body: scelte });
      setMsg({ testo: 'Salvato.', ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
      await qc.invalidateQueries({ queryKey: ['profilo'] });
    }
  };
  if (!promemoriaSito && !novitaSito) return null;
  const spento = !q.data || !inLinea;
  return (
    <div className="card">
      <h3>Le email che ricevi</h3>
      {promemoriaSito && (
        <label className="riga-interruttore">
          <input
            type="checkbox"
            {...INTERRUTTORE}
            checked={promemoria}
            disabled={spento}
            onChange={(e) => void salva({ promemoria: e.currentTarget.checked, novita })}
          />
          <span>
            Promemoria la sera prima
            <span className="meta riga-aiuto">
              Ora e ritrovo delle uscite a cui sei iscritto, dalle 17 del giorno prima.
            </span>
          </span>
        </label>
      )}
      {novitaSito && (
        <label className="riga-interruttore">
          <input
            type="checkbox"
            {...INTERRUTTORE}
            checked={novita}
            disabled={spento}
            onChange={(e) => void salva({ promemoria, novita: e.currentTarget.checked })}
          />
          <span>
            Nuovi eventi, il lunedì
            <span className="meta riga-aiuto">Un&apos;email il lunedì mattina, solo se ci sono eventi nuovi.</span>
          </span>
        </label>
      )}
      <p className="meta">
        Conferme, disdette, cambi di programma, lista d&apos;attesa e comunicazioni del direttivo arrivano sempre:
        servono per le uscite a cui sei iscritto.
      </p>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
    </div>
  );
}
