import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import {
  dataAccesso,
  etichettaInvito,
  METODI_ACCESSO,
  metodoAccesso,
  puoRicevereInvito,
} from '../../../shared/accesso';
import type { EsitoInvito, RiepilogoInviti } from '../../../shared/tipi';
import { cellaCsv } from '../../../shared/csv';
import { possibiliDoppioni } from '../../../shared/persone';
import { dataIt as dataItIso, NOME_CANALE, type CanaleSollecito } from '../../../shared/solleciti';
import { oggiRoma } from '../../../shared/testo';
import { api, ErroreApi } from '../../api';
import { Icona } from '../../componenti/Icona';
import { Messaggio, Modale } from '../../componenti/Pagina';
import { CardEvento } from '../../componenti/Uscite';
import {
  AvvisoSenzaScadenza,
  BadgeTessera,
  Cruscotto,
  csvSoci,
  ETICHETTA_CARTACEA,
  filtraSoci,
  FILTRI_INIZIALI,
  ordinaSoci,
  SchedaSocio,
  Scadenza,
  SollecitoGruppo,
  tesseraDi,
  type FiltroCartacea,
  type FiltroStato,
  type Filtri,
  type Ordine,
} from './SociDirettivo';
import { dataIt, quandoRoma } from '../../date';
import type {
  Avviso,
  Credenziali,
  Documento,
  EventoPubblico,
  Impostazioni,
  Iscritto,
  Proposta,
  Richiesta,
  Socio,
} from '../../tipi';

// Pannello del direttivo (change migrazione-stack, fase 2, task 3.5), come sRichieste, sSoci, sGestUscite e
// sGestContenuti del sito storico. Le regole sui permessi restano nel Worker: qui c'è solo l'interfaccia.

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');
const avvisaErrore = (e: unknown) => alert(messaggioDi(e));

function Stato({ q }: { q: { isPending: boolean; isError: boolean; error: Error | null } }) {
  if (q.isPending) return <p className="meta">Caricamento…</p>;
  if (q.isError) return <Messaggio testo={q.error?.message ?? 'Errore'} />;
  return null;
}

/** Testo per l'esito di "Invia email primo accesso" (change email-primo-accesso). */
const testoEsitoInvito = (r: EsitoInvito): string =>
  r.stato === 'inviato'
    ? 'Email di primo accesso inviata.'
    : r.stato === 'in_coda'
      ? 'Email in coda: il limite di oggi è raggiunto, partirà da sola appena possibile.'
      : 'Email non partita: il servizio di invio ha dato un errore. Riprova più tardi.';

/** Invia l'email di primo accesso a un socio; restituisce il messaggio da mostrare. */
async function inviaInvito(id: number): Promise<string> {
  try {
    return testoEsitoInvito(await api<EsitoInvito>(`/api/admin/soci/${id}/invito`, { method: 'POST' }));
  } catch (e) {
    return messaggioDi(e);
  }
}

/** Password temporanea mostrata una sola volta, con email di benvenuto già scritta. */
function CredenzialiCreate({ d, chiudi }: { d: Credenziali; chiudi: () => void }) {
  const [copiato, setCopiato] = useState(false);
  const [invito, setInvito] = useState('');
  const oggetto = 'Benvenuto in Tre Quinti Trekking - accesso area soci';
  const testoMail = d.google
    ? `Ciao ${d.nome},\n\nbenvenuto in Tre Quinti Trekking! La tua adesione è stata accettata.\n\nPuoi accedere all'area soci qui: ${location.origin}/area\n\nPremi "Continua con Google" e scegli l'account Google che hai usato per la richiesta: non serve nessuna password. Se vuoi, dal Profilo puoi aggiungere anche una password.\n\nA presto sui sentieri!\nIl direttivo`
    : `Ciao ${d.nome},\n\nbenvenuto in Tre Quinti Trekking! La tua adesione è stata accettata.\n\nPuoi accedere all'area soci qui: ${location.origin}/area\n\nEmail: ${d.email}\nPassword temporanea: ${d.password}\n\nAl primo accesso ti verrà chiesto di scegliere una password personale.\n\nA presto sui sentieri!\nIl direttivo`;
  return (
    <Modale chiudi={chiudi}>
      <h2>{d.google ? 'Socio creato' : 'Credenziali create'}</h2>
      {d.google ? (
        <p>
          Per <b>{d.email}</b>. Ha fatto la richiesta con Google: l&apos;account è già collegato e non serve nessuna
          password. L&apos;email di benvenuto lo invita a entrare con &quot;Continua con Google&quot;.
        </p>
      ) : (
        <>
          <p>
            Per <b>{d.email}</b>. La password temporanea viene mostrata <b>solo ora</b>:
          </p>
          <div className="pw">{d.password}</div>
          <p className="meta">Il socio dovrà cambiarla al primo accesso.</p>
        </>
      )}
      {!!d.id && !d.google && (
        <p className="meta">
          Invece di consegnare la password puoi mandargli l&apos;email di primo accesso: con il link sceglie da solo
          Google o una password sua.
        </p>
      )}
      {invito && <Messaggio testo={invito} ok={invito.startsWith('Email di primo accesso inviata')} />}
      <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
        {!!d.id && !d.google && (
          <button className="btn" onClick={() => void inviaInvito(d.id ?? 0).then(setInvito)}>
            <Icona nome="posta" /> Invia email primo accesso
          </button>
        )}
        <a
          className={d.id && !d.google ? 'btn sec' : 'btn'}
          href={`mailto:${encodeURIComponent(d.email)}?subject=${encodeURIComponent(oggetto)}&body=${encodeURIComponent(testoMail)}`}
        >
          <Icona nome="posta" /> Prepara email di benvenuto
        </a>
        <button
          className="btn sec"
          onClick={() =>
            void navigator.clipboard
              ?.writeText(testoMail)
              .then(() => setCopiato(true))
              .catch(() => undefined)
          }
        >
          {copiato ? 'Copiato ✓' : 'Copia testo'}
        </button>
        <button className="btn sec" onClick={chiudi}>
          Chiudi
        </button>
      </div>
    </Modale>
  );
}

// ---------- Richieste e proposte ----------

