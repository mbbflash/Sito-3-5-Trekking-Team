import { migliaia } from '../../../../shared/formatta';
import { useState, type ReactNode } from 'react';
import { AUTOMATICI_OK, ICONE_OK, ICONE_SITO, type Blocco } from '../../../../shared/blocchi';
import { immagine } from '../../../componenti/Blocchi';
import { caricaFoto, caricaTraccia } from '../editor-util';
import { useFunzione } from '../../../query';
import { CATEGORIE, nomeBlocco, vociPer, type VoceCatalogo } from './catalogo';
import { INTERRUTTORE } from '../../../componenti/interruttore';

// Pannelli dell'editor (change pagine-modificabili): "Aggiungi un blocco" con le miniature e "Impostazioni del
// blocco" con i campi del blocco scelto. Da telefono diventano fogli che salgono dal basso.

type Campi = Record<string, unknown>;
type Cambia = (campi: Campi, unisci?: boolean) => void;
const messaggioDi = (e: unknown) => (e instanceof Error ? e.message : 'Errore di rete');

/** Miniatura disegnata del blocco, come nella proposta grafica (nessuna immagine da scaricare). */
function Miniatura({ chiave }: { chiave: string }) {
  return (
    <span className={`mini mini-${chiave}`} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/** File GPX del blocco "Traccia GPX": lo legge il browser, calcola numeri e profilo e carica il file. */
function CampoTraccia({
  b,
  cambia,
  avvisa,
}: {
  b: Extract<Blocco, { tipo: 'traccia' }>;
  cambia: (campi: Campi) => void;
  avvisa: (t: string) => void;
}) {
  const [carico, setCarico] = useState(false);
  return (
    <div className="ed-campo">
      <span>File GPX</span>
      {b.file ? (
        <p className="meta">
          {b.nome_file || 'traccia.gpx'}
          {b.km != null && ` · ${b.km.toLocaleString('it-IT')} km`}
          {b.salita != null && ` · ${migliaia(b.salita)} m di salita`}
          {!b.profilo.length && ' · senza quote, niente profilo'}
        </p>
      ) : (
        <div className="ve-vuota">Nessuna traccia</div>
      )}
      <div className="ed-riga">
        <label className="btn sec pic">
          {carico ? 'Carico…' : b.file ? 'Cambia traccia' : 'Scegli il file GPX'}
          <input
            type="file"
            accept=".gpx,application/gpx+xml"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              setCarico(true);
              caricaTraccia(f)
                .then((campi) => {
                  cambia(campi);
                  avvisa('Traccia caricata.');
                })
                .catch((err: unknown) => avvisa(messaggioDi(err)))
                .finally(() => setCarico(false));
            }}
          />
        </label>
      </div>
      <small className="meta">
        Dalla pagina si scaricano solo percorso e quote, senza orari né altri dati del file; distanza, salita e profilo
        si calcolano da soli. Va bene un GPX esportato da Komoot, Wikiloc, Strava o da un GPS.
      </small>
    </div>
  );
}

export function PannelloAggiungi({ sito, scegli }: { sito: boolean; scegli: (v: VoceCatalogo) => void }) {
  const [cerca, setCerca] = useState('');
  // la Traccia GPX si aggiunge solo se il direttivo l'ha accesa nelle Funzioni del sito (change traccia-gpx)
  const gpx = useFunzione('traccia_gpx');
  const voci = vociPer(sito, cerca).filter((v) => gpx || v.tipo !== 'traccia');
  return (
    <div className="ed-aggiungi">
      <h2>Aggiungi un blocco</h2>
      <input
        type="search"
        className="ed-cerca"
        aria-label="Cerca un blocco"
        placeholder="Cerca: foto, domande…"
        value={cerca}
        onChange={(e) => setCerca(e.target.value)}
      />
      {CATEGORIE.map((cat) => {
        const qui = voci.filter((v) => v.cat === cat);
        if (!qui.length) return null;
        return (
          <section key={cat}>
            <h3 className={cat === 'Si aggiornano da soli' ? 'ed-auto' : undefined}>{cat}</h3>
            <div className="ed-griglia-blocchi">
              {qui.map((v) => (
                <button key={v.chiave} type="button" className="ed-voce" onClick={() => scegli(v)}>
                  <Miniatura chiave={v.chiave} />
                  <span>{v.nome}</span>
                </button>
              ))}
            </div>
          </section>
        );
      })}
      {!voci.length && <p className="meta">Nessun blocco con questo nome.</p>}
    </div>
  );
}

