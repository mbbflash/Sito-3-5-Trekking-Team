import { plurale } from '../../../shared/formatta';
import { avvisa } from '../../componenti/Avvisi';
import { lazy, Suspense, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useConferma } from '../../componenti/Conferma';
import { Link, useLocation, useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi, SERVE_RETE } from '../../api';
import { AvatarSocio } from '../../componenti/AvatarSocio';
import { LogoGoogle, PulsanteGoogle, useMe } from '../../componenti/Google';
import { Icona } from '../../componenti/Icona';
import { Messaggio, Modale } from '../../componenti/Pagina';
import { CardEvento, conCoda, SceltaRitrovo, pieno as uscitaPiena } from '../../componenti/Uscite';
import { chiuso, dataIt, giornoRoma, oggiRoma, quandoRoma } from '../../date';
import { TELEGRAM_CHAT } from '../../dati';
import { useEventi, useFunzione, useMie } from '../../query';
import { apiSocio } from '../../pwa/area-offline';
import { useInLinea } from '../../pwa/rete';
import type { Avviso, DatiProfilo, Documento, EventoPubblico, MiaIscrizione } from '../../tipi';
import { NOME_TIPO, TIPI_RICHIESTA } from '../../../shared/richieste-dati';
import { CambioPassword, useIo } from './Area';
import { CalendarioPersonale } from './CalendarioPersonale';
import { DispositiviCollegati } from './Dispositivi';
import { Storico, useCompagni } from './Storico';
import { InvitoRinnovo, QuotaERinnovo } from './Rinnovo';
import { TuoAnno } from './TuoAnno';
import { DomandeGradimento } from './Gradimento';
import { usePrimeRighe } from '../../componenti/MostraTutto';
import { GiocoBacheca, GiocoMieiEventi, useGioco } from './Gioco';
import { IdeeDeiSoci, LeTueProposte } from './Idee';
import { NotaDiario } from './Diario';
import { PortaAmico } from './PortaAmico';
import { EmailSocio } from './EmailSocio';
import { GiornoUscita } from './GiornoUscita';
import { PresenzeRitrovo } from './SenzaRete';
import { Apertura } from '../../componenti/Apertura';
import { nonAncoraAperte } from '../../../shared/apertura';

// Schede dei soci, come sAvvisi, sUscite, sMie, sProponi, sDocumenti e sProfilo del sito storico.

