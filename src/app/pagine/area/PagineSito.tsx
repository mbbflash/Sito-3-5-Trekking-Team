import { useState } from 'react';
import { useConferma } from '../../componenti/Conferma';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { api } from '../../api';
import { rinfresca } from '../../query';
import { immagine } from '../../componenti/Blocchi';
import { Icona } from '../../componenti/Icona';
import { Messaggio, Modale } from '../../componenti/Pagina';
import { eGuida } from '../../../shared/guida';
import { GuidaVersioni } from './GuidaVersioni';
import { FunzioniSito } from './FunzioniSito';
import { StagioniSito } from './StagioniSito';
import { FotoNonUsate } from './FotoNonUsate';
import { ListaZaino } from './ListaZaino';
import { InterruttoreQuiz } from './InterruttoreQuiz';

// Scheda "Pagine del sito" del pannello direttivo (change pagine-modificabili, spec pagine-sito): elenco delle
// pagine con stato, chi e quando, pagina nuova, menu del sito.

type VocePagina = {
  slug: string;
  titolo: string;
  di_base: boolean;
  nel_menu: boolean;
  ordine: number;
  stato: 'originale' | 'pubblicata' | 'modifiche' | 'bozza';
  modificata: string | null;
  modificata_da: string | null;
  pubblicata_il: string | null;
  pubblicata_da: string | null;
  foto: string;
};

const FISSE: [string, string][] = [
  ['calendario', 'Eventi'],
  ['persone', 'Associazione'],
  ['stella', 'Convenzioni'],
  ['info', 'FAQ'],
  ['posta', 'Contatti'],
];
const messaggioDi = (e: unknown) => (e instanceof Error ? e.message : 'Errore di rete');

/** Data del database (UTC, "AAAA-MM-GG HH:MM:SS") detta come "il 10 dic alle 18:40" nel fuso di Roma. */
export function quando(s: string | null): string {
  if (!s) return '';
  const d = new Date(s.replace(' ', 'T') + 'Z');
  if (Number.isNaN(d.getTime())) return '';
  const minuti = Math.round((Date.now() - d.getTime()) / 60_000);
  if (minuti < 1) return 'adesso';
  if (minuti < 60) return `${minuti} minut${minuti === 1 ? 'o' : 'i'} fa`;
  const giorno = d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', timeZone: 'Europe/Rome' });
  const ora = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
  return `il ${giorno} alle ${ora}`;
}

/** Indirizzo proposto dal titolo: "Corso base di escursionismo" → "corso-base-di-escursionismo". */
export const indirizzoDa = (t: string): string =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');

function Stato({ p }: { p: VocePagina }) {
  if (p.stato === 'modifiche') return <span className="tag giallo">Modifiche non pubblicate</span>;
  if (p.stato === 'bozza') return <span className="tag grigio">Bozza</span>;
  return <span className="tag verde">✓ Pubblicata</span>;
}

function ChiQuando({ p }: { p: VocePagina }) {
  if (p.stato === 'originale')
    return (
      <span className="meta">
        Contenuto originale
        <br />
        mai modificata
      </span>
    );
  if (p.stato === 'modifiche' || p.stato === 'bozza')
    return (
      <span className="meta">
        <b>{p.modificata_da ?? 'Account cancellato'}</b>{' '}
        {p.stato === 'bozza' && !p.pubblicata_il ? 'ha creato la pagina' : 'sta modificando'}
        <br />
        salvato {quando(p.modificata)}
        {p.stato === 'bozza' && ', mai pubblicata'}
      </span>
    );
  return (
    <span className="meta">
      <b>{p.pubblicata_da ?? 'Account cancellato'}</b>
      <br />
      pubblicata {quando(p.pubblicata_il)}
    </span>
  );
}