// ----- campi -----

function Campo({ etichetta, children, aiuto }: { etichetta: string; children: ReactNode; aiuto?: string }) {
  return (
    <label className="ed-campo">
      <span>{etichetta}</span>
      {children}
      {aiuto && <small className="meta">{aiuto}</small>}
    </label>
  );
}

function Testo({
  etichetta,
  valore,
  cambia,
  max,
  lungo,
  aiuto,
  segnaposto,
}: {
  etichetta: string;
  valore: string;
  cambia: (v: string) => void;
  max: number;
  lungo?: boolean;
  aiuto?: string;
  segnaposto?: string;
}) {
  return (
    <Campo etichetta={etichetta} aiuto={aiuto}>
      {lungo ? (
        <textarea
          rows={4}
          maxLength={max}
          value={valore}
          placeholder={segnaposto}
          onChange={(e) => cambia(e.target.value)}
        />
      ) : (
        <input maxLength={max} value={valore} placeholder={segnaposto} onChange={(e) => cambia(e.target.value)} />
      )}
    </Campo>
  );
}

const AIUTO_TESTO = '**grassetto**, *corsivo*, [parole](/pagina) per un link, "- " a inizio riga per un elenco';

function Interruttore({
  etichetta,
  valore,
  cambia,
}: {
  etichetta: string;
  valore: boolean;
  cambia: (v: boolean) => void;
}) {
  return (
    <label className="check ed-campo-riga">
      <input type="checkbox" {...INTERRUTTORE} checked={valore} onChange={(e) => cambia(e.target.checked)} />{' '}
      {etichetta}
    </label>
  );
}

function SceltaIconaCampo({ valore, cambia, sito }: { valore: string; cambia: (v: string) => void; sito?: boolean }) {
  return (
    <Campo etichetta="Icona">
      <select value={valore} onChange={(e) => cambia(e.target.value)}>
        {(sito ? ICONE_SITO : ICONE_OK).map((n) => (
          <option key={n} value={n}>
            {n || 'nessuna'}
          </option>
        ))}
      </select>
    </Campo>
  );
}

/** Foto con caricamento, anteprima e punto di fuoco (si tocca la foto nel punto da tenere al centro). */
function CampoFoto({
  etichetta,
  url,
  fuoco,
  cambia,
  avvisa,
  persone,
}: {
  etichetta: string;
  url: string;
  fuoco?: string;
  cambia: (campi: { url?: string; fuoco?: string }) => void;
  avvisa: (t: string) => void;
  persone?: boolean;
}) {
  const [carico, setCarico] = useState(false);
  const u = immagine(url);
  return (
    <div className="ed-campo">
      <span>{etichetta}</span>
      {u ? (
        <button
          type="button"
          className="ed-foto"
          title={fuoco !== undefined ? 'Tocca il punto della foto da tenere sempre in vista' : undefined}
          onClick={(e) => {
            if (fuoco === undefined) return;
            const r = e.currentTarget.getBoundingClientRect();
            const x = Math.round(((e.clientX - r.left) / r.width) * 100);
            const y = Math.round(((e.clientY - r.top) / r.height) * 100);
            cambia({ fuoco: `${Math.max(0, Math.min(100, x))}% ${Math.max(0, Math.min(100, y))}%` });
          }}
        >
          <img src={u} alt="" />
          {fuoco && (
            <i
              className="ed-fuoco"
              style={{ left: fuoco.split(' ')[0], top: fuoco.split(' ')[1] }}
              aria-label={`Punto di fuoco ${fuoco}`}
            />
          )}
        </button>
      ) : (
        <div className="ve-vuota">Nessuna foto</div>
      )}
      <div className="ed-riga">
        <label className="btn sec pic">
          {carico ? 'Carico…' : u ? 'Cambia foto' : 'Scegli la foto'}
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              setCarico(true);
              caricaFoto(f)
                .then((nuova) => cambia({ url: nuova }))
                .catch((err: unknown) => avvisa(messaggioDi(err)))
                .finally(() => setCarico(false));
            }}
          />
        </label>
        {u && (
          <button type="button" className="btn sec pic" onClick={() => cambia({ url: '' })}>
            Togli foto
          </button>
        )}
      </div>
      {persone && <p className="ed-nota">Carica la foto di una persona solo se è d&apos;accordo a vederla sul sito.</p>}
      {fuoco !== undefined && u && <small className="meta">Tocca la foto nel punto da tenere sempre in vista.</small>}
    </div>
  );
}

