import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ICONE_OK, linkSicuro } from '../../../../shared/blocchi';
import { esc, formatta } from '../../../../shared/formatta';
import { immagine } from '../../../componenti/Blocchi';
import { Grafica, Icona } from '../../../componenti/Icona';
import type { EventoPubblico } from '../../../tipi';
import { inMd } from '../editor-util';
import type { Voce } from './stato';
import { htmlFidato } from '../../../fidato';

// Pezzi dell'editor che si modificano direttamente sulla pagina: testi, titoli, riquadri, foto, gallerie,
// pulsanti e dati tecnici (dall'editor delle pagine delle uscite, change migrazione-stack task 3.7).

export type AzioniInline = {
  /** uscita della pagina, per i dati tecnici fissi */
  e?: Partial<EventoPubblico>;
  sito?: boolean;
  cambia: (id: number, campi: Record<string, unknown>, unisci?: boolean) => void;
  apriIcone: (id: number, el: HTMLElement) => void;
  carica: (id: number, files: FileList | null) => void;
  avvisa: (t: string) => void;
};

const ICONE_SCELTA = ICONE_OK.filter(Boolean);

/** Testo modificabile sul posto: React non lo ridisegna mentre si scrive, il contenuto torna nello stato con onTesto. */
export function Scrivibile({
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
  const ref = useRef<HTMLElement | null>(null);
  const mostrato = useRef(html);
  const Tag = tag;
  // cambiato dal pannello di destra: si aggiorna anche qui; mentre si scrive sul posto no, il cursore salterebbe
  // (change editor-che-non-perde)
  useEffect(() => {
    if (mostrato.current === html) return;
    mostrato.current = html;
    const el = ref.current;
    if (el && !el.contains(document.activeElement)) el.innerHTML = htmlFidato(html) as string;
  }, [html]);
  return (
    <Tag
      ref={(el: HTMLElement | null) => {
        ref.current = el;
      }}
      className={className}
      contentEditable={md ? true : 'plaintext-only'}
      suppressContentEditableWarning
      role="textbox"
      aria-multiline={md ? true : undefined}
      aria-label={vuoto}
      data-md={md ? '1' : undefined}
      data-vuoto={vuoto}
      dangerouslySetInnerHTML={{ __html: htmlFidato(iniziale) }}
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

export function Scelte({
  voci,
  attiva,
  scegli,
}: {
  voci: [string, string][];
  attiva: string;
  scegli: (k: string) => void;
}) {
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

export function BottoneIcona({ v, icona, az, sfondo }: { v: Voce; icona: string; az: AzioniInline; sfondo?: boolean }) {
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

export function SceltaFile({
  v,
  az,
  multipla,
  children,
  className,
}: {
  v: Voce;
  az: AzioniInline;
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

export function Contenuto({ v, az }: { v: Voce; az: AzioniInline }) {
  const b = v.b;
  const cambia = (campi: Record<string, unknown>) => az.cambia(v.id, campi);
  // mentre si scrive le modifiche si uniscono in un solo passo di Annulla
  const scrivi = (campi: Record<string, unknown>) => az.cambia(v.id, campi, true);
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
          <Scrivibile tag="span" html={esc(b.testo)} vuoto="Titolo" onTesto={(testo) => scrivi({ testo })} />
        </h2>
      );
    case 'testo':
      return (
        <Scrivibile
          md
          className={('ve-testo ' + classi(b)).trim()}
          html={b.testo ? formatta(b.testo) : ''}
          vuoto="Scrivi qui…"
          onTesto={(testo) => scrivi({ testo })}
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
              onTesto={(testo) => scrivi({ testo })}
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
          {b.url ? <img src={immagine(b.url)} alt="" /> : <div className="ve-vuota">Nessuna foto</div>}
          <SceltaFile v={v} az={az} className="btn sec pic ve-cambia">
            {b.url ? 'Cambia foto' : 'Scegli la foto'}
          </SceltaFile>
          <Scrivibile
            tag="figcaption"
            html={esc(b.didascalia)}
            vuoto="Aggiungi una didascalia (facoltativa)"
            onTesto={(didascalia) => scrivi({ didascalia })}
          />
        </figure>
      );
    case 'galleria':
      return (
        <div className="galleria">
          {b.foto.map((f, j) => (
            <div className="ve-g" key={f.url + j}>
              <img src={immagine(f.url)} alt="" />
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
              onTesto={(testo) => scrivi({ testo })}
            />
          </p>
          <div className="ve-url">
            <span>Link del pulsante:</span>
            <input
              type="url"
              aria-label="Link del pulsante"
              value={b.url}
              placeholder={
                az.sito
                  ? 'https://… oppure /uscite (serve per pubblicare)'
                  : 'https://… (serve per pubblicare; senza link togli il pulsante)'
              }
              onChange={(ev) => scrivi({ url: ev.target.value })}
            />
          </div>
        </>
      );
    case 'dati': {
      const e = az.e ?? {};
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
                  onChange={(ev) => scrivi({ [k]: ev.target.value })}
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
export function BarraFormato({ v, az }: { v: Voce; az: AzioniInline }) {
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
      az.avvisa('Metti prima il cursore dentro un testo.');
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
    if (!linkSicuro(u)) {
      az.avvisa('Il link deve iniziare con https:// oppure con / per una pagina del sito (anche mailto: o tel:).');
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
            placeholder="https://… oppure /associazione"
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

export function SceltaIcona({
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
