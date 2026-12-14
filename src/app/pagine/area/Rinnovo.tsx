import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { CaricaRicevuta, Copia, erroreRicevuta, PagaConPaypal } from '../../componenti/Ricevuta';
import { dataIt, oggiRoma } from '../../date';
import { useFunzione, useImpostazioni } from '../../query';
import { useInLinea } from '../../pwa/rete';
import { causale, IMPORTI, type MioRinnovo } from '../../../shared/ricevute';
import { IBAN } from '../../../shared/solleciti';
import { statoTessera } from '../../../shared/tessera';
import type { Tessera } from '../../../shared/tipi';
import { useIo } from './Area';

// Rinnovo della tessera con la ricevuta (change rinnovo-con-ricevuta, spec area-soci "Rinnovo della tessera con
// ricevuta" e "Invito a rinnovare in Bacheca"). La scadenza nel Libro Soci la aggiorna il direttivo.

export const EMAIL_RICEVUTE = 'trequintitrekking@gmail.com';

const giornoDi = (utc: string) =>
  dataIt(new Date(utc.replace(' ', 'T') + 'Z').toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }));

export const useMioRinnovo = () =>
  useQuery({
    queryKey: ['rinnovo'],
    queryFn: () => api<{ rinnovo: MioRinnovo | null }>('/api/rinnovo').then((r) => r.rinnovo),
  });

/** Il socio può rinnovare dal sito: funzione accesa e persona iscritta al Libro Soci. */
export function useRinnovoPossibile(): boolean {
  const io = useIo();
  return useFunzione('rinnovo') && !!io.socio;
}

function StatoRinnovo({ r }: { r: MioRinnovo }) {
  if (r.stato === 'da_controllare')
    return (
      <Messaggio
        ok
        testo={
          r.ricevuta_caricata
            ? `Ricevuta inviata il ${giornoDi(r.creato)}: il direttivo la sta controllando.`
            : `Rinnovo inviato il ${giornoDi(r.creato)}, ma il file non è stato salvato: manda la ricevuta a ${EMAIL_RICEVUTE}.`
        }
      />
    );
  if (r.stato === 'registrato')
    return <p className="meta">Il rinnovo inviato il {giornoDi(r.creato)} è stato registrato dal direttivo.</p>;
  return (
    <Messaggio
      testo={`La ricevuta inviata il ${giornoDi(r.creato)} non è stata accettata: scrivi al direttivo o inviane una nuova.`}
    />
  );
}