/** Elenco di elementi (persone, domande, schede...) con aggiungi, sposta e togli. */
function Lista<T>({
  titolo,
  elementi,
  max,
  nuovo,
  cambia,
  nome,
  children,
}: {
  titolo: string;
  elementi: T[];
  max: number;
  nuovo: () => T;
  cambia: (v: T[]) => void;
  nome: (x: T, i: number) => string;
  children: (x: T, aggiorna: (campi: Partial<T>) => void) => ReactNode;
}) {
  const [aperto, setAperto] = useState<number | null>(null);
  const sposta = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= elementi.length) return;
    const c = [...elementi];
    [c[i], c[j]] = [c[j] as T, c[i] as T];
    cambia(c);
    setAperto(j);
  };
  return (
    <div className="ed-lista">
      <span className="ed-lista-titolo">
        {titolo} ({elementi.length})
      </span>
      {elementi.map((x, i) => (
        <div key={i} className={'ed-elemento' + (aperto === i ? ' aperto' : '')}>
          <div className="ed-elemento-testa">
            <button type="button" className="ed-elemento-nome" onClick={() => setAperto(aperto === i ? null : i)}>
              {nome(x, i) || '(senza nome)'}
            </button>
            <button type="button" aria-label="Sposta su" title="Sposta su" disabled={!i} onClick={() => sposta(i, -1)}>
              ↑
            </button>
            <button
              type="button"
              aria-label="Sposta giù"
              title="Sposta giù"
              disabled={i === elementi.length - 1}
              onClick={() => sposta(i, 1)}
            >
              ↓
            </button>
            <button
              type="button"
              aria-label="Togli"
              title="Togli"
              onClick={() => {
                cambia(elementi.filter((_, k) => k !== i));
                setAperto(null);
              }}
            >
              ✕
            </button>
          </div>
          {aperto === i && (
            <div className="ed-elemento-corpo">
              {children(x, (campi) => cambia(elementi.map((y, k) => (k === i ? { ...y, ...campi } : y))))}
            </div>
          )}
        </div>
      ))}
      {elementi.length < max && (
        <button
          type="button"
          className="ed-aggiungi-el"
          onClick={() => {
            cambia([...elementi, nuovo()]);
            setAperto(elementi.length);
          }}
        >
          + Aggiungi
        </button>
      )}
    </div>
  );
}

const NOMI_AUTOMATICI: Record<string, string> = {
  prossima: 'Prossima uscita (cartello)',
  successive: 'Uscite successive',
  ultima: 'Ultima escursione',
  numeri: 'Numeri della comunità',
};

