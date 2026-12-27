// Presenze in diretta al ritrovo (change presenze-in-diretta, spec gestione-direttivo "Arrivi al ritrovo in diretta",
// "Con te ora e stato del collegamento", "Ci sono tutti", "Partiamo scrive il registro", "Card dopo Partiamo"; pwa
// "Arrivi senza rete"). Solo per il direttivo, caricata a parte dalla card "Presenze al ritrovo".
//
// Il WebSocket serve solo a ricevere lo stato completo dal Durable Object dell'uscita. Ogni tocco passa dalla coda
// delle azioni senza rete, con l'ora del tocco: a schermo vale, per ogni iscritto, il tocco più recente tra quello
// del server, quelli in coda e quelli appena fatti, la stessa regola del server.

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Icona } from '../../componenti/Icona';
import { useConferma } from '../../componenti/Conferma';
import { accodaEInvia, useCoda } from '../../pwa/coda-pagina';
import { useInLinea } from '../../pwa/rete';
import {
  PING,
  elencoNomi,
  nomeBreve,
  statoVuoto,
  type Arrivo,
  type MessaggioDiretta,
  type StatoDiretta,
} from '../../../shared/diretta';
import type { PresenzeOggi, Utente } from '../../../shared/tipi';

type Collegamento = 'collegato' | 'in-corso' | 'scollegato' | 'finito';

/** Attese prima di ricollegarsi: 1, 2, 5, 10, poi ogni 20 secondi. */
const ATTESE = [1000, 2000, 5000, 10_000, 20_000];
const OGNI_PING = 25_000;

/** WebSocket della diretta di un'uscita: si ricollega da solo e subito al ritorno della rete o della pagina. */
function useDiretta(id: number, alloStato: (s: StatoDiretta) => void) {
  const [collegamento, setCollegamento] = useState<Collegamento>('in-corso');
  const [collegati, setCollegati] = useState<string[]>([]);
  const richiamo = useRef(alloStato);
  richiamo.current = alloStato;

  useEffect(() => {
    let ws: WebSocket | null = null;
    let tentativi = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ping: ReturnType<typeof setInterval> | undefined;
    let fermo = false;
    const apri = () => {
      clearTimeout(timer);
      if (fermo || !navigator.onLine) return setCollegamento('scollegato');
      setCollegamento('in-corso');
      const s = new WebSocket(
        `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/admin/eventi/${id}/diretta`,
      );
      ws = s;
      s.onopen = () => {
        tentativi = 0;
        setCollegamento('collegato');
        ping = setInterval(() => s.readyState === WebSocket.OPEN && s.send(PING), OGNI_PING);
      };
      s.onmessage = (e) => {
        if (e.data === 'pong') return;
        try {
          const m = JSON.parse(String(e.data)) as MessaggioDiretta;
          if (m.tipo !== 'stato') return;
          setCollegati(m.collegati);
          richiamo.current(m.stato);
        } catch {
          // messaggio non leggibile: si aspetta il prossimo
        }
      };
      s.onclose = (e) => {
        clearInterval(ping);
        if (ws !== s) return;
        ws = null;
        setCollegati([]);
        // 4000: giornata finita, gli arrivi non ci sono più
        if (e.code === 4000) {
          fermo = true;
          return setCollegamento('finito');
        }
        setCollegamento('scollegato');
        if (!fermo) timer = setTimeout(apri, ATTESE[Math.min(tentativi++, ATTESE.length - 1)]);
      };
    };
    const subito = () => {
      if (document.visibilityState !== 'visible' || fermo) return;
      if (!ws || ws.readyState === WebSocket.CLOSED) {
        tentativi = 0;
        apri();
      }
    };
    apri();
    window.addEventListener('online', subito);
    document.addEventListener('visibilitychange', subito);
    return () => {
      fermo = true;
      clearTimeout(timer);
      clearInterval(ping);
      window.removeEventListener('online', subito);
      document.removeEventListener('visibilitychange', subito);
      const s = ws;
      ws = null;
      s?.close(1000);
    };
  }, [id]);

  return { collegamento, collegati };
}

const ora = (ms: number) => new Date(ms).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

