import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useConferma } from '../../../componenti/Conferma';
import { CON_POPOVER, useMenuSopra } from '../../../componenti/menuSopra';
import { createPortal } from 'react-dom';
import { Link, useBlocker } from 'react-router';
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
import { type Blocco } from '../../../../shared/blocchi';
import { confronta, riassunto } from '../../../../shared/confronto-blocchi';
import { controllaPagina, nonSalvati } from '../../../../shared/controlli-pagina';
import { ErroreApi, messaggioDi } from '../../../api';
import { Blocchi } from '../../../componenti/Blocchi';
import { BloccoSito, usciteInCima } from '../../../componenti/BlocchiSito';
import { Modale } from '../../../componenti/Pagina';
import { caricaFoto, daCompletare } from '../editor-util';
import { nomeBlocco, nuovoDa, type VoceCatalogo } from './catalogo';
import { BarraFormato, Contenuto, SceltaIcona, type AzioniInline } from './inline';
import { PannelloAggiungi, PannelloImpostazioni } from './pannelli';
import { quandoRoma } from '../../../date';
import { socioQui } from '../../../pwa/area-offline';
import { leggiTesto, PREFISSO_BOZZA, salvaTesto, togliDalDispositivo } from '../../../pwa/dispositivo';
import { nuovoId, useStoria, type Voce } from './stato';
import { ElencoConfronto, PannelloStorico, type FunzioniStorico } from './storico';
import { useBloccaScorrimento } from '../../../componenti/bloccaScorrimento';
import { FinestraNativa } from '../../../componenti/finestra';

// Editor comune delle pagine del sito e delle pagine delle uscite (change pagine-modificabili, spec pagine-sito e
// pagine-uscite): la pagina com'è, con barra in alto (stato, Annulla/Ripeti, Telefono/Computer, salvataggio
// automatico, Anteprima, Pubblica), pannello Aggiungi a sinistra e Impostazioni del blocco a destra.
// Storico delle versioni, nota alla pubblicazione e avviso di modifica in corso: change storico-pagine.

/** Blocchi che si modificano direttamente sulla pagina, come nell'editor delle uscite di prima. */
const SUL_POSTO = ['titolo', 'testo', 'riquadro', 'grafica', 'foto', 'galleria', 'pulsante', 'dati', 'separatore'];
/** Blocchi a tutta larghezza nella pagina del sito. */
const LARGHI = ['intestazione', 'fascia'];
const RITARDO_SALVATAGGIO = 3000;
const oraDi = (d = new Date()) => d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

export type StatoPagina = 'pubblicata' | 'modifiche' | 'bozza';
type Salvataggio =
  | { stato: 'ok'; ora?: string }
  | { stato: 'attesa' | 'salvo' }
  | { stato: 'offline' | 'errore'; testo: string }
  | { stato: 'conflitto'; testo: string };

export type PropsEditor = {
  /** chiave della bozza di riserva su questo dispositivo, se il salvataggio non arriva al server */
  chiave: string;
  titolo: string;
  indietro: { a: string; testo: string };
  sito: boolean;
  iniziali: Blocco[];
  pubblicati: Blocco[] | null;
  statoIniziale: StatoPagina;
  /** il primo salvataggio parte subito (pagina nuova creata dal modello) */
  daSalvare?: boolean;
  messaggioIniziale?: string;
  /** posizione del blocco da scegliere all'apertura (link "testi da completare") */
  sceltoIniziale?: number;
  salva: (bl: Blocco[]) => Promise<{ modifiche: boolean }>;
  /** nota facoltativa per lo storico delle versioni */
  pubblica: (nota: string, blocchi: Blocco[]) => Promise<void>;
  /** versioni pubblicate della pagina, per il pannello Storico */
  storico?: FunzioniStorico;
  /** un altro membro del direttivo ha salvato la bozza da poco */
  inModifica?: { nome: string; minuti: number } | null;
  scarta?: () => Promise<Blocco[]>;
  originale?: () => Promise<Blocco[]>;
  /** voci in più del menu "Altro" (riuso di un'altra pagina, modello...) */
  altro?: (az: {
    sostituisci: (bl: Blocco[]) => void;
    avvisa: (t: string) => void;
    /** la pagina è sul sito adesso */
    online: boolean;
    /** la pagina è appena stata tolta dal sito: torna una bozza */
    tolta: () => void;
  }) => ReactNode;
  /** la pagina come la vedrà il visitatore */
  anteprima: (bl: Blocco[]) => ReactNode;
  /** parte fissa sopra i blocchi nella tela (menu del sito, intestazione dell'uscita) */
  testata: ReactNode;
  evento?: AzioniInline['e'];
};

