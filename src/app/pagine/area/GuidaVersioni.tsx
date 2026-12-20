import { useEffect, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import {
  GUIDA,
  NOMI_VERSIONI,
  STAGIONI,
  VERSIONI_GUIDA,
  aGiornoMese,
  daGiornoMese,
  slugGuida,
  versioneDellaGuida,
  type ImpostazioniGuida,
  type Stagione,
  type VersioneGuida,
} from '../../../shared/guida';
import { api } from '../../api';
import { rinfresca } from '../../query';
import { Messaggio } from '../../componenti/Pagina';
import type { Impostazioni } from '../../tipi';
import { INTERRUTTORE } from '../../componenti/interruttore';

// Riquadro "Guida per la prima uscita" nella scheda "Pagine del sito" (change guida-prima-uscita, spec
// guida-prima-uscita): quale versione mostrare su /prima-uscita, stagioni accese e periodi, e le cinque versioni da
// modificare con l'editor delle pagine.

type StatoGuida = { impostazioni: ImpostazioniGuida; online: VersioneGuida; oggi: string };
type Periodi = Record<Stagione, { attiva: boolean; dal: string; al: string }>;

const messaggioDi = (e: unknown) => (e instanceof Error ? e.message : 'Errore di rete');

/** Impostazioni come le scrive il direttivo: date "gg/mm". */
const inModulo = (g: ImpostazioniGuida) => ({
  modo: g.modo,
  fissa: g.fissa,
  stagioni: Object.fromEntries(
    STAGIONI.map((s) => [
      s,
      { ...g.stagioni[s], dal: aGiornoMese(g.stagioni[s].dal), al: aGiornoMese(g.stagioni[s].al) },
    ]),
  ) as Periodi,
});
type Modulo = ReturnType<typeof inModulo>;

/** Dal modulo alle impostazioni da salvare; un testo se una data non va. */
function daModulo(m: Modulo): ImpostazioniGuida | string {
  const stagioni = {} as ImpostazioniGuida['stagioni'];
  for (const s of STAGIONI) {
    const dal = daGiornoMese(m.stagioni[s].dal);
    const al = daGiornoMese(m.stagioni[s].al);
    if (!dal || !al)
      return `Il periodo di ${NOMI_VERSIONI[s].toLowerCase()} non è una data valida: scrivi giorno e mese, per esempio 21/06.`;
    stagioni[s] = { attiva: m.stagioni[s].attiva, dal, al };
  }
  return { modo: m.modo, fissa: m.fissa, stagioni };
}

export function GuidaVersioni({ statoDi }: { statoDi: (slug: string) => ReactNode }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'guida'], queryFn: () => api<StatoGuida>('/api/admin/guida') });
  const [m, setM] = useState<Modulo | null>(null);
  const [errore, setErrore] = useState('');
  const [salvato, setSalvato] = useState(false);
  const [invio, setInvio] = useState(false);
  // interruttore sì/no: lo stesso della card "Funzioni del sito" (stessa chiave di query, restano allineati)
  const imp = useQuery({
    queryKey: ['impostazioni', 'direttivo'],
    queryFn: () => api<Impostazioni>('/api/impostazioni', { cache: 'no-store' }),
  });
  const accesa = imp.data?.funzioni?.guida_prima_uscita ?? true;
  // il modulo si riempie una volta: dopo, i salvataggi lo aggiornano senza perdere le modifiche in corso
  useEffect(() => {
    if (q.data && !m) setM(inModulo(q.data.impostazioni));
  }, [q.data, m]);

  if (q.isError) return <Messaggio testo={messaggioDi(q.error)} />;
  if (!q.data || !m) return <div className="card guida-versioni vuoto-msg">Carico la guida…</div>;

  const pronte = daModulo(m);
  const online = typeof pronte === 'string' || !accesa ? null : versioneDellaGuida(pronte, q.data.oggi);
  const salvate = q.data.impostazioni;
  const cambiato = JSON.stringify(m) !== JSON.stringify(inModulo(salvate));
  const cambia = (f: (m: Modulo) => Modulo) => {
    setSalvato(false);
    setErrore('');
    setM(f(m));
  };
  const cambiaStagione = (s: Stagione, v: Partial<Periodi[Stagione]>) =>
    cambia((x) => ({ ...x, stagioni: { ...x.stagioni, [s]: { ...x.stagioni[s], ...v } } }));
  const salva = async () => {
    if (typeof pronte === 'string') return setErrore(pronte);
    setInvio(true);
    try {
      const r = await api<StatoGuida>('/api/admin/guida', { method: 'PUT', body: pronte });
      setM(inModulo(r.impostazioni));
      qc.setQueryData(['admin', 'guida'], r);
      await rinfresca(`/api/pagine/${GUIDA}`, '/api/impostazioni');
      void qc.invalidateQueries({ queryKey: ['pagina-sito', GUIDA] });
      void qc.invalidateQueries({ queryKey: ['impostazioni'] });
      setSalvato(true);
    } catch (e) {
      setErrore(messaggioDi(e));
    } finally {
      setInvio(false);
    }
  };
  /** Interruttore "Mostra la guida nel sito": come quelli delle funzioni, vale subito. */
  const accendi = async (acceso: boolean) => {
    setErrore('');
    try {
      const r = await api<{ funzioni: Impostazioni['funzioni'] }>('/api/admin/impostazioni/funzioni', {
        method: 'PUT',
        body: { chiave: 'guida_prima_uscita', acceso },
      });
      const aggiorna = (v: Impostazioni | undefined) => (v ? { ...v, funzioni: r.funzioni } : v);
      qc.setQueryData<Impostazioni>(['impostazioni', 'direttivo'], aggiorna);
      qc.setQueryData<Impostazioni>(['impostazioni'], aggiorna);
      await rinfresca(`/api/pagine/${GUIDA}`, '/api/impostazioni');
    } catch (e) {
      setErrore(messaggioDi(e));
    }
  };

  const periodo = (s: Stagione) => `dal ${m.stagioni[s].dal} al ${m.stagioni[s].al}`;
  return (
    <section className="card guida-versioni" aria-labelledby="guida-titolo">
      <div className="pagine-testa">
        <h2 id="guida-titolo">Guida per la prima uscita</h2>
        <a className="btn sec pic" href={`/${GUIDA}`} target="_blank" rel="noopener">
          Apri la guida
        </a>
      </div>
      <label className="check guida-accesa">
        <input
          type="checkbox"
          {...INTERRUTTORE}
          checked={accesa}
          disabled={!imp.data}
          onChange={(e) => void accendi(e.currentTarget.checked)}
        />
        Mostra la guida nel sito
      </label>
      <p className="meta">
        Una pagina per chi arriva nuovo, su /{GUIDA}. C&apos;è una versione generale e una per ogni stagione: scegli
        quale mostrare e modifica i testi come le altre pagine.
        {!accesa && ' Ora è spenta: la pagina e il link in fondo al sito non si vedono.'}
      </p>

      <fieldset className="guida-modo">
        <legend>Quale versione mostrare</legend>
        <label className="check">
          <input
            type="radio"
            name="guida-modo"
            checked={m.modo === 'stagioni'}
            onChange={() => cambia((x) => ({ ...x, modo: 'stagioni' }))}
          />
          Cambia da sola con la stagione
        </label>
        <label className="check">
          <input
            type="radio"
            name="guida-modo"
            checked={m.modo === 'fissa'}
            onChange={() => cambia((x) => ({ ...x, modo: 'fissa' }))}
          />
          Sempre la stessa
        </label>
        {m.modo === 'fissa' && (
          <label className="guida-fissa">
            Versione
            <select value={m.fissa} onChange={(e) => cambia((x) => ({ ...x, fissa: e.target.value as VersioneGuida }))}>
              {VERSIONI_GUIDA.map((v) => (
                <option key={v} value={v}>
                  {NOMI_VERSIONI[v]}
                </option>
              ))}
            </select>
          </label>
        )}
        {m.modo === 'stagioni' && (
          <p className="meta">
            Accendi le stagioni che vuoi usare: nel loro periodo il sito mostra quella versione, negli altri giorni la
            generale.
          </p>
        )}
      </fieldset>

      <ul className="guida-righe">
        {VERSIONI_GUIDA.map((v) => {
          const s = v === 'generale' ? null : v;
          return (
            <li key={v} className={'guida-riga' + (online === v ? ' online' : '')}>
              <span className="guida-nome">
                <b>{NOMI_VERSIONI[v]}</b>
                {online === v ? (
                  <span className="tag verde">{cambiato ? 'Online oggi, dopo il salvataggio' : 'Online oggi'}</span>
                ) : (
                  <span className="meta">
                    {m.modo === 'fissa'
                      ? 'non scelta'
                      : s
                        ? m.stagioni[s].attiva
                          ? periodo(s)
                          : 'spenta'
                        : 'quando nessuna stagione è accesa'}
                  </span>
                )}
              </span>
              {s && m.modo === 'stagioni' ? (
                <span className="guida-periodo">
                  <label className="check">
                    <input
                      type="checkbox"
                      {...INTERRUTTORE}
                      aria-label={`Usa la versione ${NOMI_VERSIONI[s].toLowerCase()}`}
                      checked={m.stagioni[s].attiva}
                      onChange={(e) => cambiaStagione(s, { attiva: e.target.checked })}
                    />
                    Accesa
                  </label>
                  <span className="guida-date">
                    {(['dal', 'al'] as const).map((k) => (
                      <label key={k} className="guida-data">
                        {k}
                        <input
                          inputMode="numeric"
                          maxLength={5}
                          placeholder="gg/mm"
                          aria-label={`${NOMI_VERSIONI[s]}, ${k === 'dal' ? 'primo' : 'ultimo'} giorno (giorno/mese)`}
                          aria-invalid={!daGiornoMese(m.stagioni[s][k])}
                          value={m.stagioni[s][k]}
                          onChange={(e) => cambiaStagione(s, { [k]: e.target.value })}
                        />
                      </label>
                    ))}
                  </span>
                </span>
              ) : (
                <span />
              )}
              {statoDi(slugGuida(v))}
              <Link
                className="btn sec pic"
                to={`/area/direttivo/pagine/${slugGuida(v)}`}
                aria-label={`Modifica la versione ${NOMI_VERSIONI[v].toLowerCase()}`}
              >
                Modifica
              </Link>
            </li>
          );
        })}
      </ul>

      {errore && <Messaggio testo={errore} />}
      <div className="guida-salva">
        <button type="button" className="btn" disabled={!cambiato || invio} onClick={() => void salva()}>
          {invio ? 'Salvo…' : 'Salva'}
        </button>
        <span className="meta" aria-live="polite">
          {salvato ? 'Salvato. Il sito si aggiorna entro un minuto.' : cambiato ? 'Modifiche non salvate.' : ''}
        </span>
      </div>
    </section>
  );
}
