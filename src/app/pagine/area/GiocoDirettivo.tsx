// Parte del direttivo di livelli, badge e sfide (change livelli-badge-sfide, spec gestione-direttivo): badge speciali,
// obiettivi del gruppo e, nella scheda del socio, badge e punti assegnati con il motivo che il socio vedrà.

import { useEffect, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi } from '../../api';
import { useConferma } from '../../componenti/Conferma';
import { Messaggio } from '../../componenti/Pagina';
import { Scudo } from '../../componenti/Scudo';
import { dataIt, giornoRoma, oggiRoma } from '../../date';
import { useFunzione } from '../../query';
import { ICONE_BADGE, type Riconoscimento } from '../../../shared/gioco';
import { MESI_ANNO } from '../../../shared/anno';

interface BadgeSpeciale {
  id: number;
  nome: string;
  descrizione: string;
  icona: string;
  assegnati: number;
}
interface DatiGioco {
  badge: BadgeSpeciale[];
  anno: number;
  obiettivo: number | null;
  mesi: (number | null)[];
}

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');
const useDatiGioco = (anno: number) =>
  useQuery({ queryKey: ['admin', 'gioco', anno], queryFn: () => api<DatiGioco>(`/api/admin/gioco?anno=${anno}`) });

function SceltaIcona({ valore, cambia }: { valore: string; cambia: (v: string) => void }) {
  return (
    <fieldset className="gioco-icone">
      <legend>Icona</legend>
      {ICONE_BADGE.map((i) => (
        <label key={i} className={valore === i ? 'scelta' : ''} title={i}>
          <input type="radio" name="icona-badge" value={i} checked={valore === i} onChange={() => cambia(i)} />
          <Scudo icona={i} grado={1} gradi={1} speciale classe="scudo-piccolo" />
          <span className="solo-lettori">{i}</span>
        </label>
      ))}
    </fieldset>
  );
}

function ModuloBadge({ b, fatto }: { b?: BadgeSpeciale; fatto: () => void }) {
  const [nome, setNome] = useState(b?.nome ?? '');
  const [descrizione, setDescrizione] = useState(b?.descrizione ?? '');
  const [icona, setIcona] = useState(b?.icona ?? 'stella');
  const [msg, setMsg] = useState('');
  const invia = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api(b ? `/api/admin/badge-speciali/${b.id}` : '/api/admin/badge-speciali', {
        method: b ? 'PUT' : 'POST',
        body: { nome, descrizione, icona },
      });
      fatto();
    } catch (err) {
      setMsg(messaggioDi(err));
    }
  };
  return (
    <form onSubmit={(e) => void invia(e)} className="gioco-modulo">
      <label htmlFor={`b-nome-${b?.id ?? 'n'}`}>Nome del badge</label>
      <input id={`b-nome-${b?.id ?? 'n'}`} value={nome} maxLength={40} onChange={(e) => setNome(e.target.value)} />
      <label htmlFor={`b-desc-${b?.id ?? 'n'}`}>Descrizione</label>
      <input
        id={`b-desc-${b?.id ?? 'n'}`}
        value={descrizione}
        maxLength={200}
        onChange={(e) => setDescrizione(e.target.value)}
        placeholder="Es. Per chi apre il sentiero davanti al gruppo"
      />
      <SceltaIcona valore={icona} cambia={setIcona} />
      {msg && <Messaggio testo={msg} />}
      <button className="btn pic" disabled={!nome.trim()}>
        {b ? 'Salva' : 'Crea il badge'}
      </button>
    </form>
  );
}