export function EditorBlocchi(p: PropsEditor) {
  const storia = useStoria(p.iniziali);
  const chiedi = useConferma();
  const { voci, applica } = storia;
  const [scelto, setScelto] = useState<number | null>(() =>
    p.sceltoIniziale === undefined ? null : (voci[p.sceltoIniziale]?.id ?? null),
  );
  const [vista, setVista] = useState<'computer' | 'telefono'>(() =>
    matchMedia('(max-width: 900px)').matches ? 'telefono' : 'computer',
  );
  const [foglio, setFoglio] = useState<'aggiungi' | 'impostazioni' | null>(null);
  const [posizione, setPosizione] = useState<number | null>(null);
  const [avviso, setAvviso] = useState(p.messaggioIniziale ?? '');
  const [salvataggio, setSalvataggio] = useState<Salvataggio>({ stato: 'ok' });
  const [statoPagina, setStatoPagina] = useState<StatoPagina>(p.statoIniziale);
  const [pubblicati, setPubblicati] = useState(p.pubblicati);
  const [apri, setApri] = useState<'anteprima' | 'pubblica' | 'altro' | 'storico' | null>(null);
  const tastoAltro = useRef<HTMLButtonElement>(null);
  const menuAltro = useRef<HTMLDivElement>(null);
  const idAltro = useId();
  // il menu Altro è un popover: se lo chiude il browser (tocco fuori, Esc) si azzera solo lui, non una finestra aperta
  const cambiaAltro = useCallback(
    (aperto: boolean) => setApri((a) => (aperto ? 'altro' : a === 'altro' ? null : a)),
    [],
  );
  useMenuSopra(menuAltro, tastoAltro, apri === 'altro', cambiaAltro);
  const [altri, setAltri] = useState(p.inModifica ?? null);
  const [icone, setIcone] = useState<{ id: number; x: number; y: number } | null>(null);
  const [riserva, setRiserva] = useState<Blocco[] | null>(null);
  const tela = useRef<HTMLDivElement>(null);
  const daFocalizzare = useRef<number | null>(scelto);

  // ----- salvataggio automatico -----
  // daSalvare: il contenuto iniziale (per esempio il modello) non è ancora sul server, si salva subito
  const ultimiSalvati = useRef(p.daSalvare ? '' : JSON.stringify(p.iniziali));
  // i salvaggi passano in fila: autosalvataggio e Pubblica insieme non mandano due PUT con la stessa versione
  const coda = useRef<Promise<unknown>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attuali = useRef(voci);
  attuali.current = voci;
  const chiaveRiserva = PREFISSO_BOZZA + p.chiave;
  const salvaFn = useRef(p.salva);
  salvaFn.current = p.salva;
  const sito = p.sito;
  const avvisoLimiti = useRef('');

  const salvaUnaVolta = useCallback(async (): Promise<boolean> => {
    const blocchi = attuali.current.map((v) => v.b);
    const testo = JSON.stringify(blocchi);
    if (testo === ultimiSalvati.current) {
      setSalvataggio((s) => (s.stato === 'attesa' ? { stato: 'ok' } : s));
      return true;
    }
    setSalvataggio({ stato: 'salvo' });
    try {
      const r = await salvaFn.current(blocchi);
      ultimiSalvati.current = testo;
      togliDalDispositivo(chiaveRiserva);
      setStatoPagina((s) => (s === 'bozza' ? 'bozza' : r.modifiche ? 'modifiche' : 'pubblicata'));
      const ancora = JSON.stringify(attuali.current.map((v) => v.b)) !== testo;
      setSalvataggio(ancora ? { stato: 'attesa' } : { stato: 'ok', ora: oraDi() });
      // il salvataggio taglia ciò che supera i limiti: si dice subito, e l'avviso sparisce quando è sistemato
      const [primo] = nonSalvati(blocchi, sito);
      const nuovo = primo ? `Blocco "${nomeBlocco(blocchi[primo.indice] as Blocco)}". ${primo.testo}.` : '';
      setAvviso((a) => nuovo || (a === avvisoLimiti.current ? '' : a));
      avvisoLimiti.current = nuovo;
      return true;
    } catch (e) {
      if (e instanceof ErroreApi && e.stato === 409) {
        setSalvataggio({ stato: 'conflitto', testo: e.message });
        return false;
      }
      const offline = !(e instanceof ErroreApi) || e.offline || e.stato === 0;
      salvaTesto(chiaveRiserva, socioQui(), { blocchi });
      setSalvataggio({
        stato: offline ? 'offline' : 'errore',
        testo: offline
          ? 'Senza connessione: la bozza è salvata su questo dispositivo, riprovo tra poco.'
          : messaggioDi(e),
      });
      return false;
    }
  }, [chiaveRiserva, sito]);

  const salvaOra = useCallback((): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const esito = coda.current.then(salvaUnaVolta);
    coda.current = esito.catch(() => undefined);
    return esito;
  }, [salvaUnaVolta]);

  const primo = useRef(true);
  useEffect(() => {
    if (primo.current) {
      primo.current = false;
      if (p.daSalvare) void salvaOra();
      return;
    }
    if (JSON.stringify(voci.map((v) => v.b)) === ultimiSalvati.current) return;
    setSalvataggio((s) => (s.stato === 'conflitto' ? s : { stato: 'attesa' }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void salvaOra(), RITARDO_SALVATAGGIO);
  }, [voci, salvaOra, p.daSalvare]);

  // senza rete si riprova ogni 10 secondi e quando la connessione torna
  useEffect(() => {
    if (salvataggio.stato !== 'offline') return;
    const t = setInterval(() => void salvaOra(), 10_000);
    const online = () => void salvaOra();
    addEventListener('online', online);
    return () => {
      clearInterval(t);
      removeEventListener('online', online);
    };
  }, [salvataggio.stato, salvaOra]);

  // bozza rimasta su questo dispositivo da una volta precedente
  useEffect(() => {
    const r = leggiTesto<{ blocchi?: Blocco[] }>(chiaveRiserva, socioQui());
    if (r?.blocchi && JSON.stringify(r.blocchi) !== ultimiSalvati.current) setRiserva(r.blocchi);
  }, [chiaveRiserva]);

  const nonSalvato = salvataggio.stato !== 'ok';
  useEffect(() => {
    if (!nonSalvato) return;
    const avviso = (ev: BeforeUnloadEvent) => {
      // uscita da un'altra scheda: la pagina si ricarica senza domande e senza lasciare il testo sul dispositivo
      if (socioQui() === null) return;
      salvaTesto(chiaveRiserva, socioQui(), { blocchi: attuali.current.map((v) => v.b) });
      ev.preventDefault();
    };
    addEventListener('beforeunload', avviso);
    return () => removeEventListener('beforeunload', avviso);
  }, [nonSalvato, chiaveRiserva]);

  // uscendo dall'editor dentro il sito si salva prima; se non riesce si chiede
  const blocco = useBlocker(
    ({ currentLocation, nextLocation }) => nonSalvato && currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (blocco.state !== 'blocked') return;
    void salvaOra()
      .then(
        (ok) =>
          ok ||
          chiedi({
            titolo: 'Uscire senza salvare?',
            testo: 'Le ultime modifiche non sono state salvate e andranno perse.',
            conferma: 'Esci lo stesso',
            pericolo: true,
          }),
      )
      .then((esci) => (esci ? blocco.proceed() : blocco.reset()));
  }, [blocco, salvaOra, chiedi]);

  // ----- scorciatoie Annulla / Ripeti -----
  const { annulla, ripeti } = storia;
  useEffect(() => {
    const tasti = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      // in un campo fuori dalla tela (una finestra, il titolo, la nota) Ctrl+Z annulla il testo, non i blocchi
      const dove = e.target instanceof Element ? e.target : null;
      const campo = dove?.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]');
      if (campo && !tela.current?.contains(campo)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault();
        annulla();
      } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
        e.preventDefault();
        ripeti();
      }
    };
    addEventListener('keydown', tasti);
    return () => removeEventListener('keydown', tasti);
  }, [annulla, ripeti]);

  // l'editor copre tutto lo schermo: la pagina sotto resta ferma (change pagina-ferma-con-finestre)
  useBloccaScorrimento();

  useEffect(() => {
    const id = daFocalizzare.current;
    if (id === null) return;
    daFocalizzare.current = null;
    const el = tela.current?.querySelector<HTMLElement>(`[data-voce="${id}"]`);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el?.querySelector<HTMLElement>('[contenteditable]')?.focus();
  }, [voci]);

  // ----- azioni sui blocchi -----
  const cambia = (id: number, campi: Record<string, unknown>, unisci?: boolean) =>
    applica(
      (vv) => vv.map((v) => (v.id === id ? { ...v, b: { ...v.b, ...campi } as Blocco } : v)),
      unisci ? `${id}:${Object.keys(campi).join(',')}` : undefined,
    );
  const sposta = (da: number, a: number) => {
    if (a < 0 || a >= voci.length) return;
    // l'intestazione resta in cima
    if (voci[a]?.b.tipo === 'intestazione' || voci[da]?.b.tipo === 'intestazione') return;
    applica((vv) => arrayMove(vv, da, a));
  };
  const duplica = (i: number) =>
    applica((vv) => {
      const v = vv[i];
      if (!v) return vv;
      return [...vv.slice(0, i + 1), { id: nuovoId(), b: structuredClone(v.b) }, ...vv.slice(i + 1)];
    });
  const elimina = (i: number) => {
    const v = voci[i];
    if (!v) return;
    applica((vv) => vv.filter((_, k) => k !== i));
    setScelto(null);
    setAvviso(`Blocco "${nomeBlocco(v.b)}" eliminato. Premi Annulla per rimetterlo.`);
  };
  const aggiungi = (voce: VoceCatalogo) => {
    const b = nuovoDa(voce, p.sito);
    const sceltoI = voci.findIndex((v) => v.id === scelto);
    let pos = posizione ?? (sceltoI >= 0 ? sceltoI + 1 : voci.length);
    if (b.tipo === 'intestazione') {
      if (voci.some((v) => v.b.tipo === 'intestazione')) {
        setAvviso("La pagina ha già un'intestazione: modificala dalle impostazioni.");
        return;
      }
      pos = 0;
    } else if (pos === 0 && voci[0]?.b.tipo === 'intestazione') pos = 1;
    const nuovo = { id: nuovoId(), b };
    daFocalizzare.current = nuovo.id;
    applica((vv) => [...vv.slice(0, pos), nuovo, ...vv.slice(pos)]);
    setScelto(nuovo.id);
    setPosizione(null);
    setFoglio(SUL_POSTO.includes(b.tipo) ? null : 'impostazioni');
  };
  const azioni: AzioniInline = {
    e: p.evento,
    sito: p.sito,
    cambia,
    avvisa: setAvviso,
    apriIcone: (id, el) => {
      const r = el.getBoundingClientRect();
      setIcone({ id, x: Math.max(8, Math.min(r.left, innerWidth - 300)), y: r.bottom + 4 });
    },
    carica: (id, lista) => {
      const files = [...(lista ?? [])];
      if (!files.length) return;
      setAvviso(`Carico ${files.length} foto…`);
      void (async () => {
        try {
          for (const f of files) {
            const url = await caricaFoto(f);
            applica((vv) =>
              vv.map((v) => {
                if (v.id !== id) return v;
                if (v.b.tipo === 'foto') return { ...v, b: { ...v.b, url } };
                if (v.b.tipo === 'galleria')
                  return { ...v, b: { ...v.b, foto: [...v.b.foto, { url, didascalia: '' }] } };
                return v;
              }),
            );
          }
          setAvviso('Foto caricate.');
        } catch (err) {
          setAvviso(messaggioDi(err));
        }
      })();
    },
  };

  const sensori = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const trascinato = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    sposta(
      voci.findIndex((v) => v.id === active.id),
      voci.findIndex((v) => v.id === over.id),
    );
  };

  const sostituisci = (bl: Blocco[]) => {
    storia.sostituisci(bl);
    setScelto(null);
  };
  const tolta = () => {
    setStatoPagina('bozza');
    setPubblicati(null);
  };
  const ricarica = () => {
    togliDalDispositivo(chiaveRiserva);
    location.reload();
  };

  const blocchi = voci.map((v) => v.b);
  const voceScelta = voci.find((v) => v.id === scelto) ?? null;
  const salta = usciteInCima(blocchi);
  const badge =
    statoPagina === 'bozza'
      ? ['Bozza', 'grigio']
      : statoPagina === 'modifiche'
        ? ['Modifiche non pubblicate', 'giallo']
        : ['Pubblicata', 'verde'];

  const testoSalvataggio =
    salvataggio.stato === 'ok'
      ? salvataggio.ora
        ? `Bozza salvata alle ${salvataggio.ora}`
        : 'Tutto salvato'
      : salvataggio.stato === 'attesa'
        ? 'Modifiche in attesa di salvataggio…'
        : salvataggio.stato === 'salvo'
          ? 'Salvo…'
          : 'testo' in salvataggio
            ? salvataggio.testo
            : '';

  // l'editor copre tutto lo schermo: sta direttamente nel body, fuori dai contenitori della pagina
  return createPortal(
    <div className="ed" data-vista={vista}>
      <div className="ed-barra" role="toolbar" aria-label="Strumenti dell'editor">
        <Link className="btn sec pic" to={p.indietro.a}>
          ‹ {p.indietro.testo}
        </Link>
        {/* titolo e stato del salvataggio insieme: da telefono la barra resta su due righe */}
        <span className="ed-intesta">
          <b className="ed-titolo">{p.titolo}</b>
          <span className={`ed-salvataggio ${salvataggio.stato}`} role="status">
            {testoSalvataggio}
          </span>
        </span>
        <span className={`ed-stato tag ${badge[1]}`}>{badge[0]}</span>
        <span className="ed-a-capo" aria-hidden="true" />
        <span className="ed-gruppo">
          <button
            type="button"
            className="ed-tasto"
            onClick={annulla}
            disabled={!storia.puoAnnullare}
            title="Annulla (Ctrl+Z)"
            aria-label="Annulla"
          >
            ↶
          </button>
          <button
            type="button"
            className="ed-tasto"
            onClick={ripeti}
            disabled={!storia.puoRipetere}
            title="Ripeti (Ctrl+Y)"
            aria-label="Ripeti"
          >
            ↷
          </button>
        </span>
        <span className="ed-vista" role="group" aria-label="Vista">
          {(['telefono', 'computer'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)}>
              {v === 'telefono' ? 'Telefono' : 'Computer'}
            </button>
          ))}
        </span>
        <span className="ed-destra">
          {p.storico && (
            <button type="button" className="ed-tasto ed-testo ed-no-telefono" onClick={() => setApri('storico')}>
              Storico
            </button>
          )}
          <span className="ed-altro-box">
            <button
              ref={tastoAltro}
              type="button"
              className="ed-tasto"
              aria-expanded={apri === 'altro'}
              popoverTarget={CON_POPOVER ? idAltro : undefined}
              onClick={CON_POPOVER ? undefined : () => setApri(apri === 'altro' ? null : 'altro')}
            >
              Altro
            </button>
            {(CON_POPOVER || apri === 'altro') && (
              <div className="ve-menu ed-menu" id={idAltro} ref={menuAltro} popover={CON_POPOVER ? 'auto' : undefined}>
                {/* da telefono lo Storico sta qui, per non mandare la barra su tre righe */}
                {p.storico && (
                  <button type="button" className="ed-voce-telefono" onClick={() => setApri('storico')}>
                    Storico delle versioni
                  </button>
                )}
                {p.altro?.({ sostituisci, avvisa: setAvviso, online: statoPagina !== 'bozza', tolta })}
                {p.scarta && statoPagina === 'modifiche' && (
                  <button
                    type="button"

                    onClick={async () => {
                      setApri(null);
                      const ok = await chiedi({
                        titolo: 'Scartare le modifiche?',
                        testo:
                          'La bozza torna uguale alla versione pubblicata e le modifiche fatte da allora si perdono.',
                        conferma: 'Scarta le modifiche',
                        pericolo: true,
                      });
                      if (!ok) return;
                      void salvaOra()
                        .then(() => p.scarta?.())
                        .then((bl) => {
                          if (!bl) return;
                          ultimiSalvati.current = JSON.stringify(bl);
                          storia.sostituisci(bl, false);
                          setStatoPagina('pubblicata');
                          setSalvataggio({ stato: 'ok', ora: oraDi() });
                          setAvviso('Modifiche scartate: la bozza è di nuovo uguale alla versione pubblicata.');
                        })
                        .catch((e: unknown) => setAvviso(messaggioDi(e)));
                    }}
                  >
                    Scarta le modifiche
                  </button>
                )}
                {p.originale && (
                  <button
                    type="button"

                    onClick={async () => {
                      setApri(null);
                      const ok = await chiedi({
                        titolo: 'Rimettere il contenuto originale?',
                        testo:
                          'La bozza viene sostituita con il contenuto originale della pagina. Il sito cambia solo quando pubblichi.',
                        conferma: 'Rimetti l’originale',
                      });
                      if (!ok) return;
                      void salvaOra()
                        .then(() => p.originale?.())
                        .then((bl) => {
                          if (!bl) return;
                          ultimiSalvati.current = JSON.stringify(bl);
                          storia.sostituisci(bl, false);
                          setStatoPagina(
                            JSON.stringify(bl) === JSON.stringify(pubblicati) ? 'pubblicata' : 'modifiche',
                          );
                          setAvviso(
                            'Contenuto originale nella bozza: se il sito ne mostra un altro, pubblica per rimetterlo.',
                          );
                        })
                        .catch((e: unknown) => setAvviso(messaggioDi(e)));
                    }}
                  >
                    Torna al contenuto originale
                  </button>
                )}
              </div>
            )}
          </span>
          <button type="button" className="btn sec pic" onClick={() => setApri('anteprima')}>
            Anteprima
          </button>
          <button
            type="button"
            className="btn pic"
            onClick={() => {
              void salvaOra().then(() => setApri('pubblica'));
            }}
          >
            Pubblica
          </button>
        </span>
      </div>

      {altri && (
        <div className="ed-banda" role="status">
          {altri.nome} sta modificando questa pagina (
          {altri.minuti < 1 ? 'adesso' : altri.minuti === 1 ? '1 minuto fa' : `${altri.minuti} minuti fa`}). Puoi
          continuare: se salvate insieme, chi salva per secondo riceve un avviso e ricarica la pagina.{' '}
          <button type="button" className="btn sec pic" onClick={() => setAltri(null)}>
            Ho capito
          </button>
        </div>
      )}
      {salvataggio.stato === 'conflitto' && (
        <div className="ed-banda err" role="alert">
          {salvataggio.testo}{' '}
          <button type="button" className="btn pic" onClick={ricarica}>
            Ricarica
          </button>
        </div>
      )}
      {riserva && (
        <div className="ed-banda" role="alert">
          Su questo dispositivo c&apos;è una bozza che non era arrivata al sito.{' '}
          <button
            type="button"
            className="btn pic"
            onClick={() => {
              sostituisci(riserva);
              setRiserva(null);
            }}
          >
            Recuperala
          </button>{' '}
          <button
            type="button"
            className="btn sec pic"
            onClick={() => {
              togliDalDispositivo(chiaveRiserva);
              setRiserva(null);
            }}
          >
            Ignora
          </button>
        </div>
      )}
      {avviso && (
        <div className="ed-avviso" role="status">
          {avviso}{' '}
          <button type="button" aria-label="Chiudi l'avviso" onClick={() => setAvviso('')}>
            ✕
          </button>
        </div>
      )}

      <div className="ed-corpo">
        <aside
          className={'ed-lato ed-sinistra' + (foglio === 'aggiungi' ? ' aperto' : '')}
          aria-label="Aggiungi un blocco"
        >
          <button type="button" className="ed-chiudi-foglio" onClick={() => setFoglio(null)} aria-label="Chiudi">
            ✕
          </button>
          <PannelloAggiungi sito={p.sito} scegli={aggiungi} />
        </aside>

        <div
          className="ed-tela"
          ref={tela}
          onMouseDown={(ev) => {
            const v = (ev.target as Element).closest<HTMLElement>('[data-voce]');
            if (v) setScelto(Number(v.dataset.voce));
          }}
          onFocus={(ev) => {
            const v = (ev.target as Element).closest<HTMLElement>('[data-voce]');
            if (v) setScelto(Number(v.dataset.voce));
          }}
          onClick={(ev) => {
            // nella tela i link non portano via dall'editor
            if ((ev.target as Element).closest('a')) ev.preventDefault();
          }}
        >
          <div className={'ed-pagina' + (p.sito ? ' ed-sito' : ' ed-uscita')}>
            {p.testata}
            <DndContext sensors={sensori} collisionDetection={closestCenter} onDragEnd={trascinato}>
              <SortableContext items={voci.map((v) => v.id)} strategy={verticalListSortingStrategy}>
                {voci.map((v, i) => (
                  <VoceBlocco
                    key={v.id}
                    v={v}
                    i={i}
                    totale={voci.length}
                    scelto={v.id === scelto}
                    sito={p.sito}
                    sposta={sposta}
                    duplica={duplica}
                    elimina={elimina}
                    inserisci={(pos) => {
                      setPosizione(pos);
                      setFoglio('aggiungi');
                      setAvviso('Scegli il blocco da aggiungere.');
                    }}
                    impostazioni={() => setFoglio('impostazioni')}
                  >
                    {SUL_POSTO.includes(v.b.tipo) ? (
                      <div className={'blocchi ed-sul-posto' + (p.sito ? ' blocchi-sito' : '')}>
                        {v.id === scelto && ['testo', 'titolo', 'riquadro'].includes(v.b.tipo) && (
                          <BarraFormato v={v} az={azioni} />
                        )}
                        <Contenuto key={storia.giro} v={v} az={azioni} />
                      </div>
                    ) : (
                      <div className="ed-vista-blocco" inert>
                        {p.sito && !['punti', 'affiancati'].includes(v.b.tipo) ? (
                          <BloccoSito b={v.b} salta={salta} />
                        ) : (
                          <div className={'blocchi' + (p.sito ? ' blocchi-sito' : '')}>
                            <Blocchi blocchi={[v.b]} evento={p.evento ?? {}} sito={p.sito} />
                          </div>
                        )}
                      </div>
                    )}
                  </VoceBlocco>
                ))}
              </SortableContext>
            </DndContext>
            <div className="ed-fine">
              <button
                type="button"
                className="btn sec"
                onClick={() => {
                  setPosizione(voci.length);
                  setFoglio('aggiungi');
                }}
              >
                + Aggiungi un blocco
              </button>
            </div>
          </div>
        </div>

        <aside
          className={'ed-lato ed-destra-pannello' + (foglio === 'impostazioni' ? ' aperto' : '')}
          aria-label="Impostazioni del blocco"
        >
          <button type="button" className="ed-chiudi-foglio" onClick={() => setFoglio(null)} aria-label="Chiudi">
            ✕
          </button>
          {voceScelta ? (
            <PannelloImpostazioni
              key={voceScelta.id + ':' + storia.giro}
              b={voceScelta.b}
              sito={p.sito}
              avvisa={setAvviso}
              cambia={(campi, unisci) => cambia(voceScelta.id, campi, unisci)}
            />
          ) : (
            <div className="ed-impostazioni">
              <h2>Impostazioni del blocco</h2>
              <p className="meta">
                Scegli un blocco della pagina per modificarlo. I testi si scrivono direttamente sulla pagina; qui trovi
                foto, elenchi e opzioni.
              </p>
            </div>
          )}
        </aside>
      </div>

      {icone && (
        <SceltaIcona
          {...icone}
          chiudi={() => setIcone(null)}
          scegli={(nome) => {
            cambia(icone.id, { icona: nome });
            setIcone(null);
          }}
        />
      )}

      {apri === 'anteprima' && (
        <FinestraNativa classe="ed-anteprima" etichetta="Anteprima" chiudi={() => setApri(null)}>
          <div className="ed-anteprima-banda">
            <b>Anteprima: non ancora pubblicata</b>
            <span className="ed-vista" role="group" aria-label="Vista">
              {(['telefono', 'computer'] as const).map((v) => (
                <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)}>
                  {v === 'telefono' ? 'Telefono' : 'Computer'}
                </button>
              ))}
            </span>
            <button type="button" className="btn sec pic" onClick={() => setApri(null)}>
              Torna a modificare
            </button>
            <button type="button" className="btn pic" onClick={() => setApri('pubblica')}>
              Pubblica
            </button>
          </div>
          <div className="ed-anteprima-corpo" inert>
            <div className={'ed-pagina' + (p.sito ? ' ed-sito' : ' ed-uscita')}>{p.anteprima(blocchi)}</div>
          </div>
        </FinestraNativa>
      )}

      {apri === 'storico' && p.storico && (
        <PannelloStorico
          storico={p.storico}
          sito={p.sito}
          confrontaCon={pubblicati ?? blocchi}
          nomeConfronto={pubblicati ? 'quella online ora' : 'la bozza attuale'}
          online={!!pubblicati}
          anteprima={p.anteprima}
          chiudi={() => setApri(null)}
          ripristina={async (v) => {
            if (!(await salvaOra())) throw new Error('La bozza non è salvata: riprova quando torna la connessione.');
            const bl = (await p.storico?.ripristina(v.id)) ?? [];
            ultimiSalvati.current = JSON.stringify(bl);
            storia.sostituisci(bl, false);
            setScelto(null);
            setStatoPagina((s) =>
              s === 'bozza' ? 'bozza' : JSON.stringify(bl) === JSON.stringify(pubblicati) ? 'pubblicata' : 'modifiche',
            );
            setSalvataggio({ stato: 'ok', ora: oraDi() });
            setApri(null);
            setAvviso(
              `Versione di ${quandoRoma(v.creato)} rimessa nella bozza: controllala e premi Pubblica per rimetterla sul sito.`,
            );
          }}
        />
      )}

      {apri === 'pubblica' && (
        <Pubblicazione
          sito={p.sito}
          blocchi={blocchi}
          pubblicati={pubblicati}
          chiudi={() => setApri(null)}
          vai={(i) => {
            const v = voci[i];
            setApri(null);
            if (!v) return;
            setScelto(v.id);
            setFoglio('impostazioni');
            tela.current?.querySelector(`[data-voce="${v.id}"]`)?.scrollIntoView({ block: 'center' });
          }}
          pubblica={async (nota) => {
            if (!(await salvaOra())) throw new Error('La bozza non è salvata: riprova quando torna la connessione.');
            await p.pubblica(nota, blocchi);
            setStatoPagina('pubblicata');
            setPubblicati(blocchi);
            setApri(null);
            setAvviso('Pubblicata: i visitatori vedono la nuova versione entro un minuto.');
          }}
        />
      )}
    </div>,
    document.body,
  );
}

