import { plurale } from '../../../shared/formatta';
import { avvisa } from '../../componenti/Avvisi';
import './area-soci-nuove.css';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { se, useConferma, type RichiestaConferma } from '../../componenti/Conferma';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useSearchParams } from 'react-router';
import {
  dataAccesso,
  etichettaInvito,
  METODI_ACCESSO,
  metodoAccesso,
  puoRicevereInvito,
} from '../../../shared/accesso';
import type { EsitoEmailProva, EsitoInvito, RiepilogoInviti } from '../../../shared/tipi';
import { chiaveCoppia, possibiliDoppioni } from '../../../shared/persone';
import { dataIt as dataItIso, NOME_CANALE, type CanaleSollecito } from '../../../shared/solleciti';
import { oggiRoma } from '../../../shared/testo';
import { inRegola } from '../../../shared/tessera';
import { api, ErroreApi } from '../../api';
import { useMe } from '../../componenti/Google';
import { Icona } from '../../componenti/Icona';
import { Messaggio, Modale } from '../../componenti/Pagina';
import { CardEvento } from '../../componenti/Uscite';
import { CopertineSocial } from '../../componenti/CopertineSocial';
import { CalendarioSocial } from '../../componenti/CalendarioSocial';
import { usePrimeRighe } from '../../componenti/MostraTutto';
import { ElencoIscritti } from './IscrittiDirettivo';
import { CellaAics, SegnalibroAics } from '../../aics/Aics';
import { NomePaypal, RinnoviDaControllare } from './RinnoviDirettivo';
import {
  AvvisoSenzaQuota,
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
import { dataIt, giornoRoma, quandoRoma } from '../../date';
import { NOME_TIPO } from '../../../shared/richieste-dati';
import type {
  Avviso,
  Credenziali,
  Documento,
  EventoPubblico,
  Proposta,
  Richiesta,
  RichiestaDati,
  Socio,
  StatoProposta,
} from '../../tipi';
import { useFunzione } from '../../query';

// Pannello del direttivo (change migrazione-stack, fase 2, task 3.5), come sRichieste, sSoci, sGestUscite e
// sGestContenuti del sito storico. Le regole sui permessi restano nel Worker: qui c'è solo l'interfaccia.

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');
const avvisaErrore = (e: unknown) => avvisa(messaggioDi(e));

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
  const chiedi = useConferma();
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
          <button
            className="btn"
            onClick={() =>
              void chiedi({
                titolo: `Inviare l'email di primo accesso a ${d.nome}?`,
                testo: "Parte subito un'email con il link per entrare; una volta partita non si può ritirare.",
                conferma: "Invia l'email",
              }).then(async (ok) => ok && setInvito(await inviaInvito(d.id ?? 0)))
            }
          >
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
  const chiedi = useConferma();
  const r = useQuery({ queryKey: ['admin', 'richieste'], queryFn: () => api<Richiesta[]>('/api/admin/richieste') });
  const [cred, setCred] = useState<Credenziali | null>(null);
  const [copia, setCopia] = useState<number | null>(null);
  const aggiorna = () => qc.invalidateQueries({ queryKey: ['admin', 'richieste'] });
  const approva = async (id: number) => {
    // approvazione = quota incassata: il sito scrive il socio nel Libro Soci con la data di oggi (change libro-soci-dal-sito)
    if (
      !(await chiedi({
        titolo: 'Hai già ricevuto il pagamento della quota?',
        testo:
          'Approvando crei le credenziali e il sito scrive il socio nel Libro Soci con il numero di tessera successivo e la data di oggi.',
        conferma: 'Sì, approva',
      }))
    )
      return;
    try {
      setCred(await api<Credenziali>(`/api/admin/richieste/${id}/approva`, { method: 'POST' }));
      // il nuovo socio compare subito anche nell'elenco Soci
      await Promise.all([aggiorna(), qc.invalidateQueries({ queryKey: ['admin', 'soci'] })]);
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const rifiuta = async (id: number) => {
    const ok = await chiedi({
      titolo: 'Rifiutare la richiesta di adesione?',
      testo: 'La richiesta esce da quelle da gestire.',
      conferma: 'Rifiuta',
      pericolo: true,
    });
    if (!ok) return;
    await api(`/api/admin/richieste/${id}/rifiuta`, { method: 'POST' }).catch(avvisaErrore);
    await aggiorna();
  };
  const nelFoglio = async (id: number) => {
    setCopia(id);
    try {
      const d = await api<{ ok: boolean; errore?: string }>(`/api/admin/richieste/${id}/foglio`, { method: 'POST' });
      if (!d.ok) avvisa('Non riuscito: ' + d.errore);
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
          <table className="tabella-schede">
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
                    <td data-etichetta="Data">{dataIt(giornoRoma(x.creato))}</td>
                    <td data-etichetta="Nome">
                      {x.nome} {x.cognome}
                      {doppie.has(x.email) && (
                        <>
                          <br />
                          <span className="tag terra">email ripetuta</span>
                        </>
                      )}
                    </td>
                    <td data-etichetta="Contatti">
                      {x.email}
                      <br />
                      {x.telefono ?? ''}
                      {x.google_sub && (
                        <>
                          <br />
                          <span className="tag">con Google</span>
                        </>
                      )}
                      {x.pagamento === 'paypal' && (
                        <>
                          <br />
                          <span className="tag">paga con PayPal</span>
                        </>
                      )}
                    </td>
                    <td data-etichetta="Dettagli">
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
                          {/* nell'anteprima con dati finti la ricevuta resta nel browser (indirizzo blob:) */}
                          <a
                            href={x.ricevuta.startsWith('blob:') ? x.ricevuta : `/api/admin/richieste/${x.id}/ricevuta`}
                            target="_blank"
                            rel="noopener"
                          >
                            Ricevuta
                          </a>
                        </>
                      )}
                    </td>
                    <td data-etichetta="Foglio">
                      {x.foglio_stato === 'ok' ? (
                        <span className="tag ok">nel foglio ✓</span>
                      ) : x.codice_fiscale !== undefined && x.foglio_stato ? (
                        <>
                          <span className="tag errore" title={x.foglio_errore ?? ''}>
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
                    <td data-etichetta="Stato">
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
                        <span className={'tag' + (x.stato === 'rifiutata' ? ' errore' : '')}>{x.stato}</span>
                      )}
                      <CellaAics x={x} aggiorna={aggiorna} />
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
            iscrizioni. Approva dopo aver ricevuto la quota: crei l&apos;account del socio, ottieni la password
            temporanea da mandare nell&apos;email di benvenuto e il sito scrive il socio nel Libro Soci con il numero di
            tessera successivo (esito nella scheda Foglio soci). I dati anagrafici restano sul sito 12 mesi dopo la
            decisione. Per i soci partecipanti approvati, &quot;Compila AICS&quot; prepara l&apos;inserimento sul
            portale AICS (vedi il segnalibro qui sotto).
          </p>
        </div>
      )}
      <h3 style={{ margin: '2rem 0 .8rem' }}>Rinnovi da controllare</h3>
      <RinnoviDaControllare />
      <NomePaypal />
      <SegnalibroAics />
      <h3 style={{ margin: '2rem 0 .8rem' }}>Richieste sui dati personali</h3>
      <RichiesteDati />
      <h3 style={{ margin: '2rem 0 .8rem' }}>Proposte di uscita dei soci</h3>
      <Proposte />
      {cred && <CredenzialiCreate d={cred} chiudi={() => setCred(null)} />}
    </>
  );
}

