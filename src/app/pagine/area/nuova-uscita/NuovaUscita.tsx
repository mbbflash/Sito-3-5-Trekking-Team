// Nuova uscita: il percorso a passi, salvataggio e pubblicazione.
// Diviso da NuovaUscita.tsx senza cambiare nulla (change componenti-divisi).
import { useEffect, useRef, useState } from 'react';
import { useConferma } from '../../../componenti/Conferma';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ore as oreDa } from '../../../../shared/assistente';
import { api } from '../../../api';
import { Messaggio } from '../../../componenti/Pagina';
import { dataIt, oggiRoma } from '../../../date';
import type { EventoPubblico } from '../../../tipi';
import { CHIAVE_NUOVA_USCITA, dimenticaNuovaUscita } from '../bozza-locale';
import { modello } from '../editor-util';
import { VUOTO, leggiSalvato, NOMI_PASSI, testoDi, messaggioDi, dueGiorniPrima, daEvento, erroriDel } from './comuni';
import type { Lavoro } from './comuni';
import { Passo1 } from './Passo1';
import { Passo2 } from './Passo2';
import { Passo3 } from './Passo3';
import { Passo4 } from './Passo4';

export function NuovaUscita() {
  const { id } = useParams();
  const modifica = id ? Number(id) : null;
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [cerca, setCerca] = useSearchParams();
  const chiedi = useConferma();
  const [lavoro, setLavoro] = useState<Lavoro>(VUOTO);
  const [pronto, setPronto] = useState(!!modifica);
  const [daRiprendere, setDaRiprendere] = useState<Lavoro | null>(() => (modifica ? null : leggiSalvato()));
  const [provato, setProvato] = useState(false);
  const [msg, setMsg] = useState('');
  const [salvo, setSalvo] = useState(false);

  // tutte le uscite del pannello: per "Rifai", per i ritrovi recenti e per l'uscita da modificare
  const tutte = useQuery({
    queryKey: ['admin', 'eventi', true],
    queryFn: () => api<EventoPubblico[]>('/api/admin/eventi?passate=1'),
  });
  const esistente = modifica ? tutte.data?.find((e) => e.id === modifica) : undefined;
  // il modulo si riempie con i dati del server una volta sola: svuotare il titolo per riscriverlo non deve
  // riportare indietro le altre modifiche
  const riempito = useRef(false);
  useEffect(() => {
    if (!esistente || riempito.current) return;
    riempito.current = true;
    setLavoro(daEvento(esistente));
  }, [esistente]);

  // senza un lavoro da riprendere si parte subito
  useEffect(() => {
    if (!modifica && !daRiprendere) setPronto(true);
  }, [modifica, daRiprendere]);

  const minimo = modifica ? 2 : 1;
  const richiesto = Number(cerca.get('passo')) || minimo;
  const voluto = Math.min(4, Math.max(minimo, !modifica && !lavoro.partenza ? 1 : richiesto));
  // un indirizzo con ?passo=4 non salta i passi con dati mancanti: si apre il primo da completare
  let passo = voluto;
  for (let n = minimo; n < voluto; n++)
    if (erroriDel(n, lavoro, !modifica).length) {
      passo = n;
      break;
    }

  // il lavoro resta sul dispositivo a ogni modifica, finché non viene salvato
  useEffect(() => {
    if (modifica || !pronto || !lavoro.partenza) return;
    try {
      localStorage.setItem(CHIAVE_NUOVA_USCITA, JSON.stringify({ ...lavoro, passo }));
    } catch {
      // spazio pieno o navigazione privata: si continua senza copia
    }
  }, [lavoro, modifica, pronto, passo]);
  const cambia = (x: Partial<Lavoro>) => setLavoro((l) => ({ ...l, ...x }));

  const errori = erroriDel(passo, lavoro, !modifica);
  const vai = (n: number) => {
    if (n > passo && errori.length) {
      setProvato(true);
      return;
    }
    setProvato(false);
    setMsg('');
    if (n >= 3 && !lavoro.scadenza && lavoro.data) cambia({ scadenza: dueGiorniPrima(lavoro.data) });
    if (n === 4 && !modifica && !lavoro.pagina)
      cambia({
        pagina: modello(lavoro.tipo, {
          durata: lavoro.durata || undefined,
          quota_max: lavoro.quota_max || undefined,
          quota_min: lavoro.quota_min || undefined,
          // la descrizione del percorso è quella della scheda o, da zero, la descrizione scritta nelle box
          percorso: lavoro.percorso || lavoro.descrizione || undefined,
          partenza: lavoro.inizio || undefined,
          ritrovo: lavoro.ritrovo || undefined,
          ora: lavoro.ora || undefined,
          ora_partenza: lavoro.ora_partenza || undefined,
          rientro: lavoro.rientro || undefined,
          traccia: lavoro.traccia || undefined,
        }),
      });
    setCerca({ passo: String(n) });
    window.scrollTo({ top: 0 });
  };

  const salva = async (bozza: boolean, poiEditor = false) => {
    const l = lavoro;
    // data, ora o ritrovo cambiati su un'uscita pubblicata: parte un'email a iscritti e lista d'attesa, quindi si
    // chiede prima (change conferme-azioni-irreversibili)
    const persone = esistente ? esistente.iscritti + (esistente.in_attesa ?? 0) : 0;
    const cambiati =
      !!esistente &&
      (l.data !== esistente.data || l.ora !== testoDi(esistente.ora) || l.ritrovo !== testoDi(esistente.ritrovo));
    if (
      cambiati &&
      persone > 0 &&
      !bozza &&
      !esistente?.bozza &&
      l.data >= oggiRoma() &&
      !(await chiedi({
        titolo: 'Salvare e avvisare gli iscritti?',
        testo: `Hai cambiato data, ora o ritrovo: ${persone === 1 ? 'la persona iscritta riceverà' : `le ${persone} persone iscritte o in lista d'attesa riceveranno`} subito un'email con i dati nuovi. Una volta partita non si può ritirare.`,
        conferma: 'Salva e avvisa',
        spunta: true,
      }))
    )
      return;
    setSalvo(true);
    setMsg('');
    try {
      const r = await api<{ ok: boolean; id: number; avvisati?: number }>('/api/admin/eventi', {
        method: 'POST',
        body: {
          id: modifica ?? undefined,
          titolo: l.titolo,
          tipo: l.tipo,
          data: l.data,
          ora: l.ora,
          ritrovo: l.ritrovo,
          difficolta: l.tipo === 'escursione' ? l.difficolta : '',
          km: l.tipo === 'escursione' ? l.km : '',
          dislivello: l.tipo === 'escursione' ? l.dislivello : '',
          // ore di cammino per il foglio Wrapped (change wrapped-dal-sito)
          ore: l.tipo === 'escursione' && l.durata ? (oreDa(l.durata) ?? '') : '',
          descrizione: l.descrizione,
          posti: l.posti,
          aperto_non_soci: l.aperto_non_soci,
          lista_attesa: l.lista_attesa,
          conferma_subentro: l.conferma_subentro,
          prezzo: l.tipo === 'evento' ? l.prezzo : '',
          scadenza: l.scadenza,
          contatto_giorno: l.contatto_giorno,
          iscrizioni_dal: l.iscrizioni_dal,
          percorso_dati:
            l.tipo === 'escursione'
              ? { partenza: l.inizio, ora_partenza: l.ora_partenza, rientro: l.rientro, traccia: l.traccia }
              : undefined,
          bozza,
          pagina: modifica ? undefined : (l.pagina ?? undefined),
        },
      });
      if (!modifica) dimenticaNuovaUscita();
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'eventi'] }),
        qc.invalidateQueries({ queryKey: ['eventi'] }),
        qc.invalidateQueries({ queryKey: ['bozza'] }),
      ]);
      const nuovoId = r.id || modifica;
      if (poiEditor && nuovoId) void navigate(`/area/direttivo/uscite/${nuovoId}/pagina`);
      else
        void navigate('/area/direttivo/uscite', {
          state: {
            fatto: bozza
              ? 'Uscita salvata come bozza: la vedete solo voi del direttivo.'
              : modifica
                ? // data, ora o ritrovo cambiati: email agli iscritti (change avvisi-email-iscritti)
                  r.avvisati
                  ? `Modifiche salvate. ${r.avvisati === 1 ? "L'iscritto riceverà" : `${r.avvisati} persone riceveranno`} un'email con data, ora e ritrovo aggiornati.`
                  : 'Modifiche salvate.'
                : 'Uscita pubblicata: è nel calendario e i soci possono iscriversi.',
          },
        });
    } catch (e) {
      setMsg(messaggioDi(e));
      setSalvo(false);
    }
  };

  if (modifica && !esistente)
    return tutte.isError ? (
      <Messaggio testo={tutte.error.message} />
    ) : tutte.data ? (
      <Messaggio testo="Uscita non trovata." />
    ) : (
      <p className="meta">Caricamento…</p>
    );

  if (!pronto && daRiprendere)
    return (
      <div className="card nu">
        <h2>Riprendi l&apos;uscita che stavi preparando?</h2>
        <p>
          Su questo dispositivo c&apos;è un&apos;uscita non ancora salvata
          {daRiprendere.titolo ? (
            <>
              : <b>{daRiprendere.titolo}</b>
            </>
          ) : null}
          {daRiprendere.data ? `, ${dataIt(daRiprendere.data)}` : ''}.
        </p>
        <div className="nu-piede">
          <button
            type="button"
            className="btn sec"
            onClick={() => {
              dimenticaNuovaUscita();
              setDaRiprendere(null);
              setCerca({});
            }}
          >
            Ricomincia da capo
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setLavoro(daRiprendere);
              setDaRiprendere(null);
              setPronto(true);
              setCerca({ passo: String(daRiprendere.passo ?? 1) });
            }}
          >
            Riprendi
          </button>
        </div>
      </div>
    );

  const passi = (
    <ol className="nu-passi" aria-label="Passi">
      {NOMI_PASSI.map((nome, i) => {
        const n = i + 1;
        const stato = n === passo ? 'on' : n < passo ? 'fatto' : '';
        return (
          <li key={nome} className={stato} aria-current={n === passo ? 'step' : undefined}>
            <span className="n">{n < passo ? '✓' : n}</span>
            <span className="nome">{nome}</span>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div className="card nu">
      <div className="nu-testa">
        <Link className="btn sec pic" to="/area/direttivo/uscite">
          ← Uscite
        </Link>
        <h2>{modifica ? `Modifica: ${esistente?.titolo ?? ''}` : 'Nuova uscita'}</h2>
        {!modifica && lavoro.partenza && (
          <span className="meta nu-salvata">Salvata su questo dispositivo: se chiudi, riprendi da qui</span>
        )}
      </div>
      {passi}
      {passo === 1 && <Passo1 l={lavoro} cambia={cambia} uscite={tutte.data ?? []} />}
      {passo === 2 && <Passo2 l={lavoro} cambia={cambia} uscite={tutte.data ?? []} errori={provato ? errori : []} />}
      {passo === 3 && <Passo3 l={lavoro} cambia={cambia} errori={provato ? errori : []} />}
      {passo === 4 && <Passo4 l={lavoro} cambia={cambia} vai={vai} modifica={modifica} />}
      {provato && errori.length > 0 && passo < 4 && <Messaggio testo={errori[0]?.[1] ?? ''} />}
      {msg && <Messaggio testo={msg} />}
      <div className="nu-piede">
        {passo > minimo && (
          <button type="button" className="btn sec" onClick={() => vai(passo - 1)}>
            Indietro
          </button>
        )}
        <span className="nu-spazio" />
        {passo < 4 ? (
          <button type="button" className="btn" onClick={() => vai(passo + 1)}>
            Avanti: {NOMI_PASSI[passo]?.toLowerCase()}
          </button>
        ) : modifica ? (
          <>
            {!!esistente?.bozza && (
              <button type="button" className="btn sec" disabled={salvo} onClick={() => void salva(true)}>
                Salva la bozza
              </button>
            )}
            <button type="button" className="btn" disabled={salvo} onClick={() => void salva(false)}>
              {esistente?.bozza ? 'Salva e pubblica' : 'Salva le modifiche'}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn sec" disabled={salvo} onClick={() => void salva(true)}>
              Salva come bozza
            </button>
            <button type="button" className="btn" disabled={salvo} onClick={() => void salva(false)}>
              Pubblica l&apos;uscita
            </button>
          </>
        )}
      </div>
      {passo === 4 && !modifica && (
        <p className="meta nu-nota">
          Pubblicata, compare subito nel calendario e i soci possono iscriversi. In bozza la vedete solo voi del
          direttivo.{' '}
          <button type="button" className="link" disabled={salvo} onClick={() => void salva(true, true)}>
            Salva come bozza e apri l&apos;editor della pagina
          </button>
        </p>
      )}
    </div>
  );
}
