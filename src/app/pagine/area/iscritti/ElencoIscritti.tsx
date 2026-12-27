// Finestra degli iscritti di un'uscita: elenco, lista d'attesa, ricerca e azioni sugli iscritti.
// Diviso da IscrittiDirettivo.tsx senza cambiare nulla (change componenti-divisi).
import { plurale } from '../../../../shared/formatta';
import { ore as oreDa } from '../../../../shared/assistente';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { AvatarSocio } from '../../../componenti/AvatarSocio';
import { normalizzaTelefono } from '../../../../shared/telefono';
import { statoTessera } from '../../../../shared/tessera';
import { oggiRoma } from '../../../../shared/testo';
import { NOME_STATO_USCITA, type AvvisoUscita, type StatoUscita } from '../../../../shared/uscite';
import { api, messaggioDi } from '../../../api';
import { se, useConferma } from '../../../componenti/Conferma';
import { Icona } from '../../../componenti/Icona';
import { Messaggio, Modale } from '../../../componenti/Pagina';
import { dataIt, quandoRoma } from '../../../date';
import type { EventoPubblico, Iscritto } from '../../../tipi';
import type { RiepilogoAvvisi, StatoPresenze } from '../../../../shared/tipi';
import { BadgeTessera } from '../SociDirettivo';
import { csvIscritti } from '../iscritti-csv';
import { RegistroPresenze } from './Presenze';
import { mailtoDisdetta, Auto, PassaggioIscritto } from './Auto';
import { Comunicazioni, Coda, DaVerificare, RigaAvvisiEmail } from './Comunicazioni';
import { INTERRUTTORE } from '../../../componenti/interruttore';