/** Card del direttivo: badge speciali e obiettivi del gruppo. */
export function GiocoDirettivo() {
  const acceso = useFunzione('gioco');
  const qc = useQueryClient();
  const chiedi = useConferma();
  const [anno, setAnno] = useState(() => Number(oggiRoma().slice(0, 4)));
  const q = useDatiGioco(anno);
  const [nuovo, setNuovo] = useState(false);
  const [modifica, setModifica] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [obiettivo, setObiettivo] = useState('');
  const [mesi, setMesi] = useState<string[]>(Array(12).fill(''));
  useEffect(() => {
    if (!q.data) return;
    setObiettivo(q.data.obiettivo ? String(q.data.obiettivo) : '');
    setMesi(q.data.mesi.map((m) => (m ? String(m) : '')));
  }, [q.data]);
  const aggiorna = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['admin', 'gioco'] }),
      qc.invalidateQueries({ queryKey: ['gruppo'] }),
    ]);
  const elimina = async (b: BadgeSpeciale) => {
    const ok = await chiedi({
      titolo: `Eliminare il badge “${b.nome}”?`,
      testo: b.assegnati
        ? `Ce l'hanno ${b.assegnati} ${b.assegnati === 1 ? 'socio' : 'soci'}: sparirà anche dalla loro area. Non si può annullare.`
        : 'Non si può annullare.',
      conferma: 'Elimina',
      pericolo: true,
      spunta: b.assegnati > 0,
    });
    if (!ok) return;
    try {
      await api(`/api/admin/badge-speciali/${b.id}`, { method: 'DELETE' });
      setMsg({ testo: 'Badge eliminato.', ok: true });
      await aggiorna();
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  const salvaObiettivi = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/admin/gioco/obiettivi', {
        method: 'PUT',
        body: { anno, obiettivo: obiettivo || null, mesi: mesi.map((m) => m || null) },
      });
      setMsg({ testo: 'Obiettivi salvati.', ok: true });
      await aggiorna();
    } catch (err) {
      setMsg({ testo: messaggioDi(err) });
    }
  };
  return (
    <section className="card" data-testid="gioco-direttivo" aria-labelledby="gioco-dir-titolo">
      <h3 id="gioco-dir-titolo">Livelli, badge e sfide</h3>
      {!acceso && (
        <p className="msg attenzione">
          La funzione è spenta in “Funzioni del sito”: i soci non vedono badge e obiettivi.
        </p>
      )}
      <p className="meta">
        I badge normali si calcolano da soli dalle uscite. Qui crei i badge speciali da dare a mano dalla scheda del
        socio e scegli gli obiettivi del gruppo.
      </p>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
      <h4>Badge speciali</h4>
      {q.data?.badge.length ? (
        <ul className="gioco-speciali">
          {q.data.badge.map((b) => (
            <li key={b.id}>
              <Scudo icona={b.icona} grado={1} gradi={1} speciale classe="scudo-piccolo" />
              <div>
                <b>{b.nome}</b>
                <div className="meta">
                  {b.descrizione || 'Senza descrizione'} ·{' '}
                  {b.assegnati ? `${b.assegnati} ${b.assegnati === 1 ? 'socio' : 'soci'}` : 'non ancora assegnato'}
                </div>
                {modifica === b.id && (
                  <ModuloBadge
                    b={b}
                    fatto={() => {
                      setModifica(null);
                      void aggiorna();
                    }}
                  />
                )}
              </div>
              <div className="gioco-azioni">
                <button
                  type="button"
                  className="btn sec pic"
                  onClick={() => setModifica(modifica === b.id ? null : b.id)}
                >
                  {modifica === b.id ? 'Chiudi' : 'Modifica'}
                </button>
                <button type="button" className="btn discreto elimina pic" onClick={() => void elimina(b)}>
                  Elimina
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="meta">Nessun badge speciale.</p>
      )}
      {nuovo ? (
        <ModuloBadge
          fatto={() => {
            setNuovo(false);
            setMsg({ testo: 'Badge creato. Lo assegni dalla scheda del socio.', ok: true });
            void aggiorna();
          }}
        />
      ) : (
        <button type="button" className="btn sec pic" onClick={() => setNuovo(true)}>
          Nuovo badge speciale
        </button>
      )}

      <h4>Obiettivi del gruppo</h4>
      <form onSubmit={(e) => void salvaObiettivi(e)} className="gioco-modulo">
        <label htmlFor="g-anno">Anno</label>
        <select id="g-anno" value={anno} onChange={(e) => setAnno(Number(e.target.value))}>
          {[anno - 1, anno, anno + 1].map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <label htmlFor="g-obiettivo">Metri di salita da fare insieme nell&apos;anno</label>
        <input
          id="g-obiettivo"
          inputMode="numeric"
          value={obiettivo}
          onChange={(e) => setObiettivo(e.target.value.replace(/\D/g, ''))}
          placeholder="Es. 177000, cioè 20 volte l'Everest"
        />
        <p className="meta">Vuoto: la barra del gruppo non compare.</p>
        <fieldset className="gioco-mesi">
          <legend>Presenze da raggiungere nel mese (facoltativo)</legend>
          {MESI_ANNO.map((m, i) => (
            <label key={m}>
              {m}
              <input
                inputMode="numeric"
                value={mesi[i] ?? ''}
                onChange={(e) => setMesi((v) => v.map((x, k) => (k === i ? e.target.value.replace(/\D/g, '') : x)))}
              />
            </label>
          ))}
        </fieldset>
        <button className="btn pic">Salva gli obiettivi</button>
      </form>
    </section>
  );
}

/** Nella scheda del socio: badge speciali e punti, con motivo obbligatorio. */
export function RiconoscimentiSocio({ id, nome }: { id: number; nome: string }) {
  const qc = useQueryClient();
  const elenco = useQuery({
    queryKey: ['admin', 'riconoscimenti', id],
    queryFn: () => api<Riconoscimento[]>(`/api/admin/soci/${id}/riconoscimenti`),
  });
  const badge = useDatiGioco(Number(oggiRoma().slice(0, 4))).data?.badge ?? [];
  const chiedi = useConferma();
  const [cosa, setCosa] = useState<'badge' | 'punti'>('badge');
  const [scelto, setScelto] = useState('');
  const [punti, setPunti] = useState('');
  const [motivo, setMotivo] = useState('');
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const aggiorna = () => qc.invalidateQueries({ queryKey: ['admin'] });
  const dai = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api(`/api/admin/soci/${id}/riconoscimenti`, {
        method: 'POST',
        body: cosa === 'badge' ? { badge: scelto, motivo } : { punti, motivo },
      });
      setMsg({ testo: `Fatto: ${nome} lo vede nella sua area.`, ok: true });
      setMotivo('');
      setPunti('');
      await aggiorna();
    } catch (err) {
      setMsg({ testo: messaggioDi(err) });
    }
  };
  const togli = async (r: Riconoscimento) => {
    const cosa = r.badge_id ? `il badge “${r.nome}”` : `${r.punti} punti`;
    const ok = await chiedi({
      titolo: `Togliere ${cosa} a ${nome}?`,
      testo: 'Sparirà dalla sua area.',
      conferma: 'Togli',
      pericolo: true,
    });
    if (!ok) return;
    try {
      await api(`/api/admin/riconoscimenti/${r.id}`, { method: 'DELETE' });
      setMsg({ testo: 'Tolto.', ok: true });
      await aggiorna();
    } catch (err) {
      setMsg({ testo: messaggioDi(err) });
    }
  };
  return (
    <div data-testid="riconoscimenti-socio">
      <h3>Badge e punti dal direttivo</h3>
      <p className="meta">{nome} vede tutto nella sua area, con il motivo e il tuo nome.</p>
      {elenco.data?.length ? (
        <ul className="gioco-speciali">
          {elenco.data.map((r) => (
            <li key={r.id}>
              {r.badge_id ? (
                <Scudo icona={r.icona ?? 'stella'} grado={1} gradi={1} speciale classe="scudo-piccolo" />
              ) : (
                <b className="gioco-punti">+{r.punti}</b>
              )}
              <div>
                <b>{r.badge_id ? r.nome : `${r.punti} punti`}</b>
                <div className="meta">
                  {r.motivo} · {dataIt(giornoRoma(r.creato))}
                  {r.da && `, da ${r.da}`}
                </div>
              </div>
              <button type="button" className="btn discreto elimina pic" onClick={() => void togli(r)}>
                Togli
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="meta">Ancora niente.</p>
      )}
      <form onSubmit={(e) => void dai(e)} className="gioco-modulo">
        <fieldset className="gioco-cosa">
          <legend>Cosa dai</legend>
          <label className="spunta">
            <input type="radio" name="cosa" checked={cosa === 'badge'} onChange={() => setCosa('badge')} /> Un badge
            speciale
          </label>{' '}
          <label className="spunta">
            <input type="radio" name="cosa" checked={cosa === 'punti'} onChange={() => setCosa('punti')} /> Dei punti
          </label>
        </fieldset>
        {cosa === 'badge' ? (
          badge.length ? (
            <>
              <label htmlFor={`r-badge-${id}`}>Badge</label>
              <select id={`r-badge-${id}`} value={scelto} onChange={(e) => setScelto(e.target.value)}>
                <option value="">Scegli…</option>
                {badge.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nome}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <p className="meta">Crea prima un badge speciale nella scheda Statistiche.</p>
          )
        ) : (
          <>
            <label htmlFor={`r-punti-${id}`}>Punti (da 1 a 500)</label>
            <input
              id={`r-punti-${id}`}
              inputMode="numeric"
              value={punti}
              onChange={(e) => setPunti(e.target.value.replace(/\D/g, ''))}
            />
          </>
        )}
        <label htmlFor={`r-motivo-${id}`}>Motivo (lo vede il socio)</label>
        <input
          id={`r-motivo-${id}`}
          value={motivo}
          maxLength={200}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Es. Ha fatto da apripista sulla Pania"
        />
        {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
        <button className="btn pic" disabled={!motivo.trim() || (cosa === 'badge' ? !scelto : !punti)}>
          {cosa === 'badge' ? 'Dai il badge' : 'Dai i punti'}
        </button>
      </form>
    </div>
  );
}
