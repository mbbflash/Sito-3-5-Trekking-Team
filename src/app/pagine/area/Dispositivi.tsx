import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi } from '../../api';
import { se, useConferma } from '../../componenti/Conferma';
import { Messaggio } from '../../componenti/Pagina';
import { useInLinea } from '../../pwa/rete';
import { useMe } from '../../componenti/Google';
import { SceltaGoogle } from './SceltaGoogle';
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
  const esegui = async (percorso: string, fatto: string, body?: { scollega: number[] }) => {
    setOccupato(true);
    setMsg(null);
    try {
      await api(percorso, { method: 'POST', body });
      await Promise.all(
        [['sessioni'], ...(body ? [['me'], ['collegamenti']] : [])].map((queryKey) =>
          qc.invalidateQueries({ queryKey }),
        ),
      );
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
          onClick={() => {
            const scelte = { scollega: [] as number[] };
            void chiedi({
              titolo: 'Far uscire tutti gli altri dispositivi?',
              testo: <CosaSiChiude altre={altre} scelte={scelte} />,
              conferma: 'Fai uscire',
            }).then(se(() => esegui('/api/sessioni/esci-altre', 'Tutti gli altri dispositivi sono usciti.', scelte)));
          }}
        >
          Esci da tutti gli altri dispositivi
        </button>
      )}
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
      <AssistentiCollegati />
    </div>
  );
}

/** Testo della conferma, con gli account Google da togliere insieme; la scelta torna in `scelte`. */
function CosaSiChiude({ altre, scelte }: { altre: number; scelte: { scollega: number[] } }) {
  const [scelti, setScelti] = useState<number[]>([]);
  const direttivo = useMe().data?.utente?.ruolo === 'direttivo';
  return (
    <>
      <p>
        Su {altre} dispositivi bisognerà rientrare. Questo resta collegato.
        {direttivo && ' Anche gli assistenti AI andranno ricollegati.'}
      </p>
      <SceltaGoogle
        scelti={scelti}
        cambia={(ids) => {
          setScelti(ids);
          scelte.scollega = ids;
        }}
      />
    </>
  );
}

interface Assistente {
  client_id: string;
  client: string;
  permesso: 'lettura' | 'modifiche';
  creato: number;
  ultimo_uso: number | null;
}

const PERMESSO = { lettura: 'Solo lettura', modifiche: 'Lettura e modifiche' } as const;

/** "18 dic": giorno del collegamento di un assistente. */
const giornoBreve = (ms: number) => new Date(ms).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });

/**
 * Assistenti AI collegati al pannello del direttivo (change connettore-mcp-direttivo, spec connettore-mcp
 * "Scollegamento" e "Permesso scelto al collegamento"): permesso cambiabile e Scollega, con effetto dalla chiamata dopo.
 */
function AssistentiCollegati() {
  const me = useMe();
  const dir = me.data?.utente?.ruolo === 'direttivo';
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const chiedi = useConferma();
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [occupato, setOccupato] = useState(false);
  const elenco = useQuery({
    queryKey: ['collegamenti'],
    queryFn: () => api<Assistente[]>('/api/collegamenti'),
    enabled: dir,
  });
  const assistenti = elenco.data ?? [];
  if (!dir || assistenti.length === 0) return null;
  const esegui = async (fai: () => Promise<unknown>, fatto: string) => {
    setOccupato(true);
    setMsg(null);
    try {
      await fai();
      await qc.invalidateQueries({ queryKey: ['collegamenti'] });
      setMsg({ testo: fatto, ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    } finally {
      setOccupato(false);
    }
  };
  return (
    <div data-testid="assistenti-collegati">
      <h4>Assistenti AI collegati</h4>
      <ul className="metodi-accesso">
        {assistenti.map((a) => (
          <li key={a.client_id}>
            <span>
              <b>{a.client}</b>, collegato il {giornoBreve(a.creato)}
              <br />
              <span className="meta">{a.ultimo_uso ? `ultimo uso ${daQuanto(a.ultimo_uso)}` : 'non ancora usato'}</span>
              <br />
              <label className="meta">
                Permesso{' '}
                <select
                  value={a.permesso}
                  disabled={!inLinea || occupato}
                  onChange={(e) => {
                    const permesso = e.target.value as Assistente['permesso'];
                    void esegui(
                      () => api('/api/collegamenti', { method: 'PUT', body: { client_id: a.client_id, permesso } }),
                      `${a.client}: ${PERMESSO[permesso]}.`,
                    );
                  }}
                >
                  <option value="lettura">{PERMESSO.lettura}</option>
                  <option value="modifiche">{PERMESSO.modifiche}</option>
                </select>
              </label>
            </span>
            <button
              type="button"
              className="btn sec pic"
              disabled={!inLinea || occupato}
              aria-label={`Scollega ${a.client}`}
              onClick={() =>
                void chiedi({
                  titolo: `Scollegare ${a.client}?`,
                  testo: 'Smette subito di leggere il pannello. Per usarlo di nuovo dovrai collegarlo dall’app.',
                  conferma: 'Scollega',
                }).then(
                  se(() =>
                    esegui(
                      () => api(`/api/collegamenti?client=${encodeURIComponent(a.client_id)}`, { method: 'DELETE' }),
                      `${a.client} scollegato.`,
                    ),
                  ),
                )
              }
            >
              Scollega
            </button>
          </li>
        ))}
      </ul>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
    </div>
  );
}
