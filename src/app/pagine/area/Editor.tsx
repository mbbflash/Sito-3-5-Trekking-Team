import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useBlocker, useHref, useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ICONE_OK, type Blocco } from '../../../shared/blocchi';
import { esc, formatta, urlFoto } from '../../../shared/formatta';
import { ErroreApi, api } from '../../api';
import { Grafica, Icona } from '../../componenti/Icona';
import { dataIt } from '../../date';
import type { EventoPubblico } from '../../tipi';
import { NOMI_BLOCCO, TIPI_AGG, caricaFoto, inMd, modello, nuovoBlocco, type TipoBlocco } from './editor-util';

// Editor a blocchi delle pagine delle uscite (spec pagine-uscite, change migrazione-stack task 3.7).
// Stesso comportamento di editorPagina del sito storico. Si carica a parte, solo quando il direttivo lo apre.

type Voce = { id: number; b: Blocco };
type PaginaArchivio = { id: number; titolo: string; data: string };
type Bozza = { blocchi: Blocco[]; pubblicata: boolean };

let contatore = 0;
const conId = (bl: Blocco[]): Voce[] => bl.map((b) => ({ id: ++contatore, b }));
const messaggioDi = (e: unknown) => (e instanceof Error ? e.message : 'Errore di rete');
const ICONE_SCELTA = ICONE_OK.filter(Boolean);

