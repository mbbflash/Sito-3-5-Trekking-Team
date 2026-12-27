// Pannello del direttivo, scheda Uscite: prossima uscita in evidenza, elenco, iscritti, copertine e calendario social.
// Diviso da Direttivo.tsx senza cambiare nulla (change componenti-divisi).
import { useEffect, useState } from 'react';
import { useConferma } from '../../../componenti/Conferma';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useSearchParams } from 'react-router';
import { api } from '../../../api';
import { Messaggio } from '../../../componenti/Pagina';
import { CardEvento } from '../../../componenti/Uscite';
import { CopertineSocial } from '../../../componenti/CopertineSocial';
import { CalendarioSocial } from '../../../componenti/CalendarioSocial';
import { usePrimeRighe } from '../../../componenti/MostraTutto';
import { ElencoIscritti } from '../IscrittiDirettivo';
import { dataIt } from '../../../date';
import type { EventoPubblico } from '../../../tipi';
import { avvisaErrore, Stato } from './comuni';
import { INTERRUTTORE } from '../../../componenti/interruttore';

/** La prossima uscita pubblicata da oggi in poi, né annullata né rimandata (le date sono AAAA-MM-GG, si confrontano
 * come testo; change uscite-annullate-chiare). */
export function prossimaUscita(lista: EventoPubblico[] | undefined, oggi = new Date()): EventoPubblico | null {
  const o = `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, '0')}-${String(oggi.getDate()).padStart(2, '0')}`;
  return (
    [...(lista ?? [])]
      .filter((e) => !e.bozza && !e.stato && e.data >= o)
      .sort((a, b) => a.data.localeCompare(b.data))[0] ?? null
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
    void api<EventoPubblico[]>('/api/admin/eventi?passate=1')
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
          <input type="checkbox" {...INTERRUTTORE} checked={passate} onChange={(e) => setPassate(e.target.checked)} />{' '}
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
