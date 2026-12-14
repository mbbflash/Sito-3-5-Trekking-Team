import { lazy, Suspense, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi } from '../../api';
import { AvatarSocio } from '../../componenti/AvatarSocio';
import { LogoGoogle, PulsanteGoogle, useMe } from '../../componenti/Google';
import { Icona } from '../../componenti/Icona';
import { Messaggio, Modale } from '../../componenti/Pagina';
import { CardEvento, conCoda, SceltaRitrovo, pieno as uscitaPiena } from '../../componenti/Uscite';
import { chiuso, dataIt, oggiRoma, quandoRoma } from '../../date';
import { TELEGRAM_CHAT } from '../../dati';
import { useEventi } from '../../query';
import { apiSocio } from '../../pwa/area-offline';
import { useInLinea } from '../../pwa/rete';
import type { Avviso, Documento, EventoPubblico, MiaIscrizione } from '../../tipi';
import { CambioPassword, useIo } from './Area';
import { Storico, useCompagni } from './Storico';

// Schede dei soci, come sAvvisi, sUscite, sMie, sProponi, sDocumenti e sProfilo del sito storico.

const EditorAvatar = lazy(() => import('../../componenti/EditorAvatar'));

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');
const useMie = () => useQuery({ queryKey: ['mie'], queryFn: () => apiSocio<MiaIscrizione[]>('/api/mie') });

/** Senza rete le azioni che modificano dati restano disattivate (spec pwa, "Area soci offline"). */
export function SenzaRete({ cosa }: { cosa: string }) {
  return <p className="meta senza-rete">Serve la connessione a internet per {cosa}.</p>;
}

function Stato({ q }: { q: { isPending: boolean; isError: boolean; error: Error | null } }) {
  if (q.isPending) return <p className="meta">Caricamento…</p>;
  if (q.isError) return <Messaggio testo={q.error?.message ?? 'Errore'} />;
  return null;
}

export function Bacheca() {
  const avvisi = useQuery({ queryKey: ['avvisi'], queryFn: () => apiSocio<Avviso[]>('/api/avvisi') });
  return (
    <>
      <a
        className="card canale"
        href={TELEGRAM_CHAT}
        target="_blank"
        rel="noopener"
        style={{ background: 'var(--tenue)', border: 0 }}
      >
        <Icona nome="chat" />
        <div>
          <b>Gruppo chat dei soci su Telegram</b>
          <div className="meta">Foto, passaggi in auto e ritrovi.</div>
        </div>
      </a>
      <Stato q={avvisi} />
      {avvisi.data &&
        (avvisi.data.length ? (
          avvisi.data.map((x) => (
            <div key={x.id} className="card">
              <h3>{x.titolo}</h3>
              <div className="meta">{dataIt(x.creato.slice(0, 10))}</div>
              <p style={{ whiteSpace: 'pre-line', marginBottom: 0 }}>{x.testo}</p>
            </div>
          ))
        ) : (
          <div className="card vuoto-msg">Nessun avviso in bacheca.</div>
        ))}
      <h3 style={{ margin: '2rem 0 .8rem' }}>Documenti</h3>
      <Documenti />
    </>
  );
}