export function PagineSito() {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const q = useQuery({
    queryKey: ['admin', 'pagine-sito'],
    queryFn: () => api<VocePagina[]>('/api/admin/pagine-sito'),
  });
  const [nuova, setNuova] = useState(false);
  const [errore, setErrore] = useState('');
  const aggiorna = async () => {
    await rinfresca('/api/menu');
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['admin', 'pagine-sito'] }),
      qc.invalidateQueries({ queryKey: ['menu'] }),
    ]);
  };
  const azione = useMutation({
    mutationFn: (f: () => Promise<unknown>) => f(),
    onSuccess: () => aggiorna(),
    onError: (e) => setErrore(messaggioDi(e)),
  });
  if (q.isError) return <Messaggio testo={messaggioDi(q.error)} />;
  if (!q.data) return <div className="card vuoto-msg">Carico le pagine…</div>;
  // le versioni della guida per la prima uscita stanno nel loro riquadro (change guida-prima-uscita)
  const pagine = q.data.filter((p) => !eGuida(p.slug));
  const nuove = pagine.filter((p) => !p.di_base);
  const statoDi = (slug: string) => {
    const p = q.data.find((x) => x.slug === slug);
    // testo di partenza mai toccato: basta dirlo una volta, senza ripetere "Pubblicata" su ogni riga
    if (!p || p.stato === 'originale') return <span className="meta guida-stato">Testo di partenza</span>;
    return (
      <span className="guida-stato">
        <Stato p={p} />
        <ChiQuando p={p} />
      </span>
    );
  };

  const spostaMenu = (slug: string, d: number) => {
    const ordine = nuove.map((p) => p.slug);
    const i = ordine.indexOf(slug);
    const j = i + d;
    if (i < 0 || j < 0 || j >= ordine.length) return;
    [ordine[i], ordine[j]] = [ordine[j] as string, ordine[i] as string];
    azione.mutate(() => api('/api/admin/menu', { method: 'PUT', body: { ordine } }));
  };

  return (
    <div className="pagine-sito">
      <InterruttoreQuiz />
      <FunzioniSito />
      <StagioniSito />
      <div className="card pagine-elenco">
        <div className="pagine-testa">
          <h2>Pagine del sito</h2>
          <button type="button" className="btn" onClick={() => setNuova(true)}>
            + Nuova pagina
          </button>
        </div>
        <p className="meta">
          Le modifiche restano in bozza finché non premi Pubblica: i visitatori vedono sempre l&apos;ultima versione
          pubblicata.
        </p>
        {errore && <Messaggio testo={errore} />}
        <ul className="pagine-righe">
          {pagine.map((p) => (
            <li key={p.slug} className="pagina-riga">
              <span className="pagina-mini" aria-hidden="true">
                {immagine(p.foto) ? <img src={immagine(p.foto)} alt="" loading="lazy" /> : <i />}
              </span>
              <span className="pagina-nome">
                <b>{p.titolo}</b>
                <span className="meta">{p.slug === 'home' ? 'pagina iniziale' : '/' + p.slug}</span>
              </span>
              <ChiQuando p={p} />
              <Stato p={p} />
              <span className="pagina-azioni">
                <Link className="btn sec pic" to={`/area/direttivo/pagine/${p.slug}`}>
                  Modifica
                </Link>
                {!p.di_base && (
                  <button
                    type="button"
                    className="btn sec pic"
                    onClick={() =>
                      void chiedi({
                        titolo: `Eliminare la pagina "${p.titolo}"?`,
                        testo: 'La pagina sparisce dal sito e dal menu con tutto il suo storico. Non si può annullare.',
                        conferma: 'Elimina la pagina',
                        pericolo: true,
                        spunta: true,
                      }).then(
                        (ok) =>
                          ok && azione.mutate(() => api(`/api/admin/pagine-sito/${p.slug}`, { method: 'DELETE' })),
                      )
                    }
                  >
                    Elimina
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
        <p className="pagine-legali">
          <Icona nome="documento" /> Privacy e Statuto sono testi legali: non si modificano da qui, ma con una richiesta
          di modifica al sito.
        </p>
      </div>

      <aside className="card pagine-menu">
        <h2>Menu del sito</h2>
        <p className="meta">
          Le pagine nuove si aggiungono dopo le voci fisse; usa le frecce per cambiarne l&apos;ordine.
        </p>
        <ul>
          {FISSE.map(([ico, n]) => (
            <li key={n} className="menu-voce">
              <Icona nome={ico} /> <b>{n}</b> <span className="meta">fissa</span>
            </li>
          ))}
          {nuove.map((p, i) => (
            <li key={p.slug} className={'menu-voce' + (p.nel_menu ? ' nuova' : ' fuori')}>
              <label className="check" title="Mostra nel menu">
                <input
                  type="checkbox"
                  role="switch"
                  aria-label={`Mostra "${p.titolo}" nel menu`}
                  checked={p.nel_menu}
                  onChange={(e) =>
                    azione.mutate(() =>
                      api(`/api/admin/pagine-sito/${p.slug}`, {
                        method: 'PATCH',
                        body: { nel_menu: e.target.checked },
                      }),
                    )
                  }
                />
              </label>
              <span className="menu-nome">
                <b>{p.titolo}</b>
                <span className="meta">
                  {!p.nel_menu ? 'fuori dal menu' : p.stato === 'bozza' ? 'dopo la pubblicazione' : 'nel menu'}
                </span>
              </span>
              <span className="menu-frecce">
                <button type="button" aria-label="Sposta su" disabled={!i} onClick={() => spostaMenu(p.slug, -1)}>
                  ↑
                </button>
                <button
                  type="button"
                  aria-label="Sposta giù"
                  disabled={i === nuove.length - 1}
                  onClick={() => spostaMenu(p.slug, 1)}
                >
                  ↓
                </button>
              </span>
            </li>
          ))}
        </ul>
        <div className="pagine-consiglio">
          <b>Prima di pubblicare</b>
          <p>
            Ogni pagina si può aprire in anteprima, al telefono e al computer, esattamente come la vedranno i
            visitatori.
          </p>
        </div>
      </aside>
      <GuidaVersioni statoDi={statoDi} />
      <ListaZaino />
      <FotoNonUsate />
      {nuova && <NuovaPagina chiudi={() => setNuova(false)} fatto={aggiorna} />}
    </div>
  );
}

function NuovaPagina({ chiudi, fatto }: { chiudi: () => void; fatto: () => Promise<unknown> }) {
  const navigate = useNavigate();
  const [titolo, setTitolo] = useState('');
  const [indirizzo, setIndirizzo] = useState('');
  const [toccato, setToccato] = useState(false);
  const [menu, setMenu] = useState(true);
  const [errore, setErrore] = useState('');
  const slug = toccato ? indirizzo : indirizzoDa(titolo);
  return (
    <Modale chiudi={chiudi}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setErrore('');
          void api('/api/admin/pagine-sito', { method: 'POST', body: { titolo, slug, nel_menu: menu } })
            .then(() => fatto())
            .then(() => navigate(`/area/direttivo/pagine/${slug}`))
            .catch((err: unknown) => setErrore(messaggioDi(err)));
        }}
      >
        <h2>Nuova pagina</h2>
        <label>
          Titolo *
          <input required maxLength={80} value={titolo} onChange={(e) => setTitolo(e.target.value)} autoFocus />
        </label>
        <label>
          Indirizzo
          <span className="campo-indirizzo">
            <span className="meta">trequintitrekking.it/</span>
            <input
              maxLength={40}
              value={slug}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              title="Solo lettere minuscole, numeri e trattini"
              onChange={(e) => {
                setToccato(true);
                setIndirizzo(e.target.value.toLowerCase());
              }}
            />
          </span>
        </label>
        <label className="check">
          <input type="checkbox" role="switch" checked={menu} onChange={(e) => setMenu(e.target.checked)} /> Mostra nel
          menu del sito
        </label>
        <p className="meta">La pagina nasce come bozza: i visitatori la vedono solo dopo la prima pubblicazione.</p>
        {errore && <Messaggio testo={errore} />}
        <div className="pulsanti">
          <button type="submit" className="btn">
            Crea e modifica
          </button>
          <button type="button" className="btn sec" onClick={chiudi}>
            Annulla
          </button>
        </div>
      </form>
    </Modale>
  );
}