export function Editor() {
  const { id = '' } = useParams();
  const eventi = useQuery({
    queryKey: ['admin', 'eventi', true],
    queryFn: () => api<EventoPubblico[]>('/api/admin/eventi-tutti'),
  });
  const bozza = useQuery({
    queryKey: ['bozza', id],
    queryFn: () => api<Bozza>(`/api/admin/eventi/${id}/bozza`),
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

type Azioni = {
  e: EventoPubblico;
  cambia: (id: number, campi: Record<string, unknown>) => void;
  sposta: (da: number, a: number) => void;
  duplica: (i: number) => void;
  elimina: (i: number) => void;
  aggiungi: (pos: number, tipo: TipoBlocco) => void;
  apriIcone: (id: number, el: HTMLElement) => void;
  carica: (id: number, files: FileList | null) => void;
  menu: number | null;
  setMenu: (n: number | null) => void;
  avvisa: (t: string) => void;
};

function Tela({ e, bozza, archivio }: { e: EventoPubblico; bozza: Bozza; archivio: PaginaArchivio[] }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const hrefPagina = useHref(`/uscite/${e.id}`);
  const daModello = !bozza.blocchi.length;
  const [bl, setBl] = useState<Voce[]>(() => conId(daModello ? modello(e.tipo) : bozza.blocchi));
  const [pub, setPub] = useState(bozza.pubblicata);
  const [modificato, setModificato] = useState(daModello);
  const [stato, setStato] = useState<{ testo: string; link?: boolean }>({
    testo: daModello
      ? 'Modello pronto: clicca su un testo per scriverci, su una foto per cambiarla.'
      : 'Clicca su un blocco per modificarlo.',
  });
  const [scelto, setScelto] = useState<number | null>(null);
  const [menu, setMenu] = useState<number | null>(null);
  const [icone, setIcone] = useState<{ id: number; x: number; y: number } | null>(null);
  const daFocalizzare = useRef<number | null>(null);
  const tela = useRef<HTMLDivElement>(null);

  const segna = () => {
    setModificato(true);
    setStato({ testo: 'Modifiche non salvate' });
  };
  const avvisa = (testo: string) => setStato({ testo });
  const sostituisci = (nuovi: Blocco[]) => {
    setBl(conId(nuovi));
    setScelto(null);
    segna();
  };

  // uscita con modifiche non salvate: conferma sia dentro il sito sia chiudendo la scheda
  const blocco = useBlocker(({ currentLocation, nextLocation }) => {
    return modificato && currentLocation.pathname !== nextLocation.pathname;
  });
  useEffect(() => {
    if (blocco.state !== 'blocked') return;
    if (confirm('Ci sono modifiche non salvate. Uscire lo stesso?')) blocco.proceed();
    else blocco.reset();
  }, [blocco]);
  useEffect(() => {
    if (!modificato) return;
    const avviso = (ev: BeforeUnloadEvent) => ev.preventDefault();
    addEventListener('beforeunload', avviso);
    return () => removeEventListener('beforeunload', avviso);
  }, [modificato]);

  useEffect(() => {
    const id = daFocalizzare.current;
    if (id === null) return;
    daFocalizzare.current = null;
    tela.current
      ?.querySelector<HTMLElement>(`[data-voce="${id}"] [contenteditable], [data-voce="${id}"] input`)
      ?.focus();
  }, [bl]);

  const az: Azioni = {
    e,
    cambia: (id, campi) => {
      setBl((p) => p.map((v) => (v.id === id ? { ...v, b: { ...v.b, ...campi } as Blocco } : v)));
      segna();
    },
    sposta: (da, a) => {
      if (a < 0 || a >= bl.length) return;
      setBl((p) => arrayMove(p, da, a));
      segna();
    },
    duplica: (i) => {
      setBl((p) => {
        const v = p[i];
        if (!v) return p;
        const copia = { id: ++contatore, b: structuredClone(v.b) };
        return [...p.slice(0, i + 1), copia, ...p.slice(i + 1)];
      });
      segna();
    },
    elimina: (i) => {
      if (!confirm('Eliminare questo blocco?')) return;
      setBl((p) => p.filter((_, k) => k !== i));
      segna();
    },
    aggiungi: (pos, tipo) => {
      const nuovo = { id: ++contatore, b: nuovoBlocco(tipo) };
      daFocalizzare.current = nuovo.id;
      setBl((p) => [...p.slice(0, pos), nuovo, ...p.slice(pos)]);
      setScelto(nuovo.id);
      setMenu(null);
      segna();
    },
    apriIcone: (id, el) => {
      const r = el.getBoundingClientRect();
      setIcone({ id, x: Math.max(8, Math.min(r.left, innerWidth - 300)), y: r.bottom + 4 });
    },
    carica: (id, lista) => {
      const files = [...(lista ?? [])];
      if (!files.length) return;
      avvisa(`Carico ${files.length} foto…`);
      void (async () => {
        try {
          for (const f of files) {
            const url = await caricaFoto(f);
            setBl((p) =>
              p.map((v) => {
                if (v.id !== id) return v;
                if (v.b.tipo === 'foto') return { ...v, b: { ...v.b, url } };
                if (v.b.tipo === 'galleria')
                  return { ...v, b: { ...v.b, foto: [...v.b.foto, { url, didascalia: '' }] } };
                return v;
              }),
            );
          }
          setModificato(true);
          avvisa('Foto caricate. Ricordati di salvare.');
        } catch (err) {
          avvisa(messaggioDi(err));
        }
      })();
    },
    menu,
    setMenu,
    avvisa,
  };

  const sensori = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const trascinato = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const da = bl.findIndex((v) => v.id === active.id),
      a = bl.findIndex((v) => v.id === over.id);
    if (da < 0 || a < 0) return;
    setBl(arrayMove(bl, da, a));
    segna();
  };

  const riusa = async (valore: string) => {
    if (!valore) return;
    if (valore === '__modello') {
      if (confirm('Ricominciare dal modello vuoto? Il contenuto attuale verrà sostituito.'))
        sostituisci(modello(e.tipo));
      return;
    }
    if (!confirm('Copiare qui testi e foto della pagina scelta? Il contenuto attuale verrà sostituito.')) return;
    try {
      sostituisci((await api<Bozza>(`/api/admin/eventi/${valore}/bozza`)).blocchi);
      avvisa('Pagina copiata: aggiorna i dettagli e salva.');
    } catch (err) {
      avvisa(messaggioDi(err));
    }
  };

  const salva = async () => {
    avvisa('Salvo…');
    try {
      const r = await api<{ blocchi: Blocco[] }>(`/api/admin/eventi/${e.id}/pagina`, {
        method: 'POST',
        body: { blocchi: bl.map((v) => v.b), pubblicata: pub },
      });
      setBl(conId(r.blocchi));
      setModificato(false);
      setStato({ testo: pub ? 'Salvato e pubblicato.' : 'Salvato come bozza.', link: true });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin'] }),
        qc.invalidateQueries({ queryKey: ['eventi'] }),
        qc.invalidateQueries({ queryKey: ['pagina', String(e.id)] }),
      ]);
    } catch (err) {
      avvisa(err instanceof ErroreApi ? err.message : messaggioDi(err));
    }
  };

  const voceScelta = bl.find((v) => v.id === scelto);
  return (
    <>
      <div className="ve-barra">
        <button className="btn sec pic" onClick={() => navigate('/area/direttivo/uscite')}>
          ← Uscite
        </button>
        <b className="ve-titolo">{e.titolo}</b>
        <select
          value=""
          aria-label="Copia testi e foto da un'altra pagina"
          title="Copia testi e foto da una pagina già fatta"
          onChange={(ev) => void riusa(ev.target.value)}
        >
          <option value="">Copia da un'altra pagina…</option>
          {archivio.map((x) => (
            <option key={x.id} value={x.id}>
              {x.titolo} – {dataIt(x.data)}
            </option>
          ))}
          <option value="__modello">Ricomincia dal modello vuoto</option>
        </select>
        <label className="check ve-pub">
          <input
            type="checkbox"
            role="switch"
            checked={pub}
            onChange={(ev) => {
              setPub(ev.target.checked);
              segna();
            }}
          />{' '}
          Visibile sul sito
        </label>
        <button className="btn pic" onClick={() => void salva()}>
          Salva
        </button>
        <span className="meta ve-stato" role="status">
          {stato.testo}{' '}
          {stato.link && (
            <a href={hrefPagina} target="_blank" rel="noopener">
              Apri la pagina
            </a>
          )}
        </span>
      </div>
      <div className="ve-pagina">
        <div className="ve-hero">
          <h1>{e.titolo}</h1>
          <p>
            {dataIt(e.data)}
            {e.ora ? ', ore ' + e.ora : ''}
            {e.ritrovo ? ', ritrovo: ' + e.ritrovo : ''}
          </p>
        </div>
        <div
          className="blocchi ve-blocchi"
          ref={tela}
          onMouseDown={(ev) => {
            const v = (ev.target as Element).closest<HTMLElement>('[data-voce]');
            if (v) setScelto(Number(v.dataset.voce));
          }}
          onFocus={(ev) => {
            const v = (ev.target as Element).closest<HTMLElement>('[data-voce]');
            if (v) setScelto(Number(v.dataset.voce));
          }}
        >
          <DndContext sensors={sensori} collisionDetection={closestCenter} onDragEnd={trascinato}>
            <SortableContext items={bl.map((v) => v.id)} strategy={verticalListSortingStrategy}>
              {bl.map((v, i) => (
                <VoceBlocco key={v.id} v={v} i={i} totale={bl.length} scelto={v.id === scelto} az={az}>
                  {voceScelta === v && ['testo', 'titolo', 'riquadro'].includes(v.b.tipo) && (
                    <BarraFormato v={v} az={az} />
                  )}
                </VoceBlocco>
              ))}
            </SortableContext>
          </DndContext>
          <div className="ve-fine">
            <Aggiunta pos={bl.length} az={az} grande />
          </div>
        </div>
      </div>
      {icone && (
        <SceltaIcona
          {...icone}
          chiudi={() => setIcone(null)}
          scegli={(nome) => {
            az.cambia(icone.id, { icona: nome });
            setIcone(null);
          }}
        />
      )}
    </>
  );
}

