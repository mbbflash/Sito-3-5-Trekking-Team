// Pannello del direttivo, scheda Richieste: adesioni, rinnovi, richieste sui dati personali e proposte dei soci.
// Diviso da Direttivo.tsx senza cambiare nulla (change componenti-divisi).
import { avvisa } from '../../../componenti/Avvisi';
import { useState } from 'react';
import { useConferma } from '../../../componenti/Conferma';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../api';
import { CellaAics, SegnalibroAics } from '../../../aics/Aics';
import { NomePaypal, RinnoviDaControllare } from '../RinnoviDirettivo';
import { dataIt, giornoRoma, quandoRoma } from '../../../date';
import { NOME_TIPO } from '../../../../shared/richieste-dati';
import type { Credenziali, Proposta, Richiesta, RichiestaDati, StatoProposta } from '../../../tipi';
import { useFunzione } from '../../../query';
import { avvisaErrore, Stato, CredenzialiCreate } from './comuni';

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