function Documenti() {
  const d = useQuery({ queryKey: ['documenti'], queryFn: () => apiSocio<Documento[]>('/api/documenti') });
  if (!d.data) return <Stato q={d} />;
  const cat = new Map<string, Documento[]>();
  for (const x of d.data) cat.set(x.categoria || 'Varie', [...(cat.get(x.categoria || 'Varie') ?? []), x]);
  if (!cat.size) return <div className="card vuoto-msg">Nessun documento caricato.</div>;
  return (
    <>
      {[...cat].map(([k, v]) => (
        <div key={k} className="card">
          <h3>{k}</h3>
          {v.map((x) => (
            <div key={x.id} style={{ padding: '.35rem 0' }}>
              <a href={x.url} target="_blank" rel="noopener">
                <Icona nome="documento" /> {x.titolo}
              </a>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

export function UsciteSoci() {
  const qc = useQueryClient();
  const eventi = useEventi();
  const mie = useMie();
  const [aperta, setAperta] = useState<{ e: EventoPubblico; i: MiaIscrizione | undefined } | null>(null);
  const inLinea = useInLinea();
  const aggiorna = () =>
    Promise.all([qc.invalidateQueries({ queryKey: ['eventi'] }), qc.invalidateQueries({ queryKey: ['mie'] })]);
  const annulla = async (id: number, coda = false) => {
    if (!confirm(coda ? "Uscire dalla lista d'attesa?" : "Annullare l'iscrizione?")) return;
    await api(`/api/eventi/${id}/iscrivi`, { method: 'DELETE' });
    await aggiorna();
  };
  const confermaPosto = async (id: number) => {
    await api(`/api/eventi/${id}/conferma`, { method: 'POST' }).catch((e: unknown) => alert(messaggioDi(e)));
    await aggiorna();
  };
  const mappa = new Map((mie.data ?? []).map((x) => [x.id, x]));
  return (
    <>
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          flexWrap: 'wrap',
          marginBottom: '1.5rem',
        }}
      >
        <div>
          <b>Hai in mente un percorso?</b>
          <div className="meta">Proponilo al direttivo: lo valuta e lo mette in calendario.</div>
        </div>
        <Link className="btn sec pic" to="/area/proponi">
          Proponi un&apos;uscita
        </Link>
      </div>
      {!eventi.data || !mie.data ? (
        <Stato q={eventi.isError ? eventi : mie} />
      ) : eventi.data.length ? (
        eventi.data.map((e) => {
          const i = mappa.get(e.id);
          const pieno = uscitaPiena(e);
          const inCoda = !!i?.in_attesa;
          return (
            <CardEvento
              key={e.id}
              e={e}
              azioni={
                <div style={{ marginTop: '.8rem', paddingTop: '.8rem', borderTop: '1px dashed var(--bordo)' }}>
                  {i && inCoda && (
                    <>
                      <span className="tag">in lista d&apos;attesa, posizione {i.posizione ?? '—'}</span>
                      <br />
                    </>
                  )}
                  {i && !inCoda && (
                    <>
                      <span className="tag">
                        ✓ sei iscritto{i.auto ? ` · porti l'auto (${i.posti_auto} posti liberi)` : ''}
                        {i.partenza ? ' · vai direttamente alla partenza' : ''}
                      </span>
                      {i.subentrato && !i.conferma_entro && (
                        <span className="tag">posto confermato dalla lista d&apos;attesa</span>
                      )}
                      <br />
                    </>
                  )}
                  {i?.conferma_entro && (
                    <div className="msg ok">
                      Si è liberato un posto per te: confermalo entro {quandoRoma(i.conferma_entro)}, altrimenti passa
                      al prossimo in lista.{' '}
                      <button className="btn pic" disabled={!inLinea} onClick={() => void confermaPosto(e.id)}>
                        Confermo il posto
                      </button>
                    </div>
                  )}
                  {chiuso(e) ? (
                    <span className="meta">Iscrizioni chiuse.</span>
                  ) : pieno && !i && !conCoda(e) ? (
                    <span className="meta">Posti esauriti.</span>
                  ) : (
                    <button className="btn pic" disabled={!inLinea} onClick={() => setAperta({ e, i })}>
                      {i ? 'Modifica' : pieno ? 'Mettiti in lista d’attesa' : 'Iscriviti'}
                    </button>
                  )}
                  {!inLinea && !chiuso(e) && <SenzaRete cosa="iscriversi o modificare l'iscrizione" />}
                  {i && (
                    <>
                      {' '}
                      <button className="btn sec pic" disabled={!inLinea} onClick={() => void annulla(e.id, inCoda)}>
                        {inCoda ? 'Esci dalla lista d’attesa' : 'Annulla iscrizione'}
                      </button>
                    </>
                  )}
                </div>
              }
            />
          );
        })
      ) : (
        <div className="card vuoto-msg">Nessuna uscita in programma.</div>
      )}
      {aperta && <FormIscrizione {...aperta} chiudi={() => setAperta(null)} fatto={aggiorna} />}
    </>
  );
}

function FormIscrizione({
  e,
  i,
  chiudi,
  fatto,
}: {
  e: EventoPubblico;
  i: MiaIscrizione | undefined;
  chiudi: () => void;
  fatto: () => Promise<unknown>;
}) {
  const [auto, setAuto] = useState(!!i?.auto);
  const [partenza, setPartenza] = useState(!!i?.partenza);
  const [msg, setMsg] = useState('');
  const inLinea = useInLinea();
  // uscita piena con lista attiva: chi non è ancora iscritto entra in coda (change lista-attesa)
  const attesa = !i && uscitaPiena(e) && conCoda(e);
  const conferma = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    try {
      await api(`/api/eventi/${e.id}/iscrivi`, {
        method: 'POST',
        body: { attesa, auto, partenza, posti_auto: f.get('posti_auto') ?? '0', note: f.get('note') ?? '' },
      });
      await fatto();
      chiudi();
    } catch (err) {
      setMsg(messaggioDi(err));
    }
  };
  return (
    <Modale chiudi={chiudi}>
      <h2>{e.titolo}</h2>
      <p className="meta">{dataIt(e.data)}</p>
      {attesa && (
        <p>
          L&apos;uscita è al completo: ti mettiamo in lista d&apos;attesa. Se qualcuno rinuncia subentri in automatico
          {e.conferma_subentro ? ' e avrai 24 ore per confermare il posto da qui' : ''}.
        </p>
      )}
      <form onSubmit={conferma}>
        <label className="check">
          <input type="checkbox" checked={auto} onChange={(x) => setAuto(x.target.checked)} /> Vengo con la mia auto e
          posso dare passaggi
        </label>
        {auto && (
          <div>
            <label htmlFor="i-posti">Posti liberi in auto (oltre a te)</label>
            <input id="i-posti" name="posti_auto" type="number" min={0} max={8} defaultValue={i ? i.posti_auto : 3} />
          </div>
        )}
        {e.tipo === 'escursione' && <SceltaRitrovo partenza={partenza} cambia={setPartenza} />}
        <label htmlFor="i-note">Note per gli organizzatori</label>
        <textarea
          id="i-note"
          name="note"
          maxLength={500}
          placeholder="Es. parto da…, ho bisogno di un passaggio"
          defaultValue={i?.note ?? ''}
        />
        {msg && <Messaggio testo={msg} />}
        {!inLinea && <SenzaRete cosa="confermare l'iscrizione" />}
        <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
          <button className="btn" disabled={!inLinea}>
            {attesa ? 'Mettimi in lista d’attesa' : 'Conferma'}
          </button>
          <button type="button" className="btn sec" onClick={chiudi}>
            Annulla
          </button>
        </div>
      </form>
    </Modale>
  );
}

export function MieUscite() {
  const m = useMie();
  if (!m.data) return <Stato q={m} />;
  const oggi = oggiRoma();
  // chi è rimasto in coda non è iscritto (change lista-attesa); le uscite fatte le decide il server, con la regola
  // del direttivo (change area-socio-arricchita)
  const future = m.data.filter((x) => !x.in_attesa && x.data >= oggi && !x.stato).length;
  return (
    <>
      <Storico iscrizioni={m.data} future={future} />
      <div className="card scorri">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Uscita</th>
              <th>Auto</th>
            </tr>
          </thead>
          <tbody>
            {m.data.length ? (
              m.data.map((x) => (
                <tr key={x.id}>
                  <td>{dataIt(x.data)}</td>
                  <td>
                    {x.titolo}
                    {x.data >= oggi && !x.in_attesa && (
                      <>
                        {' '}
                        <span className="tag">in programma</span>
                      </>
                    )}
                    {!!x.in_attesa && (
                      <>
                        {' '}
                        <span className="tag">in lista d&apos;attesa, posizione {x.posizione ?? '—'}</span>
                      </>
                    )}
                    {x.conferma_entro ? (
                      <>
                        {' '}
                        <span className="tag">da confermare entro {quandoRoma(x.conferma_entro)}</span>
                      </>
                    ) : (
                      x.subentrato && (
                        <>
                          {' '}
                          <span className="tag">posto confermato dalla lista d&apos;attesa</span>
                        </>
                      )
                    )}
                  </td>
                  <td>
                    {x.auto ? (
                      <>
                        <Icona nome="auto" /> {x.posti_auto} posti
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={3} className="vuoto-msg">
                  Ancora nessuna uscita.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function Proponi() {
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const inLinea = useInLinea();
  const invia = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = ev.currentTarget;
    try {
      await api('/api/proposte', { method: 'POST', body: Object.fromEntries(new FormData(form)) });
      form.reset();
      setMsg({ testo: 'Proposta inviata al direttivo.', ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  return (
    <>
      <p>
        <Link to="/area/uscite">← Torna alle uscite</Link>
      </p>
      <div className="card" style={{ maxWidth: 620 }}>
        <h3>Proponi un&apos;escursione o un&apos;attività</h3>
        <p className="meta">Il direttivo legge tutte le proposte e ti ricontatta.</p>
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
    </>
  );
}

export function Profilo() {
  const io = useIo();
  const me = useMe();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const inLinea = useInLinea();
  const salva = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const telefono = String(new FormData(ev.currentTarget).get('telefono') ?? '');
    try {
      const r = await api<{ ok: boolean; in_attesa?: boolean }>('/api/profilo', { method: 'POST', body: { telefono } });
      await qc.invalidateQueries({ queryKey: ['me'] });
      // con il foglio soci collegato il cambio aspetta l'approvazione del direttivo (change sincronizzazione-soci)
      setMsg(
        r.in_attesa
          ? { testo: "Richiesta inviata: il nuovo numero vale dopo l'approvazione del direttivo.", ok: true }
          : { testo: 'Salvato.', ok: true },
      );
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  return (
    <>
      <div className="card" style={{ maxWidth: 440 }}>
        <h3>I tuoi dati</h3>
        <p>
          <b>
            {io.nome} {io.cognome}
          </b>
          <br />
          <span className="meta">{io.email}</span>
        </p>
        <form onSubmit={salva}>
          <label htmlFor="pf-tel">Telefono (visibile solo al direttivo)</label>
          <input id="pf-tel" name="telefono" type="tel" defaultValue={io.telefono ?? ''} />
          {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
          {!inLinea && <SenzaRete cosa="salvare" />}
          <button className="btn pic" style={{ marginTop: '.7rem' }} disabled={!inLinea}>
            Salva
          </button>
        </form>
        <p className="meta" style={{ marginTop: '1rem' }}>
          Per cambiare nome o email, o per chiedere la cancellazione dei tuoi dati, scrivi al direttivo.
        </p>
      </div>
      <SceltaAvatar />
      <SceltaCompagni />
      <MetodiAccesso />
      <div className="card" style={{ maxWidth: 440 }}>
        <CambioPassword
          prima={me.data?.accesso?.password === false}
          fatto={() => void qc.invalidateQueries({ queryKey: ['me'] })}
        />
      </div>
    </>
  );
}

/** Avatar da escursionista (change area-socio-arricchita): lo vedono solo il socio e il direttivo. */
function SceltaAvatar() {
  const io = useIo();
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [editor, setEditor] = useState(false);
  const [occupato, setOccupato] = useState(false);
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const salva = async (avatar: string | null) => {
    setOccupato(true);
    setMsg(null);
    try {
      await api('/api/profilo/avatar', { method: 'POST', body: { avatar } });
      await qc.invalidateQueries({ queryKey: ['me'] });
      setEditor(false);
      setMsg({ testo: avatar ? 'Avatar salvato.' : 'Avatar tolto: al suo posto ci sono le tue iniziali.', ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    } finally {
      setOccupato(false);
    }
  };
  return (
    <div className="card" style={{ maxWidth: 440 }}>
      <h3>Avatar</h3>
      <div className="profilo-avatar">
        <AvatarSocio nome={io.nome} cognome={io.cognome} avatar={io.avatar} dimensione={88} />
        <div>
          <p className="meta" style={{ marginTop: 0 }}>
            Il tuo escursionista compare nel pulsante in alto e nell&apos;area soci. Lo vedete solo tu e il direttivo.
          </p>
          <div className="profilo-avatar-azioni">
            <button type="button" className="btn pic" disabled={!inLinea} onClick={() => setEditor(true)}>
              {io.avatar ? 'Cambia avatar' : 'Scegli avatar'}
            </button>
            {io.avatar && (
              <button
                type="button"
                className="btn sec pic"
                disabled={!inLinea || occupato}
                onClick={() => void salva(null)}
              >
                Togli avatar
              </button>
            )}
          </div>
        </div>
      </div>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
      {!inLinea && <SenzaRete cosa="cambiare l'avatar" />}
      {editor && (
        <Modale chiudi={() => setEditor(false)}>
          <Suspense fallback={<p className="meta">Caricamento…</p>}>
            <EditorAvatar
              iniziale={io.avatar ?? null}
              occupato={occupato}
              salva={(v) => void salva(v)}
              annulla={() => setEditor(false)}
            />
          </Suspense>
        </Modale>
      )}
    </div>
  );
}

/**
 * Scelta di non comparire tra i compagni di viaggio degli altri soci (change area-socio-arricchita): vale subito,
 * anche con il foglio soci collegato, perché è una preferenza del sito e non un dato del foglio.
 */
function SceltaCompagni() {
  const q = useCompagni();
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [msg, setMsg] = useState('');
  const cambia = async (nascondi: boolean) => {
    setMsg('');
    try {
      await api('/api/profilo/compagni', { method: 'POST', body: { nascondi } });
      await qc.invalidateQueries({ queryKey: ['compagni'] });
    } catch (e) {
      setMsg(messaggioDi(e));
    }
  };
  return (
    <div className="card" style={{ maxWidth: 440 }}>
      <h3>Compagni di viaggio</h3>
      <p className="meta">
        In &quot;Le mie uscite&quot; ogni socio vede con chi ha viaggiato più spesso in auto, con nome e iniziale del
        cognome. Se preferisci, al tuo posto vedranno &quot;un&apos;altra persona&quot;.
      </p>
      <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
        <input
          type="checkbox"
          role="switch"
          checked={!!q.data?.nascondi}
          disabled={!q.data || !inLinea}
          onChange={(e) => void cambia(e.currentTarget.checked)}
        />
        Non mostrare il mio nome tra i compagni di viaggio degli altri soci
      </label>
      {msg && <Messaggio testo={msg} ok={false} />}
      {!inLinea && <SenzaRete cosa="cambiare la scelta" />}
    </div>
  );
}

/** Metodi di accesso del socio: password e Google, con "Collega Google" e "Scollega" (change accesso-google). */
function MetodiAccesso() {
  const me = useMe();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string>('');
  const accesso = me.data?.accesso;
  if (!accesso) return null;
  const scollega = async () => {
    if (!confirm('Scollegare i tuoi account Google? Potrai ancora entrare con email e password.')) return;
    try {
      await api('/api/collegamenti/google', { method: 'DELETE' });
      setMsg('');
      await qc.invalidateQueries({ queryKey: ['me'] });
    } catch (e) {
      setMsg(messaggioDi(e));
    }
  };
  return (
    <div className="card" style={{ maxWidth: 440 }}>
      <h3>Metodi di accesso</h3>
      <ul className="metodi-accesso">
        <li>
          <span>
            <b>Email e password</b>
            <br />
            <span className="meta">{accesso.password ? 'Attiva' : 'Non impostata'}</span>
            {/* tutte le email con cui si entra (change persone-email-ruoli) */}
            {(accesso.email_altre ?? []).length > 0 && (
              <>
                <br />
                <span className="meta" data-testid="email-accesso">
                  Puoi entrare con {[me.data?.utente?.email, ...(accesso.email_altre ?? [])].join(', ')}
                </span>
              </>
            )}
          </span>
        </li>
        <li>
          <span className="con-logo">
            <LogoGoogle />
            <span>
              <b>Google</b>
              <br />
              <span className="meta">
                {accesso.google !== null
                  ? (accesso.google_tutti ?? [accesso.google]).map((g) => g || 'Collegato').join(', ')
                  : 'Non collegato'}
              </span>
            </span>
          </span>
          {accesso.google !== null && (
            <button className="btn sec pic" onClick={() => void scollega()}>
              Scollega
            </button>
          )}
        </li>
      </ul>
      {me.data?.google && (accesso.google_tutti ?? []).length < 5 && (
        <>
          <p className="meta">
            {accesso.google === null
              ? "Collega il tuo account Google, anche se usa un'email diversa da quella registrata."
              : 'Puoi collegare anche un altro tuo account Google.'}
          </p>
          <PulsanteGoogle
            scopo="collega"
            testo={accesso.google === null ? 'Collega Google' : 'Collega un altro account Google'}
          />
        </>
      )}
      {msg && <Messaggio testo={msg} />}
    </div>
  );
}