/** Pannello "Impostazioni del blocco": i campi che non si modificano direttamente sulla pagina. */
export function PannelloImpostazioni({
  b,
  cambia,
  avvisa,
  sito,
}: {
  b: Blocco;
  cambia: Cambia;
  avvisa: (t: string) => void;
  sito: boolean;
}) {
  const scrivi = (campi: Campi) => cambia(campi, true);
  const corpo = (() => {
    switch (b.tipo) {
      case 'intestazione':
        return (
          <>
            <Testo etichetta="Titolo" valore={b.titolo} max={120} cambia={(titolo) => scrivi({ titolo })} />
            <Testo
              etichetta="Testo sotto il titolo"
              valore={b.testo}
              max={400}
              lungo
              aiuto={AIUTO_TESTO}
              cambia={(testo) => scrivi({ testo })}
            />
            <CampoFoto
              etichetta="Foto di sfondo"
              url={b.foto}
              fuoco={b.fuoco}
              avvisa={avvisa}
              cambia={(c) =>
                cambia({ ...(c.url !== undefined ? { foto: c.url } : {}), ...(c.fuoco ? { fuoco: c.fuoco } : {}) })
              }
            />
            <Lista
              titolo="Pulsanti"
              elementi={b.pulsanti}
              max={2}
              nuovo={() => ({ testo: 'Scopri', url: '' })}
              nome={(p) => p.testo}
              cambia={(pulsanti) => cambia({ pulsanti })}
            >
              {(p, agg) => (
                <>
                  <Testo etichetta="Testo" valore={p.testo} max={40} cambia={(testo) => agg({ testo })} />
                  <Testo
                    etichetta="Link"
                    valore={p.url}
                    max={500}
                    segnaposto="/uscite, #adesione o https://…"
                    cambia={(url) => agg({ url })}
                  />
                </>
              )}
            </Lista>
            <Interruttore
              etichetta="Intestazione alta (come in home)"
              valore={b.grande}
              cambia={(grande) => cambia({ grande })}
            />
            <Interruttore
              etichetta="Mostra il cartello della prossima uscita"
              valore={b.cartello}
              cambia={(cartello) => cambia({ cartello })}
            />
          </>
        );
      case 'fascia':
        return (
          <>
            <CampoFoto
              etichetta="Foto"
              url={b.foto}
              fuoco={b.fuoco}
              avvisa={avvisa}
              cambia={(c) =>
                cambia({ ...(c.url !== undefined ? { foto: c.url } : {}), ...(c.fuoco ? { fuoco: c.fuoco } : {}) })
              }
            />
            <Testo
              etichetta="Scritta sulla foto (facoltativa)"
              valore={b.testo}
              max={200}
              cambia={(testo) => scrivi({ testo })}
            />
          </>
        );
      case 'punti':
        return (
          <Lista
            titolo="Punti"
            elementi={b.punti}
            max={4}
            nuovo={() => ({ icona: 'stella', titolo: 'Nuovo punto', testo: '' })}
            nome={(p) => p.titolo}
            cambia={(punti) => cambia({ punti })}
          >
            {(p, agg) => (
              <>
                <SceltaIconaCampo valore={p.icona} cambia={(icona) => agg({ icona })} />
                <Testo etichetta="Titolo" valore={p.titolo} max={80} cambia={(titolo) => agg({ titolo })} />
                <Testo
                  etichetta="Testo"
                  valore={p.testo}
                  max={600}
                  lungo
                  aiuto={AIUTO_TESTO}
                  cambia={(testo) => agg({ testo })}
                />
              </>
            )}
          </Lista>
        );
      case 'affiancati':
        return (
          <>
            <Testo etichetta="Titolo" valore={b.titolo} max={150} cambia={(titolo) => scrivi({ titolo })} />
            <Testo
              etichetta="Testo"
              valore={b.testo}
              max={3000}
              lungo
              aiuto={AIUTO_TESTO}
              cambia={(testo) => scrivi({ testo })}
            />
            <CampoFoto
              etichetta="Foto"
              url={b.foto}
              avvisa={avvisa}
              cambia={(c) => cambia({ foto: c.url ?? b.foto })}
            />
            <Testo
              etichetta="Descrizione della foto"
              valore={b.didascalia}
              max={200}
              aiuto="Compare sotto la foto e la legge chi non vede l'immagine."
              cambia={(didascalia) => scrivi({ didascalia })}
            />
            <Interruttore
              etichetta="Foto a destra"
              valore={b.lato === 'destra'}
              cambia={(d) => cambia({ lato: d ? 'destra' : '' })}
            />
          </>
        );
      case 'persone':
        return (
          <>
            <p className="meta">Chi vedi qui compare nella pagina. Senza foto si vedono le iniziali.</p>
            <Testo etichetta="Titolo del blocco" valore={b.titolo} max={100} cambia={(titolo) => scrivi({ titolo })} />
            <Lista
              titolo="Persone"
              elementi={b.persone}
              max={20}
              nuovo={() => ({ nome: '', ruolo: '', foto: '' })}
              nome={(p) => p.nome}
              cambia={(persone) => cambia({ persone })}
            >
              {(p, agg) => (
                <>
                  <Testo etichetta="Nome" valore={p.nome} max={80} cambia={(nome) => agg({ nome })} />
                  <Testo etichetta="Ruolo" valore={p.ruolo} max={120} cambia={(ruolo) => agg({ ruolo })} />
                  <CampoFoto
                    etichetta="Foto"
                    url={p.foto}
                    avvisa={avvisa}
                    persone
                    cambia={(c) => agg({ foto: c.url ?? p.foto })}
                  />
                </>
              )}
            </Lista>
            <Testo etichetta="Nota sotto le persone" valore={b.nota} max={300} cambia={(nota) => scrivi({ nota })} />
          </>
        );
      case 'domande':
        return (
          <Lista
            titolo="Domande"
            elementi={b.domande}
            max={40}
            nuovo={() => ({ d: 'Nuova domanda?', r: '' })}
            nome={(x) => x.d}
            cambia={(domande) => cambia({ domande })}
          >
            {(x, agg) => (
              <>
                <Testo etichetta="Domanda" valore={x.d} max={200} cambia={(d) => agg({ d })} />
                <Testo
                  etichetta="Risposta"
                  valore={x.r}
                  max={2000}
                  lungo
                  aiuto={AIUTO_TESTO}
                  cambia={(r) => agg({ r })}
                />
              </>
            )}
          </Lista>
        );
      case 'convenzioni':
        return (
          <Lista
            titolo="Convenzioni"
            elementi={b.schede}
            max={30}
            nuovo={() => ({ nome: 'Nuovo partner', tipo: '', offerta: '', come: '', indirizzo: '', tel: '', link: [] })}
            nome={(x) => x.nome}
            cambia={(schede) => cambia({ schede })}
          >
            {(x, agg) => (
              <>
                <Testo etichetta="Nome" valore={x.nome} max={80} cambia={(nome) => agg({ nome })} />
                <Testo etichetta="Che attività è e dove" valore={x.tipo} max={120} cambia={(tipo) => agg({ tipo })} />
                <Testo etichetta="Offerta" valore={x.offerta} max={300} cambia={(offerta) => agg({ offerta })} />
                <Testo etichetta="Come si usa" valore={x.come} max={300} cambia={(come) => agg({ come })} />
                <Testo
                  etichetta="Indirizzo"
                  valore={x.indirizzo}
                  max={200}
                  cambia={(indirizzo) => agg({ indirizzo })}
                />
                <Testo etichetta="Telefono" valore={x.tel} max={30} cambia={(tel) => agg({ tel })} />
                <Lista
                  titolo="Link"
                  elementi={x.link}
                  max={4}
                  nuovo={() => ({ testo: 'Sito', url: 'https://' })}
                  nome={(l) => l.testo}
                  cambia={(link) => agg({ link })}
                >
                  {(l, aggL) => (
                    <>
                      <Testo etichetta="Testo" valore={l.testo} max={40} cambia={(testo) => aggL({ testo })} />
                      <Testo etichetta="Indirizzo" valore={l.url} max={500} cambia={(url) => aggL({ url })} />
                    </>
                  )}
                </Lista>
              </>
            )}
          </Lista>
        );
      case 'contatti':
        return (
          <>
            <Testo etichetta="Email" valore={b.email} max={100} cambia={(email) => scrivi({ email })} />
            <Testo etichetta="Telefono" valore={b.telefono} max={30} cambia={(telefono) => scrivi({ telefono })} />
            <Testo etichetta="PEC" valore={b.pec} max={100} cambia={(pec) => scrivi({ pec })} />
            <Testo
              etichetta="Dati dell'associazione"
              valore={b.nota}
              max={300}
              lungo
              cambia={(nota) => scrivi({ nota })}
            />
            <Lista
              titolo="Canali"
              elementi={b.canali}
              max={8}
              nuovo={() => ({ icona: 'chat', titolo: 'Nuovo canale', testo: '', url: 'https://' })}
              nome={(x) => x.titolo}
              cambia={(canali) => cambia({ canali })}
            >
              {(x, agg) => (
                <>
                  <SceltaIconaCampo sito valore={x.icona} cambia={(icona) => agg({ icona })} />
                  <Testo etichetta="Nome" valore={x.titolo} max={60} cambia={(titolo) => agg({ titolo })} />
                  <Testo etichetta="Descrizione" valore={x.testo} max={150} cambia={(testo) => agg({ testo })} />
                  <Testo etichetta="Link" valore={x.url} max={500} cambia={(url) => agg({ url })} />
                </>
              )}
            </Lista>
          </>
        );
      case 'invito':
        return (
          <>
            <Testo etichetta="Titolo" valore={b.titolo} max={100} cambia={(titolo) => scrivi({ titolo })} />
            <Testo etichetta="Testo" valore={b.testo} max={300} lungo cambia={(testo) => scrivi({ testo })} />
            <Testo
              etichetta="Testo del pulsante"
              valore={b.pulsante}
              max={40}
              cambia={(pulsante) => scrivi({ pulsante })}
            />
            <Testo
              etichetta="Link del pulsante"
              valore={b.url}
              max={500}
              segnaposto="/associazione#adesione"
              cambia={(url) => scrivi({ url })}
            />
          </>
        );
      case 'donazione':
        return (
          <>
            <p className="meta">
              Intestatario e IBAN sono quelli della quota associativa e non si cambiano da qui. Scrivi la causale da
              usare e, se serve, una nota.
            </p>
            <Testo etichetta="Causale" valore={b.causale} max={120} cambia={(causale) => scrivi({ causale })} />
            <Testo etichetta="Nota" valore={b.nota} max={300} lungo cambia={(nota) => scrivi({ nota })} />
          </>
        );
      case 'automatico':
        return (
          <>
            <p className="meta">
              Questo blocco si aggiorna da solo con i dati delle uscite: scegli solo cosa mostrare.
            </p>
            <Campo etichetta="Cosa mostra">
              <select value={b.cosa} onChange={(e) => cambia({ cosa: e.target.value })}>
                {AUTOMATICI_OK.map((k) => (
                  <option key={k} value={k}>
                    {NOMI_AUTOMATICI[k]}
                  </option>
                ))}
              </select>
            </Campo>
            {b.cosa !== 'numeri' && (
              <Testo etichetta="Titolo" valore={b.titolo} max={100} cambia={(titolo) => scrivi({ titolo })} />
            )}
          </>
        );
      case 'adesione':
        return (
          <>
            <p className="meta">
              Il modulo di adesione è fisso e non si può togliere da questa pagina. Qui cambi i riquadri accanto.
            </p>
            <Lista
              titolo="Riquadri accanto al modulo"
              elementi={b.riquadri}
              max={3}
              nuovo={() => ({ titolo: 'Nuovo riquadro', testo: '' })}
              nome={(x) => x.titolo}
              cambia={(riquadri) => cambia({ riquadri })}
            >
              {(x, agg) => (
                <>
                  <Testo etichetta="Titolo" valore={x.titolo} max={80} cambia={(titolo) => agg({ titolo })} />
                  <Testo
                    etichetta="Testo"
                    valore={x.testo}
                    max={1500}
                    lungo
                    aiuto={AIUTO_TESTO}
                    cambia={(testo) => agg({ testo })}
                  />
                </>
              )}
            </Lista>
          </>
        );
      case 'foto':
        return (
          <>
            <p className="meta">Scegli la foto direttamente sulla pagina.</p>
            <Testo
              etichetta="Descrizione"
              valore={b.didascalia}
              max={200}
              aiuto="Compare sotto la foto e la legge chi non vede l'immagine."
              cambia={(didascalia) => scrivi({ didascalia })}
            />
          </>
        );
      case 'galleria':
        return (
          <Lista
            titolo="Foto"
            elementi={b.foto}
            max={b.foto.length}
            nuovo={() => ({ url: '', didascalia: '' })}
            nome={(f, i) => f.didascalia || `Foto ${i + 1}`}
            cambia={(foto) => cambia({ foto: foto.filter((f) => f.url) })}
          >
            {(f, agg) => (
              <Testo
                etichetta="Descrizione"
                valore={f.didascalia}
                max={200}
                cambia={(didascalia) => agg({ didascalia })}
              />
            )}
          </Lista>
        );
      case 'traccia':
        return <CampoTraccia b={b} cambia={scrivi} avvisa={avvisa} />;
      case 'pulsante':
        return (
          <>
            <Testo etichetta="Testo del pulsante" valore={b.testo} max={60} cambia={(testo) => scrivi({ testo })} />
            <Testo
              etichetta="Link"
              valore={b.url}
              max={500}
              segnaposto={sito ? 'https://… oppure /eventi' : 'https://…'}
              aiuto="Mappe, tracce e video si collegano con un pulsante: niente servizi di altri siti dentro la pagina."
              cambia={(url) => scrivi({ url })}
            />
          </>
        );
      default:
        return <p className="meta">Questo blocco si modifica direttamente sulla pagina: clicca sul testo e scrivi.</p>;
    }
  })();
  return (
    <div className="ed-impostazioni">
      <h2>{nomeBlocco(b)}</h2>
      {corpo}
    </div>
  );
}
