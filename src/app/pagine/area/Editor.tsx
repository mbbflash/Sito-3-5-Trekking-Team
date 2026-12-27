import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef } from 'react';
import { se, useConferma } from '../../componenti/Conferma';
import { Link, useParams, useSearchParams } from 'react-router';
import type { Blocco } from '../../../shared/blocchi';
import { api, messaggioDi } from '../../api';
import { dataIt } from '../../date';
import type { EventoPubblico } from '../../tipi';
import { VistaUscita } from '../Uscita';
import { daCompletare, modello } from './editor-util';
import { EditorBlocchi, type StatoPagina } from './editor/EditorBlocchi';
import type { FunzioniStorico, VoceStorico } from './editor/storico';

// Editor della pagina di un'uscita (spec pagine-uscite): lo stesso editor delle pagine del sito, con la bozza
// separata dalla versione pubblicata (change pagine-modificabili). Si carica a parte, solo quando il direttivo lo apre.

type PaginaArchivio = { id: number; titolo: string; data: string };
type Bozza = {
  blocchi: Blocco[];
  pubblicata: boolean;
  pubblicati: Blocco[] | null;
  modifiche: boolean;
  versione: string;
  in_modifica?: { nome: string; minuti: number } | null;
};

export function Editor() {
  const { id = '' } = useParams();
  const eventi = useQuery({
    // chiave diversa da ['admin', 'eventi', true] (altro endpoint), ma sotto lo stesso prefisso per le invalidazioni
    queryKey: ['admin', 'eventi', 'tutti'],
    queryFn: () => api<EventoPubblico[]>('/api/admin/eventi?passate=1'),
  });
  const bozza = useQuery({
    // numero, come in NuovaUscita: con una stringa l'invalidazione dell'altra pagina non arrivava
    queryKey: ['bozza', Number(id)],
    queryFn: () => api<Bozza>(`/api/admin/eventi/${encodeURIComponent(id)}/bozza`),
    staleTime: 0,
    gcTime: 0,
  });
  const archivio = useQuery({
    queryKey: ['admin', 'pagine'],
    queryFn: () => api<PaginaArchivio[]>('/api/admin/pagine'),
  });
  const errore = eventi.error || bozza.error;
  if (errore)
    return (
      <div className="card">
        <p className="msg err">{messaggioDi(errore)}</p>
        <Link className="btn sec pic" to="/area/direttivo/uscite">
          ← Uscite
        </Link>
      </div>
    );
  if (!eventi.data || !bozza.data) return <div className="card vuoto-msg">Carico la pagina…</div>;
  const e = eventi.data.find((x) => String(x.id) === id);
  if (!e)
    return (
      <div className="card">
        <p className="msg err">Uscita non trovata.</p>
        <Link className="btn sec pic" to="/area/direttivo/uscite">
          ← Uscite
        </Link>
      </div>
    );
  return <Tela key={id} e={e} bozza={bozza.data} archivio={(archivio.data ?? []).filter((x) => x.id !== e.id)} />;
}