const EditorAvatar = lazy(() => import('../../componenti/EditorAvatar'));

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');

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
  const io = useIo();
  const avvisi = useQuery({ queryKey: ['avvisi'], queryFn: () => apiSocio<Avviso[]>('/api/avvisi') });
  return (
    <>
      <PresenzeRitrovo io={io} />
      <GiornoUscita />
      <InvitoRinnovo />
      <DomandeGradimento />
      <GiocoBacheca />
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
              <div className="meta">{dataIt(giornoRoma(x.creato))}</div>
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
              <a className="link-documento" href={x.url} target="_blank" rel="noopener">
                <Icona nome="documento" /> <span>{x.titolo}</span>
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
  const chiedi = useConferma();
  const eventi = useEventi();
  const mie = useMie();
  const ideeAccese = useFunzione('idee_soci');
  const [aperta, setAperta] = useState<{ e: EventoPubblico; i: MiaIscrizione | undefined } | null>(null);
  const inLinea = useInLinea();
  const aggiorna = () =>
    Promise.all([qc.invalidateQueries({ queryKey: ['eventi'] }), qc.invalidateQueries({ queryKey: ['mie'] })]);
  // conferma dopo un'azione, dentro la scheda di quell'uscita (change email-conferme-iscrizioni)
  const [avviso, setAvviso] = useState<{ id: number; testo: string; ok?: boolean } | null>(null);
  const annulla = async (id: number, coda = false) => {
    const ok = await chiedi(
      coda
        ? {
            titolo: "Uscire dalla lista d'attesa?",
            testo: 'Perdi il tuo posto in lista: se ci ripensi dovrai rimetterti in coda dall’ultimo posto.',
            conferma: 'Esci dalla lista',
            pericolo: true,
          }
        : {
            titolo: "Annullare l'iscrizione?",
            testo:
              "Il tuo posto passa a chi è in lista d'attesa. Se ci ripensi dovrai iscriverti di nuovo, se c'è ancora posto.",
            conferma: "Annulla l'iscrizione",
            pericolo: true,
          },
    );
    if (!ok) return;
    try {
      const r = await api<{ email?: boolean }>(`/api/eventi/${id}/iscrivi`, { method: 'DELETE' });
      setAvviso(
        r.email ? { id, testo: "Iscrizione annullata. Ti abbiamo mandato un'email di conferma.", ok: true } : null,
      );
    } catch (e) {
      // per esempio uscita già passata o rete assente: il messaggio resta sulla scheda
      setAvviso({ id, testo: messaggioDi(e) });
    }
    await aggiorna();
  };
  const confermaPosto = async (id: number) => {
    await api(`/api/eventi/${id}/conferma`, { method: 'POST' }).catch((e: unknown) => avvisa(messaggioDi(e)));
    await aggiorna();
  };
  const mappa = new Map((mie.data ?? []).map((x) => [x.id, x]));
  // arrivo dal pulsante "Iscriviti" di una pagina pubblica (/area/uscite?iscrivi=ID): si apre subito il modulo
  // di quell'uscita, oppure si porta in vista la sua scheda se non ci si può iscrivere (chiusa o piena)
  const [parametri, setParametri] = useSearchParams();
  const richiesta = Number(parametri.get('iscrivi')) || null;
  useEffect(() => {
    if (!richiesta || !eventi.data || !mie.data) return;
    setParametri(
      (p) => {
        const n = new URLSearchParams(p);
        n.delete('iscrivi');
        return n;
      },
      { replace: true },
    );
    const e = eventi.data.find((x) => x.id === richiesta);
    if (!e) return;
    const i = mie.data.find((x) => x.id === e.id);
    const prima = nonAncoraAperte(e) && (!i || !!i.disdetto);
    if (!chiuso(e) && !prima && ((i && !i.disdetto) || !uscitaPiena(e) || conCoda(e)) && inLinea) setAperta({ e, i });
    else document.getElementById(`uscita-${e.id}`)?.scrollIntoView({ block: 'center' });
  }, [richiesta, eventi.data, mie.data, setParametri, inLinea]);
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
          <div className="meta">
            Proponilo al direttivo: lo valuta e lo mette in calendario.
            {ideeAccese && ' Lì trovi anche le idee degli altri soci da votare.'}
          </div>
        </div>
        <Link className="btn sec pic" to="/area/proponi">
          {ideeAccese ? 'Proponi e vota' : 'Proponi un’uscita'}
        </Link>
      </div>
      {!eventi.data || !mie.data ? (
        <Stato q={eventi.isError ? eventi : mie} />
      ) : eventi.data.length ? (
        eventi.data.map((e) => {
          const i = mappa.get(e.id);
          const pieno = uscitaPiena(e);
          // un'iscrizione disdetta dal direttivo non vale più: si può fare di nuovo (change iscrizioni-rifiniture)
          const disdetta = !!i?.disdetto;
          const valida = !!i && !disdetta;
          const inCoda = valida && !!i?.in_attesa;
          return (
            <CardEvento
              key={e.id}
              e={e}
              ancora={`uscita-${e.id}`}
              azioni={
                <div style={{ marginTop: '.8rem', paddingTop: '.8rem', borderTop: '1px dashed var(--bordo)' }}>
                  {disdetta && (
                    <>
                      <span className="tag errore">il direttivo ha segnato la tua iscrizione come disdetta</span>
                      <br />
                    </>
                  )}
                  {i && inCoda && (
                    <>
                      <span className="tag attenzione">in lista d&apos;attesa, posizione {i.posizione ?? '—'}</span>
                      <br />
                    </>
                  )}
                  {valida && !inCoda && (
                    <>
                      {/* l'etichetta dice solo lo stato; auto e partenza vanno accanto come testo (change area-soci-rifinita) */}
                      <span className="tag ok">✓ sei iscritto</span>
                      {(i.auto || i.partenza) && (
                        <span className="meta iscrizione-dettagli">
                          {[
                            i.auto && `porti l'auto (${plurale(i.posti_auto ?? 0, 'posto libero', 'posti liberi')})`,
                            i.partenza && 'vai direttamente alla partenza',
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      )}
                      {i.subentrato && !i.conferma_entro && (
                        <span className="tag ok">posto confermato dalla lista d&apos;attesa</span>
                      )}
                      <br />
                    </>
                  )}
                  {avviso?.id === e.id && (
                    <div role="status">
                      <Messaggio testo={avviso.testo} ok={!!avviso.ok} />
                    </div>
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
                  ) : !valida && nonAncoraAperte(e) ? (
                    // iscrizioni che aprono più avanti (change avvisami-iscrizioni)
                    <Apertura e={e} entrato />
                  ) : pieno && !valida && !conCoda(e) ? (
                    <span className="meta">Posti esauriti.</span>
                  ) : (
                    <button className="btn pic" disabled={!inLinea} onClick={() => setAperta({ e, i })}>
                      {valida
                        ? 'Modifica'
                        : pieno
                          ? 'Mettiti in lista d’attesa'
                          : disdetta
                            ? 'Iscriviti di nuovo'
                            : 'Iscriviti'}
                    </button>
                  )}
                  {!inLinea && !chiuso(e) && (valida || !nonAncoraAperte(e)) && (
                    <SenzaRete cosa="iscriversi o modificare l'iscrizione" />
                  )}
                  {valida && (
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
      {aperta && (
        <FormIscrizione
          {...aperta}
          chiudi={() => setAperta(null)}
          fatto={async (email) => {
            await aggiorna();
            setAvviso(
              email ? { id: aperta.e.id, testo: "Iscrizione salvata. Ti abbiamo mandato un'email di conferma." } : null,
            );
          }}
        />
      )}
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
  fatto: (email: boolean) => Promise<unknown>;
}) {
  // un'uscita nuova parte dalle preferenze del Profilo, una già fatta dalla sua iscrizione (change area-socio-arricchita)
  const io = useIo();
  const [auto, setAuto] = useState(i ? !!i.auto : !!io.auto_abituale);
  const [partenza, setPartenza] = useState(!!i?.partenza);
  const [msg, setMsg] = useState('');
  const inLinea = useInLinea();
  // uscita piena con lista attiva: chi non è ancora iscritto entra in coda (change lista-attesa)
  const attesa = (!i || !!i.disdetto) && uscitaPiena(e) && conCoda(e);
  const [invio, setInvio] = useState(false);
  const conferma = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (invio) return;
    const f = new FormData(ev.currentTarget);
    // un secondo tocco mentre il primo invio è in corso non manda una seconda richiesta
    setInvio(true);
    try {
      const r = await api<{ email?: boolean }>(`/api/eventi/${e.id}/iscrivi`, {
        method: 'POST',
        body: { attesa, auto, partenza, posti_auto: f.get('posti_auto') ?? '0', note: f.get('note') ?? '' },
      });
      await fatto(!!r.email);
      chiudi();
    } catch (err) {
      setMsg(messaggioDi(err));
    } finally {
      setInvio(false);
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
            <input
              id="i-posti"
              name="posti_auto"
              type="number"
              min={0}
              max={8}
              defaultValue={i ? i.posti_auto : (io.posti_abituali ?? 3)}
            />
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
          <button className="btn" disabled={!inLinea || invio}>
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
  // diario privato delle uscite (change area-soci-nuove-funzioni)
  const diario = useFunzione('diario');
  if (!m.data) return <Stato q={m} />;
  const oggi = oggiRoma();
  return (
    <>
      <h2 className="solo-lettori">I miei eventi</h2>
      <Iscrizioni righe={m.data} diario={diario} oggi={oggi} />
      <CalendarioPersonale />
      <PortaAmico />
      <p>
        <Link to="/area/traguardi">Il tuo anno, badge e sfide sono in Traguardi →</Link>
      </p>
    </>
  );
}

/** Traguardi del socio: anno, statistiche, livello, badge, sfide e passaporto (change area-soci-compatta). */
export function Traguardi() {
  const m = useMie();
  // con livelli e badge spenti tornano i Traguardi di prima (change livelli-badge-sfide)
  const gioco = useGioco();
  if (!m.data) return <Stato q={m} />;
  const oggi = oggiRoma();
  const future = m.data.filter((x) => !x.in_attesa && !x.disdetto && x.data >= oggi && !x.stato).length;
  return (
    <>
      <h2 className="solo-lettori">Traguardi</h2>
      <TuoAnno iscrizioni={m.data} />
      <Storico iscrizioni={m.data} future={future} traguardi={!gioco} />
      {gioco && <GiocoMieiEventi g={gioco} />}
    </>
  );
}

/** Tabella di tutte le iscrizioni, le prime 10 e poi "Mostra tutto" (change area-soci-compatta). */
function Iscrizioni({ righe, diario, oggi }: { righe: MiaIscrizione[]; diario: boolean; oggi: string }) {
  const { visibili, pulsante } = usePrimeRighe(righe, 10, 'iscrizioni');
  return (
    <div className="card scorri">
      <h3>Tutte le tue iscrizioni</h3>
      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Uscita</th>
            <th>Auto</th>
          </tr>
        </thead>
        <tbody>
          {visibili.length ? (
            visibili.map((x) => (
              <tr key={x.id}>
                <td>{dataIt(x.data)}</td>
                <td>
                  {x.titolo}
                  {diario && <NotaDiario x={x} />}
                  {!!x.disdetto && (
                    <>
                      {' '}
                      <span className="tag dato">disdetta</span>
                    </>
                  )}
                  {x.data >= oggi && !x.in_attesa && !x.disdetto && (
                    <>
                      {' '}
                      <span className="tag">in programma</span>
                    </>
                  )}
                  {!!x.in_attesa && (
                    <>
                      {' '}
                      <span className="tag attenzione">in lista d&apos;attesa, posizione {x.posizione ?? '—'}</span>
                    </>
                  )}
                  {x.conferma_entro ? (
                    <>
                      {' '}
                      <span className="tag attenzione">da confermare entro {quandoRoma(x.conferma_entro)}</span>
                    </>
                  ) : (
                    x.subentrato && (
                      <>
                        {' '}
                        <span className="tag ok">posto confermato dalla lista d&apos;attesa</span>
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
      {pulsante}
    </div>
  );
}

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
    // profilo a sezioni che si aprono, come le Impostazioni del direttivo (change area-soci-compatta)
    <div className="profilo-sezioni">
      <h2 className="solo-lettori">Il tuo profilo</h2>
      <SezioneProfilo titolo="I tuoi dati" aiuto="nome, email e telefono" aperta>
        <div className="card">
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
            <button className="btn" style={{ marginTop: '.7rem' }} disabled={!inLinea}>
              Salva
            </button>
          </form>
          <p className="meta" style={{ marginTop: '1rem' }}>
            Per cambiare nome o email scrivi al direttivo, oppure manda una richiesta dalla scheda &quot;I tuoi dati
            personali&quot;.
          </p>
        </div>
      </SezioneProfilo>
      <SezioneProfilo titolo="Quota e rinnovo" aiuto="scadenza della tessera">
        <QuotaERinnovo />
      </SezioneProfilo>
      <SezioneProfilo titolo="Avatar" aiuto="l'escursionista nel pulsante in alto">
        <SceltaAvatar />
      </SezioneProfilo>
      <SezioneProfilo titolo="Per le uscite" aiuto="auto, partenza, compagni di viaggio">
        <PerLeUscite />
      </SezioneProfilo>
      <SezioneProfilo titolo="Contatto di emergenza" aiuto="chi avvisare se serve">
        <ContattoEmergenza />
      </SezioneProfilo>
      <SezioneProfilo titolo="Le email che ricevi" aiuto="promemoria e nuovi eventi">
        <EmailSocio />
      </SezioneProfilo>
      <SezioneProfilo titolo="Metodi di accesso" aiuto="email e password, Google">
        <MetodiAccesso />
      </SezioneProfilo>
      <SezioneProfilo titolo="Dispositivi collegati" aiuto="dove sei entrato">
        <DispositiviCollegati />
      </SezioneProfilo>
      <SezioneProfilo titolo="Password" aiuto="cambiala quando vuoi">
        <div className="card">
          <CambioPassword
            livello={3}
            prima={me.data?.accesso?.password === false}
            fatto={() => void qc.invalidateQueries({ queryKey: ['me'] })}
          />
        </div>
      </SezioneProfilo>
      <SezioneProfilo titolo="I tuoi dati personali" aiuto="scarica i dati o chiedi una correzione">
        <IMieiDati />
      </SezioneProfilo>
    </div>
  );
}

/**
 * Una sezione del profilo che si apre al tocco (change area-soci-compatta). Si apre da sola anche quando
 * l'indirizzo punta a qualcosa che contiene (es. /area/profilo#rinnovo).
 */
function SezioneProfilo({
  titolo,
  aiuto,
  aperta = false,
  children,
}: {
  titolo: string;
  aiuto: string;
  aperta?: boolean;
  children: ReactNode;
}) {
  const [el, setEl] = useState<HTMLDetailsElement | null>(null);
  const { hash } = useLocation();
  useEffect(() => {
    const id = hash.slice(1).replace(/[^\w-]/g, '');
    if (!el || !id) return;
    const dentro = el.querySelector(`#${id}`);
    if (dentro) {
      el.open = true;
      dentro.scrollIntoView({ block: 'start' });
    }
  }, [el, hash]);
  return (
    <details className="card impostazione profilo-sezione" open={aperta} ref={setEl}>
      <summary>
        <span className="impostazione-titolo">{titolo}</span>
        <span className="meta">{aiuto}</span>
      </summary>
      <div className="impostazione-corpo">{children}</div>
    </details>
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
    <div className="card">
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

const useProfilo = () => useQuery({ queryKey: ['profilo'], queryFn: () => apiSocio<DatiProfilo>('/api/profilo') });

/**
 * "Per le uscite" (change area-socio-arricchita): auto e posti abituali, che precompilano il modulo di iscrizione,
 * zona di partenza per chi forma le auto e la scelta di non comparire tra i compagni di viaggio degli altri soci.
 * Sono preferenze del sito: valgono subito anche con il foglio soci collegato.
 */
function PerLeUscite() {
  const q = useProfilo();
  const compagni = useCompagni();
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [auto, setAuto] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const conAuto = auto ?? !!q.data?.auto_abituale;
  const salva = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    setMsg(null);
    try {
      await api('/api/profilo/preferenze', {
        method: 'POST',
        body: { auto: conAuto, posti: f.get('posti') ?? '', zona: f.get('zona') ?? '' },
      });
      await Promise.all([qc.invalidateQueries({ queryKey: ['profilo'] }), qc.invalidateQueries({ queryKey: ['me'] })]);
      setMsg({ testo: 'Salvato.', ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  const nascondi = async (v: boolean) => {
    setMsg(null);
    try {
      await api('/api/profilo/compagni', { method: 'POST', body: { nascondi: v } });
      await qc.invalidateQueries({ queryKey: ['compagni'] });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  return (
    <div className="card">
      <h3>Per le uscite</h3>
      {!q.data ? (
        <Stato q={q} />
      ) : (
        <form onSubmit={salva}>
          <label className="riga-interruttore">
            <input type="checkbox" role="switch" checked={conAuto} onChange={(e) => setAuto(e.currentTarget.checked)} />
            Di solito vengo con la mia auto
          </label>
          {conAuto && (
            <>
              <label htmlFor="pf-posti">Posti liberi di solito (oltre a te)</label>
              <input
                id="pf-posti"
                name="posti"
                type="number"
                min={0}
                max={8}
                defaultValue={q.data.posti_abituali ?? 3}
              />
            </>
          )}
          <label htmlFor="pf-zona">Parto da (zona o comune)</label>
          <input
            id="pf-zona"
            name="zona"
            maxLength={60}
            placeholder="Es. Lucca centro"
            defaultValue={q.data.zona_partenza ?? ''}
          />
          <p className="meta">
            Le iscrizioni partono da queste scelte, che puoi sempre cambiare per la singola uscita. La zona la vede solo
            il direttivo, per formare le auto.
          </p>
          {!inLinea && <SenzaRete cosa="salvare" />}
          <button className="btn" disabled={!inLinea}>
            Salva
          </button>
        </form>
      )}
      <h4 className="sotto-titolo">Compagni di viaggio</h4>
      <p className="meta">
        In &quot;I miei eventi&quot; ogni socio vede con chi ha viaggiato più spesso in auto, con nome e iniziale del
        cognome. Se preferisci, al tuo posto vedranno &quot;un&apos;altra persona&quot;.
      </p>
      <label className="riga-interruttore">
        <input
          type="checkbox"
          role="switch"
          checked={!!compagni.data?.nascondi}
          disabled={!compagni.data || !inLinea}
          onChange={(e) => void nascondi(e.currentTarget.checked)}
        />
        Non mostrare il mio nome tra i compagni di viaggio degli altri soci
      </label>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
    </div>
  );
}

/**
 * Contatto di emergenza facoltativo (change area-socio-arricchita): è il dato di un'altra persona, lo vede solo il
 * direttivo negli elenchi delle uscite e si cancella quando non si è più soci.
 */
function ContattoEmergenza() {
  const q = useProfilo();
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const salva = async (nome: string, telefono: string) => {
    setMsg(null);
    try {
      await api('/api/profilo/emergenza', { method: 'POST', body: { nome, telefono } });
      await qc.invalidateQueries({ queryKey: ['profilo'] });
      setMsg({ testo: nome || telefono ? 'Contatto salvato.' : 'Contatto cancellato.', ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  const invia = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    void salva(String(f.get('nome') ?? ''), String(f.get('telefono') ?? ''));
  };
  const c = q.data;
  return (
    <div className="card">
      <h3>Contatto di emergenza</h3>
      <p className="meta">
        Facoltativo. Una persona da avvisare se ti succede qualcosa durante un&apos;uscita: la vede solo il direttivo
        negli elenchi delle uscite a cui sei iscritto. Avvisala che hai lasciato il suo numero. Si cancella da sola
        quando non sei più socio.
      </p>
      {!c ? (
        <Stato q={q} />
      ) : (
        <form onSubmit={invia} key={`${c.emergenza_nome ?? ''}|${c.emergenza_telefono ?? ''}`}>
          <label htmlFor="em-nome">Nome</label>
          <input id="em-nome" name="nome" maxLength={80} defaultValue={c.emergenza_nome ?? ''} />
          <label htmlFor="em-tel">Telefono</label>
          <input id="em-tel" name="telefono" type="tel" maxLength={30} defaultValue={c.emergenza_telefono ?? ''} />
          {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
          {!inLinea && <SenzaRete cosa="salvare" />}
          <div className="profilo-avatar-azioni" style={{ marginTop: '.7rem' }}>
            <button className="btn" disabled={!inLinea}>
              Salva
            </button>
            {c.emergenza_telefono && (
              <button type="button" className="btn sec" disabled={!inLinea} onClick={() => void salva('', '')}>
                Cancella contatto
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

/** Giorno di Roma di una data UTC di SQLite, scritto per esteso ("lun 14 dic 2026"). */
const giornoDi = (utc: string) => dataIt(giornoRoma(utc));

/**
 * I tuoi dati personali (change area-socio-arricchita, spec privacy): scarico dei propri dati in JSON, mai salvato
 * nella copia offline, e richieste al direttivo (cancellazione, correzione, copia completa, altro).
 */
function IMieiDati() {
  const q = useProfilo();
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [scarico, setScarico] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [inCorso, setInCorso] = useState(false);
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const scarica = async () => {
    setScarico(null);
    setInCorso(true);
    try {
      // con fetch e non con apiSocio: il file non deve finire nella copia offline
      const r = await fetch('/api/profilo/dati', { credentials: 'same-origin' });
      if (!r.ok) {
        const e = ((await r.json().catch(() => ({}))) ?? {}) as { errore?: string };
        throw new ErroreApi(e.errore || 'Download non riuscito.', r.status);
      }
      const nome = /filename="([^"]+)"/.exec(r.headers.get('content-disposition') ?? '')?.[1];
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = nome ?? `tre-quinti-miei-dati-${oggiRoma()}.json`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setScarico({ testo: 'File scaricato.', ok: true });
    } catch (e) {
      setScarico({ testo: e instanceof TypeError ? SERVE_RETE : messaggioDi(e) });
    }
    setInCorso(false);
  };
  const invia = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const modulo = ev.currentTarget;
    const f = new FormData(modulo);
    setMsg(null);
    try {
      await api('/api/profilo/richiesta-dati', {
        method: 'POST',
        body: { tipo: String(f.get('tipo') ?? ''), testo: String(f.get('testo') ?? '') },
      });
      modulo.reset();
      await qc.invalidateQueries({ queryKey: ['profilo'] });
      setMsg({ testo: 'Richiesta inviata: il direttivo ti risponderà.', ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
  };
  const aperte = q.data?.richieste ?? [];
  return (
    <div className="card">
      <h3>I tuoi dati personali</h3>
      <p className="meta">
        Scarica in un file quello che il sito conserva su di te: anagrafica, email e account collegati, preferenze,
        iscrizioni, proposte e richieste. Le note e le decisioni del direttivo non ci sono: puoi chiederle con una
        richiesta qui sotto.
      </p>
      {scarico && <Messaggio testo={scarico.testo} ok={!!scarico.ok} />}
      {!inLinea && <SenzaRete cosa="scaricare i dati" />}
      <button type="button" className="btn sec pic" disabled={!inLinea || inCorso} onClick={() => void scarica()}>
        {inCorso ? 'Preparo il file…' : 'Scarica i miei dati'}
      </button>
      <h4 className="sotto-titolo">Richieste al direttivo</h4>
      <p className="meta">
        Puoi chiedere di cancellare o correggere i tuoi dati, o una copia completa. Il direttivo ti risponde e conserva
        solo quello che la legge chiede, per esempio il libro soci.
      </p>
      {aperte.length > 0 && (
        <ul className="richieste-aperte" data-testid="richieste-aperte">
          {aperte.map((r) => (
            <li key={r.id}>
              <b>{NOME_TIPO[r.tipo]}</b>
              <span className="meta">Richiesta inviata il {giornoDi(r.creato)}, in attesa</span>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={(ev) => void invia(ev)}>
        <label htmlFor="rd-tipo">Cosa chiedi</label>
        <select id="rd-tipo" name="tipo" required defaultValue="">
          <option value="" disabled>
            Scegli…
          </option>
          {TIPI_RICHIESTA.map((t) => (
            <option key={t} value={t}>
              {NOME_TIPO[t]}
            </option>
          ))}
        </select>
        <label htmlFor="rd-testo">Dettagli (facoltativo)</label>
        <textarea
          id="rd-testo"
          name="testo"
          rows={3}
          maxLength={1000}
          placeholder="Per esempio quale dato correggere"
        />
        {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
        {!inLinea && <SenzaRete cosa="inviare la richiesta" />}
        <button className="btn" style={{ marginTop: '.7rem' }} disabled={!inLinea}>
          Invia richiesta
        </button>
      </form>
    </div>
  );
}

/** Metodi di accesso del socio: password e Google, con "Collega Google" e "Scollega" (change accesso-google). */
function MetodiAccesso() {
  const me = useMe();
  const qc = useQueryClient();
  const chiedi = useConferma();
  const [msg, setMsg] = useState<string>('');
  const accesso = me.data?.accesso;
  if (!accesso) return null;
  const scollega = async () => {
    const ok = await chiedi({
      titolo: 'Scollegare i tuoi account Google?',
      testo: 'Potrai ancora entrare con email e password, e ricollegare Google quando vuoi.',
      conferma: 'Scollega',
    });
    if (!ok) return;
    try {
      await api('/api/collegamenti/google', { method: 'DELETE' });
      setMsg('');
      await qc.invalidateQueries({ queryKey: ['me'] });
    } catch (e) {
      setMsg(messaggioDi(e));
    }
  };
  return (
    <div className="card">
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
