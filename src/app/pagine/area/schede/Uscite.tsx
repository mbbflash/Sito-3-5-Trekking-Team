// Scheda Eventi dei soci: elenco delle uscite e modulo d'iscrizione.
// Diviso da Schede.tsx senza cambiare nulla (change componenti-divisi).
import { plurale } from '../../../../shared/formatta';
import { avvisa } from '../../../componenti/Avvisi';
import { useEffect, useState, type FormEvent } from 'react';
import { useConferma } from '../../../componenti/Conferma';
import { Link, useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../../../api';
import { Messaggio, Modale } from '../../../componenti/Pagina';
import {
  CardEvento,
  conCoda,
  SceltaRitrovo,
  statoFermo,
  testoIscrizioneFerma,
  pieno as uscitaPiena,
} from '../../../componenti/Uscite';
import { chiuso, dataIt, quandoRoma } from '../../../date';
import { useEventi, useFunzione, useMie } from '../../../query';
import { useInLinea } from '../../../pwa/rete';
import type { EventoPubblico, MiaIscrizione } from '../../../tipi';
import { useIo } from '../Area';
import { Apertura } from '../../../componenti/Apertura';
import { nonAncoraAperte } from '../../../../shared/apertura';
import { messaggioDi, SenzaRete, Stato } from './comuni';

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
          // uscita annullata: niente da annullare o confermare; rimandata: l'iscrizione resta e si può togliere
          // (change uscite-annullate-chiare)
          const fermo = statoFermo(e);
          const annullata = fermo === 'annullata';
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
                  {i && inCoda && !annullata && (
                    <>
                      <span className="tag attenzione">in lista d&apos;attesa, posizione {i.posizione ?? '—'}</span>
                      <br />
                    </>
                  )}
                  {valida && !inCoda && !annullata && (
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
                  {i?.conferma_entro && !fermo && (
                    <div className="msg ok">
                      Si è liberato un posto per te: confermalo entro {quandoRoma(i.conferma_entro)}, altrimenti passa
                      al prossimo in lista.{' '}
                      <button className="btn pic" disabled={!inLinea} onClick={() => void confermaPosto(e.id)}>
                        Confermo il posto
                      </button>
                    </div>
                  )}
                  {fermo ? (
                    <span className="meta">
                      {fermo === 'annullata'
                        ? valida
                          ? 'Uscita annullata, non devi fare nulla.'
                          : 'Uscita annullata.'
                        : valida
                          ? `Uscita rimandata, ${testoIscrizioneFerma(fermo, inCoda)}.`
                          : 'Uscita rimandata, le iscrizioni riaprono con la nuova data.'}
                    </span>
                  ) : chiuso(e) ? (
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
                  {valida && !annullata && (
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
              email
                ? { id: aperta.e.id, testo: "Iscrizione salvata. Ti abbiamo mandato un'email di conferma.", ok: true }
                : null,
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