export function Richieste() {
  const qc = useQueryClient();
  const r = useQuery({ queryKey: ['admin', 'richieste'], queryFn: () => api<Richiesta[]>('/api/admin/richieste') });
  const [cred, setCred] = useState<Credenziali | null>(null);
  const [copia, setCopia] = useState<number | null>(null);
  const aggiorna = () => qc.invalidateQueries({ queryKey: ['admin', 'richieste'] });
  const approva = async (id: number) => {
    if (!confirm('Approvare e creare le credenziali?')) return;
    try {
      setCred(await api<Credenziali>(`/api/admin/richieste/${id}/approva`, { method: 'POST' }));
      await aggiorna();
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const rifiuta = async (id: number) => {
    if (!confirm('Rifiutare la richiesta?')) return;
    await api(`/api/admin/richieste/${id}/rifiuta`, { method: 'POST' }).catch(avvisaErrore);
    await aggiorna();
  };
  const nelFoglio = async (id: number) => {
    setCopia(id);
    try {
      const d = await api<{ ok: boolean; errore?: string }>(`/api/admin/richieste/${id}/foglio`, { method: 'POST' });
      if (!d.ok) alert('Non riuscito: ' + d.errore);
    } catch (e) {
      avvisaErrore(e);
    }
    setCopia(null);
    await aggiorna();
  };

  const lista = r.data ?? [];
  const nuove = lista.filter((x) => x.stato === 'nuova').map((x) => x.email);
  const doppie = new Set(nuove.filter((e, i) => nuove.indexOf(e) !== i));
  return (
    <>
      {!r.data ? (
        <Stato q={r} />
      ) : (
        <div className="card scorri">
          <h3>Richieste di iscrizione</h3>
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Nome</th>
                <th>Contatti</th>
                <th>Dettagli</th>
                <th>Foglio</th>
                <th>Stato</th>
              </tr>
            </thead>
            <tbody>
              {lista.length ? (
                lista.map((x) => (
                  <tr key={x.id}>
                    <td>{x.creato.slice(0, 10)}</td>
                    <td>
                      {x.nome} {x.cognome}
                      {doppie.has(x.email) && (
                        <>
                          <br />
                          <span className="tag terra">email ripetuta</span>
                        </>
                      )}
                    </td>
                    <td>
                      {x.email}
                      <br />
                      {x.telefono ?? ''}
                      {x.google_sub && (
                        <>
                          <br />
                          <span className="tag">con Google</span>
                        </>
                      )}
                    </td>
                    <td>
                      {x.codice_fiscale ? (
                        <details>
                          <summary>Dati</summary>
                          <dl className="riepilogo">
                            {(
                              [
                                [
                                  'Nascita',
                                  (x.luogo_nascita ?? '') + (x.data_nascita ? ', ' + dataIt(x.data_nascita) : ''),
                                ],
                                [
                                  'Residenza',
                                  `${x.indirizzo ?? ''}, ${x.cap ?? ''} ${x.comune ?? ''} (${x.provincia ?? ''})`,
                                ],
                                ['Codice fiscale', x.codice_fiscale],
                                ['Foto e riprese', x.foto_riprese ? 'Autorizzo' : 'Non autorizzo'],
                                ['Pubblicazione', x.pubblicazione ? 'Autorizzo' : 'Non autorizzo'],
                              ] as [string, string][]
                            ).map(([a, b]) => (
                              <div key={a} style={{ display: 'contents' }}>
                                <dt>{a}</dt>
                                <dd>{b}</dd>
                              </div>
                            ))}
                          </dl>
                        </details>
                      ) : (
                        (x.note ?? '')
                      )}
                      {x.ricevuta && (
                        <>
                          <br />
                          <a href={`/api/admin/richieste/${x.id}/ricevuta`} target="_blank" rel="noopener">
                            Ricevuta
                          </a>
                        </>
                      )}
                    </td>
                    <td>
                      {x.foglio_stato === 'ok' ? (
                        <span className="tag">nel foglio ✓</span>
                      ) : x.codice_fiscale !== undefined && x.foglio_stato ? (
                        <>
                          <span className="tag terra" title={x.foglio_errore ?? ''}>
                            da copiare
                          </span>{' '}
                          <button
                            className="btn sec pic"
                            disabled={copia === x.id}
                            onClick={() => void nelFoglio(x.id)}
                          >
                            {copia === x.id ? 'Copio…' : 'Copia nel foglio'}
                          </button>
                        </>
                      ) : null}
                    </td>
                    <td>
                      {x.tessera || 'partecipante'}
                      <br />
                      {x.stato === 'nuova' ? (
                        <>
                          <button className="btn pic" onClick={() => void approva(x.id)}>
                            Approva
                          </button>{' '}
                          <button className="btn sec pic" onClick={() => void rifiuta(x.id)}>
                            Rifiuta
                          </button>
                        </>
                      ) : (
                        <span className={'tag' + (x.stato === 'rifiutata' ? ' terra' : '')}>{x.stato}</span>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="vuoto-msg">
                    Nessuna richiesta.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          <p className="meta">
            Le richieste arrivano dal modulo d&apos;iscrizione del sito e vengono copiate anche nel foglio Google delle
            iscrizioni. Approva dopo aver ricevuto la quota: crei l&apos;account del socio e ottieni la password
            temporanea da mandare nell&apos;email di benvenuto. I dati anagrafici restano sul sito 12 mesi dopo la
            decisione.
          </p>
        </div>
      )}
      <h3 style={{ margin: '2rem 0 .8rem' }}>Proposte di uscita dei soci</h3>
      <Proposte />
      {cred && <CredenzialiCreate d={cred} chiudi={() => setCred(null)} />}
    </>
  );
}

function Proposte() {
  const qc = useQueryClient();
  const p = useQuery({ queryKey: ['admin', 'proposte'], queryFn: () => api<Proposta[]>('/api/admin/proposte') });
  const archivia = async (id: number) => {
    if (!confirm('Archiviare la proposta?')) return;
    await api(`/api/admin/proposte/${id}`, { method: 'DELETE' }).catch(avvisaErrore);
    await qc.invalidateQueries({ queryKey: ['admin', 'proposte'] });
  };
  if (!p.data) return <Stato q={p} />;
  if (!p.data.length) return <div className="card vuoto-msg">Nessuna proposta.</div>;
  return (
    <>
      {p.data.map((x) => (
        <div key={x.id} className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem' }}>
            <h3>{x.titolo}</h3>
            <button className="btn sec pic" onClick={() => void archivia(x.id)}>
              Archivia
            </button>
          </div>
          <div className="meta">
            {x.autore} · {x.email}
            {x.telefono ? ' · ' + x.telefono : ''} · {x.creato.slice(0, 10)}
            {x.periodo ? ' · periodo: ' + x.periodo : ''}
          </div>
          <p style={{ whiteSpace: 'pre-line', marginBottom: 0 }}>{x.descrizione}</p>
        </div>
      ))}
    </>
  );
}

// ---------- Soci ----------

/** Riepilogo delle email di primo accesso e invio a tutti i soci in regola mai entrati (change email-primo-accesso). */
function InvitiPrimoAccesso({ aggiorna }: { aggiorna: () => Promise<void> }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'inviti'], queryFn: () => api<RiepilogoInviti>('/api/admin/inviti') });
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const r = q.data;
  if (!r) return null;
  const tutti = async () => {
    try {
      const c = await api<{ quanti: number; oggi: number }>('/api/admin/inviti/tutti');
      if (!c.quanti)
        return setMsg({ testo: 'Nessun socio in regola da invitare: hanno già un accesso o un invito valido.' });
      const quando = c.oggi < c.quanti ? ` Ne partono ${c.oggi} oggi, le altre nei prossimi giorni.` : '';
      if (!confirm(`Partiranno ${c.quanti} email di primo accesso.${quando} Confermi?`)) return;
      const e = await api<{ in_coda: number }>('/api/admin/inviti/tutti', { method: 'POST' });
      setMsg({ testo: `${e.in_coda} email messe in coda: partono in pochi minuti.`, ok: true });
      await qc.invalidateQueries({ queryKey: ['admin', 'inviti'] });
      await aggiorna();
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  return (
    <div className="card" data-testid="inviti-primo-accesso">
      <h3>Email di primo accesso</h3>
      {r.configurato ? (
        <p className="meta">
          Il socio riceve un link valido 7 giorni per scegliere Google o una password. In coda {r.in_coda} · inviate
          nelle ultime 24 ore {r.inviati_24h} su {r.limite}
          {r.errori > 0 ? ` · non partite ${r.errori}` : ''}.
        </p>
      ) : (
        <p className="meta">
          Invio email non ancora configurato: manca la chiave di Resend (vedi docs/contributi-e-segreti.md).
        </p>
      )}
      <button className="btn" disabled={!r.configurato || !r.da_invitare} onClick={() => void tutti()}>
        <Icona nome="posta" /> Invia a tutti i soci in regola mai entrati ({r.da_invitare})
      </button>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
    </div>
  );
}

export function Soci() {
  const qc = useQueryClient();
  const s = useQuery({ queryKey: ['admin', 'soci'], queryFn: () => api<Socio[]>('/api/admin/soci') });
  const [cred, setCred] = useState<Credenziali | null>(null);
  const [msg, setMsg] = useState('');
  const [filtri, setFiltri] = useState<Filtri>(FILTRI_INIZIALI);
  const [metodo, setMetodo] = useState('');
  // finestre Email e Unisci (change persone-email-ruoli)
  const [emailDi, setEmailDi] = useState<number | null>(null);
  const [unione, setUnione] = useState<{ a: number; b?: number } | null>(null);
  const [ordine, setOrdine] = useState<{ o: Ordine; verso: 1 | -1 }>({ o: 'nome', verso: 1 });
  const [aperto, setAperto] = useState<number | null>(null);
  const filtra = (f: Partial<Filtri>) => setFiltri((x) => ({ ...x, ...f }));
  const aggiorna = () => qc.invalidateQueries({ queryKey: ['admin', 'soci'] });
  const anno = new Date().getFullYear();
  const crea = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    try {
      setCred(
        await api<Credenziali>('/api/admin/soci', { method: 'POST', body: Object.fromEntries(new FormData(form)) }),
      );
      form.reset();
      setMsg('');
      await aggiorna();
    } catch (e) {
      setMsg(messaggioDi(e));
    }
  };
  const cambia = async (id: number, body: Record<string, unknown>, ricarica = false): Promise<boolean> => {
    try {
      await api(`/api/admin/soci/${id}`, { method: 'POST', body });
      if (ricarica) await aggiorna();
      return true;
    } catch (e) {
      avvisaErrore(e);
      await aggiorna();
      return false;
    }
  };
  const reset = async (id: number) => {
    if (!confirm('Generare una nuova password temporanea? Quella attuale smetterà di funzionare.')) return;
    try {
      setCred(await api<Credenziali>(`/api/admin/soci/${id}/reset`, { method: 'POST' }));
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const rimuoviGoogle = async (id: number) => {
    if (!confirm('Rimuovere il collegamento Google? Le sessioni aperte del socio verranno chiuse.')) return;
    try {
      const r = await api<Credenziali & { ok: true }>(`/api/admin/soci/${id}/collegamenti/google`, {
        method: 'DELETE',
      });
      if (r.password) setCred(r);
      await aggiorna();
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const invita = async (x: Socio) => {
    if (
      x.invito_stato &&
      !confirm(`Reinviare l'email di primo accesso a ${x.nome}? Il link precedente smetterà di valere.`)
    )
      return;
    alert(await inviaInvito(x.id));
    await qc.invalidateQueries({ queryKey: ['admin', 'inviti'] });
    await aggiorna();
  };
  const lista = s.data ?? [];
  const doppioni = possibiliDoppioni(lista);
  const persona = (id: number | null | undefined) => lista.find((x) => x.id === id);
  const mostrati = ordinaSoci(
    filtraSoci(lista, filtri).filter((x) => !metodo || metodoAccesso(x) === metodo),
    ordine.o,
    ordine.verso,
  );
  const tipi = [...new Set(lista.map((x) => x.tessera))].sort();
  const daSollecitareGruppo = ['in_scadenza', 'scaduta', 'da_sollecitare'].includes(filtri.stato);
  const scheda = lista.find((x) => x.id === aperto);
  /** Pulsante che ordina l'elenco: un secondo clic inverte. */
  const Ordina = ({ o, children }: { o: Ordine; children: string }) => (
    <button
      type="button"
      className="ordina"
      aria-label={`Ordina per ${children.toLowerCase()}`}
      aria-pressed={ordine.o === o}
      onClick={() => setOrdine((x) => ({ o, verso: x.o === o ? (-x.verso as 1 | -1) : 1 }))}
    >
      {children}
      {ordine.o === o ? (ordine.verso === 1 ? ' ▲' : ' ▼') : ''}
    </button>
  );
  // conteggi per metodo di accesso sui soci attivi (change accessi-soci-direttivo); i metodi a zero non compaiono
  const conteggi = METODI_ACCESSO.map((m) => ({
    m,
    n: lista.filter((x) => x.attivo && x.socio !== 0 && metodoAccesso(x) === m).length,
  })).filter((c) => c.n > 0);
  return (
    <>
      <div className="card">
        <h3>Aggiungi socio a mano</h3>
        <form className="riga" onSubmit={crea}>
          <div>
            <label htmlFor="n-nome">Nome</label>
            <input id="n-nome" name="nome" required />
          </div>
          <div>
            <label htmlFor="n-cognome">Cognome</label>
            <input id="n-cognome" name="cognome" required />
          </div>
          <div>
            <label htmlFor="n-email">Email</label>
            <input id="n-email" name="email" type="email" required />
          </div>
          <div>
            <label htmlFor="n-tel">Telefono</label>
            <input id="n-tel" name="telefono" />
          </div>
          <div style={{ alignSelf: 'end' }}>
            <button className="btn">Crea credenziali</button>
          </div>
        </form>
        {msg && <Messaggio testo={msg} />}
      </div>
      <InvitiPrimoAccesso aggiorna={aggiorna} />
      {!s.data ? (
        <Stato q={s} />
      ) : (
        <div className="card scorri">
          <h3>
            Soci ({lista.filter((x) => x.attivo && x.socio !== 0).length} attivi ·{' '}
            {lista.filter((x) => x.attivo && x.socio !== 0 && (x.quota_anno ?? 0) >= anno).length} in regola {anno})
          </h3>
          {doppioni.length > 0 && (
            <div className="card" data-testid="doppioni" style={{ marginBottom: '.6rem' }}>
              <strong>Possibili doppioni</strong>
              <p>
                <small>
                  Righe con lo stesso nome o lo stesso telefono. Se sono la stessa persona, uniscile: resterà una riga
                  sola con tutte le email.
                </small>
              </p>
              {doppioni.map((g) => (
                <p key={g.map((x) => x.id).join('-')}>
                  {g.map((x) => `${x.cognome} ${x.nome} (${x.email})`).join(' e ')}{' '}
                  {g.length === 2 && (
                    <button className="btn sec pic" onClick={() => setUnione({ a: g[0]?.id ?? 0, b: g[1]?.id })}>
                      Unisci
                    </button>
                  )}
                </p>
              ))}
            </div>
          )}
          <p data-testid="conteggi-accesso">
            <small>Accesso dei soci attivi: {conteggi.map((c) => `${c.m} ${c.n}`).join(' · ') || 'nessuno'}</small>
          </p>
          <AvvisoSenzaScadenza lista={lista} />
          <Cruscotto lista={lista} attivo={filtri.stato} scegli={(stato) => filtra({ stato })} />
          <div className="riga filtri-soci" style={{ marginBottom: '.6rem' }}>
            <input
              placeholder="Cerca nome, tessera, email, telefono…"
              aria-label="Cerca socio"
              data-cerca
              value={filtri.cerca}
              onChange={(e) => filtra({ cerca: e.target.value })}
            />
            <select
              aria-label="Stato della tessera"
              value={filtri.stato}
              onChange={(e) => filtra({ stato: e.target.value as FiltroStato })}
            >
              <option value="non_scadute">Non scadute</option>
              <option value="attiva">Solo attive</option>
              <option value="in_scadenza">In scadenza</option>
              <option value="scaduta">Scadute</option>
              <option value="da_sollecitare">Da sollecitare</option>
              <option value="tutti">Tutti</option>
            </select>
            <select aria-label="Tipo di tessera" value={filtri.tipo} onChange={(e) => filtra({ tipo: e.target.value })}>
              <option value="">Tutti i tipi</option>
              {tipi.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select
              aria-label="Tessera cartacea"
              value={filtri.cartacea}
              onChange={(e) => filtra({ cartacea: e.target.value as FiltroCartacea })}
            >
              <option value="">Tessera cartacea: tutte</option>
              {Object.entries(ETICHETTA_CARTACEA).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
            <select aria-label="Metodo di accesso" value={metodo} onChange={(e) => setMetodo(e.target.value)}>
              <option value="">Tutti i metodi</option>
              {METODI_ACCESSO.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <button
              type="button"
              className="btn sec pic"
              onClick={() => {
                setFiltri(FILTRI_INIZIALI);
                setMetodo('');
                setOrdine({ o: 'nome', verso: 1 });
              }}
            >
              Reset filtri
            </button>
            <a
              className="btn sec pic"
              download={`soci-${oggiRoma()}.csv`}
              href={'data:text/csv;charset=utf-8,' + encodeURIComponent(csvSoci(mostrati))}
            >
              Esporta CSV
            </a>
          </div>
          {daSollecitareGruppo && <SollecitoGruppo soci={mostrati} fatto={aggiorna} />}
          <p className="meta">{mostrati.length} soci mostrati</p>
          <table className="tabella-schede">
            <thead>
              <tr>
                <th>
                  <Ordina o="nome">Nome</Ordina>
                </th>
                <th>
                  Tessera: <Ordina o="numero">N°</Ordina> · <Ordina o="scadenza">Scadenza</Ordina> ·{' '}
                  <Ordina o="stato">Stato</Ordina>
                </th>
                <th>Contatti</th>
                <th>
                  <Ordina o="sollecito">Sollecito</Ordina>
                </th>
                <th>Accesso</th>
                <th>Tipo</th>
                <th>Quota (anno)</th>
                <th>Ruoli</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {mostrati.map((x) => {
                const t = tesseraDi(x);
                return (
                  <tr key={x.id} style={x.attivo ? undefined : { opacity: 0.5 }}>
                    <td data-etichetta="Nome" style={{ minWidth: 140 }}>
                      <button type="button" className="link-socio" onClick={() => setAperto(x.id)}>
                        {x.cognome} {x.nome}
                      </button>
                      {x.nota && (
                        <>
                          {' '}
                          <span className="tag" title={x.nota}>
                            nota
                          </span>
                        </>
                      )}
                    </td>
                    <td data-etichetta="Tessera" style={{ minWidth: 170 }}>
                      {x.numero_tessera ? `n° ${x.numero_tessera} · ` : ''}
                      <Scadenza t={t} />
                      <br />
                      <BadgeTessera t={t} />
                      <br />
                      <small>
                        cartacea:{' '}
                        {x.tessera_consegnata ? 'consegnata' : x.tessera_preparata ? 'preparata' : 'da preparare'}
                      </small>
                    </td>
                    <td data-etichetta="Contatti">
                      {x.email}
                      {(x.email_altre ?? []).map((e) => (
                        <small key={e} style={{ display: 'block' }}>
                          {e}
                        </small>
                      ))}
                      {x.telefono ?? ''}
                    </td>
                    <td data-etichetta="Sollecito">
                      {x.sollecito_data ? (
                        <small>
                          {dataItIso(x.sollecito_data.slice(0, 10))}
                          <br />
                          {NOME_CANALE[x.sollecito_canale as CanaleSollecito] ?? x.sollecito_canale}
                        </small>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td data-etichetta="Accesso">
                      <span className={metodoAccesso(x) === 'Mai entrato' ? 'tag terra' : 'tag'}>
                        {metodoAccesso(x)}
                      </span>
                      {!!x.google && x.google_email && (
                        <>
                          <br />
                          <small>{x.google_email}</small>
                        </>
                      )}
                      {etichettaInvito(x.invito_stato, x.invito_data) && (
                        <>
                          <br />
                          <small data-testid="stato-invito">{etichettaInvito(x.invito_stato, x.invito_data)}</small>
                        </>
                      )}
                      {puoRicevereInvito(x) && (
                        <>
                          <br />
                          <button className="btn sec pic" onClick={() => void invita(x)}>
                            {x.invito_stato && x.invito_stato !== 'annullato' ? 'Reinvia email' : 'Invia email'}
                          </button>
                        </>
                      )}
                      <br />
                      <small>
                        Ultimo accesso:{' '}
                        {dataAccesso(x.ultimo_accesso)
                          ? `${dataAccesso(x.ultimo_accesso)} con ${x.ultimo_metodo === 'google' ? 'Google' : 'password'}`
                          : '—'}
                      </small>
                    </td>
                    <td data-etichetta="Tipo">
                      <select
                        aria-label="Tessera"
                        defaultValue={x.tessera}
                        onChange={(e) => void cambia(x.id, { tessera: e.target.value })}
                      >
                        <option>partecipante</option>
                        <option>sostenitore</option>
                      </select>
                    </td>
                    <td data-etichetta="Quota">
                      <input
                        type="number"
                        aria-label="Quota (anno)"
                        defaultValue={x.quota_anno ?? ''}
                        style={{ width: 90 }}
                        onChange={(e) => void cambia(x.id, { quota_anno: e.target.value })}
                      />
                    </td>
                    <td data-etichetta="Ruoli">
                      {/* ruoli combinabili (change persone-email-ruoli) */}
                      <div className="ruoli" role="group" aria-label="Ruoli">
                        <CasellaRuolo
                          etichetta="Socio"
                          valore={x.socio !== 0}
                          salva={(v) => cambia(x.id, { socio: v }, true)}
                        />
                        <CasellaRuolo
                          etichetta="Direttivo"
                          valore={x.ruolo === 'direttivo'}
                          salva={(v) => cambia(x.id, { direttivo: v }, true)}
                        />
                        <CasellaRuolo
                          etichetta="Volontario"
                          nota={x.volontario_foglio ? 'dal foglio' : undefined}
                          valore={!!x.volontario}
                          bloccata={!!x.volontario_foglio}
                          salva={(v) => cambia(x.id, { volontario: v }, true)}
                        />
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn sec pic" onClick={() => setEmailDi(x.id)}>
                        Altre email
                      </button>{' '}
                      <button className="btn sec pic" onClick={() => setUnione({ a: x.id })}>
                        Unisci
                      </button>{' '}
                      <button className="btn sec pic" onClick={() => void reset(x.id)}>
                        Nuova password
                      </button>{' '}
                      {!!x.google && (
                        <>
                          <button className="btn sec pic" onClick={() => void rimuoviGoogle(x.id)}>
                            Rimuovi Google
                          </button>{' '}
                        </>
                      )}
                      <button
                        className="btn sec pic"
                        onClick={() => void cambia(x.id, { attivo: x.attivo ? 0 : 1 }, true)}
                      >
                        {x.attivo ? 'Disattiva' : 'Riattiva'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {scheda && <SchedaSocio x={scheda} tutti={lista} chiudi={() => setAperto(null)} />}
      {cred && <CredenzialiCreate d={cred} chiudi={() => setCred(null)} />}
      {persona(emailDi) && (
        <EmailPersona p={persona(emailDi) as Socio} aggiorna={aggiorna} chiudi={() => setEmailDi(null)} />
      )}
      {unione && (
        <UnisciPersone lista={lista} a={unione.a} b={unione.b} aggiorna={aggiorna} chiudi={() => setUnione(null)} />
      )}
    </>
  );
}

/** Casella di un ruolo: cambia subito e torna com'era se il server rifiuta (change persone-email-ruoli). */
function CasellaRuolo({
  etichetta,
  valore,
  salva,
  bloccata = false,
  nota,
}: {
  etichetta: string;
  valore: boolean;
  salva: (v: boolean) => Promise<boolean>;
  bloccata?: boolean;
  nota?: string;
}) {
  const [v, setV] = useState(valore);
  const [prima, setPrima] = useState(valore);
  // il valore del server è cambiato (ricarica dell'elenco): si riparte da quello
  if (prima !== valore) {
    setPrima(valore);
    setV(valore);
  }
  return (
    <label title={nota ? 'Dalla scheda dei volontari del foglio soci' : undefined}>
      <input
        type="checkbox"
        checked={v}
        disabled={bloccata}
        onChange={(e) => {
          const nuovo = e.currentTarget.checked;
          setV(nuovo);
          void salva(nuovo).then((ok) => !ok && setV(!nuovo));
        }}
      />{' '}
      {etichetta}
      {nota ? <small> ({nota})</small> : null}
    </label>
  );
}

/** Email di una persona: aggiungere, togliere, rendere principale (change persone-email-ruoli). */
function EmailPersona({ p, aggiorna, chiudi }: { p: Socio; aggiorna: () => Promise<void>; chiudi: () => void }) {
  const [msg, setMsg] = useState('');
  const fai = async (percorso: string, method: 'POST' | 'DELETE', email: string) => {
    try {
      await api(`/api/admin/soci/${p.id}/email${percorso}`, { method, body: { email } });
      setMsg('');
      await aggiorna();
      return true;
    } catch (e) {
      setMsg(messaggioDi(e));
      return false;
    }
  };
  const aggiungi = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    const email = String(new FormData(form).get('email') ?? '');
    if (await fai('', 'POST', email)) form.reset();
  };
  return (
    <Modale chiudi={chiudi}>
      <h3>
        Email di {p.nome} {p.cognome}
      </h3>
      <p>
        <small>
          Con ognuna di queste email la persona può entrare, con la sua password o con Google. Il sito scrive alla
          principale.
        </small>
      </p>
      <ul className="metodi-accesso">
        <li>
          <span>{p.email}</span> <span className="tag">principale</span>
        </li>
        {(p.email_altre ?? []).map((e) => (
          <li key={e}>
            <span>{e}</span>{' '}
            <button className="btn sec pic" onClick={() => void fai('/principale', 'POST', e)}>
              Rendi principale
            </button>{' '}
            <button
              className="btn sec pic"
              onClick={() =>
                confirm(`Togliere ${e}? Con questa email non si potrà più entrare.`) && void fai('', 'DELETE', e)
              }
            >
              Togli
            </button>
          </li>
        ))}
      </ul>
      <form className="riga" onSubmit={(e) => void aggiungi(e)}>
        <div>
          <label htmlFor="email-in-piu">Aggiungi email</label>
          <input id="email-in-piu" name="email" type="email" required />
        </div>
        <div style={{ alignSelf: 'end' }}>
          <button className="btn">Aggiungi</button>
        </div>
      </form>
      {msg && <Messaggio testo={msg} />}
      <p>
        <button className="btn sec" onClick={chiudi}>
          Chiudi
        </button>
      </p>
    </Modale>
  );
}

/** Unione di due righe della stessa persona: si sceglie l'altra riga e quale tenere (change persone-email-ruoli). */
function UnisciPersone({
  lista,
  a,
  b,
  aggiorna,
  chiudi,
}: {
  lista: Socio[];
  a: number;
  b?: number;
  aggiorna: () => Promise<void>;
  chiudi: () => void;
}) {
  const [altra, setAltra] = useState<number | undefined>(b);
  const [tieni, setTieni] = useState<number>(a);
  const [cerca, setCerca] = useState('');
  const [msg, setMsg] = useState('');
  const prima = lista.find((x) => x.id === a);
  const seconda = lista.find((x) => x.id === altra);
  if (!prima) return null;
  const sparisce = tieni === prima.id ? seconda : prima;
  const resta = tieni === prima.id ? prima : seconda;
  const testo = cerca.toLowerCase();
  const candidati = testo
    ? lista
        .filter((x) => x.id !== a)
        .filter((x) =>
          `${x.nome} ${x.cognome} ${x.email} ${(x.email_altre ?? []).join(' ')}`.toLowerCase().includes(testo),
        )
        .slice(0, 8)
    : [];
  const conferma = async () => {
    if (!resta || !sparisce) return;
    try {
      await api(`/api/admin/soci/${resta.id}/unisci`, { method: 'POST', body: { altro: sparisce.id } });
      await aggiorna();
      chiudi();
    } catch (e) {
      setMsg(messaggioDi(e));
    }
  };
  const nome = (x: Socio) => `${x.cognome} ${x.nome} (${x.email})`;
  return (
    <Modale chiudi={chiudi}>
      <h3>Unisci due righe della stessa persona</h3>
      {!seconda ? (
        <>
          <p>
            Prima riga: <strong>{nome(prima)}</strong>. Cerca l&apos;altra riga della stessa persona.
          </p>
          <input
            placeholder="Nome o email…"
            aria-label="Cerca l'altra riga"
            value={cerca}
            onChange={(e) => setCerca(e.target.value)}
          />
          <ul className="metodi-accesso">
            {candidati.map((x) => (
              <li key={x.id}>
                <span>{nome(x)}</span>{' '}
                <button className="btn sec pic" onClick={() => setAltra(x.id)}>
                  Scegli
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <p>Quale riga tieni? La sua email resta la principale.</p>
          {[prima, seconda].map((x) => (
            <label key={x.id} style={{ display: 'block' }}>
              <input type="radio" name="tieni" checked={tieni === x.id} onChange={() => setTieni(x.id)} /> {nome(x)}
            </label>
          ))}
          {resta && sparisce && (
            <p data-testid="riepilogo-unione">
              <small>
                Su {resta.nome} {resta.cognome} arrivano email, account Google, iscrizioni alle uscite, proposte e ruoli
                di {sparisce.email}; resta la quota più recente. La riga di {sparisce.email} viene cancellata. Non si
                può annullare con un pulsante.
              </small>
            </p>
          )}
          <button className="btn" onClick={() => void conferma()}>
            Unisci
          </button>{' '}
        </>
      )}
      {msg && <Messaggio testo={msg} />}
      <p>
        <button className="btn sec" onClick={chiudi}>
          Annulla
        </button>
      </p>
    </Modale>
  );
}

// ---------- Uscite ----------

export function GestioneUscite() {
  const qc = useQueryClient();
  const [passate, setPassate] = useState(false);
  const ev = useQuery({
    queryKey: ['admin', 'eventi', passate],
    queryFn: () => api<EventoPubblico[]>(passate ? '/api/admin/eventi-tutti' : '/api/eventi'),
  });
  const [modifica, setModifica] = useState<Partial<EventoPubblico> | null>(null);
  const [iscritti, setIscritti] = useState<EventoPubblico | null>(null);
  const aggiorna = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['admin', 'eventi'] }),
      qc.invalidateQueries({ queryKey: ['eventi'] }),
    ]);
  const elimina = async (id: number) => {
    if (!confirm("Eliminare l'uscita e tutte le iscrizioni?")) return;
    await api(`/api/admin/eventi/${id}`, { method: 'DELETE' }).catch(avvisaErrore);
    await aggiorna();
  };
  return (
    <>
      <div style={{ marginBottom: '1rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <button className="btn" onClick={() => setModifica({})}>
          + Nuova uscita
        </button>
        <label className="check" style={{ margin: 0 }}>
          <input type="checkbox" checked={passate} onChange={(e) => setPassate(e.target.checked)} /> Mostra anche le
          uscite passate (per scrivere il racconto)
        </label>
      </div>
      {!ev.data ? (
        <Stato q={ev} />
      ) : ev.data.length ? (
        ev.data.map((e) => (
          <CardEvento
            key={e.id}
            e={e}
            azioni={
              <div style={{ marginTop: '.7rem', display: 'flex', gap: '.4rem', flexWrap: 'wrap' }}>
                <button className="btn pic" onClick={() => setIscritti(e)}>
                  Iscritti ({e.iscritti})
                </button>
                <Link className="btn sec pic" to={`/area/direttivo/uscite/${e.id}/pagina`}>
                  {e.ha_pagina ? 'Modifica pagina' : 'Crea pagina'}
                </Link>
                <button className="btn sec pic" onClick={() => setModifica(e)}>
                  Modifica dati
                </button>
                <button className="btn rosso pic" onClick={() => void elimina(e.id)}>
                  Elimina
                </button>
              </div>
            }
          />
        ))
      ) : (
        <div className="card vuoto-msg">Nessuna uscita futura.</div>
      )}
      {modifica && <FormUscita e={modifica} chiudi={() => setModifica(null)} fatto={aggiorna} />}
      {iscritti && <ElencoIscritti e={iscritti} chiudi={() => setIscritti(null)} cambiato={aggiorna} />}
    </>
  );
}

function FormUscita({
  e,
  chiudi,
  fatto,
}: {
  e: Partial<EventoPubblico>;
  chiudi: () => void;
  fatto: () => Promise<unknown>;
}) {
  const [msg, setMsg] = useState('');
  const salva = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f: Record<string, unknown> = Object.fromEntries(new FormData(ev.currentTarget));
    f.aperto_non_soci = !!f.aperto_non_soci;
    f.conferma_subentro = !!f.conferma_subentro;
    if (e.id) f.id = e.id;
    try {
      await api('/api/admin/eventi', { method: 'POST', body: f });
      await fatto();
      chiudi();
    } catch (err) {
      setMsg(messaggioDi(err));
    }
  };
  const v = (x: string | number | null | undefined) => (x === null || x === undefined || x === 0 ? '' : String(x));
  return (
    <Modale chiudi={chiudi}>
      <h2>{e.id ? 'Modifica uscita' : 'Nuova uscita'}</h2>
      <form onSubmit={salva}>
        <div className="riga">
          <div>
            <label htmlFor="u-tipo">Tipo</label>
            <select id="u-tipo" name="tipo" defaultValue={e.tipo ?? 'escursione'}>
              <option value="escursione">Escursione</option>
              <option value="evento">Evento (cena, serata…)</option>
            </select>
          </div>
          <div>
            <label htmlFor="u-scad">Iscrizioni entro</label>
            <input id="u-scad" name="scadenza" type="date" defaultValue={v(e.scadenza)} />
          </div>
        </div>
        <label htmlFor="u-titolo">Titolo *</label>
        <input id="u-titolo" name="titolo" required defaultValue={v(e.titolo)} />
        <div className="riga">
          <div>
            <label htmlFor="u-data">Data *</label>
            <input id="u-data" name="data" type="date" required defaultValue={v(e.data)} />
          </div>
          <div>
            <label htmlFor="u-ora">Ora ritrovo</label>
            <input id="u-ora" name="ora" type="time" defaultValue={v(e.ora)} />
          </div>
        </div>
        <label htmlFor="u-ritrovo">Luogo di ritrovo</label>
        <input id="u-ritrovo" name="ritrovo" defaultValue={v(e.ritrovo)} />
        <div className="riga">
          <div>
            <label htmlFor="u-diff">Difficoltà</label>
            <select id="u-diff" name="difficolta" defaultValue={e.difficolta ?? ''}>
              {['', 'Facile', 'Media', 'Difficile'].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="u-km">Km</label>
            <input id="u-km" name="km" type="number" step="0.1" defaultValue={v(e.km)} />
          </div>
          <div>
            <label htmlFor="u-disl">Dislivello (m)</label>
            <input id="u-disl" name="dislivello" type="number" defaultValue={v(e.dislivello)} />
          </div>
          <div>
            <label htmlFor="u-posti">Posti max</label>
            <input id="u-posti" name="posti" type="number" defaultValue={v(e.posti)} />
          </div>
          <div>
            <label htmlFor="u-prezzo">Prezzo € (eventi)</label>
            <input id="u-prezzo" name="prezzo" type="number" step="0.5" defaultValue={v(e.prezzo)} />
          </div>
        </div>
        <label htmlFor="u-desc">Descrizione</label>
        <textarea id="u-desc" name="descrizione" defaultValue={v(e.descrizione)} />
        <label className="check">
          <input type="checkbox" name="aperto_non_soci" defaultChecked={!!e.aperto_non_soci} /> Aperta anche ai non soci
          (iscrizione dal sito pubblico)
        </label>
        <div className="riga">
          <div>
            <label htmlFor="u-coda">Lista d&apos;attesa quando è piena</label>
            <select id="u-coda" name="lista_attesa" defaultValue={e.lista_attesa ?? 'no'}>
              <option value="no">Disattivata</option>
              <option value="tutti">Per tutti (soci e, se aperta, ospiti)</option>
              <option value="soci">Solo soci</option>
            </select>
          </div>
        </div>
        <label className="check">
          <input type="checkbox" name="conferma_subentro" defaultChecked={!!e.conferma_subentro} /> Chi subentra dalla
          lista deve confermare entro 24 ore (i soci, dall&apos;area soci)
        </label>
        {msg && <Messaggio testo={msg} />}
        <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
          <button className="btn">Salva</button>
          <button type="button" className="btn sec" onClick={chiudi}>
            Annulla
          </button>
        </div>
      </form>
    </Modale>
  );
}

function ElencoIscritti({
  e,
  chiudi,
  cambiato,
}: {
  e: EventoPubblico;
  chiudi: () => void;
  cambiato: () => Promise<unknown>;
}) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['admin', 'iscritti', e.id],
    queryFn: () => api<Iscritto[]>(`/api/admin/eventi/${e.id}/iscritti`),
  });
  const togli = async (id: number) => {
    if (!confirm('Togliere questa iscrizione?')) return;
    await api(`/api/admin/iscrizioni/${id}`, { method: 'DELETE' }).catch(avvisaErrore);
    await Promise.all([qc.invalidateQueries({ queryKey: ['admin', 'iscritti', e.id] }), cambiato()]);
  };
  const tutti = q.data ?? [];
  const l = tutti.filter((x) => !x.in_attesa);
  const coda = tutti.filter((x) => x.in_attesa);
  const confermaPosto = async (id: number) => {
    await api(`/api/admin/iscrizioni/${id}/conferma`, { method: 'POST' }).catch(avvisaErrore);
    await qc.invalidateQueries({ queryKey: ['admin', 'iscritti', e.id] });
  };
  const statoDi = (x: Iscritto) =>
    x.in_attesa
      ? `in attesa (${x.posizione ?? ''})`
      : x.conferma_entro
        ? 'da confermare'
        : x.subentrato
          ? 'subentrato'
          : 'iscritto';
  const auto = l.filter((x) => x.auto);
  const postiAuto = auto.reduce((s, x) => s + x.posti_auto + 1, 0);
  const csv =
    'Nome;Email;Telefono;Ospite;Auto;Posti auto;Note;Stato\n' +
    tutti
      .map((x) =>
        [
          x.nome,
          x.email,
          x.telefono,
          x.ospite ? 'sì' : 'no',
          x.auto ? 'sì' : 'no',
          x.posti_auto,
          (x.note ?? '').replace(/\n/g, ' '),
          statoDi(x),
        ]
          .map(cellaCsv)
          .join(';'),
      )
      .join('\n');
  return (
    <Modale chiudi={chiudi}>
      <h2>{e.titolo}</h2>
      <p className="meta">
        {dataIt(e.data)} · {l.length} iscritti
      </p>
      {!q.data ? (
        <Stato q={q} />
      ) : (
        <>
          <div className={'msg ' + (postiAuto >= l.length ? 'ok' : 'err')}>
            <Icona nome="auto" /> {auto.length} auto · {postiAuto} posti totali per {l.length} persone
            {postiAuto < l.length ? ` · mancano ${l.length - postiAuto} posti` : ''}
          </div>
          <div className="scorri">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefono</th>
                  <th>Auto</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {l.length ? (
                  l.map((x) => (
                    <tr key={x.id}>
                      <td>
                        {x.nome}
                        {!!x.ospite && (
                          <>
                            {' '}
                            <span className="tag terra">ospite</span>
                          </>
                        )}
                        {x.subentrato && (
                          <>
                            {' '}
                            <span className="tag">
                              {x.conferma_entro
                                ? `subentrato, conferma entro ${quandoRoma(x.conferma_entro)}`
                                : 'subentrato dalla lista'}
                            </span>
                          </>
                        )}
                        {x.note && (
                          <>
                            <br />
                            <span className="meta">{x.note}</span>
                          </>
                        )}
                      </td>
                      <td>{x.telefono ?? ''}</td>
                      <td>
                        {!!x.auto && (
                          <>
                            <Icona nome="auto" /> +{x.posti_auto}
                          </>
                        )}
                      </td>
                      <td>
                        {x.conferma_entro && (
                          <button className="btn pic" onClick={() => void confermaPosto(x.id)}>
                            Conferma
                          </button>
                        )}{' '}
                        <button className="btn sec pic" aria-label="Togli iscrizione" onClick={() => void togli(x.id)}>
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="vuoto-msg">
                      Nessun iscritto.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {coda.length > 0 && (
            <>
              <h3 style={{ marginTop: '1.2rem' }}>Lista d&apos;attesa ({coda.length})</h3>
              <div className="scorri">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Nome</th>
                      <th>Telefono</th>
                      <th>Richiesta</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {coda.map((x) => (
                      <tr key={x.id}>
                        <td>{x.posizione}</td>
                        <td>
                          {x.nome}
                          {!!x.ospite && (
                            <>
                              {' '}
                              <span className="tag terra">ospite</span>
                            </>
                          )}
                          {x.email && (
                            <>
                              <br />
                              <span className="meta">{x.email}</span>
                            </>
                          )}
                        </td>
                        <td>{x.telefono ?? ''}</td>
                        <td>{x.creato ? quandoRoma(x.creato) : ''}</td>
                        <td>
                          <button
                            className="btn sec pic"
                            aria-label="Togli dalla lista d'attesa"
                            onClick={() => void togli(x.id)}
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
      <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
        <a
          className="btn sec"
          download={`iscritti-${e.data}.csv`}
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent('﻿' + csv)}
        >
          Scarica CSV
        </a>
        <button className="btn" onClick={chiudi}>
          Chiudi
        </button>
      </div>
    </Modale>
  );
}

// ---------- Bacheca e documenti ----------

/** Pulsante "Quiz" nel menu e in home, acceso o spento dal direttivo (change quiz-annuale). */
function InterruttoreQuiz() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['impostazioni'], queryFn: () => api<Impostazioni>('/api/impostazioni') });
  const cambia = async (acceso: boolean) => {
    try {
      await api('/api/admin/impostazioni/quiz', { method: 'PUT', body: { acceso } });
      await qc.invalidateQueries({ queryKey: ['impostazioni'] });
    } catch (e) {
      avvisaErrore(e);
    }
  };
  return (
    <div className="card">
      <h3>Quiz della serata</h3>
      {!q.data ? (
        <Stato q={q} />
      ) : (
        <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
          <input type="checkbox" checked={q.data.quizPulsante} onChange={(e) => void cambia(e.currentTarget.checked)} />
          Mostra il pulsante Quiz nel sito
        </label>
      )}
      <p className="meta">Il pulsante porta a {q.data?.quizIndirizzo ?? 'quiz.trequintitrekking.it'}.</p>
    </div>
  );
}

export function Contenuti() {
  const qc = useQueryClient();
  const a = useQuery({ queryKey: ['avvisi'], queryFn: () => api<Avviso[]>('/api/avvisi') });
  const d = useQuery({ queryKey: ['documenti'], queryFn: () => api<Documento[]>('/api/documenti') });
  const invia = (url: string, chiave: string) => async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    try {
      await api(url, { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      form.reset();
      await qc.invalidateQueries({ queryKey: [chiave] });
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const elimina = async (url: string, chiave: string) => {
    if (!confirm('Eliminare?')) return;
    await api(url, { method: 'DELETE' }).catch(avvisaErrore);
    await qc.invalidateQueries({ queryKey: [chiave] });
  };
  const riga = {
    display: 'flex',
    justifyContent: 'space-between',
    gap: '.5rem',
    padding: '.3rem 0',
    borderBottom: '1px solid var(--bordo)',
  };
  return (
    <div className="griglia">
      <InterruttoreQuiz />
      <div className="card">
        <h3>Nuovo avviso</h3>
        <form onSubmit={invia('/api/admin/avvisi', 'avvisi')}>
          <label htmlFor="a-titolo">Titolo</label>
          <input id="a-titolo" name="titolo" required />
          <label htmlFor="a-testo">Testo</label>
          <textarea id="a-testo" name="testo" required />
          <button className="btn pic" style={{ marginTop: '.6rem' }}>
            Pubblica
          </button>
        </form>
        <h3 style={{ marginTop: '1.2rem' }}>Avvisi pubblicati</h3>
        {!a.data ? (
          <Stato q={a} />
        ) : a.data.length ? (
          a.data.map((x) => (
            <div key={x.id} style={riga}>
              <span>{x.titolo}</span>
              <button
                className="btn sec pic"
                aria-label="Elimina avviso"
                onClick={() => void elimina(`/api/admin/avvisi/${x.id}`, 'avvisi')}
              >
                ✕
              </button>
            </div>
          ))
        ) : (
          <p className="vuoto-msg">Nessuno.</p>
        )}
      </div>
      <div className="card">
        <h3>Nuovo documento</h3>
        <p className="meta">
          Carica il file su Google Drive (condiviso &quot;chiunque abbia il link&quot;) e incolla qui il link.
        </p>
        <form onSubmit={invia('/api/admin/documenti', 'documenti')}>
          <label htmlFor="d-titolo">Titolo</label>
          <input id="d-titolo" name="titolo" required />
          <label htmlFor="d-cat">Categoria</label>
          <input id="d-cat" name="categoria" list="cats" placeholder="Statuto, Verbali, Moduli…" />
          <datalist id="cats">
            <option>Statuto e regolamento</option>
            <option>Verbali assemblea</option>
            <option>Bilanci</option>
            <option>Moduli</option>
            <option>Sicurezza</option>
          </datalist>
          <label htmlFor="d-url">Link (https)</label>
          <input id="d-url" name="url" type="url" required />
          <button className="btn pic" style={{ marginTop: '.6rem' }}>
            Aggiungi
          </button>
        </form>
        <h3 style={{ marginTop: '1.2rem' }}>Documenti</h3>
        {!d.data ? (
          <Stato q={d} />
        ) : d.data.length ? (
          d.data.map((x) => (
            <div key={x.id} style={riga}>
              <span>
                {x.categoria} · {x.titolo}
              </span>
              <button
                className="btn sec pic"
                aria-label="Elimina documento"
                onClick={() => void elimina(`/api/admin/documenti/${x.id}`, 'documenti')}
              >
                ✕
              </button>
            </div>
          ))
        ) : (
          <p className="vuoto-msg">Nessuno.</p>
        )}
      </div>
    </div>
  );
}
