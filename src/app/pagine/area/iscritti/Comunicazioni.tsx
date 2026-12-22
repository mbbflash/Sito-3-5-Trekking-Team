// Finestra degli iscritti: comunicazioni agli iscritti, invio dal sito, storico e coda degli avvisi email.
// Diviso da IscrittiDirettivo.tsx senza cambiare nulla (change componenti-divisi).
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { postaInCcn } from '../../../../shared/solleciti';
import {
  modelliComunicazione,
  parlaDiAnnullamento,
  NOME_STATO_USCITA,
  type StatoUscita,
} from '../../../../shared/uscite';
import { api, ErroreApi } from '../../../api';
import { useConferma } from '../../../componenti/Conferma';
import { Messaggio } from '../../../componenti/Pagina';
import { quandoRoma } from '../../../date';
import type { EventoPubblico, Iscritto } from '../../../tipi';
import { MAX_OGGETTO_COMUNICAZIONE, MAX_TESTO_COMUNICAZIONE } from '../../../../shared/schemi';
import type { RiepilogoAvvisi, StatoComunicazioni } from '../../../../shared/tipi';
import { useFunzione } from '../../../query';
import { copia } from '../SociDirettivo';

/** CCN, posta, invio dal sito, Telegram e modelli di testo; esclusi coda e disdetti. */
export function Comunicazioni({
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
  // non a chi deve ancora confermare l'indirizzo (change ospite-conferma-posto)
  const email = attivi.filter((x) => !x.da_verificare).map((x) => x.email);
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

/** Ospite che non ha ancora confermato il posto dall'email (change ospite-conferma-posto). */
export function DaVerificare({ x }: { x: Iscritto }) {
  return (
    <>
      {' '}
      <span className="tag attenzione">
        email da confermare{x.verifica_entro ? ` entro ${quandoRoma(x.verifica_entro)}` : ''}
      </span>
    </>
  );
}

export function Coda({
  coda,
  togli,
  conferma,
}: {
  coda: Iscritto[];
  togli: (x: Iscritto) => void;
  conferma: (x: Iscritto) => void;
}) {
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
                  {!!x.da_verificare && <DaVerificare x={x} />}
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
                  {!!x.da_verificare && (
                    <button className="btn pic" onClick={() => conferma(x)}>
                      Conferma posto
                    </button>
                  )}{' '}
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
export function RigaAvvisiEmail({ r }: { r: RiepilogoAvvisi | undefined }) {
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