/**
 * Richieste dei soci sui propri dati personali (change area-socio-arricchita, spec gestione-direttivo): il direttivo
 * le gestisce a mano (cancellazione, correzione, copia) e poi le segna come gestite; il registro dice chi.
 */
function RichiesteDati() {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const q = useQuery({
    queryKey: ['admin', 'richieste-dati'],
    queryFn: () => api<RichiestaDati[]>('/api/admin/richieste-dati'),
  });
  const gestita = async (x: RichiestaDati) => {
    const ok = await chiedi({
      titolo: `Segnare come gestita la richiesta di ${x.socio}?`,
      testo: 'Fallo dopo aver fatto quello che chiede: la richiesta esce dall’elenco.',
      conferma: 'Segna come gestita',
    });
    if (!ok) return;
    await api(`/api/admin/richieste-dati/${x.id}/gestita`, { method: 'POST' }).catch(avvisaErrore);
    await qc.invalidateQueries({ queryKey: ['admin', 'richieste-dati'] });
  };
  if (!q.data) return <Stato q={q} />;
  const aperte = q.data.filter((x) => x.stato === 'aperta');
  const chiuse = q.data.filter((x) => x.stato === 'gestita');
  return (
    <>
      {aperte.length ? (
        aperte.map((x) => (
          <div key={x.id} className="card" data-testid="richiesta-dati">
            <h3>
              {NOME_TIPO[x.tipo]}: {x.socio}
            </h3>
            <div className="meta">Inviata {quandoRoma(x.creato)}</div>
            {x.testo && <p style={{ whiteSpace: 'pre-line' }}>{x.testo}</p>}
            <button className="btn pic" style={{ marginTop: '.7rem' }} onClick={() => void gestita(x)}>
              Segna come gestita
            </button>
          </div>
        ))
      ) : (
        <div className="card vuoto-msg">Nessuna richiesta da gestire.</div>
      )}
      {chiuse.length > 0 && (
        <p className="meta">
          Gestite negli ultimi 30 giorni:{' '}
          {chiuse
            .map(
              (x) =>
                `${NOME_TIPO[x.tipo]} di ${x.socio}` +
                (x.gestita ? `, ${quandoRoma(x.gestita)}` : '') +
                (x.gestita_da ? ` da ${x.gestita_da}` : ''),
            )
            .join('; ')}
          .
        </p>
      )}
      <p className="meta">
        Le richieste arrivano dal Profilo dei soci. Cancellare o correggere i dati resta un vostro compito: decidete voi
        cosa va conservato per legge (per esempio il libro soci) e rispondete al socio.
      </p>
    </>
  );
}

/** Comandi per lo stato di una proposta (change area-soci-nuove-funzioni): cosa si può fare da ogni stato. */
const COMANDI_PROPOSTA: Record<StatoProposta, { stato: StatoProposta; testo: string }[]> = {
  nuova: [
    { stato: 'pubblicata', testo: 'Mostra ai soci' },
    { stato: 'chiusa', testo: 'Metti da parte' },
  ],
  pubblicata: [
    { stato: 'realizzata', testo: 'Segna come realizzata' },
    { stato: 'nuova', testo: 'Togli dai soci' },
    { stato: 'chiusa', testo: 'Metti da parte' },
  ],
  chiusa: [{ stato: 'nuova', testo: 'Riapri' }],
  realizzata: [{ stato: 'pubblicata', testo: 'Rimetti ai voti' }],
};
const ETICHETTA_PROPOSTA: Record<StatoProposta, string> = {
  nuova: 'da leggere',
  pubblicata: 'visibile ai soci',
  chiusa: 'chiusa',
  realizzata: 'diventata un evento',
};