function VoceBlocco({
  v,
  i,
  totale,
  scelto,
  sito,
  sposta,
  duplica,
  elimina,
  inserisci,
  impostazioni,
  children,
}: {
  v: Voce;
  i: number;
  totale: number;
  scelto: boolean;
  sito: boolean;
  sposta: (da: number, a: number) => void;
  duplica: (i: number) => void;
  elimina: (i: number) => void;
  inserisci: (pos: number) => void;
  impostazioni: () => void;
  children: ReactNode;
}) {
  const fisso = v.b.tipo === 'intestazione';
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: v.id,
    disabled: fisso,
  });
  const stile: CSSProperties = { transform: CSS.Translate.toString(transform), transition };
  const nome = nomeBlocco(v.b);
  return (
    <div
      ref={setNodeRef}
      style={stile}
      className={
        'ed-b' +
        (scelto ? ' scelto' : '') +
        (daCompletare(v.b) ? ' da-completare' : '') +
        (isDragging ? ' ve-sposto' : '') +
        (sito && LARGHI.includes(v.b.tipo) ? ' ed-largo' : '')
      }
      data-voce={v.id}
      data-tipo={v.b.tipo}
    >
      <div className="ed-etichetta">
        {!fisso && (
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
        )}
        <span>{nome}</span>
        {daCompletare(v.b) && <span className="ed-da-completare">Da completare</span>}
      </div>
      <div className="ed-strumenti" role="group" aria-label={`Blocco ${nome}`}>
        <button type="button" title="Impostazioni del blocco" className="ed-solo-telefono" onClick={impostazioni}>
          Modifica
        </button>
        <button
          type="button"
          title="Sposta su"
          aria-label="Sposta su"
          disabled={fisso || i === 0}
          onClick={() => sposta(i, i - 1)}
        >
          ↑
        </button>
        <button
          type="button"
          title="Sposta giù"
          aria-label="Sposta giù"
          disabled={fisso || i === totale - 1}
          onClick={() => sposta(i, i + 1)}
        >
          ↓
        </button>
        {!fisso && v.b.tipo !== 'adesione' && (
          <button type="button" title="Duplica" aria-label="Duplica" onClick={() => duplica(i)}>
            ⧉
          </button>
        )}
        {v.b.tipo !== 'adesione' && (
          <button type="button" title="Elimina" aria-label="Elimina" className="ed-elimina" onClick={() => elimina(i)}>
            ✕
          </button>
        )}
      </div>
      {children}
      <button
        type="button"
        className="ed-piu"
        title="Aggiungi un blocco qui sotto"
        aria-label="Aggiungi un blocco qui sotto"
        onClick={() => inserisci(i + 1)}
      >
        +
      </button>
    </div>
  );
}

