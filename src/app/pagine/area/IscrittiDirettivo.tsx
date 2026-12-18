// Elenco iscritti di un'uscita per il direttivo (change strumenti-direttivo, gruppo 3): stato dell'uscita, avvisi,
// conferma, nota e disdetta, uscite fatte, comunicazioni ai partecipanti e auto formate in automatico.
// Le regole sui permessi restano nel Worker: qui c'è solo l'interfaccia.

import { plurale } from '../../../shared/formatta';
import { ore as oreDa } from '../../../shared/assistente';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { formaEquipaggi, testoPerGruppo } from '../../../shared/auto';
import { AvatarSocio } from '../../componenti/AvatarSocio';
import { postaInCcn } from '../../../shared/solleciti';
import { normalizzaTelefono } from '../../../shared/telefono';
import { statoTessera } from '../../../shared/tessera';
import { oggiRoma } from '../../../shared/testo';
import {
  modelliComunicazione,
  parlaDiAnnullamento,
  NOME_STATO_USCITA,
  testoDisdetta,
  type AvvisoUscita,
  type StatoUscita,
} from '../../../shared/uscite';
import { api, ErroreApi } from '../../api';
import { se, useConferma } from '../../componenti/Conferma';
import { Icona } from '../../componenti/Icona';
import { Messaggio, Modale } from '../../componenti/Pagina';
import { dataIt, quandoRoma } from '../../date';
import type { EventoPubblico, Iscritto } from '../../tipi';
import { MAX_OGGETTO_COMUNICAZIONE, MAX_TESTO_COMUNICAZIONE } from '../../../shared/schemi';
import type { RiepilogoAvvisi, StatoComunicazioni, StatoPresenze } from '../../../shared/tipi';
import { useFunzione } from '../../query';
import { BadgeTessera, copia } from './SociDirettivo';
import { csvIscritti } from './iscritti-csv';

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');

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
  const ricarica = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['admin', 'iscritti', e.id] }),
      qc.invalidateQueries({ queryKey: ['admin', 'avvisi', e.id] }),
      qc.invalidateQueries({ queryKey: ['admin', 'avvisi-email', e.id] }),
      qc.invalidateQueries({ queryKey: ['admin', 'presenze', e.id] }),
      qc.invalidateQueries({ queryKey: ['admin', 'presenze-da-segnare'] }),
      cambiato(),
    ]);
  // restituisce l'esito, così la finestra del passaggio resta aperta se il salvataggio non è riuscito
  const salva = async (id: number, body: Record<string, unknown>): Promise<boolean> => {
    let ok = true;
    try {
      await api(`/api/admin/iscrizioni/${id}/direttivo`, { method: 'POST', body });
      setMsg(null);
    } catch (err) {
      setMsg({ testo: messaggioDi(err) });
      ok = false;
    }
    await ricarica();
    return ok;
  };
  // l'interruttore cambia subito (stato locale), poi si salva e si ricarica l'elenco
  const [inCorso, setInCorso] = useState<Record<number, boolean>>({});
  const assente = (x: Iscritto) => (x.id in inCorso ? !inCorso[x.id] : !!x.assente);
  const segnaPresenza = async (x: Iscritto, presente: boolean) => {
    setInCorso((m) => ({ ...m, [x.id]: presente }));
    await salva(x.id, { presente });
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
  const confermaPosto = async (id: number) => {
    await api(`/api/admin/iscrizioni/${id}/conferma`, { method: 'POST' }).catch((err: unknown) =>
      setMsg({ testo: messaggioDi(err) }),
    );
    await ricarica();
  };
  const cambiaStato = async (s: StatoUscita) => {
    const prima = stato;
    // annullare o rimandare manda un'email a iscritti e lista d'attesa: si chiede prima (change avvisi-email-iscritti)
    const persone = attivi.length + coda.length;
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
                              role="switch"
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
                        {x.conferma_entro && !x.disdetto && (
                          <button className="btn pic" onClick={() => void confermaPosto(x.id)}>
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
          {coda.length > 0 && <Coda coda={coda} togli={(x) => void togli(x)} />}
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

/** Barra sopra l'elenco: presenti, "Tutti presenti" e "Presenze a posto" (change registro-presenze). */
function RegistroPresenze({
  p,
  tuttiPresenti,
  aPosto,
}: {
  p: StatoPresenze;
  tuttiPresenti: () => void;
  aPosto: (ore?: string) => void;
}) {
  const assenti = p.validi - p.presenti;
  // il foglio Wrapped vuole le ore di cammino: se l'uscita non le ha, si chiedono qui (change wrapped-dal-sito)
  const [ore, setOre] = useState('');
  const chiediOre = !!p.wrapped && !p.ore && !p.controllate;
  return (
    <section className="registro-presenze" aria-labelledby="titolo-presenze" data-testid="registro-presenze">
      <div>
        <h3 id="titolo-presenze">Registro presenze</h3>
        <p className="conteggio" aria-live="polite">
          <strong>{p.presenti}</strong> {p.presenti === 1 ? 'presente' : 'presenti'} su {p.validi}
          {assenti > 0 && ` · ${assenti} ${assenti === 1 ? 'assente' : 'assenti'}`}
        </p>
        <p className="meta">
          {p.controllate
            ? `Presenze a posto${p.da ? `, segnate da ${p.da}` : ''} (${quandoRoma(p.controllate)}).`
            : 'Di base sono tutti presenti: spegni "Presente" per chi non c’era, poi premi "Presenze a posto".'}
        </p>
      </div>
      <div className="azioni">
        {chiediOre && (
          <div className="ore-cammino">
            <label htmlFor="presenze-ore">Ore di cammino</label>
            <input
              id="presenze-ore"
              inputMode="decimal"
              placeholder="es. 4,30"
              value={ore}
              onChange={(x) => setOre(x.target.value)}
              aria-describedby="presenze-ore-aiuto"
            />
            <span id="presenze-ore-aiuto" className="meta">
              Ore e minuti, per il foglio Wrapped
            </span>
          </div>
        )}
        {assenti > 0 && (
          <button className="btn sec pic" onClick={tuttiPresenti}>
            Tutti presenti
          </button>
        )}
        {!p.controllate && (
          <button className="btn pic" onClick={() => aPosto(ore)}>
            Presenze a posto
          </button>
        )}
        {p.controllate && p.wrapped && (
          <button className="btn sec pic" onClick={() => aPosto()}>
            Aggiorna il foglio Wrapped
          </button>
        )}
      </div>
    </section>
  );
}

function mailtoDisdetta(x: Iscritto, e: EventoPubblico): string {
  const d = testoDisdetta(x.nome, e);
  return `mailto:${encodeURIComponent(x.email ?? '')}?subject=${encodeURIComponent(d.oggetto)}&body=${encodeURIComponent(d.testo)}`;
}

/** Auto formate in automatico, chi va alla partenza e chi è senza passaggio. */
function Auto({ e, attivi, apri }: { e: EventoPubblico; attivi: Iscritto[]; apri: (x: Iscritto) => void }) {
  const [copiato, setCopiato] = useState('');
  const eq = formaEquipaggi(
    attivi.map((x) => ({
      ...x,
      utente_id: x.utente_id ?? null,
      partenza: x.partenza ?? 0,
      passaggio_id: x.passaggio_id ?? null,
      passaggio_abituale: x.passaggio_abituale ?? null,
    })),
  );
  const posti = eq.auto.reduce((s, a) => s + a.posti, 0);
  const passeggeri = attivi.length - eq.partenza.length - eq.auto.length;
  const Persona = ({ x }: { x: Iscritto }) => (
    <button type="button" className="link-socio" title="Cambia passaggio o ritrovo" onClick={() => apri(x)}>
      {x.nome}
      {x.ritrovo_abituale ? ` (${x.ritrovo_abituale})` : ''}
    </button>
  );
  return (
    <section className="card" style={{ marginTop: '1rem' }} data-testid="auto-uscita">
      <h3>
        <Icona nome="auto" /> Auto
      </h3>
      <div className={'msg ' + (eq.senza.length ? 'attenzione' : 'ok')}>
        {eq.auto.length} auto · {plurale(posti, 'posto', 'posti')} per{' '}
        {plurale(Math.max(0, passeggeri), 'passeggero', 'passeggeri')}
        {eq.senza.length ? ` · ${eq.senza.length === 1 ? 'manca 1 posto' : `mancano ${eq.senza.length} posti`}` : ''}
      </div>
      <ul className="equipaggi">
        {eq.auto.map((a) => (
          <li key={a.autista.id}>
            <strong>
              <Persona x={a.autista} />
            </strong>{' '}
            ({a.passeggeri.length}/{a.posti}):{' '}
            {a.passeggeri.map((p, n) => (
              <span key={p.id}>
                {n ? ', ' : ''}
                <Persona x={p} />
              </span>
            ))}
          </li>
        ))}
        {eq.partenza.length > 0 && (
          <li>
            <strong>Direttamente alla partenza</strong>:{' '}
            {eq.partenza.map((p, n) => (
              <span key={p.id}>
                {n ? ', ' : ''}
                <Persona x={p} />
              </span>
            ))}
          </li>
        )}
        {eq.senza.length > 0 && (
          <li>
            <strong>Senza passaggio</strong>:{' '}
            {eq.senza.map((p, n) => (
              <span key={p.id}>
                {n ? ', ' : ''}
                <Persona x={p} />
              </span>
            ))}
          </li>
        )}
      </ul>
      <button
        type="button"
        className="btn sec pic"
        onClick={() =>
          void copia(testoPerGruppo(e, eq)).then((ok) =>
            setCopiato(ok ? 'Copiato.' : 'Il browser non permette di copiare.'),
          )
        }
      >
        Copia per il gruppo
      </button>{' '}
      {copiato && <small>{copiato}</small>}
    </section>
  );
}

/** Passaggio di un iscritto: solo per questa uscita o abituale, partenza diretta, ritrovo abituale del socio. */
function PassaggioIscritto({
  x,
  autisti,
  salva,
  ricarica,
  chiudi,
}: {
  x: Iscritto;
  autisti: Iscritto[];
  salva: (id: number, body: Record<string, unknown>) => Promise<boolean>;
  ricarica: () => Promise<unknown>;
  chiudi: () => void;
}) {
  const [autista, setAutista] = useState<number | ''>(x.passaggio_id ?? '');
  const [sempre, setSempre] = useState(false);
  const [partenza, setPartenza] = useState(!!x.partenza);
  const [ritrovo, setRitrovo] = useState(x.ritrovo_abituale ?? '');
  const [msg, setMsg] = useState('');
  const conferma = async () => {
    try {
      const scelto = autisti.find((a) => a.id === autista);
      if (sempre && x.utente_id) {
        await api(`/api/admin/soci/${x.utente_id}/scheda`, {
          method: 'POST',
          body: { passaggio_abituale: scelto?.utente_id ?? null, ritrovo_abituale: ritrovo },
        });
        if (!(await salva(x.id, { partenza, passaggio_id: null }))) return setMsg('Salvataggio non riuscito: riprova.');
      } else {
        if (x.utente_id && ritrovo !== (x.ritrovo_abituale ?? ''))
          await api(`/api/admin/soci/${x.utente_id}/scheda`, { method: 'POST', body: { ritrovo_abituale: ritrovo } });
        if (!(await salva(x.id, { partenza, passaggio_id: autista || null })))
          return setMsg('Salvataggio non riuscito: riprova.');
      }
      await ricarica();
      chiudi();
    } catch (err) {
      setMsg(messaggioDi(err));
    }
  };
  return (
    <Modale chiudi={chiudi}>
      <h2>Passaggio di {x.nome}</h2>
      <label className="check">
        <input type="checkbox" checked={partenza} onChange={(ev) => setPartenza(ev.target.checked)} /> Va direttamente
        alla partenza
      </label>
      {!partenza && !x.auto && (
        <>
          <label htmlFor="p-autista">Viaggia con</label>
          <select
            id="p-autista"
            value={autista}
            onChange={(ev) => setAutista(ev.target.value ? Number(ev.target.value) : '')}
          >
            <option value="">Scelta automatica</option>
            {autisti.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
          {!!x.utente_id && (
            <fieldset className="scelta">
              <label className="check">
                <input type="radio" name="p-quando" checked={!sempre} onChange={() => setSempre(false)} /> Solo per
                questa uscita
              </label>
              <label className="check">
                <input type="radio" name="p-quando" checked={sempre} onChange={() => setSempre(true)} /> Sempre
                (passaggio abituale)
              </label>
            </fieldset>
          )}
        </>
      )}
      {!!x.utente_id && (
        <>
          <label htmlFor="p-ritrovo">Ritrovo abituale</label>
          <input
            id="p-ritrovo"
            value={ritrovo}
            maxLength={80}
            placeholder="Es. Lucca stadio"
            onChange={(ev) => setRitrovo(ev.target.value)}
          />
        </>
      )}
      {msg && <Messaggio testo={msg} />}
      <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
        <button className="btn" onClick={() => void conferma()}>
          Salva
        </button>
        <button className="btn sec" onClick={chiudi}>
          Annulla
        </button>
      </div>
    </Modale>
  );
}

/** CCN, posta, invio dal sito, Telegram e modelli di testo; esclusi coda e disdetti. */
function Comunicazioni({
  e,
  attivi,
  stato,
  cambiaStato,
  statoCambiato,
}: {
  e: EventoPubblico;
  attivi: Iscritto[];
  stato: StatoUscita;
  /** cambio dal menu "Stato dell'uscita", con la sua conferma e le email automatiche */
  cambiaStato: (s: StatoUscita) => void;
  /** lo stato è già cambiato insieme all'invio dal sito */
  statoCambiato: (s: StatoUscita) => void;
}) {
  const modelli = modelliComunicazione(e);
  const [scelto, setScelto] = useState(0);
  /** casella "Segna anche l'uscita come...": null finché il direttivo non la tocca */
  const [spunta, setSpunta] = useState<boolean | null>(null);
  const [oggetto, setOggetto] = useState(modelli[0]?.oggetto ?? e.titolo);
  const [testo, setTesto] = useState(modelli[0]?.testo ?? '');
  const [msg, setMsg] = useState<{ testo: string; ok: boolean } | null>(null);
  const dalSito = useFunzione('comunicazioni_sito');
  const email = attivi.map((x) => x.email);
  const posta = postaInCcn(email, oggetto, testo);
  const avvisa = (t: string, ok = true) => setMsg({ testo: t, ok });
  const apriPosta = async () => {
    if (posta.daCopiare) {
      const ok = await copia(posta.indirizzi.join(', '));
      avvisa(
        ok
          ? `${posta.indirizzi.length} indirizzi copiati: sono troppi per il link, incollali in CCN.`
          : 'Gli indirizzi sono troppi per il link: copiali con "Copia email in CCN".',
      );
    }
    window.location.href = posta.href;
  };
  const pagina = `${location.origin}/eventi${e.ha_pagina ? `/${e.id}` : ''}`;
  const annullamento = modelli[scelto]?.nome === 'Annullamento';
  // uscita ancora in programma e testo che parla di annullamento o rinvio (change annullamento-che-annulla): il sito
  // propone di cambiare anche lo stato, altrimenti la sera prima parte comunque il promemoria. La casella parte
  // spuntata solo col modello Annullamento ancora riconoscibile; col testo libero parte vuota, perché le parole
  // possono ingannare. Se il testo non parla più di annullamento la proposta sparisce, anche col modello scelto.
  const proposto = stato === '' ? parlaDiAnnullamento(`${oggetto}\n${testo}`) : null;
  const segna = proposto && (spunta ?? (annullamento && proposto === 'annullata')) ? proposto : undefined;
  const nomeProposto = proposto ? NOME_STATO_USCITA[proposto] : '';
  return (
    <section className="card" style={{ marginTop: '1rem' }} data-testid="comunicazioni">
      <h3>Comunicazioni ai partecipanti</h3>
      <div className="riga" style={{ gap: '.4rem' }}>
        <button
          type="button"
          className="btn sec pic"
          onClick={() =>
            void copia(posta.indirizzi.join(', ')).then((ok) =>
              avvisa(ok ? `${posta.indirizzi.length} indirizzi copiati.` : 'Il browser non permette di copiare.', ok),
            )
          }
        >
          Copia email in CCN ({posta.indirizzi.length})
        </button>
        <button type="button" className="btn sec pic" onClick={() => void apriPosta()}>
          Apri in posta
        </button>
        {dalSito && (
          <InviaDalSito
            e={e}
            oggetto={oggetto}
            testo={testo}
            avvisa={avvisa}
            segna={segna}
            sembra={proposto}
            statoCambiato={statoCambiato}
          />
        )}
        <a
          className="btn sec pic"
          target="_blank"
          rel="noopener"
          href={`https://t.me/share/url?url=${encodeURIComponent(pagina)}&text=${encodeURIComponent(testo)}`}
        >
          Condividi su Telegram
        </a>
      </div>
      {dalSito && (
        <div className="comunicazioni-differenza">
          <p>
            <b>Apri in posta</b>; si apre il tuo programma di posta con gli indirizzi in CCN. Parte dal tuo indirizzo,
            puoi aggiungere allegati e la invii tu.
          </p>
          <p>
            <b>Invia dal sito</b>; il sito manda un&apos;email a ciascuno da &quot;3/5 Trekking Team&quot;. Le risposte
            arrivano a {EMAIL_ASSOCIAZIONE} e qui sotto ne resta traccia.
          </p>
        </div>
      )}
      <label htmlFor="c-modello">Modello</label>
      <select
        id="c-modello"
        value={scelto}
        onChange={(ev) => {
          const n = Number(ev.target.value);
          setScelto(n);
          setSpunta(null);
          setOggetto(modelli[n]?.oggetto ?? e.titolo);
          setTesto(modelli[n]?.testo ?? '');
        }}
      >
        {modelli.map((m, n) => (
          <option key={m.nome} value={n}>
            {m.nome}
          </option>
        ))}
      </select>
      {annullamento && stato !== '' && (
        <p className="msg">
          L&apos;uscita è già <b>{NOME_STATO_USCITA[stato]}</b> e il sito ha già avvisato gli iscritti; usa questo testo
          solo se vuoi aggiungere qualcosa.
        </p>
      )}
      <label htmlFor="c-oggetto">Oggetto</label>
      <input
        id="c-oggetto"
        value={oggetto}
        maxLength={MAX_OGGETTO_COMUNICAZIONE}
        onChange={(ev) => setOggetto(ev.target.value)}
      />
      <label htmlFor="c-testo">Testo (modificabile)</label>
      <textarea
        id="c-testo"
        rows={7}
        value={testo}
        maxLength={MAX_TESTO_COMUNICAZIONE}
        onChange={(ev) => setTesto(ev.target.value)}
      />
      {proposto && (
        <div className="msg attenzione avviso-annullamento" data-testid="avviso-annullamento">
          <p>
            Il testo parla di un{proposto === 'annullata' ? ' annullamento' : ' rinvio'} ma l&apos;uscita risulta ancora{' '}
            <b>in programma</b>: se resta così, la sera prima il sito manda comunque il promemoria agli iscritti.
          </p>
          {dalSito && (
            <label className="spunta">
              <input type="checkbox" checked={!!segna} onChange={(ev) => setSpunta(ev.target.checked)} />
              <span>
                Con &quot;Invia dal sito&quot; segna anche l&apos;uscita come <b>{nomeProposto}</b>
              </span>
            </label>
          )}
          <p>
            {dalSito ? 'Se la mandi con posta, copia o Telegram, cambia lo stato da qui ' : 'Cambia anche lo stato '}
            <button type="button" className="btn sec pic" onClick={() => cambiaStato(proposto)}>
              Segna come {nomeProposto.toLowerCase()}
            </button>
          </p>
        </div>
      )}
      <button
        type="button"
        className="btn sec pic"
        onClick={() =>
          void copia(testo).then((ok) => avvisa(ok ? 'Testo copiato.' : 'Il browser non permette di copiare.', ok))
        }
      >
        Copia testo
      </button>
      {msg && <Messaggio testo={msg.testo} ok={msg.ok} />}
      {dalSito && <StoricoComunicazioni e={e} />}
    </section>
  );
}

/** Casella dell'associazione: le risposte alle email del sito arrivano qui (Reply-To). */
const EMAIL_ASSOCIAZIONE = 'trequintitrekking@gmail.com';

const chiaveComunicazioni = (id: number) => ['comunicazioni', id] as const;

function useStatoComunicazioni(id: number) {
  return useQuery({
    queryKey: chiaveComunicazioni(id),
    queryFn: () => api<StatoComunicazioni>(`/api/admin/eventi/${id}/comunicazioni`),
  });
}

/** Quando partono le email: tutte subito, oppure una parte adesso e il resto appena il limite delle 24 ore lo permette. */
export function tempiInvio(n: number, margine: number, perInvio: number): string {
  if (margine <= 0) return `Il limite di email di oggi è già raggiunto: le ${n} email partono appena si libera.`;
  if (n > margine)
    return `${margine} email partono adesso, le altre ${n - margine} appena il limite delle 24 ore lo permette.`;
  if (n > perInvio) return `Partono ${perInvio} alla volta, tutte entro pochi minuti se lasci aperta questa finestra.`;
  return n === 1 ? "L'email parte subito." : 'Partono tutte subito.';
}

/** "Invia dal sito" con la conferma forte: destinatari, oggetto, testo e tempi (change comunicazioni-dal-sito). */
function InviaDalSito({
  e,
  oggetto,
  testo,
  avvisa,
  segna,
  sembra,
  statoCambiato,
}: {
  e: EventoPubblico;
  oggetto: string;
  testo: string;
  avvisa: (t: string, ok?: boolean) => void;
  /** l'invio segna anche l'uscita in programma come Annullata o Rimandata (change annullamento-che-annulla) */
  segna?: 'annullata' | 'rimandata';
  /** il testo sembra un annullamento o un rinvio ma l'uscita resta in programma */
  sembra: 'annullata' | 'rimandata' | null;
  statoCambiato: (s: StatoUscita) => void;
}) {
  const chiedi = useConferma();
  const qc = useQueryClient();
  const stato = useStatoComunicazioni(e.id);
  const [occupato, setOccupato] = useState(false);
  const d = stato.data;
  const n = d?.destinatari.length ?? 0;
  const invia = async () => {
    if (!d) return;
    if (!n) return avvisa('Nessun iscritto con un indirizzo email a cui scrivere.', false);
    if (!oggetto.trim() || !testo.trim()) return avvisa("Scrivi l'oggetto e il testo prima di inviare.", false);
    const verbo = segna === 'rimandata' ? 'Rimandare' : 'Annullare';
    const aChi = n === 1 ? '1 partecipante' : `${n} partecipanti`;
    const ok = await chiedi({
      titolo: segna ? `${verbo} l'uscita e scrivere a ${aChi}?` : `Inviare l'email a ${aChi}?`,
      testo: segna
        ? `L'uscita passa a ${NOME_STATO_USCITA[segna]}: la pagina e il calendario lo mostrano, le iscrizioni si chiudono e il promemoria della sera prima non parte. Il sito manda adesso questo testo a ciascuno da "3/5 Trekking Team" e l'avviso automatico a chi è in lista d'attesa. Una volta partita non si può ritirare.`
        : sembra
          ? `Il testo parla di un${sembra === 'annullata' ? ' annullamento' : ' rinvio'}, ma l'uscita resta in programma e la sera prima il sito manda comunque il promemoria. Se va cambiata, torna indietro e spunta la casella. Il sito la manda adesso a ciascuno da "3/5 Trekking Team". Una volta partita non si può ritirare.`
          : 'Il sito la manda adesso a ciascuno da "3/5 Trekking Team". Una volta partita non si può ritirare.',
      conferma: segna
        ? `${segna === 'rimandata' ? 'Rimanda' : 'Annulla'} e invia`
        : n === 1
          ? 'Invia 1 email'
          : `Invia ${n} email`,
      spunta: 'Ho controllato destinatari e testo e so che non si può annullare',
      dettagli: (
        <div className="conferma-comunicazione">
          <p className="conferma-voce">A chi ({n})</p>
          <p className="meta">{d.destinatari.map((x) => (x.ospite ? `${x.nome} (ospite)` : x.nome)).join(', ')}</p>
          <p className="conferma-voce">Oggetto</p>
          <p>{oggetto.trim()}</p>
          <p className="conferma-voce">Testo</p>
          <div className="conferma-anteprima">{testo.trim()}</div>
          <p className="meta">
            {d.configurato
              ? tempiInvio(n, d.margine, d.per_invio)
              : "L'invio delle email dal sito non è ancora attivo: restano in coda e partono quando sarà configurato."}{' '}
            Chi risponde scrive a {EMAIL_ASSOCIAZIONE}.
          </p>
        </div>
      ),
    });
    if (!ok) return;
    setOccupato(true);
    try {
      const r = await api<{ destinatari: number; stato_uscita?: 'annullata' | 'rimandata' | null }>(
        `/api/admin/eventi/${e.id}/comunicazioni`,
        { method: 'POST', body: segna ? { oggetto, testo, segna } : { oggetto, testo } },
      );
      if (r.stato_uscita) statoCambiato(r.stato_uscita);
      avvisa(
        r.stato_uscita
          ? `Uscita ${r.stato_uscita} e comunicazione inviata: ${r.destinatari} email in partenza.`
          : `Comunicazione inviata: ${r.destinatari} email in partenza.`,
      );
    } catch (err) {
      avvisa(err instanceof ErroreApi ? err.message : 'Errore di rete', false);
    } finally {
      setOccupato(false);
      void qc.invalidateQueries({ queryKey: chiaveComunicazioni(e.id) });
    }
  };
  return (
    <button type="button" className="btn pic" disabled={!d || occupato} onClick={() => void invia()}>
      {segna ? `${segna === 'rimandata' ? 'Rimanda' : 'Annulla'} l'uscita e invia` : 'Invia dal sito'}
    </button>
  );
}

/** Comunicazioni già inviate dal sito; finché ce ne sono in coda la finestra aperta fa partire un altro giro. */
function StoricoComunicazioni({ e }: { e: EventoPubblico }) {
  const qc = useQueryClient();
  const stato = useStatoComunicazioni(e.id);
  const inviate = stato.data?.inviate ?? [];
  const inCoda = inviate.some((c) => c.in_coda > 0) && stato.data?.configurato;
  useEffect(() => {
    if (!inCoda) return;
    const t = setInterval(() => {
      void api<{ in_coda: number }>(`/api/admin/eventi/${e.id}/comunicazioni/continua`, { method: 'POST' })
        .catch(() => null)
        .then(() => qc.invalidateQueries({ queryKey: chiaveComunicazioni(e.id) }));
    }, 5000);
    return () => clearInterval(t);
  }, [inCoda, e.id, qc]);
  if (!inviate.length) return null;
  return (
    <div className="comunicazioni-inviate" data-testid="comunicazioni-inviate">
      <h4>Inviate dal sito</h4>
      <ul>
        {inviate.map((c) => (
          <li key={c.id}>
            {quandoRoma(c.creato)} · &quot;{c.oggetto}&quot;{c.autore ? ` · ${c.autore}` : ''} · {conteggi(c)}
          </li>
        ))}
      </ul>
    </div>
  );
}

function conteggi(c: StatoComunicazioni['inviate'][number]): string {
  return [
    c.inviate || !(c.in_coda || c.errori) ? `${c.inviate} ${c.inviate === 1 ? 'inviata' : 'inviate'}` : '',
    c.in_coda ? `${c.in_coda} in coda` : '',
    c.errori ? `${c.errori} non ${c.errori === 1 ? 'riuscita' : 'riuscite'}` : '',
  ]
    .filter(Boolean)
    .join(', ');
}

function Coda({ coda, togli }: { coda: Iscritto[]; togli: (x: Iscritto) => void }) {
  return (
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
                      <span className="tag">ospite</span>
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
                  <button className="btn sec pic" aria-label="Togli dalla lista d'attesa" onClick={() => togli(x)}>
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Avvisi email dell'uscita: inviati, in coda, con errore; niente se non ce ne sono (change avvisi-email-iscritti). */
function RigaAvvisiEmail({ r }: { r: RiepilogoAvvisi | undefined }) {
  if (!r || !(r.inviati || r.in_coda || r.errori)) return null;
  const parti = [
    r.inviati ? `${r.inviati} ${r.inviati === 1 ? 'inviato' : 'inviati'}` : '',
    r.in_coda ? `${r.in_coda} in coda` : '',
    r.errori ? `${r.errori} non ${r.errori === 1 ? 'riuscito' : 'riusciti'}` : '',
  ].filter(Boolean);
  return (
    <p className="meta" data-testid="avvisi-email" style={{ margin: '0 0 .6rem' }}>
      Avvisi email agli iscritti: {parti.join(', ')}.
      {!r.configurato && r.in_coda ? " L'invio delle email non è attivo: partiranno quando sarà configurato." : ''}
    </p>
  );
}