function Proposte() {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const idee = useFunzione('idee_soci');
  const p = useQuery({ queryKey: ['admin', 'proposte'], queryFn: () => api<Proposta[]>('/api/admin/proposte') });
  const cambia = async (id: number, stato: StatoProposta) => {
    await api(`/api/admin/proposte/${id}/stato`, { method: 'POST', body: { stato } }).catch(avvisaErrore);
    await qc.invalidateQueries({ queryKey: ['admin', 'proposte'] });
  };
  const archivia = async (id: number) => {
    const ok = await chiedi({
      titolo: 'Archiviare la proposta?',
      testo: 'La proposta viene tolta dall’elenco, con i suoi voti, e non si può recuperare.',
      conferma: 'Archivia',
      pericolo: true,
    });
    if (!ok) return;
    await api(`/api/admin/proposte/${id}`, { method: 'DELETE' }).catch(avvisaErrore);
    await qc.invalidateQueries({ queryKey: ['admin', 'proposte'] });
  };
  if (!p.data) return <Stato q={p} />;
  if (!p.data.length) return <div className="card vuoto-msg">Nessuna proposta.</div>;
  return (
    <>
      {idee && (
        <p className="meta">
          &quot;Mostra ai soci&quot; mette la proposta tra le idee da votare nell&apos;area soci, senza il nome di chi
          l&apos;ha scritta. I soci vedono solo il totale dei voti, e nemmeno voi vedete chi ha votato.
        </p>
      )}
      {p.data.map((x) => {
        const stato = x.stato ?? 'nuova';
        return (
          <div key={x.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem' }}>
              <h3>{x.titolo}</h3>
              <button className="btn sec pic" onClick={() => void archivia(x.id)}>
                Archivia
              </button>
            </div>
            <div className="meta">
              {x.autore} · {x.email}
              {x.telefono ? ' · ' + x.telefono : ''} · {dataIt(giornoRoma(x.creato))}
              {x.periodo ? ' · periodo: ' + x.periodo : ''}
            </div>
            <p style={{ whiteSpace: 'pre-line' }}>{x.descrizione}</p>
            {idee && (
              <div className="azioni-proposta">
                <span className={'tag' + (stato === 'realizzata' ? ' stato-attiva' : '')}>
                  {ETICHETTA_PROPOSTA[stato]}
                  {stato === 'pubblicata' || (x.voti ?? 0) > 0
                    ? ` · ${x.voti ?? 0} ${(x.voti ?? 0) === 1 ? 'voto' : 'voti'}`
                    : ''}
                </span>
                {COMANDI_PROPOSTA[stato].map((c) => (
                  <button
                    key={c.stato}
                    type="button"
                    className={'btn pic' + (c.stato === 'pubblicata' && stato === 'nuova' ? '' : ' sec')}
                    onClick={() => void cambia(x.id, c.stato)}
                  >
                    {c.testo}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

// ---------- Soci ----------

const PASSO_EMAIL = {
  chiave: "Il sito non riesce a leggere la chiave dell'account di servizio.",
  token: 'Google non ha concesso il permesso di inviare (token).',
  gmail: "Il permesso c'è, ma Gmail ha rifiutato l'invio.",
  rete: 'Google non ha risposto.',
} as const;

/** Invio di una email di prova a un indirizzo scelto, con l'errore preciso di Google (change email-di-prova). */
function EmailDiProva({ configurato }: { configurato: boolean }) {
  const io = useMe().data?.utente?.email ?? '';
  const [a, setA] = useState<string | null>(null);
  const [invio, setInvio] = useState(false);
  const [esito, setEsito] = useState<
    { ok: true; a: string } | { ok: false; testo: string; dettagli?: string[] } | null
  >(null);
  const indirizzo = a ?? io;
  const manda = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setInvio(true);
    setEsito(null);
    try {
      const r = await api<EsitoEmailProva>('/api/admin/email-prova', { method: 'POST', body: { a: indirizzo } });
      if (r.ok) setEsito({ ok: true, a: indirizzo });
      else
        setEsito({
          ok: false,
          testo: `Email non partita. ${PASSO_EMAIL[r.passo]}`,
          dettagli: [
            `Codice: ${r.codice}`,
            ...(r.dettaglio ? [`${r.passo === 'chiave' ? 'Motivo' : 'Messaggio di Google'}: ${r.dettaglio}`] : []),
            r.suggerimento,
          ],
        });
    } catch (e) {
      setEsito({ ok: false, testo: messaggioDi(e) });
    } finally {
      setInvio(false);
    }
  };
  return (
    <div className="email-prova" data-testid="email-prova">
      <form className="riga" onSubmit={(e) => void manda(e)}>
        <div>
          <label htmlFor="email-prova-a">Email di prova a</label>
          <input
            id="email-prova-a"
            type="email"
            required
            autoComplete="email"
            value={indirizzo}
            onChange={(e) => setA(e.target.value)}
          />
        </div>
        <div style={{ alignSelf: 'end' }}>
          <button className="btn sec" disabled={!configurato || invio}>
            <Icona nome="posta" /> {invio ? 'Invio in corso…' : 'Invia email di prova'}
          </button>
        </div>
      </form>
      <div role="status">
        {esito?.ok && (
          <Messaggio testo={`Email di prova inviata a ${esito.a}. Controlla la posta, anche lo spam.`} ok />
        )}
        {esito && !esito.ok && (
          <div className="msg err">
            <p>{esito.testo}</p>
            {esito.dettagli && (
              <ul>
                {esito.dettagli.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Riepilogo delle email di primo accesso e invio a tutti i soci in regola mai entrati (change email-primo-accesso). */
function InvitiPrimoAccesso({ aggiorna }: { aggiorna: () => Promise<void> }) {
  const qc = useQueryClient();
  const chiedi = useConferma();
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
      const ok = await chiedi({
        titolo: `Inviare ${c.quanti} email di primo accesso?`,
        testo: `Ogni socio in regola senza accesso riceve il link per entrare.${quando} Una volta partite non si possono ritirare.`,
        conferma: `Invia ${c.quanti} email`,
        spunta: true,
      });
      if (!ok) return;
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
        <p className="meta">Invio email non ancora configurato: manca l'account Gmail del sito (vedi docs/email.md).</p>
      )}
      <button className="btn" disabled={!r.configurato || !r.da_invitare} onClick={() => void tutti()}>
        <Icona nome="posta" /> Invia a tutti i soci in regola mai entrati ({r.da_invitare})
      </button>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
      <EmailDiProva configurato={r.configurato} />
    </div>
  );
}

/**
 * Avviso "Possibili doppioni" sopra l'elenco soci (change persone-email-ruoli): per ogni gruppo il motivo e i
 * pulsanti Unisci e "Non è un doppione", che il database ricorda (change doppioni-scartati).
 */
function PossibiliDoppioni({ lista, unisci }: { lista: Socio[]; unisci: (a: number, b: number) => void }) {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const q = useQuery({
    queryKey: ['admin', 'doppioni-scartati'],
    queryFn: () => api<{ a: number; b: number }[]>('/api/admin/doppioni-scartati'),
  });
  const scartati = new Set((q.data ?? []).map((x) => chiaveCoppia(x.a, x.b)));
  // finché le coppie scartate non sono arrivate l'avviso aspetta, così i gruppi già scartati non lampeggiano
  const doppioni = q.isPending ? [] : possibiliDoppioni(lista, scartati);
  const aggiorna = () => qc.invalidateQueries({ queryKey: ['admin', 'doppioni-scartati'] });
  const scarta = async (ids: number[]) => {
    try {
      await api('/api/admin/doppioni-scartati', { method: 'POST', body: { ids } });
      await aggiorna();
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const rimetti = async () => {
    const ok = await chiedi({
      titolo: 'Mostrare di nuovo tutte le coppie scartate?',
      testo:
        'Tutte le scelte "Non è un doppione" si perdono e le coppie tornano tra i possibili doppioni da controllare.',
      conferma: 'Mostrale di nuovo',
    });
    if (!ok) return;
    try {
      await api('/api/admin/doppioni-scartati', { method: 'DELETE' });
      await aggiorna();
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const nScartati = q.data?.length ?? 0;
  const rimettiRiga =
    nScartati > 0 ? (
      <p data-testid="doppioni-scartati">
        <small>
          {nScartati === 1 ? '1 coppia segnata' : `${nScartati} coppie segnate`} come non doppioni.{' '}
          <button className="btn sec pic" onClick={() => void rimetti()}>
            Mostrale di nuovo
          </button>
        </small>
      </p>
    ) : null;
  if (doppioni.length === 0) return rimettiRiga;
  return (
    // chiuso di default, con il numero dei gruppi: la pagina Soci parte dall'elenco (change direttivo-liste-corte)
    <details className="riquadro-doppioni" data-testid="doppioni">
      <summary>
        <strong>Possibili doppioni ({doppioni.length})</strong>
      </summary>
      <p>
        <small>
          Righe con lo stesso nome o lo stesso telefono. Se sono la stessa persona, uniscile: resterà una riga sola con
          tutte le email. Se non lo sono, premi &quot;Non è un doppione&quot; e il gruppo non comparirà più.
        </small>
      </p>
      {doppioni.map((g) => (
        <p key={g.righe.map((x) => x.id).join('-')} data-testid="gruppo-doppioni">
          <strong>{g.motivo === 'nome' ? 'Stesso nome e cognome' : `Stesso telefono (${g.telefono ?? ''})`}:</strong>{' '}
          {g.righe.map((x) => `${x.cognome} ${x.nome} (${x.email})`).join(' e ')}{' '}
          {g.righe.length === 2 && (
            <button className="btn sec pic" onClick={() => unisci(g.righe[0]?.id ?? 0, g.righe[1]?.id ?? 0)}>
              Unisci
            </button>
          )}{' '}
          <button className="btn sec pic" onClick={() => void scarta(g.righe.map((x) => x.id))}>
            {g.righe.length === 2 ? 'Non è un doppione' : 'Non sono doppioni'}
          </button>
        </p>
      ))}
      {rimettiRiga}
    </details>
  );
}

export function Soci() {
  const qc = useQueryClient();
  const chiedi = useConferma();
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
  const oggi = oggiRoma();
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
  // L'anno della quota si salva quando si esce dal campo (o con Invio), non a ogni cifra: quattro invii con 2, 20,
  // 202 e 2026 potevano arrivare in disordine e lasciare salvato un anno sbagliato.
  const salvaAnno = (id: number, prima: number | null, valore: string) => {
    const v = valore.trim();
    if (v !== '' && !/^\d{4}$/.test(v)) {
      avvisaErrore(new Error('Scrivi l’anno della quota con quattro cifre, per esempio 2026.'));
      return;
    }
    if (v === String(prima ?? '')) return;
    void cambia(id, { quota_anno: v }, true);
  };
  const reset = async (id: number) => {
    const ok = await chiedi({
      titolo: 'Generare una nuova password temporanea?',
      testo: 'Quella attuale smette subito di funzionare.',
      conferma: 'Genera password',
    });
    if (!ok) return;
    try {
      setCred(await api<Credenziali>(`/api/admin/soci/${id}/reset`, { method: 'POST' }));
    } catch (e) {
      avvisaErrore(e);
    }
  };
  const rimuoviGoogle = async (id: number) => {
    const ok = await chiedi({
      titolo: 'Rimuovere il collegamento Google?',
      testo: 'Le sessioni aperte del socio vengono chiuse; potrà ricollegare Google dal suo Profilo.',
      conferma: 'Rimuovi',
      pericolo: true,
    });
    if (!ok) return;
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
    const ok = await chiedi(
      x.invito_stato
        ? {
            titolo: `Reinviare l'email di primo accesso a ${x.nome}?`,
            testo: "Il link precedente smette di valere. Una volta partita l'email non si può ritirare.",
            conferma: "Reinvia l'email",
          }
        : {
            titolo: `Inviare l'email di primo accesso a ${x.nome}?`,
            testo: "Parte subito un'email con il link per entrare; una volta partita non si può ritirare.",
            conferma: "Invia l'email",
          },
    );
    if (!ok) return;
    avvisa(await inviaInvito(x.id));
    await qc.invalidateQueries({ queryKey: ['admin', 'inviti'] });
    await aggiorna();
  };
  const lista = s.data ?? [];
  const persona = (id: number | null | undefined) => lista.find((x) => x.id === id);
  const mostrati = ordinaSoci(
    filtraSoci(lista, filtri).filter((x) => !metodo || metodoAccesso(x) === metodo),
    ordine.o,
    ordine.verso,
  );
  // prime 10 righe e "Mostra tutto" (change direttivo-liste-corte)
  const { visibili: sociVisibili, pulsante: mostraTuttiSoci } = usePrimeRighe(mostrati, 10, 'soci');
  // da telefono ogni socio è una riga compatta: i dettagli si aprono al tocco
  const [espansi, setEspansi] = useState<Set<number>>(new Set());
  const espandi = (id: number) =>
    setEspansi((v) => {
      const n = new Set(v);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const tipi = [...new Set(lista.map((x) => x.tessera))].sort();
  const daSollecitareGruppo = ['in_scadenza', 'scaduta', 'da_sollecitare'].includes(filtri.stato);
  const scheda = lista.find((x) => x.id === aperto);
  /** Pulsante che ordina l'elenco: un secondo clic inverte. Funzione e non componente definito qui dentro, che a ogni
   * render sarebbe un tipo nuovo: il pulsante verrebbe ricreato e perderebbe il focus. */
  const ordina = (o: Ordine, children: string) => (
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
      {!s.data ? (
        <Stato q={s} />
      ) : (
        <div className="card scorri">
          <h3>
            Soci ({lista.filter((x) => x.attivo && x.socio !== 0).length} attivi ·{' '}
            {
              lista.filter(
                (x) =>
                  x.attivo &&
                  x.socio !== 0 &&
                  inRegola({ scadenza: x.scadenza ?? null, quota_anno: x.quota_anno }, oggi),
              ).length
            }{' '}
            in regola)
          </h3>
          <PossibiliDoppioni lista={lista} unisci={(a, b) => setUnione({ a, b })} />
          <p data-testid="conteggi-accesso">
            <small>Accesso dei soci attivi: {conteggi.map((c) => `${c.m} ${c.n}`).join(' · ') || 'nessuno'}</small>
          </p>
          <AvvisoSenzaScadenza lista={lista} />
          <AvvisoSenzaQuota lista={lista} />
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
          <p className="meta">{plurale(mostrati.length, 'socio mostrato', 'soci mostrati')}</p>
          <table className="tabella-schede tabella-soci">
            <thead>
              <tr>
                <th>{ordina('nome', 'Socio')}</th>
                <th>
                  Tessera: {ordina('numero', 'N°')} · {ordina('scadenza', 'Scadenza')} · {ordina('stato', 'Stato')}
                </th>
                <th>Tipo e quota</th>
                <th>{ordina('sollecito', 'Sollecito')}</th>
                <th>Accesso</th>
                <th>Ruoli</th>
                <th>
                  <span className="solo-lettori">Azioni</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sociVisibili.map((x) => {
                const t = tesseraDi(x);
                const metodo = metodoAccesso(x);
                const ultimo = dataAccesso(x.ultimo_accesso);
                const invito = etichettaInvito(x.invito_stato, x.invito_data);
                return (
                  <tr
                    key={x.id}
                    className={espansi.has(x.id) ? 'riga-socio aperta' : 'riga-socio'}
                    style={x.attivo ? undefined : { opacity: 0.5 }}
                  >
                    <td data-etichetta="Socio" className="col-socio">
                      <button
                        type="button"
                        className="btn sec pic apri-socio"
                        aria-expanded={espansi.has(x.id)}
                        onClick={() => espandi(x.id)}
                      >
                        {espansi.has(x.id) ? 'Meno' : 'Dettagli'}
                      </button>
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
                      {/* contatti sotto il nome, uno per riga e mai spezzati a metà (change tabella-soci-leggibile) */}
                      <span className="contatto" title={x.email}>
                        {x.email}
                      </span>
                      {(x.email_altre ?? []).map((e) => (
                        <span key={e} className="contatto altra" title={e}>
                          {e}
                        </span>
                      ))}
                      {x.telefono && <span className="contatto">{x.telefono}</span>}
                    </td>
                    <td data-etichetta="Tessera">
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
                    <td data-etichetta="Tipo e quota" className="col-tipo">
                      {/* etichette visibili sopra i due campi, non solo per i lettori di schermo (change direttivo-ordinato) */}
                      <label className="campo-cella">
                        <span>Tessera</span>
                        <select
                          aria-label="Tessera"
                          defaultValue={x.tessera}
                          onChange={(e) => void cambia(x.id, { tessera: e.target.value })}
                        >
                          <option value="partecipante">Partecipante</option>
                          <option value="sostenitore">Sostenitore</option>
                        </select>
                      </label>
                      <label className="campo-cella">
                        <span>Quota (anno)</span>
                        <input
                          type="number"
                          aria-label="Quota (anno)"
                          defaultValue={x.quota_anno ?? ''}
                          onBlur={(e) => salvaAnno(x.id, x.quota_anno, e.currentTarget.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                        />
                      </label>
                    </td>
                    <td data-etichetta="Sollecito" className="col-sollecito">
                      {x.sollecito_data ? (
                        <small>
                          {dataItIso(giornoRoma(x.sollecito_data))}
                          <br />
                          {NOME_CANALE[x.sollecito_canale as CanaleSollecito] ?? x.sollecito_canale}
                        </small>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td data-etichetta="Accesso" className="col-accesso">
                      <span className={metodo === 'Mai entrato' ? 'tag terra' : 'tag'}>{metodo}</span>
                      {!!x.google && x.google_email && (
                        <small className="contatto" title={x.google_email}>
                          {x.google_email}
                        </small>
                      )}
                      {(ultimo || metodo !== 'Mai entrato') && (
                        <small className="dato">
                          Ultimo accesso:{' '}
                          {ultimo ? `${ultimo} con ${x.ultimo_metodo === 'google' ? 'Google' : 'password'}` : '—'}
                        </small>
                      )}
                      {invito && (
                        <small className="dato" data-testid="stato-invito">
                          {invito}
                        </small>
                      )}
                      {puoRicevereInvito(x) && (
                        <button className="btn sec pic" onClick={() => void invita(x)}>
                          <Icona nome="posta" />{' '}
                          {x.invito_stato && x.invito_stato !== 'annullato' ? 'Reinvia email' : 'Invia email'}
                        </button>
                      )}
                    </td>
                    <td data-etichetta="Ruoli">
                      {/* ruoli combinabili (change persone-email-ruoli) */}
                      <div className="ruoli" role="group" aria-label="Ruoli">
                        <CasellaRuolo
                          etichetta="Socio"
                          valore={x.socio !== 0}
                          salva={(v) => cambia(x.id, { socio: v }, true)}
                          conferma={(v) =>
                            v
                              ? null
                              : {
                                  titolo: `Togliere ${x.nome} ${x.cognome} dai soci?`,
                                  testo:
                                    'Non conterà più tra i soci attivi né per le uscite riservate ai soci. Puoi rimettere la spunta in qualsiasi momento.',
                                  conferma: 'Togli dai soci',
                                }
                          }
                        />
                        <CasellaRuolo
                          etichetta="Direttivo"
                          valore={x.ruolo === 'direttivo'}
                          salva={(v) => cambia(x.id, { direttivo: v }, true)}
                          conferma={(v) => ({
                            titolo: v
                              ? `Dare a ${x.nome} ${x.cognome} l'accesso al direttivo?`
                              : `Togliere ${x.nome} ${x.cognome} dal direttivo?`,
                            testo: v
                              ? 'Vedrà i dati di tutti i soci, le richieste e le impostazioni del sito, e potrà modificarli.'
                              : "Non vedrà più l'area del direttivo. Puoi ridare l'accesso in qualsiasi momento.",
                            conferma: v ? "Dai l'accesso" : 'Togli dal direttivo',
                          })}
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
                    <td className="col-azioni">
                      {/* azioni meno frequenti raccolte in un menu, per non far uscire la riga dalla pagina */}
                      <MenuAzioni
                        nome={`${x.cognome} ${x.nome}`}
                        azioni={[
                          { testo: 'Altre email', fai: () => setEmailDi(x.id) },
                          { testo: 'Unisci', fai: () => setUnione({ a: x.id }) },
                          { testo: 'Nuova password', fai: () => void reset(x.id) },
                          ...(x.google ? [{ testo: 'Rimuovi Google', fai: () => void rimuoviGoogle(x.id) }] : []),
                          {
                            testo: x.attivo ? 'Disattiva' : 'Riattiva',
                            fai: () => void cambia(x.id, { attivo: x.attivo ? 0 : 1 }, true),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {mostraTuttiSoci}
        </div>
      )}
      {/* strumenti usati di rado, chiusi in fondo (change direttivo-snello) */}
      <details className="card strumenti-soci">
        <summary>Strumenti: aggiungi socio a mano, email di primo accesso</summary>
        <div className="card">
          <h3>Aggiungi socio a mano</h3>
          <p className="meta">
            Serve per chi è già nel Libro Soci e non ha ancora l&apos;account sul sito. Un socio nuovo, anche se si
            iscrive di persona, passa dal modulo &quot;Diventa socio&quot; (lo può compilare uno di voi per lui): così
            finisce nel Libro Soci con tutti i dati.
          </p>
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
      </details>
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
  conferma,
}: {
  etichetta: string;
  valore: boolean;
  salva: (v: boolean) => Promise<boolean>;
  bloccata?: boolean;
  nota?: string;
  /** finestra di conferma prima di salvare (ruoli che cambiano cosa vede la persona); null = nessuna */
  conferma?: (nuovo: boolean) => RichiestaConferma | null;
}) {
  const chiedi = useConferma();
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
        role="switch"
        checked={v}
        disabled={bloccata}
        onChange={(e) => {
          const nuovo = e.currentTarget.checked;
          const domanda = conferma?.(nuovo);
          void (async () => {
            if (domanda && !(await chiedi(domanda))) return;
            setV(nuovo);
            if (!(await salva(nuovo))) setV(!nuovo);
          })();
        }}
      />{' '}
      {etichetta}
      {nota ? <small> ({nota})</small> : null}
    </label>
  );
}

/** Email di una persona: aggiungere, togliere, rendere principale (change persone-email-ruoli). */
function EmailPersona({ p, aggiorna, chiudi }: { p: Socio; aggiorna: () => Promise<void>; chiudi: () => void }) {
  const chiedi = useConferma();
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
                void chiedi({
                  titolo: `Togliere ${e}?`,
                  testo: 'Con questa email non si potrà più entrare.',
                  conferma: "Togli l'email",
                  pericolo: true,
                }).then(se(() => fai('', 'DELETE', e)))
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
  const chiedi = useConferma();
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
    const ok = await chiedi({
      titolo: 'Unire le due righe?',
      testo: `La riga di ${sparisce.email} viene cancellata e tutto passa su ${resta.nome} ${resta.cognome}. Non si può annullare con un pulsante.`,
      conferma: 'Unisci',
      pericolo: true,
      spunta: true,
    });
    if (!ok) return;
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

/** La prossima uscita pubblicata da oggi in poi (le date sono AAAA-MM-GG, si confrontano come testo). */
export function prossimaUscita(lista: EventoPubblico[] | undefined, oggi = new Date()): EventoPubblico | null {
  const o = `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, '0')}-${String(oggi.getDate()).padStart(2, '0')}`;
  return (
    [...(lista ?? [])].filter((e) => !e.bozza && e.data >= o).sort((a, b) => a.data.localeCompare(b.data))[0] ?? null
  );
}

/** Giorni interi tra oggi e una data AAAA-MM-GG. */
function giorniA(d: string, oggi = new Date()): number {
  const [a, m, g] = d.split('-').map(Number);
  const t = new Date(a ?? 0, (m ?? 1) - 1, g ?? 1).getTime();
  const o = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate()).getTime();
  return Math.round((t - o) / 86400000);
}

/** Riquadro della prossima uscita in cima a Uscite, per consultarla al volo (change direttivo-snello). */
function ProssimaInEvidenza({
  e,
  presenze,
  iscritti,
  copertina,
}: {
  e: EventoPubblico;
  presenze: boolean;
  iscritti: () => void;
  copertina: () => void;
}) {
  const tra = giorniA(e.data);
  const chiude = e.scadenza ? giorniA(e.scadenza) : null;
  return (
    <section className="card prossima-evidenza" aria-labelledby="titolo-prossima">
      <p className="meta">Prossima uscita{tra === 0 ? ', oggi' : tra === 1 ? ', domani' : `, tra ${tra} giorni`}</p>
      <h2 id="titolo-prossima">{e.titolo}</h2>
      <p className="prossima-dati">
        <span>{dataIt(e.data)}</span>
        <span>
          <b>{e.iscritti}</b> {e.iscritti === 1 ? 'iscritto' : 'iscritti'}
          {e.posti ? ` su ${e.posti}` : ''}
          {e.in_attesa ? `, ${e.in_attesa} in attesa` : ''}
        </span>
        {chiude !== null && (
          <span>
            {chiude < 0
              ? 'iscrizioni chiuse'
              : chiude === 0
                ? 'iscrizioni chiudono oggi'
                : `iscrizioni chiudono tra ${chiude} ${chiude === 1 ? 'giorno' : 'giorni'}`}
          </span>
        )}
      </p>
      <div className="prossima-azioni">
        <button className="btn" onClick={iscritti}>
          {presenze ? 'Segna le presenze' : `Iscritti (${e.iscritti})`}
        </button>
        <Link className="btn sec" to={`/area/direttivo/uscite/${e.id}/pagina`}>
          Pagina
        </Link>
        <button className="btn sec" onClick={copertina}>
          Copertina social
        </button>
      </div>
    </section>
  );
}

export function GestioneUscite() {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const fatto = (useLocation().state as { fatto?: string } | null)?.fatto;
  const [passate, setPassate] = useState(false);
  // elenco del pannello: comprende le uscite in bozza (change uscite-guidate)
  const ev = useQuery({
    queryKey: ['admin', 'eventi', passate],
    queryFn: () => api<EventoPubblico[]>(passate ? '/api/admin/eventi?passate=1' : '/api/admin/eventi'),
  });
  const [iscritti, setIscritti] = useState<EventoPubblico | null>(null);
  // uscite di oggi e passate con le presenze ancora da segnare (change registro-presenze e presenze-al-ritrovo): vuota
  // con la funzione spenta
  const daSegnare = useQuery({
    queryKey: ['admin', 'presenze-da-segnare'],
    queryFn: () => api<EventoPubblico[]>('/api/admin/presenze-da-segnare'),
  });

  // link del promemoria email: /area/direttivo/uscite?presenze=<id> apre subito il registro di quell'uscita
  const [parametri, setParametri] = useSearchParams();
  const daAprire = Number(parametri.get('presenze')) || 0;
  useEffect(() => {
    if (!daAprire) return;
    let fermo = false;
    void api<EventoPubblico[]>('/api/admin/eventi-tutti')
      .then((l) => {
        const e = l.find((x) => x.id === daAprire);
        if (!fermo && e) setIscritti(e);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!fermo) setParametri({}, { replace: true });
      });
    return () => {
      fermo = true;
    };
  }, [daAprire, setParametri]);
  const [copertina, setCopertina] = useState<EventoPubblico | null>(null);
  const prossima = prossimaUscita(ev.data);
  // ogni uscita compare una volta sola (change direttivo-liste-corte): la prossima sta nel riquadro in cima
  const elenco = (ev.data ?? []).filter((e) => e.id !== prossima?.id);
  const { visibili: elencoVisibile, pulsante: mostraTutte } = usePrimeRighe(elenco, 10, 'uscite');
  const daSegnareIds = new Set((daSegnare.data ?? []).map((e) => e.id));
  // presenze ancora da segnare di uscite che non sono nell'elenco (le passate): una riga compatta ciascuna
  const daSegnareFuori = (daSegnare.data ?? []).filter((e) => !(ev.data ?? []).some((x) => x.id === e.id));
  const [calendario, setCalendario] = useState(false);
  const aggiorna = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['admin', 'eventi'] }),
      qc.invalidateQueries({ queryKey: ['eventi'] }),
    ]);
  const elimina = async (e: EventoPubblico) => {
    const n = e.iscritti + (e.in_attesa ?? 0);
    const ok = await chiedi({
      titolo: `Eliminare "${e.titolo}"?`,
      testo: n
        ? `Si cancellano anche ${n === 1 ? "l'iscrizione" : `le ${n} iscrizioni`} e la pagina dell'uscita. Non si può annullare.`
        : "Si cancella anche la pagina dell'uscita. Non si può annullare.",
      conferma: "Elimina l'uscita",
      pericolo: true,
      spunta: n > 0,
    });
    if (!ok) return;
    await api(`/api/admin/eventi/${e.id}`, { method: 'DELETE' }).catch(avvisaErrore);
    await aggiorna();
  };
  const pubblica = async (id: number) => {
    await api(`/api/admin/eventi/${id}/pubblica`, { method: 'POST' }).catch(avvisaErrore);
    await aggiorna();
  };
  return (
    <>
      {fatto && <Messaggio testo={fatto} ok />}
      <div style={{ marginBottom: '1rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <Link className="btn" to="/area/direttivo/uscite/nuova">
          + Nuova uscita
        </Link>
        <Link className="btn sec" to="/area/direttivo/prossima-uscita">
          Proponi il percorso
        </Link>
        <button className="btn sec" onClick={() => setCalendario(true)}>
          Calendario del mese
        </button>
        <label className="check" style={{ margin: 0 }}>
          <input type="checkbox" role="switch" checked={passate} onChange={(e) => setPassate(e.target.checked)} />{' '}
          Mostra anche le uscite passate (per scrivere il racconto)
        </label>
      </div>
      {!!daSegnareFuori.length && (
        <section
          className="card presenze-da-segnare"
          aria-labelledby="titolo-da-segnare"
          data-testid="presenze-da-segnare"
        >
          <h2 id="titolo-da-segnare">Presenze da segnare</h2>
          <ul>
            {daSegnareFuori.map((e) => (
              <li key={e.id}>
                <span>
                  <strong>{e.titolo}</strong>
                  <br />
                  <span className="meta">
                    {dataIt(e.data)} · {e.iscritti} {e.iscritti === 1 ? 'iscritto' : 'iscritti'}
                  </span>
                </span>
                <button className="btn pic" onClick={() => setIscritti(e)}>
                  Segna le presenze
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {prossima && (
        <ProssimaInEvidenza
          e={prossima}
          presenze={daSegnareIds.has(prossima.id)}
          iscritti={() => setIscritti(prossima)}
          copertina={() => setCopertina(prossima)}
        />
      )}
      {!ev.data ? (
        <Stato q={ev} />
      ) : elenco.length ? (
        <div className="uscite-dir">
          {elencoVisibile.map((e) => (
            <CardEvento
              key={e.id}
              e={e}
              azioni={
                <>
                  {!!e.bozza && (
                    <p className="avviso-bozza">
                      <span className="tag grigio">Bozza</span> La vedete solo voi del direttivo: non è nel calendario.
                    </p>
                  )}
                  <div style={{ marginTop: '.7rem', display: 'flex', gap: '.4rem', flexWrap: 'wrap' }}>
                    {e.bozza ? (
                      <button className="btn pic" onClick={() => void pubblica(e.id)}>
                        Pubblica
                      </button>
                    ) : (
                      <button className="btn pic" onClick={() => setIscritti(e)}>
                        {daSegnareIds.has(e.id) ? 'Segna le presenze' : `Iscritti (${e.iscritti})`}
                      </button>
                    )}
                    <Link className="btn sec pic" to={`/area/direttivo/uscite/${e.id}/pagina`}>
                      {e.ha_pagina ? 'Pagina' : 'Crea pagina'}
                    </Link>
                    {/* azioni usate di rado in un menu, per tenere le schede basse (change direttivo-snello) */}
                    <details className="altro">
                      <summary className="btn sec pic">Altro</summary>
                      <div className="altro-menu">
                        <Link className="btn sec pic" to={`/area/direttivo/uscite/${e.id}/modifica?passo=2`}>
                          Modifica dati
                        </Link>
                        <button className="btn sec pic" onClick={() => setCopertina(e)}>
                          Copertina social
                        </button>
                        <button className="btn elimina pic" onClick={() => void elimina(e)}>
                          Elimina
                        </button>
                      </div>
                    </details>
                  </div>
                </>
              }
            />
          ))}
          {mostraTutte}
        </div>
      ) : prossima ? null : (
        <div className="card vuoto-msg">Nessuna uscita futura.</div>
      )}
      {iscritti && (
        <ElencoIscritti
          e={iscritti}
          chiudi={() => setIscritti(null)}
          cambiato={() =>
            Promise.all([aggiorna(), qc.invalidateQueries({ queryKey: ['admin', 'presenze-da-segnare'] })])
          }
        />
      )}
      {copertina && <CopertineSocial e={copertina} chiudi={() => setCopertina(null)} />}
      {calendario && <CalendarioSocial uscite={ev.data ?? []} chiudi={() => setCalendario(false)} />}
    </>
  );
}

// ---------- Bacheca e documenti ----------

export function Contenuti() {
  const qc = useQueryClient();
  const chiedi = useConferma();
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
  const elimina = async (url: string, chiave: string, titolo: string) => {
    const ok = await chiedi({
      titolo: `Eliminare "${titolo}"?`,
      testo: 'Sparisce dal sito e non si può recuperare.',
      conferma: 'Elimina',
      pericolo: true,
    });
    if (!ok) return;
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
                onClick={() => void elimina(`/api/admin/avvisi/${x.id}`, 'avvisi', x.titolo)}
              >
                Elimina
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
                onClick={() => void elimina(`/api/admin/documenti/${x.id}`, 'documenti', x.titolo)}
              >
                Elimina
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

/**
 * Menu "Azioni" di una riga dell'elenco soci (change tabella-soci-leggibile): un pulsante apre l'elenco delle azioni,
 * che si chiude dopo la scelta, con Esc o con un clic fuori.
 */
function MenuAzioni({ nome, azioni }: { nome: string; azioni: { testo: string; fai: () => void }[] }) {
  const [aperto, setAperto] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aperto) return;
    const fuori = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setAperto(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAperto(false);
    };
    document.addEventListener('pointerdown', fuori);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', fuori);
      document.removeEventListener('keydown', esc);
    };
  }, [aperto]);
  return (
    <div className="menu-azioni" ref={box}>
      <button
        type="button"
        className="btn sec pic"
        aria-expanded={aperto}
        aria-label={`Azioni per ${nome}`}
        onClick={() => setAperto(!aperto)}
      >
        Azioni <Icona nome="giu" />
      </button>
      {aperto && (
        <ul>
          {azioni.map((a) => (
            <li key={a.testo}>
              <button
                type="button"
                onClick={() => {
                  setAperto(false);
                  a.fai();
                }}
              >
                {a.testo}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