function Aggiunta({ pos, az, grande, sotto }: { pos: number; az: Azioni; grande?: boolean; sotto?: boolean }) {
  const aperto = az.menu === pos;
  return (
    <div className="ve-agg">
      <button
        type="button"
        className={grande ? 'btn sec ve-piu-grande' : 've-piu'}
        aria-expanded={aperto}
        aria-label={grande ? undefined : 'Aggiungi un blocco qui sotto'}
        title={sotto ? 'Aggiungi un blocco qui sotto' : undefined}
        onClick={() => az.setMenu(aperto ? null : pos)}
      >
        {grande ? '+ Aggiungi un blocco' : '+ sotto'}
      </button>
      {aperto && (
        <div className="ve-menu" role="menu">
          {TIPI_AGG.map(([t, n]) => (
            <button key={t} type="button" role="menuitem" onClick={() => az.aggiungi(pos, t)}>
              {n}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function VoceBlocco({
  v,
  i,
  totale,
  scelto,
  az,
  children,
}: {
  v: Voce;
  i: number;
  totale: number;
  scelto: boolean;
  az: Azioni;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: v.id,
  });
  const stile: CSSProperties = { transform: CSS.Translate.toString(transform), transition };
  return (
    <div
      ref={setNodeRef}
      style={stile}
      className={'ve-b' + (scelto ? ' scelto' : '') + (isDragging ? ' ve-sposto' : '')}
      data-voce={v.id}
    >
      <div className="ve-strumenti">
        <span className="ve-nome">{NOMI_BLOCCO[v.b.tipo] ?? ''}</span>
        <span
          className="ve-maniglia"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label="Trascina per spostare"
          title="Trascina per spostare"
        >
          ⠿
        </span>
        <button
          type="button"
          title="Sposta su"
          aria-label="Sposta su"
          disabled={i === 0}
          onClick={() => az.sposta(i, i - 1)}
        >
          ↑
        </button>
        <button
          type="button"
          title="Sposta giù"
          aria-label="Sposta giù"
          disabled={i === totale - 1}
          onClick={() => az.sposta(i, i + 1)}
        >
          ↓
        </button>
        <button type="button" title="Duplica" aria-label="Duplica" onClick={() => az.duplica(i)}>
          ⧉
        </button>
        <button type="button" title="Elimina" aria-label="Elimina" onClick={() => az.elimina(i)}>
          ✕
        </button>
        <span className="ve-agg-sotto">
          <Aggiunta pos={i + 1} az={az} sotto />
        </span>
      </div>
      {children}
      <Contenuto v={v} az={az} />
    </div>
  );
}

/** Testo modificabile sul posto: React non lo ridisegna mentre si scrive, il contenuto torna nello stato con onTesto. */
function Scrivibile({
  html,
  md,
  onTesto,
  vuoto,
  className,
  tag = 'div',
}: {
  html: string;
  md?: boolean;
  onTesto: (t: string) => void;
  vuoto?: string;
  className?: string;
  tag?: 'div' | 'span' | 'figcaption';
}) {
  const [iniziale] = useState(html);
  const Tag = tag;
  return (
    <Tag
      className={className}
      contentEditable={md ? true : 'plaintext-only'}
      suppressContentEditableWarning
      role="textbox"
      aria-multiline={md ? true : undefined}
      aria-label={vuoto}
      data-md={md ? '1' : undefined}
      data-vuoto={vuoto}
      dangerouslySetInnerHTML={{ __html: iniziale }}
      onInput={(ev) => {
        const el = ev.currentTarget;
        onTesto(md ? inMd(el) : el.innerText.replace(/\n+/g, ' ').trim());
      }}
      onPaste={(ev) => {
        ev.preventDefault();
        document.execCommand('insertText', false, ev.clipboardData.getData('text/plain'));
      }}
    />
  );
}

const classi = (b: { allinea?: string; dim?: string }) =>
  [b.allinea && 'al-' + b.allinea, b.dim && 'dim-' + b.dim].filter(Boolean).join(' ');

function Scelte({ voci, attiva, scegli }: { voci: [string, string][]; attiva: string; scegli: (k: string) => void }) {
  return (
    <div className="ve-scelte">
      {voci.map(([k, n]) => (
        <button
          key={k}
          type="button"
          className={attiva === k ? 'on' : ''}
          aria-pressed={attiva === k}
          onClick={() => scegli(k)}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function BottoneIcona({ v, icona, az, sfondo }: { v: Voce; icona: string; az: Azioni; sfondo?: boolean }) {
  return (
    <button
      type="button"
      className={'ve-ico-btn' + (icona ? '' : ' vuoto')}
      title="Scegli un'icona"
      aria-label="Scegli un'icona"
      style={sfondo ? { background: 'transparent' } : undefined}
      onClick={(ev) => az.apriIcone(v.id, ev.currentTarget)}
    >
      {icona ? <Icona nome={icona} /> : '+'}
    </button>
  );
}

function SceltaFile({
  v,
  az,
  multipla,
  children,
  className,
}: {
  v: Voce;
  az: Azioni;
  multipla?: boolean;
  children: ReactNode;
  className: string;
}) {
  return (
    <label className={className}>
      {children}
      <input
        type="file"
        accept="image/*"
        multiple={multipla}
        hidden
        onChange={(ev) => {
          az.carica(v.id, ev.target.files);
          ev.target.value = '';
        }}
      />
    </label>
  );
}

function Contenuto({ v, az }: { v: Voce; az: Azioni }) {
  const b = v.b;
  const cambia = (campi: Record<string, unknown>) => az.cambia(v.id, campi);
  switch (b.tipo) {
    case 'titolo':
      return (
        <h2
          className={classi(b)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: b.allinea === 'centro' ? 'center' : b.allinea === 'destra' ? 'flex-end' : undefined,
          }}
        >
          <BottoneIcona v={v} icona={b.icona} az={az} />
          <Scrivibile tag="span" html={esc(b.testo)} vuoto="Titolo" onTesto={(testo) => cambia({ testo })} />
        </h2>
      );
    case 'testo':
      return (
        <Scrivibile
          md
          className={('ve-testo ' + classi(b)).trim()}
          html={b.testo ? formatta(b.testo) : ''}
          vuoto="Scrivi qui…"
          onTesto={(testo) => cambia({ testo })}
        />
      );
    case 'riquadro':
      return (
        <>
          <Scelte
            voci={[
              ['info', 'Informazione'],
              ['attenzione', 'Attenzione'],
              ['consiglio', 'Consiglio'],
            ]}
            attiva={b.stile || 'info'}
            scegli={(stile) => {
              const icona =
                !b.icona || ['info', 'attenzione', 'idea'].includes(b.icona)
                  ? ({ info: 'info', attenzione: 'attenzione', consiglio: 'idea' } as Record<string, string>)[stile]
                  : b.icona;
              cambia({ stile, icona });
            }}
          />
          <div className={`riq riq-${b.stile || 'info'}`}>
            <BottoneIcona v={v} icona={b.icona} az={az} sfondo />
            <Scrivibile
              md
              className="ve-testo"
              html={b.testo ? formatta(b.testo) : ''}
              vuoto="Scrivi il testo del riquadro…"
              onTesto={(testo) => cambia({ testo })}
            />
          </div>
        </>
      );
    case 'grafica':
      return (
        <>
          <Scelte
            voci={[
              ['montagne', 'Montagne'],
              ['sentiero', 'Sentiero'],
              ['bosco', 'Bosco'],
              ['segnavia', 'Segnavia'],
            ]}
            attiva={b.nome}
            scegli={(nome) => cambia({ nome })}
          />
          <Grafica nome={b.nome} />
        </>
      );
    case 'foto':
      return (
        <figure>
          {b.url ? <img src={urlFoto(b.url)} alt="" /> : <div className="ve-vuota">Nessuna foto</div>}
          <SceltaFile v={v} az={az} className="btn sec pic ve-cambia">
            {b.url ? 'Cambia foto' : 'Scegli la foto'}
          </SceltaFile>
          <Scrivibile
            tag="figcaption"
            html={esc(b.didascalia)}
            vuoto="Aggiungi una didascalia (facoltativa)"
            onTesto={(didascalia) => cambia({ didascalia })}
          />
        </figure>
      );
    case 'galleria':
      return (
        <div className="galleria">
          {b.foto.map((f, j) => (
            <div className="ve-g" key={f.url + j}>
              <img src={urlFoto(f.url)} alt="" />
              <button
                type="button"
                title="Togli foto"
                aria-label="Togli foto"
                onClick={() => cambia({ foto: b.foto.filter((_, k) => k !== j) })}
              >
                ✕
              </button>
            </div>
          ))}
          <SceltaFile v={v} az={az} multipla className="ve-g ve-g-agg">
            + Aggiungi foto
          </SceltaFile>
        </div>
      );
    case 'pulsante':
      return (
        <>
          <p>
            <Scrivibile
              tag="span"
              className="btn"
              html={esc(b.testo || 'Apri')}
              vuoto="Testo del pulsante"
              onTesto={(testo) => cambia({ testo })}
            />
          </p>
          <div className="ve-url">
            <span>Link del pulsante:</span>
            <input
              type="url"
              aria-label="Link del pulsante"
              value={b.url}
              placeholder="https://… (se vuoto il pulsante non compare)"
              onChange={(ev) => cambia({ url: ev.target.value })}
            />
          </div>
        </>
      );
    case 'dati': {
      const e = az.e;
      const fissi: [string, unknown][] = [
        ['Difficoltà', e.difficolta],
        ['Lunghezza', e.km && e.km + ' km'],
        ['Dislivello', e.dislivello && e.dislivello + ' m'],
      ];
      const campi: ['durata' | 'quota_max' | 'quota_min', string, string][] = [
        ['durata', 'Durata', '4,30 h'],
        ['quota_max', 'Quota massima (m)', '1335'],
        ['quota_min', 'Quota minima (m)', '1040'],
      ];
      return (
        <dl className="scheda-dati">
          {fissi.map(([a, val]) => (
            <div key={a} title="Si cambia da Modifica dati">
              <dt>{a}</dt>
              <dd>{val ? String(val) : '–'}</dd>
            </div>
          ))}
          {campi.map(([k, a, ph]) => (
            <div key={k}>
              <dt>{a}</dt>
              <dd>
                <input
                  className="ve-dato"
                  aria-label={a}
                  value={b[k]}
                  placeholder={ph}
                  onChange={(ev) => cambia({ [k]: ev.target.value })}
                />
              </dd>
            </div>
          ))}
        </dl>
      );
    }
    default:
      return <hr className="sep" />;
  }
}

/** Barra di formattazione: agisce sul testo selezionato nel blocco scelto. */
function BarraFormato({ v, az }: { v: Voce; az: Azioni }) {
  const [link, setLink] = useState(false);
  const [url, setUrl] = useState('');
  const salvata = useRef<Range | null>(null);
  const soloTitolo = v.b.tipo === 'titolo';

  const editabile = (n: Node | null | undefined) =>
    (n instanceof Element ? n : n?.parentElement)?.closest<HTMLElement>('[data-md]') ?? null;
  const notifica = (el: HTMLElement | null) => el?.dispatchEvent(new Event('input', { bubbles: true }));

  const comando = (cmd: string) => {
    const el = editabile(getSelection()?.anchorNode);
    if (!el) {
      az.avvisa('Clicca prima dentro un testo.');
      return;
    }
    if (cmd === 'hilite' || cmd === 'rosso') {
      document.execCommand('styleWithCSS', false, 'true');
      document.execCommand(
        cmd === 'hilite' ? 'hiliteColor' : 'foreColor',
        false,
        cmd === 'hilite' ? '#fbe7a6' : '#730b2d',
      );
      document.execCommand('styleWithCSS', false, 'false');
    } else if (cmd === 'removeFormat') {
      document.execCommand('removeFormat');
      document.execCommand('unlink');
    } else document.execCommand(cmd);
    notifica(el);
  };
  const blocco = (k: 'allinea' | 'dim', val: string) => {
    if (k === 'dim' && v.b.tipo !== 'testo') {
      az.avvisa('La dimensione vale per i blocchi di testo.');
      return;
    }
    if (v.b.tipo !== 'testo' && v.b.tipo !== 'titolo') {
      az.avvisa("L'allineamento vale per testi e titoli.");
      return;
    }
    az.cambia(v.id, { [k]: val });
  };
  const apriLink = () => {
    const s = getSelection();
    if (!s || !s.rangeCount || s.isCollapsed || !editabile(s.anchorNode)) {
      az.avvisa('Seleziona prima le parole da collegare.');
      return;
    }
    salvata.current = s.getRangeAt(0).cloneRange();
    setUrl('');
    setLink(true);
  };
  const collega = () => {
    const u = url.trim();
    if (!/^https:\/\//.test(u)) {
      az.avvisa('Il link deve iniziare con https://');
      return;
    }
    const r = salvata.current;
    if (!r) return;
    const s = getSelection();
    s?.removeAllRanges();
    s?.addRange(r);
    document.execCommand('createLink', false, u);
    notifica(editabile(r.startContainer));
    setLink(false);
  };
  const Bottone = ({ cmd, titolo, children }: { cmd: string; titolo: string; children: ReactNode }) => (
    <button
      type="button"
      className="ve-f"
      data-cmd={cmd}
      title={titolo}
      aria-label={titolo}
      onMouseDown={(ev) => ev.preventDefault()}
      onClick={() => comando(cmd)}
    >
      {children}
    </button>
  );
  const Blk = ({
    k,
    val,
    titolo,
    children,
    style,
  }: {
    k: 'allinea' | 'dim';
    val: string;
    titolo: string;
    children: ReactNode;
    style?: CSSProperties;
  }) => (
    <button
      type="button"
      className="ve-f"
      data-blk={`${k}:${val}`}
      title={titolo}
      aria-label={titolo}
      style={style}
      onMouseDown={(ev) => ev.preventDefault()}
      onClick={() => blocco(k, val)}
    >
      {children}
    </button>
  );
  return (
    <div
      className={'ve-formato' + (soloTitolo ? ' solo-titolo' : '')}
      aria-label="Formattazione del testo"
      role="toolbar"
    >
      <Bottone cmd="bold" titolo="Grassetto">
        <b>G</b>
      </Bottone>
      <Bottone cmd="italic" titolo="Corsivo">
        <i>C</i>
      </Bottone>
      <Bottone cmd="underline" titolo="Sottolineato">
        <u>S</u>
      </Bottone>
      <Bottone cmd="hilite" titolo="Evidenzia">
        <mark style={{ background: '#fbe7a6', padding: '0 3px' }}>ab</mark>
      </Bottone>
      <Bottone cmd="rosso" titolo="Testo bordeaux">
        <span style={{ color: 'var(--primario)', fontWeight: 700 }}>A</span>
      </Bottone>
      <Bottone cmd="insertUnorderedList" titolo="Elenco puntato">
        •≡
      </Bottone>
      <button
        type="button"
        className="ve-f"
        id="veLink"
        title="Collega le parole selezionate a un indirizzo"
        onMouseDown={(ev) => ev.preventDefault()}
        onClick={apriLink}
      >
        Link
      </button>
      <Bottone cmd="removeFormat" titolo="Togli la formattazione">
        ⌫
      </Bottone>
      <span className="ve-sep" />
      <Blk k="allinea" val="" titolo="Allinea a sinistra">
        ⇤
      </Blk>
      <Blk k="allinea" val="centro" titolo="Centra">
        ↔
      </Blk>
      <Blk k="dim" val="piccolo" titolo="Testo piccolo" style={{ fontSize: '.8em' }}>
        A
      </Blk>
      <Blk k="dim" val="" titolo="Testo normale">
        A
      </Blk>
      <Blk k="dim" val="grande" titolo="Testo grande" style={{ fontSize: '1.2em' }}>
        A
      </Blk>
      {link && (
        <div className="ve-link">
          <input
            type="url"
            aria-label="Indirizzo del link"
            placeholder="https://…"
            value={url}
            autoFocus
            onChange={(ev) => setUrl(ev.target.value)}
            onKeyDown={(ev) => ev.key === 'Enter' && collega()}
          />
          <button type="button" className="btn pic" onClick={collega}>
            Collega
          </button>
          <button type="button" className="btn sec pic" onClick={() => setLink(false)}>
            Annulla
          </button>
        </div>
      )}
    </div>
  );
}

function SceltaIcona({
  x,
  y,
  chiudi,
  scegli,
}: {
  x: number;
  y: number;
  chiudi: () => void;
  scegli: (n: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const fuori = (ev: MouseEvent) => {
      if (!ref.current?.contains(ev.target as Node)) chiudi();
    };
    const esc = (ev: KeyboardEvent) => ev.key === 'Escape' && chiudi();
    document.addEventListener('mousedown', fuori);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', fuori);
      document.removeEventListener('keydown', esc);
    };
  }, [chiudi]);
  return (
    <div
      className="ve-picker"
      ref={ref}
      role="dialog"
      aria-label="Scegli un'icona"
      style={{ position: 'fixed', left: x, top: y }}
    >
      <button type="button" title="Nessuna icona" aria-label="Nessuna icona" onClick={() => scegli('')}>
        ✕
      </button>
      {ICONE_SCELTA.map((n) => (
        <button key={n} type="button" title={n} aria-label={n} onClick={() => scegli(n)}>
          <Icona nome={n} />
        </button>
      ))}
    </div>
  );
}