/** Sezione "Quota e rinnovo" del Profilo, raggiungibile da /area/profilo#rinnovo. */
export function QuotaERinnovo() {
  const io = useIo();
  const possibile = useRinnovoPossibile();
  const paypal = useImpostazioni().data?.paypal ?? null;
  const q = useMioRinnovo();
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const { hash } = useLocation();
  const box = useRef<HTMLDivElement>(null);
  const [tessera, setTessera] = useState<Tessera>(io.tessera);
  const [modo, setModo] = useState<'bonifico' | 'paypal'>('bonifico');
  const [msg, setMsg] = useState('');
  const [invio, setInvio] = useState(false);
  const [chiave, setChiave] = useState(0);

  useEffect(() => {
    if (hash === '#rinnovo' && possibile) box.current?.scrollIntoView({ block: 'start' });
  }, [hash, possibile]);

  if (!possibile) return null;
  const t = statoTessera({ scadenza: io.scadenza ?? null, quota_anno: io.quota_anno }, oggiRoma());
  const conPaypal = !!paypal && modo === 'paypal';
  const nota = causale(tessera, io.nome, io.cognome);
  const r = q.data ?? null;

  const invia = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const dati = new FormData(ev.currentTarget);
    const file = dati.get('ricevuta');
    if (!(file instanceof File) || file.size === 0) return setMsg('Carica la ricevuta del pagamento.');
    const e = erroreRicevuta(file);
    if (e) return setMsg(e);
    setInvio(true);
    setMsg('');
    try {
      const risp = await fetch('/api/rinnovo', { method: 'POST', body: dati, credentials: 'same-origin' });
      const d = (await risp.json().catch(() => ({}))) as { errore?: string; rinnovo?: MioRinnovo };
      if (!risp.ok) return setMsg(d.errore || 'Invio non riuscito, riprova.');
      qc.setQueryData(['rinnovo'], d.rinnovo ?? null);
      setChiave((k) => k + 1); // svuota il modulo
    } catch {
      setMsg('Connessione assente: la ricevuta non è partita. Riprova quando sei online.');
    } finally {
      setInvio(false);
    }
  };

  const modulo = (
    <form onSubmit={(ev) => void invia(ev)} key={chiave}>
      <fieldset className="domanda">
        <legend>Tessera</legend>
        <div className="scelte-tessera">
          {(['partecipante', 'sostenitore'] as const).map((x) => (
            <label key={x} className="scelta">
              <input type="radio" name="tessera" value={x} checked={tessera === x} onChange={() => setTessera(x)} />
              <span>
                <b>
                  {x === 'partecipante' ? 'Partecipante' : 'Sostenitore'} – {IMPORTI[x]} €
                </b>
                <br />
                {x === 'partecipante'
                  ? 'Per le escursioni, con l’assicurazione AICS.'
                  : 'Per sostenerci, senza assicurazione.'}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {paypal && (
        <fieldset className="domanda">
          <legend>Come paghi?</legend>
          <div className="si-no">
            <label>
              <input
                type="radio"
                name="pagamento"
                value="bonifico"
                checked={modo === 'bonifico'}
                onChange={() => setModo('bonifico')}
              />{' '}
              Bonifico
            </label>
            <label>
              <input
                type="radio"
                name="pagamento"
                value="paypal"
                checked={modo === 'paypal'}
                onChange={() => setModo('paypal')}
              />{' '}
              PayPal
            </label>
          </div>
        </fieldset>
      )}
      <div className="pagamento">
        {conPaypal ? (
          <PagaConPaypal nome={paypal} tessera={tessera} causale={nota} />
        ) : (
          <>
            <p>
              Bonifico a <b>Tre Quinti Trekking APS</b>
              <br />
              IBAN <b className="iban">{IBAN}</b> <Copia testo={IBAN} etichetta="Copia IBAN" />
            </p>
            <p>
              Causale <b>{nota}</b> <Copia testo={nota} etichetta="Copia causale" />
            </p>
          </>
        )}
        <p className="etichetta">Ricevuta del pagamento</p>
        <CaricaRicevuta id="rn-ric" avvisa={setMsg} />
      </div>
      <div role="alert">{msg && <Messaggio testo={msg} />}</div>
      {!inLinea && <p className="meta senza-rete">Serve la connessione a internet per inviare la ricevuta.</p>}
      <button className="btn" disabled={invio || !inLinea}>
        {invio ? 'Invio in corso…' : 'Invia la ricevuta'}
      </button>
    </form>
  );

  const inAttesa = r?.stato === 'da_controllare';
  return (
    <div className="card" id="rinnovo" ref={box}>
      <h3>Quota e rinnovo</h3>
      <p>
        {!t.scadenza
          ? 'Nel Libro Soci non risulta ancora una scadenza della tua tessera.'
          : t.stato === 'scaduta'
            ? `La tua tessera è scaduta il ${dataIt(t.scadenza)}.`
            : t.stato === 'in_scadenza'
              ? `La tua tessera scade il ${dataIt(t.scadenza)}.`
              : `La tua tessera è valida fino al ${dataIt(t.scadenza)}.`}
      </p>
      {r && <StatoRinnovo r={r} />}
      {t.stato === 'attiva' || inAttesa ? (
        <details>
          <summary>{inAttesa ? 'Invia una ricevuta diversa' : 'Rinnova in anticipo'}</summary>
          {modulo}
        </details>
      ) : (
        <>
          <p className="meta">
            Paga la quota, carica qui la ricevuta (anche uno screenshot) e il direttivo registra il rinnovo nel Libro
            Soci.
          </p>
          {modulo}
        </>
      )}
    </div>
  );
}

/** Riquadro in cima alla Bacheca quando la tessera è in scadenza o scaduta. */
export function InvitoRinnovo() {
  const io = useIo();
  const possibile = useRinnovoPossibile();
  const q = useMioRinnovo();
  if (!possibile) return null;
  const t = statoTessera({ scadenza: io.scadenza ?? null, quota_anno: io.quota_anno }, oggiRoma());
  if (t.stato === 'attiva') return null;
  const inAttesa = q.data?.stato === 'da_controllare';
  return (
    <div className="card invito-rinnovo">
      <h3>{inAttesa ? 'Ricevuta arrivata' : 'Rinnova la tessera'}</h3>
      <p style={{ marginBottom: inAttesa ? 0 : undefined }}>
        {inAttesa
          ? 'Il direttivo sta controllando la ricevuta che hai inviato: la nuova scadenza compare dopo la registrazione.'
          : !t.scadenza
            ? 'Non risulta una tessera valida: rinnovala per continuare a partecipare alle escursioni.'
            : t.stato === 'scaduta'
              ? `La tua tessera è scaduta il ${dataIt(t.scadenza)}: rinnovala per continuare a partecipare alle escursioni.`
              : `La tua tessera scade il ${dataIt(t.scadenza)}: rinnovala per tempo.`}
      </p>
      {!inAttesa && (
        <Link className="btn" to="/area/profilo#rinnovo">
          Rinnova e carica la ricevuta
        </Link>
      )}
    </div>
  );
}
