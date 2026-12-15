import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi } from '../../api';
import { se, useConferma } from '../../componenti/Conferma';
import { Messaggio } from '../../componenti/Pagina';
import { useInLinea } from '../../pwa/rete';
import type { SessioneAperta } from '../../../shared/tipi';

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');

// Dispositivi collegati del Profilo (change sessioni-protette): dove sei entrato, con cosa e quando l'hai usato
// l'ultima volta; "Esci" chiude la sessione di un dispositivo perso o prestato.

/** "adesso", "5 minuti fa", "3 ore fa", "ieri", "12 giorni fa". */
export function daQuanto(ms: number | null, ora = Date.now()): string {
  if (ms === null) return 'non registrato';
  const minuti = Math.floor((ora - ms) / 60000);
  if (minuti < 2) return 'adesso';
  if (minuti < 60) return `${minuti} minuti fa`;
  const ore = Math.floor(minuti / 60);
  if (ore < 24) return ore === 1 ? "un'ora fa" : `${ore} ore fa`;
  const giorni = Math.floor(ore / 24);
  return giorni === 1 ? 'ieri' : `${giorni} giorni fa`;
}

/** Sessioni mostrate prima di "Mostra tutti". */
const VISIBILI = 4;

const METODO: Record<string, string> = { password: 'con email e password', google: 'con Google' };

export function DispositiviCollegati() {
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [occupato, setOccupato] = useState(false);
  const chiedi = useConferma();
  const elenco = useQuery({ queryKey: ['sessioni'], queryFn: () => api<SessioneAperta[]>('/api/sessioni') });
  const esegui = async (percorso: string, fatto: string) => {
    setOccupato(true);
    setMsg(null);
    try {
      await api(percorso, { method: 'POST' });
      await qc.invalidateQueries({ queryKey: ['sessioni'] });
      setMsg({ testo: fatto, ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    } finally {
      setOccupato(false);
    }
  };
  const [tutti, setTutti] = useState(false);
  const sessioni = elenco.data ?? [];
  const altre = sessioni.filter((s) => !s.questa).length;
  // con tanti accessi l'elenco si accorcia: i più recenti, poi "Mostra tutti"
  const visibili = tutti ? sessioni : sessioni.slice(0, VISIBILI);
  return (
    <div className="card" data-testid="dispositivi">
      <h3>Dispositivi collegati</h3>
      <p className="meta" style={{ marginTop: 0 }}>
        Dove sei entrato nell&apos;area soci. Se non riconosci un dispositivo, o ne hai perso uno, fallo uscire.
      </p>
      {elenco.isPending && <p className="meta">Caricamento…</p>}
      {elenco.isError && <Messaggio testo={messaggioDi(elenco.error)} />}
      {sessioni.length > 0 && (
        <ul className="metodi-accesso">
          {visibili.map((s) => (
            <li key={s.id}>
              <span>
                <b>{s.dispositivo}</b>
                {s.questa && <span className="etichetta-qui"> Questo dispositivo</span>}
                <br />
                <span className="meta">
                  {s.metodo ? `Entrato ${METODO[s.metodo]}, ` : ''}
                  {s.questa ? 'in uso adesso' : `ultimo uso ${daQuanto(s.ultimo_uso)}`}
                </span>
              </span>
              {!s.questa && (
                <button
                  type="button"
                  className="btn sec pic"
                  disabled={!inLinea || occupato}
                  aria-label={`Fai uscire ${s.dispositivo}`}
                  onClick={() => void esegui(`/api/sessioni/${s.id}/esci`, `${s.dispositivo}: uscita fatta.`)}
                >
                  Esci
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!tutti && sessioni.length > VISIBILI && (
        <p>
          <button type="button" className="link" onClick={() => setTutti(true)}>
            Mostra tutti i {sessioni.length} dispositivi
          </button>
        </p>
      )}
      {altre > 1 && (
        <button
          type="button"
          className="btn sec"
          disabled={!inLinea || occupato}
          onClick={() =>
            void chiedi({
              titolo: 'Far uscire tutti gli altri dispositivi?',
              testo: `Su ${altre} dispositivi bisognerà rientrare. Questo resta collegato.`,
              conferma: 'Fai uscire',
            }).then(se(() => esegui('/api/sessioni/esci-altre', 'Tutti gli altri dispositivi sono usciti.')))
          }
        >
          Esci da tutti gli altri dispositivi
        </button>
      )}
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
    </div>
  );
}