function Tela({ e, bozza, archivio }: { e: EventoPubblico; bozza: Bozza; archivio: PaginaArchivio[] }) {
  const qc = useQueryClient();
  const chiedi = useConferma();
  // versione letta dal server, per accorgersi delle modifiche di altri (come in EditorPagina)
  const versione = useRef(bozza.versione);
  const [cerca] = useSearchParams();
  const daModello = !bozza.blocchi.length;
  const iniziali = daModello ? modello(e.tipo) : bozza.blocchi;
  const blocco = cerca.get('blocco');
  const sceltoIniziale =
    blocco && /^\d+$/.test(blocco) && Number(blocco) < iniziali.length ? Number(blocco) : undefined;
  const mancano = iniziali.filter(daCompletare).length;
  const stato: StatoPagina = !bozza.pubblicata ? 'bozza' : bozza.modifiche ? 'modifiche' : 'pubblicata';
  const aggiorna = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ['admin'] }),
      qc.invalidateQueries({ queryKey: ['eventi'] }),
      qc.invalidateQueries({ queryKey: ['pagina', String(e.id)] }),
    ]);
  const storico = useMemo<FunzioniStorico>(
    () => ({
      elenco: () => api<VoceStorico[]>(`/api/admin/eventi/${e.id}/versioni`),
      leggi: async (id) => (await api<{ blocchi: Blocco[] }>(`/api/admin/versioni/${id}`)).blocchi,
      ripristina: async (id) => {
        const r = await api<{ versione: string; blocchi: Blocco[] }>(`/api/admin/versioni/${id}/ripristina`, {
          method: 'POST',
          body: { versione: versione.current },
        });
        versione.current = r.versione;
        return r.blocchi;
      },
    }),
    [e.id],
  );
  return (
    <EditorBlocchi
      chiave={'uscita:' + e.id}
      storico={storico}
      inModifica={bozza.in_modifica}
      titolo={e.titolo}
      indietro={{ a: '/area/direttivo/uscite', testo: 'Uscite' }}
      sito={false}
      evento={e}
      iniziali={iniziali}
      pubblicati={bozza.pubblicata ? bozza.pubblicati : null}
      statoIniziale={stato}
      daSalvare={daModello}
      sceltoIniziale={sceltoIniziale}
      messaggioIniziale={
        mancano
          ? `${daModello ? 'Modello pronto. ' : ''}${mancano === 1 ? '1 testo da completare, segnato' : `${mancano} testi da completare, segnati`} in arancione: clicca sul testo e scrivi al posto dei puntini «…».`
          : daModello
            ? 'Modello pronto: clicca su un testo per scriverci, su una foto per cambiarla.'
            : 'Scegli un blocco per modificarlo. Le modifiche si salvano da sole nella bozza.'
      }
      salva={async (blocchi) => {
        const r = await api<{ versione: string; modifiche: boolean }>(`/api/admin/eventi/${e.id}/pagina/bozza`, {
          method: 'PUT',
          body: { blocchi, versione: versione.current },
        });
        versione.current = r.versione;
        return r;
      }}
      pubblica={async (nota) => {
        const r = await api<{ versione: string }>(`/api/admin/eventi/${e.id}/pagina/pubblica`, {
          method: 'POST',
          body: { versione: versione.current, nota },
        });
        versione.current = r.versione;
        await aggiorna();
      }}
      scarta={async () => {
        await api(`/api/admin/eventi/${e.id}/pagina/scarta`, {
          method: 'POST',
          body: { versione: versione.current },
        });
        const n = await api<Bozza>(`/api/admin/eventi/${e.id}/bozza`);
        versione.current = n.versione;
        return n.blocchi;
      }}
      altro={({ sostituisci, avvisa, online, tolta }) => (
        <>
          <label className="ed-menu-scelta">
            <span>Riusa una pagina già fatta</span>
            <select
              value=""
              aria-label="Riusa una pagina già fatta"
              onChange={(ev) => {
                const valore = ev.target.value;
                if (!valore) return;
                void chiedi({
                  titolo: 'Copiare qui testi e foto della pagina scelta?',
                  testo:
                    'Il contenuto attuale della bozza viene sostituito; subito dopo puoi tornare indietro con Annulla.',
                  conferma: 'Copia la pagina',
                })
                  .then((ok) => (ok ? api<Bozza>(`/api/admin/eventi/${valore}/bozza`) : null))
                  .then((b) => {
                    if (!b) return;
                    sostituisci(b.blocchi);
                    avvisa('Pagina copiata: aggiorna i dettagli. Se ti sei sbagliato premi Annulla.');
                  })
                  .catch((err: unknown) => avvisa(messaggioDi(err)));
              }}
            >
              <option value="">Scegli la pagina…</option>
              {archivio.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.titolo} – {dataIt(x.data)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() =>
              void chiedi({
                titolo: 'Ricominciare dal modello vuoto?',
                testo:
                  'Il contenuto attuale della bozza viene sostituito; subito dopo puoi tornare indietro con Annulla.',
                conferma: 'Ricomincia',
              }).then(se(() => sostituisci(modello(e.tipo))))
            }
          >
            Ricomincia dal modello vuoto
          </button>
          {online && (
            <button
              type="button"
              onClick={async () => {
                const ok = await chiedi({
                  titolo: 'Togliere la pagina dal sito?',
                  testo: 'Chi apre l’evento non la vede più. Resta qui come bozza e puoi ripubblicarla.',
                  conferma: 'Togli dal sito',
                });
                if (!ok) return;
                void api(`/api/admin/eventi/${e.id}/pagina/nascondi`, { method: 'POST' })
                  .then(() => {
                    tolta();
                    return aggiorna();
                  })
                  .then(() => avvisa('Pagina tolta dal sito: la vede solo il direttivo.'))
                  .catch((err: unknown) => avvisa(messaggioDi(err)));
              }}
            >
              Togli la pagina dal sito
            </button>
          )}
        </>
      )}
      testata={
        <div className="ve-hero">
          <h1>{e.titolo}</h1>
          <p>
            {dataIt(e.data)}
            {e.ora ? ', ore ' + e.ora : ''}
            {e.ritrovo ? ', ritrovo: ' + e.ritrovo : ''}
          </p>
        </div>
      }
      anteprima={(blocchi) => <VistaUscita e={{ ...e, pagina_pubblicata: 1 }} blocchi={blocchi} />}
    />
  );
}