/** Riepilogo e controlli prima di pubblicare: gli avvisi non bloccano, gli errori sì. */
function Pubblicazione({
  sito,
  blocchi,
  pubblicati,
  chiudi,
  vai,
  pubblica,
}: {
  sito: boolean;
  blocchi: Blocco[];
  pubblicati: Blocco[] | null;
  chiudi: () => void;
  vai: (indice: number) => void;
  pubblica: (nota: string) => Promise<void>;
}) {
  const c = controllaPagina(blocchi, pubblicati ?? []);
  const errori = [...c.errori, ...nonSalvati(blocchi, sito)];
  const righe = pubblicati ? confronta(pubblicati, blocchi) : [];
  const cosa = riassunto(righe);
  const [errore, setErrore] = useState('');
  const [attendo, setAttendo] = useState(false);
  const [nota, setNota] = useState('');
  return (
    <Modale chiudi={chiudi}>
      <h2>Pubblica la pagina</h2>
      {pubblicati ? (
        cosa.length ? (
          <details className="ed-differenze">
            <summary>Cosa cambia: {cosa.join(', ')}.</summary>
            <ElencoConfronto righe={righe} nomi={['Online ora', 'Dopo la pubblicazione']} />
          </details>
        ) : (
          <p>Nessuna differenza dalla versione online.</p>
        )
      ) : (
        <p>È la prima pubblicazione: la pagina diventa visibile a tutti.</p>
      )}
      {errori.length > 0 && (
        <div className="msg err">
          <b>Da sistemare prima di pubblicare</b>
          <ul className="ed-controlli">
            {errori.map((x, k) => (
              <li key={k}>
                {x.testo}{' '}
                <button type="button" className="btn sec pic" onClick={() => vai(x.indice)}>
                  Vai al blocco
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {c.avvisi.length > 0 && (
        <div className="msg attenzione">
          <b>Da controllare (puoi pubblicare lo stesso)</b>
          <ul className="ed-controlli">
            {c.avvisi.map((x, k) => (
              <li key={k}>
                {x.testo}{' '}
                <button type="button" className="btn sec pic" onClick={() => vai(x.indice)}>
                  Vai al blocco
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <label className="ed-pubblica-nota">
        <span>Nota per lo storico (facoltativa)</span>
        <input
          value={nota}
          maxLength={200}
          placeholder="Per esempio: orari aggiornati"
          onChange={(ev) => setNota(ev.target.value)}
        />
      </label>
      {errore && <div className="msg err">{errore}</div>}
      <div className="pulsanti">
        <button
          type="button"
          className="btn"
          disabled={errori.length > 0 || attendo}
          onClick={() => {
            setAttendo(true);
            setErrore('');
            pubblica(nota.trim())
              .catch((e: unknown) => setErrore(messaggioDi(e)))
              .finally(() => setAttendo(false));
          }}
        >
          {attendo ? 'Pubblico…' : 'Pubblica ora'}
        </button>
        <button type="button" className="btn sec" onClick={chiudi}>
          Annulla
        </button>
      </div>
    </Modale>
  );
}