export function ElencoIscritti({
  e,
  chiudi,
  cambiato,
}: {
  e: EventoPubblico;
  chiudi: () => void;
  cambiato: () => Promise<unknown>;
}) {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const q = useQuery({
    queryKey: ['admin', 'iscritti', e.id],
    queryFn: () => api<Iscritto[]>(`/api/admin/eventi/${e.id}/iscritti`),
  });
  const av = useQuery({
    queryKey: ['admin', 'avvisi', e.id],
    queryFn: () => api<AvvisoUscita[]>(`/api/admin/eventi/${e.id}/avvisi`),
  });
  // avvisi email agli iscritti di questa uscita (change avvisi-email-iscritti)
  const email = useQuery({
    queryKey: ['admin', 'avvisi-email', e.id],
    queryFn: () => api<RiepilogoAvvisi>(`/api/admin/eventi/${e.id}/avvisi-email`),
  });
  // registro presenze dal giorno dell'uscita (change registro-presenze)
  const pr = useQuery({
    queryKey: ['admin', 'presenze', e.id],
    queryFn: () => api<StatoPresenze>(`/api/admin/eventi/${e.id}/presenze`),
  });
  const [stato, setStato] = useState<StatoUscita>((e.stato ?? '') as StatoUscita);
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [auto, setAuto] = useState<Iscritto | null>(null);
  const [foglioId, setFoglioId] = useState(e.foglio_id ?? null);
  const [foglioErrore, setFoglioErrore] = useState(e.foglio_errore ?? null);
  const [riprovo, setRiprovo] = useState(false);
  // crea il foglio se manca, altrimenti lo riallinea (stessa rotta di "Riprova")
  const aggiornaFoglio = async () => {
    const creo = !foglioId;
    setRiprovo(true);
    try {
      const r = await api<{ foglio_id?: string | null }>(`/api/admin/eventi/${e.id}/foglio`, { method: 'POST' });
      setFoglioErrore(null);
      if (r.foglio_id) setFoglioId(r.foglio_id);
      setMsg(
        r.foglio_id || !creo
          ? { testo: creo ? 'Foglio iscritti creato.' : 'Foglio iscritti aggiornato.', ok: true }
          : { testo: 'Il foglio si sta già preparando: riprova tra qualche secondo.' },
      );
      await cambiato();
    } catch (err) {
      setFoglioErrore(messaggioDi(err).replace(/^Foglio non aggiornato: /, ''));
    }
    setRiprovo(false);
  };
  // una presenza non cambia posti né email: si rileggono solo elenco e registro presenze
  const ricaricaPresenze = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['admin', 'iscritti', e.id] }),
      qc.invalidateQueries({ queryKey: ['admin', 'presenze', e.id] }),
      qc.invalidateQueries({ queryKey: ['admin', 'presenze-da-segnare'] }),
    ]);
  const ricarica = () =>
    Promise.all([
      ricaricaPresenze(),
      qc.invalidateQueries({ queryKey: ['admin', 'avvisi', e.id] }),
      qc.invalidateQueries({ queryKey: ['admin', 'avvisi-email', e.id] }),
      cambiato(),
    ]);
  // restituisce l'esito, così la finestra del passaggio resta aperta se il salvataggio non è riuscito
  const salva = async (
    id: number,
    body: Record<string, unknown>,
    rileggi: () => Promise<unknown> = ricarica,
  ): Promise<boolean> => {
    let ok = true;
    try {
      await api(`/api/admin/iscrizioni/${id}/direttivo`, { method: 'POST', body });
      setMsg(null);
    } catch (err) {
      setMsg({ testo: messaggioDi(err) });
      ok = false;
    }
    await rileggi();
    return ok;
  };
  // l'interruttore cambia subito (stato locale), poi si salva e si ricarica l'elenco
  const [inCorso, setInCorso] = useState<Record<number, boolean>>({});
  const assente = (x: Iscritto) => (x.id in inCorso ? !inCorso[x.id] : !!x.assente);
  const segnaPresenza = async (x: Iscritto, presente: boolean) => {
    setInCorso((m) => ({ ...m, [x.id]: presente }));
    await salva(x.id, { presente }, ricaricaPresenze);
    setInCorso(({ [x.id]: _, ...resto }) => resto);
  };
  const presenze = async (body: { tutti_presenti?: boolean; a_posto?: boolean; ore?: number }) => {
    try {
      const r = await api<StatoPresenze>(`/api/admin/eventi/${e.id}/presenze`, { method: 'POST', body });
      // esito della scrittura nel foglio Wrapped (change wrapped-dal-sito)
      const f = r.foglio;
      setMsg(
        !f
          ? null
          : 'rimandato' in f
            ? { testo: 'Il foglio Wrapped non ha risposto: si aggiornerà da solo entro un’ora.' }
            : {
                testo: f.scritte
                  ? `${f.scritte} ${f.scritte === 1 ? 'riga scritta' : 'righe scritte'} nel foglio Wrapped.`
                  : 'Il foglio Wrapped aveva già tutti i presenti.',
                ok: true,
              },
      );
    } catch (err) {
      setMsg({ testo: messaggioDi(err) });
    }
    await ricarica();
  };
  const togli = async (x: Iscritto) => {
    const inCoda = !!x.in_attesa;
    if (
      !(await chiedi({
        titolo: inCoda ? "Togliere dalla lista d'attesa?" : 'Togliere questa iscrizione?',
        testo: inCoda
          ? `${x.nome} esce dalla lista d'attesa. Non si può annullare: per rimetterlo dovrà iscriversi di nuovo.`
          : `L'iscrizione di ${x.nome} viene cancellata${coda.length ? " e il posto passa al primo in lista d'attesa" : ''}. Non si può annullare.`,
        conferma: inCoda ? 'Togli dalla lista' : "Togli l'iscrizione",
        pericolo: true,
      }))
    )
      return;
    const id = x.id;
    await api(`/api/admin/iscrizioni/${id}`, { method: 'DELETE' }).catch((err: unknown) =>
      setMsg({ testo: messaggioDi(err) }),
    );
    await ricarica();
  };
  const confermaPosto = async (x: Iscritto) => {
    await api(`/api/admin/iscrizioni/${x.id}/conferma`, { method: 'POST', body: { ospite: !!x.da_verificare } }).catch(
      (err: unknown) => setMsg({ testo: messaggioDi(err) }),
    );
    await ricarica();
  };
  const cambiaStato = async (s: StatoUscita) => {
    const prima = stato;
    // annullare o rimandare manda un'email a iscritti e lista d'attesa: si chiede prima (change avvisi-email-iscritti)
    // chi non ha ancora confermato l'indirizzo non riceve avvisi (change ospite-conferma-posto)
    const persone = [...attivi, ...coda].filter((x) => !x.da_verificare).length;
    if (
      s &&
      e.data >= oggiRoma() &&
      !e.bozza &&
      !(await chiedi({
        titolo: `Segnare l'uscita come ${NOME_STATO_USCITA[s].toLowerCase()}?`,
        testo: persone
          ? `${persone === 1 ? 'La persona iscritta o in lista riceverà' : `Le ${persone} persone iscritte o in lista d'attesa riceveranno`} subito un'email. Una volta partita non si può ritirare.`
          : "Iscritti e lista d'attesa riceveranno un'email.",
        conferma: `Segna come ${NOME_STATO_USCITA[s].toLowerCase()}`,
        spunta: persone > 0,
      }))
    )
      return;
    setStato(s);
    try {
      // quante email partono lo dice la riga "Avvisi email agli iscritti", che si aggiorna qui sotto
      await api(`/api/admin/eventi/${e.id}/stato`, { method: 'POST', body: { stato: s } });
      await Promise.all([cambiato(), qc.invalidateQueries({ queryKey: ['admin', 'avvisi-email', e.id] })]);
    } catch (err) {
      setStato(prima);
      setMsg({ testo: messaggioDi(err) });
    }
  };
  const tutti = q.data ?? [];
  const attivi = tutti.filter((x) => !x.in_attesa && !x.disdetto);
  const disdetti = tutti.filter((x) => !x.in_attesa && x.disdetto);
  const coda = tutti.filter((x) => x.in_attesa);
  const oggi = oggiRoma();
  const registro = !!pr.data?.attivo && !stato;
  return (
    <Modale chiudi={chiudi} larga>
      <h2>{e.titolo}</h2>
      <p className="meta">
        {dataIt(e.data)} · {plurale(attivi.length, 'iscritto', 'iscritti')}
        {disdetti.length ? ` · ${plurale(disdetti.length, 'disdetto', 'disdetti')}` : ''}
      </p>
      {/* foglio Google degli iscritti nel Drive condiviso (change fogli-iscritti-uscite): apri se c'è, crea se manca */}
      {foglioId ? (
        <p style={{ margin: '0 0 .6rem' }}>
          <a
            className="btn sec pic"
            href={`https://docs.google.com/spreadsheets/d/${encodeURIComponent(foglioId)}/edit`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icona nome="documento" /> Apri foglio iscritti
            <span className="solo-lettori"> (si apre in una nuova scheda)</span>
          </a>
        </p>
      ) : (
        !e.bozza &&
        !foglioErrore && (
          <div style={{ margin: '0 0 .6rem' }}>
            <button className="btn sec pic" disabled={riprovo} onClick={() => void aggiornaFoglio()}>
              <Icona nome="documento" /> {riprovo ? 'Creo il foglio…' : 'Crea foglio iscritti'}
            </button>
            <p className="meta" style={{ margin: '.3rem 0 0' }}>
              Il foglio Google non c&apos;è ancora: si compila con gli iscritti in ordine di arrivo.
            </p>
          </div>
        )
      )}
      <div className="riga" style={{ alignItems: 'center', marginBottom: '.6rem' }}>
        <label htmlFor="stato-uscita" style={{ margin: 0 }}>
          Stato dell&apos;uscita
        </label>
        <select id="stato-uscita" value={stato} onChange={(x) => void cambiaStato(x.target.value as StatoUscita)}>
          <option value="">In programma</option>
          <option value="rimandata">Rimandata</option>
          <option value="annullata">Annullata</option>
        </select>
        {stato && <span className="tag errore">{NOME_STATO_USCITA[stato]}: iscrizioni chiuse</span>}
      </div>
      <RigaAvvisiEmail r={email.data} />
      {foglioErrore && (
        <p className="msg attenzione" data-testid="foglio-errore">
          Foglio iscritti non aggiornato: {foglioErrore}.{' '}
          <button className="btn sec pic" disabled={riprovo} onClick={() => void aggiornaFoglio()}>
            {riprovo ? 'Riprovo…' : 'Riprova'}
          </button>
        </p>
      )}
      {msg && <Messaggio testo={msg.testo} ok={msg.ok} />}
      {!!av.data?.length && (
        <div className="msg attenzione" data-testid="avvisi-uscita">
          <strong>Avvisi</strong>
          <ul style={{ margin: '.3rem 0 0', paddingLeft: '1.2rem' }}>
            {av.data.map((a, n) => (
              <li key={n}>
                {a.nome}: {a.testo}
              </li>
            ))}
          </ul>
        </div>
      )}
      {registro && pr.data && q.data && (
        <RegistroPresenze
          p={pr.data}
          tuttiPresenti={() =>
            void (async () => {
              const n = pr.data.validi - pr.data.presenti;
              const ok = await chiedi({
                titolo: n === 1 ? "Rimettere presente l'assente?" : `Rimettere presenti tutti i ${n} assenti?`,
                testo: 'Puoi sempre spegnere di nuovo chi non c’era.',
                conferma: 'Tutti presenti',
              });
              if (ok) await presenze({ tutti_presenti: true });
            })()
          }
          aPosto={(testo) => {
            // "4,30" sono 4 ore e mezza, come nella durata del modulo dell'uscita
            const ore = testo ? oreDa(testo) : null;
            void presenze({ a_posto: true, ...(ore ? { ore } : {}) });
          }}
        />
      )}
      {!q.data ? (
        q.isError ? (
          <Messaggio testo={q.error.message} />
        ) : (
          <p className="meta">Caricamento…</p>
        )
      ) : (
        <>
          <div className="scorri">
            <table className="tabella-schede">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Contatti</th>
                  <th>Auto</th>
                  {registro && <th>Presente</th>}
                  <th>Nota del direttivo</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {!attivi.length && !disdetti.length && (
                  <tr>
                    <td colSpan={registro ? 6 : 5} className="vuoto-msg">
                      Nessun iscritto.
                    </td>
                  </tr>
                )}
                {[...attivi, ...disdetti].map((x) => {
                  const t =
                    x.utente_id && x.socio !== 0
                      ? statoTessera({ scadenza: x.scadenza ?? null, quota_anno: x.quota_anno ?? null }, oggi)
                      : null;
                  const tel = normalizzaTelefono(x.telefono);
                  return (
                    <tr key={x.id} className={x.disdetto ? 'disdetto' : registro && assente(x) ? 'assente' : undefined}>
                      <td data-etichetta="Nome">
                        <span className="nome-iscritto">
                          {x.avatar && <AvatarSocio nome={x.nome} cognome="" avatar={x.avatar} dimensione={26} />}
                          {x.nome}
                        </span>
                        {!!x.ospite && (
                          <>
                            {' '}
                            <span className="tag">ospite</span>
                          </>
                        )}
                        {!!x.da_verificare && !x.disdetto && <DaVerificare x={x} />}
                        {x.disdetto && (
                          <>
                            {' '}
                            <span className="tag dato">disdetto</span>
                          </>
                        )}
                        {registro && !x.disdetto && assente(x) && (
                          <>
                            {' '}
                            <span className="tag dato">assente</span>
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
                        <br />
                        <small>
                          {x.uscite_fatte ?? 0} uscite fatte{x.ospite ? ' (per email, ultimi 12 mesi)' : ''}
                        </small>
                        {t && (
                          <>
                            {' '}
                            <BadgeTessera t={t} />
                          </>
                        )}
                        {x.zona_partenza && (
                          <>
                            <br />
                            <span className="meta">Parte da {x.zona_partenza}</span>
                          </>
                        )}
                        {x.note && (
                          <>
                            <br />
                            <span className="meta">{x.note}</span>
                          </>
                        )}
                      </td>
                      <td data-etichetta="Contatti">
                        {x.telefono && <a href={`tel:${x.telefono.replace(/[^\d+]/g, '')}`}>{x.telefono}</a>}
                        {tel && (
                          <>
                            {' · '}
                            <a href={`https://wa.me/${tel}`} target="_blank" rel="noopener">
                              WhatsApp
                            </a>
                          </>
                        )}
                        {x.email && (
                          <small style={{ display: 'block' }}>
                            <a href={`mailto:${encodeURIComponent(x.email)}`}>{x.email}</a>
                          </small>
                        )}
                        {x.emergenza_telefono && (
                          // contatto di emergenza indicato dal socio nel Profilo (change area-socio-arricchita)
                          <span className="contatto-emergenza" data-testid="emergenza">
                            Emergenza: {x.emergenza_nome ? `${x.emergenza_nome}, ` : ''}
                            <a href={`tel:${x.emergenza_telefono.replace(/[^\d+]/g, '')}`}>
                              Chiama {x.emergenza_telefono}
                            </a>
                          </span>
                        )}
                      </td>
                      <td data-etichetta="Auto">
                        {x.partenza ? (
                          <span className="tag">alla partenza</span>
                        ) : x.auto ? (
                          <>
                            <Icona nome="auto" /> +{x.posti_auto}
                          </>
                        ) : (
                          ''
                        )}
                      </td>
                      {registro && (
                        <td data-etichetta="Presente" className="cella-presente">
                          {!x.disdetto && (
                            <input
                              type="checkbox"
                              {...INTERRUTTORE}
                              aria-label={`Presente: ${x.nome}`}
                              checked={!assente(x)}
                              onChange={(ev) => void segnaPresenza(x, ev.target.checked)}
                            />
                          )}
                        </td>
                      )}
                      <td data-etichetta="Nota del direttivo">
                        <input
                          aria-label={`Nota del direttivo su ${x.nome}`}
                          defaultValue={x.nota_direttivo ?? ''}
                          maxLength={500}
                          onBlur={(ev) => {
                            if (ev.target.value.trim() !== (x.nota_direttivo ?? ''))
                              void salva(x.id, { nota_direttivo: ev.target.value });
                          }}
                        />
                      </td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {(x.conferma_entro || !!x.da_verificare) && !x.disdetto && (
                          <button className="btn pic" onClick={() => void confermaPosto(x)}>
                            Conferma posto
                          </button>
                        )}{' '}
                        {x.disdetto ? (
                          <>
                            {x.email && (
                              <a className="btn sec pic" href={mailtoDisdetta(x, e)}>
                                Prepara email di disdetta
                              </a>
                            )}{' '}
                            <button className="btn sec pic" onClick={() => void salva(x.id, { disdetto: false })}>
                              Annulla disdetta
                            </button>
                          </>
                        ) : (
                          <button
                            className="btn sec pic"
                            onClick={() =>
                              void chiedi({
                                titolo: `Segnare ${x.nome} come disdetto?`,
                                testo: "Il suo posto passa subito al primo in lista d'attesa, che riceve un'email.",
                                conferma: 'Segna disdetto',
                              }).then(se(() => salva(x.id, { disdetto: true })))
                            }
                          >
                            Disdetto
                          </button>
                        )}{' '}
                        <button className="btn sec pic" aria-label="Togli iscrizione" onClick={() => void togli(x)}>
                          ✕
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Auto e={e} attivi={attivi} apri={setAuto} />
          <Comunicazioni
            e={e}
            attivi={attivi}
            stato={stato}
            cambiaStato={(s) => void cambiaStato(s)}
            statoCambiato={(s) => {
              setStato(s);
              void Promise.all([cambiato(), qc.invalidateQueries({ queryKey: ['admin', 'avvisi-email', e.id] })]);
            }}
          />
          {coda.length > 0 && <Coda coda={coda} togli={(x) => void togli(x)} conferma={(x) => void confermaPosto(x)} />}
        </>
      )}
      <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
        <a
          className="btn sec"
          download={`iscritti-${e.data}.csv`}
          href={'data:text/csv;charset=utf-8,' + encodeURIComponent('﻿' + csvIscritti(tutti))}
        >
          Scarica CSV
        </a>
        <button className="btn" onClick={chiudi}>
          Chiudi
        </button>
      </div>
      {auto && (
        <PassaggioIscritto
          x={auto}
          autisti={attivi.filter((a) => a.auto && !a.partenza && a.id !== auto.id)}
          salva={salva}
          ricarica={ricarica}
          chiudi={() => setAuto(null)}
        />
      )}
    </Modale>
  );
}