/** Il più recente tra più tocchi (o nessuno). */
const recente = (...t: (Arrivo | undefined)[]): Arrivo | undefined =>
  t.reduce<Arrivo | undefined>((a, b) => (!b ? a : !a || b.quando >= a.quando ? b : a), undefined);

/** Testo del collegamento: sempre a parole, non solo con il colore del pallino. */
function testoCollegamento(c: Collegamento, inLinea: boolean): string {
  if (!inLinea) return 'Senza rete: le spunte partono quando torna il segnale';
  if (c === 'collegato') return 'In diretta';
  if (c === 'in-corso') return 'Mi collego…';
  if (c === 'finito') return 'Giornata finita';
  return 'Non in diretta, riprovo tra poco';
}

export function PresenzeDiretta({
  io,
  uscita,
  salva,
}: {
  io: Utente;
  uscita: PresenzeOggi;
  /** stato ricevuto dal server: aggiorna la risposta di presenze-oggi e la copia del giorno */
  salva: (id: number, s: StatoDiretta) => void;
}) {
  const chiedi = useConferma();
  const inLinea = useInLinea();
  const { azioni } = useCoda();
  const mioNome = nomeBreve(io.nome, io.cognome);
  const server = uscita.diretta ?? statoVuoto('');
  const { collegamento, collegati } = useDiretta(uscita.id, (s) => salva(uscita.id, s));
  // tocchi appena fatti, prima che arrivino in coda
  const [tocchi, setTocchi] = useState<Record<number, Arrivo>>({});
  const [partitiQui, setPartitiQui] = useState<StatoDiretta['partiti']>(null);

  const inCoda = new Map<number, Arrivo>();
  let partiamoInCoda = false;
  let partiamoRifiutato = false;
  for (const a of azioni) {
    if (a.chiave === `partiamo:${uscita.id}`) partiamoRifiutato = !!a.errore;
    if (a.errore) continue;
    if (a.chiave.startsWith('arrivo:')) {
      const c = a.corpo as { iscrizione: number; arrivato: boolean; quando: number };
      inCoda.set(c.iscrizione, { arrivato: c.arrivato, da: mioNome, quando: c.quando });
    } else if (a.chiave === `partiamo:${uscita.id}`) partiamoInCoda = true;
  }
  const stato = (x: number) => recente(server.arrivi[x], inCoda.get(x), tocchi[x]);
  const arrivato = (x: number) => !!stato(x)?.arrivato;
  const totale = uscita.iscritti.length;
  const quanti = uscita.iscritti.filter((x) => arrivato(x.id)).length;
  const tutti = totale > 0 && quanti === totale;
  const partiti = server.partiti ?? (partiamoRifiutato ? null : partitiQui);
  const mancanti = uscita.iscritti.filter((x) => !arrivato(x.id));
  const altri = collegati.filter((n) => n !== mioNome);

  // "Ci sono tutti": una vibrazione per uscita e per giorno su questo telefono
  useEffect(() => {
    if (!tutti || partiti) return;
    const chiave = `tutti:${uscita.id}:${new Date().toLocaleDateString('sv-SE')}`;
    if (sessionStorage.getItem(chiave)) return;
    sessionStorage.setItem(chiave, '1');
    navigator.vibrate?.([120, 80, 120]);
  }, [tutti, partiti, uscita.id]);

  const segna = (id: number, nome: string, si: boolean) => {
    const quando = Date.now();
    setTocchi((m) => ({ ...m, [id]: { arrivato: si, da: mioNome, quando } }));
    void accodaEInvia({
      chiave: `arrivo:${id}`,
      utente: io.id,
      metodo: 'POST',
      url: `/api/admin/eventi/${uscita.id}/arrivi`,
      corpo: { iscrizione: id, arrivato: si, quando },
      descrizione: `${si ? 'arrivato' : 'non arrivato'} ${nome} (${uscita.titolo})`,
    });
  };

  const parti = async () => {
    const ok = await chiedi({
      titolo: 'Partiamo?',
      testo: mancanti.length
        ? 'Chi non è arrivato risulterà assente nel registro presenze, gli altri presenti. Potrai correggere dal registro completo.'
        : 'Ci sono tutti: nel registro presenze risulteranno tutti presenti.',
      dettagli: mancanti.length ? (
        <>
          <p className="diretta-mancanti-titolo">
            {mancanti.length === 1 ? 'Non è arrivato:' : `Non sono arrivati (${mancanti.length}):`}
          </p>
          <ul className="diretta-mancanti">
            {mancanti.map((x) => (
              <li key={x.id}>{x.nome}</li>
            ))}
          </ul>
        </>
      ) : undefined,
      conferma: 'Partiamo',
    });
    if (!ok) return;
    const quando = Date.now();
    setPartitiQui({ da: mioNome, quando });
    await accodaEInvia({
      chiave: `partiamo:${uscita.id}`,
      utente: io.id,
      metodo: 'POST',
      url: `/api/admin/eventi/${uscita.id}/partiamo`,
      corpo: { quando },
      descrizione: `Partiamo (${uscita.titolo})`,
    });
  };

  const titolo = `presenze-ritrovo-${uscita.id}`;
  const vivo = inLinea && collegamento === 'collegato';
  return (
    <section
      className="card presenze-ritrovo diretta"
      aria-labelledby={titolo}
      data-testid="presenze-diretta"
      data-collegamento={vivo ? 'si' : 'no'}
    >
      <div className="diretta-testa">
        <p className="giorno-quando">
          <span className="tag">Oggi</span> Arrivi al ritrovo{uscita.ora ? `, ${uscita.ora}` : ''}
        </p>
        <p className={`diretta-stato${vivo ? ' vivo' : ''}`} data-testid="diretta-stato">
          <span className="pallino" aria-hidden="true" />
          {testoCollegamento(collegamento, inLinea)}
        </p>
      </div>
      <h3 id={titolo}>{uscita.titolo}</h3>
      <p className="diretta-conta" aria-live="polite" data-testid="diretta-conta">
        <b>{quanti}</b> su {totale} arrivati
      </p>
      {!partiti && mancanti.length > 0 && mancanti.length <= 5 && quanti > 0 && (
        <p className="diretta-mancano" data-testid="diretta-mancano">
          Mancano: {elencoNomi(mancanti.map((x) => x.nome))}
        </p>
      )}
      {vivo && !partiti && (
        <p className="meta diretta-con-te" data-testid="diretta-con-te">
          {altri.length ? `Con te ora: ${elencoNomi(altri)}` : 'Per ora solo tu hai aperto questa lista'}
        </p>
      )}
      {tutti && !partiti && (
        <p className="diretta-tutti" role="status" data-testid="diretta-tutti">
          <Icona nome="persone" /> Ci sono tutti
        </p>
      )}
      {partiti ? (
        <div className="diretta-partiti" data-testid="diretta-partiti">
          <p>
            <b>Partiti alle {ora(partiti.quando)}</b> ({partiti.da}
            {!server.partiti && partiamoInCoda ? ', da inviare' : ''}).{' '}
            {mancanti.length
              ? `Non ${mancanti.length === 1 ? 'è arrivato' : 'sono arrivati'}: ${elencoNomi(mancanti.map((x) => x.nome))}.`
              : 'C’erano tutti.'}
          </p>
        </div>
      ) : (
        <ul>
          {uscita.iscritti.map((x) => {
            const t = stato(x.id);
            const si = !!t?.arrivato;
            const daInviare = inCoda.has(x.id);
            return (
              <li key={x.id} className={si ? 'arrivato' : undefined}>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={si}
                    onChange={(e) => segna(x.id, x.nome, e.target.checked)}
                    aria-describedby={t ? `chi-${x.id}` : undefined}
                  />
                  <span className="nome">{x.nome}</span>
                </label>
                {t && (
                  <span className="diretta-chi" id={`chi-${x.id}`}>
                    {daInviare ? (
                      <span className="in-attesa">da inviare</span>
                    ) : (
                      <>
                        <span className="solo-lettori">{si ? 'segnato' : 'tolto'} da </span>
                        {t.da === mioNome ? 'tu' : t.da}, {ora(t.quando)}
                      </>
                    )}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <div className="diretta-azioni">
        {!partiti && (
          <button type="button" className="btn" onClick={() => void parti()} disabled={!totale}>
            Partiamo
          </button>
        )}
        <Link className="btn sec pic" to={`/area/direttivo/uscite?presenze=${uscita.id}`}>
          Apri il registro completo
        </Link>
      </div>
    </section>
  );
}
