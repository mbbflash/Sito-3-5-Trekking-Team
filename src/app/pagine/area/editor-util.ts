import { linkTraccia, testoDescrizione, testoRitrovo } from '../../../shared/percorso';
import { pulisciBlocchi, type Blocco } from '../../../shared/blocchi';
import { gpxPubblico, riassumi } from '../../../shared/traccia';
import { leggiGpx } from '../../gpx';

// Funzioni dell'editor delle pagine, stesse regole di modello(), inMd() e caricaFoto() del sito storico.

export type TipoBlocco = Blocco['tipo'];

export const NOMI_BLOCCO: Partial<Record<TipoBlocco, string>> = {
  titolo: 'Titolo',
  testo: 'Testo',
  foto: 'Foto',
  galleria: 'Galleria',
  pulsante: 'Pulsante',
  dati: 'Dati tecnici',
  separatore: 'Separatore',
};

export const TIPI_AGG: [TipoBlocco, string][] = [
  ['testo', 'Testo'],
  ['titolo', 'Titolo'],
  ['riquadro', 'Riquadro'],
  ['foto', 'Foto'],
  ['galleria', 'Galleria'],
  ['pulsante', 'Pulsante'],
  ['dati', 'Dati tecnici'],
  ['grafica', 'Grafica'],
  ['separatore', 'Separatore'],
];

/** Completa i campi mancanti con le stesse regole del Worker. */
const completa = (grezzi: Record<string, unknown>[]): Blocco[] => pulisciBlocchi(grezzi);

export function nuovoBlocco(t: TipoBlocco): Blocco {
  const base: Partial<Record<TipoBlocco, Record<string, unknown>>> = {
    titolo: { testo: '' },
    testo: { testo: '' },
    foto: { url: '', didascalia: '' },
    galleria: { foto: [] },
    pulsante: { testo: 'Apri', url: '' },
    dati: { durata: '', quota_max: '', quota_min: '' },
    separatore: {},
    riquadro: { stile: 'attenzione', icona: 'attenzione', testo: '' },
    grafica: { nome: 'montagne' },
  };
  return completa([{ tipo: t, ...base[t] }])[0] as Blocco;
}

/** Dati dell'uscita e della scheda tecnica che riempiono il modello (change uscite-guidate). */
export interface DatiModello {
  durata?: string;
  quota_max?: string;
  quota_min?: string;
  /** descrizione del percorso dalla scheda tecnica o scritta nel percorso "Nuova uscita" */
  percorso?: string;
  /** località di partenza del sentiero */
  partenza?: string;
  ritrovo?: string;
  ora?: string;
  /** box del percorso (change uscita-dalle-box) */
  ora_partenza?: string;
  rientro?: string;
  traccia?: string;
}

/** Testo di esempio ancora da riscrivere: i modelli segnano con "…" i punti da completare. */
export const daCompletare = (b: Blocco): boolean =>
  (b.tipo === 'testo' || b.tipo === 'riquadro') && b.testo.includes('…');

/**
 * Modello predefinito: la struttura è fissa, si sostituiscono solo testi, foto e link. Con i dati dell'uscita
 * (percorso "Nuova uscita") dati tecnici, descrizione e ritrovo sono già compilati.
 */
export function modello(tipo: string, d: DatiModello = {}): Blocco[] {
  const blocchi = modelloVuoto(tipo);
  const testo = (nome: string, t: string) => {
    const b = blocchi.find((x) => x.nome === nome);
    if (b && b.tipo === 'testo' && t) b.testo = t;
  };
  for (const b of blocchi)
    if (b.tipo === 'dati') {
      b.durata = d.durata ?? b.durata;
      b.quota_max = d.quota_max ?? b.quota_max;
      b.quota_min = d.quota_min ?? b.quota_min;
    }
  // testi dalle box: nessun «…» da completare a mano (change uscita-dalle-box)
  const p = {
    partenza: d.partenza ?? '',
    ora_partenza: d.ora_partenza ?? '',
    rientro: d.rientro ?? '',
    traccia: d.traccia ?? '',
  };
  if (d.percorso || d.partenza) testo('Descrizione del percorso', testoDescrizione(d.percorso ?? '', p));
  if (d.ritrovo) testo('Auto e punti di ritrovo', testoRitrovo(d.ritrovo, d.ora ?? '', p));
  for (const b of blocchi)
    if (b.tipo === 'pulsante' && b.nome === 'Pulsante traccia (facoltativo)') b.url = linkTraccia(p.traccia);
  return blocchi;
}

function modelloVuoto(tipo: string): Blocco[] {
  if (tipo === 'evento')
    return completa([
      { tipo: 'foto', nome: 'Foto di copertina', url: '', didascalia: '' },
      { tipo: 'testo', nome: 'Presentazione', testo: 'Di cosa si tratta, per chi è, perché venire.' },
      { tipo: 'titolo', nome: 'Titolo sezione', testo: 'Programma' },
      { tipo: 'testo', nome: 'Programma', testo: 'Orari e momenti della serata.' },
      { tipo: 'titolo', nome: 'Titolo sezione', testo: 'Come partecipare' },
      {
        tipo: 'testo',
        nome: 'Come partecipare',
        testo: 'Come iscriversi, entro quando, quanto costa, cosa indicare nelle note.',
      },
      { tipo: 'pulsante', nome: 'Pulsante mappa', testo: 'Apri la mappa', url: '' },
      { tipo: 'separatore' },
      { tipo: 'titolo', nome: 'Titolo sezione', testo: 'Le foto' },
      { tipo: 'galleria', nome: "Foto dell'evento", foto: [] },
    ]);
  return completa([
    { tipo: 'foto', nome: 'Foto di copertina', url: '', didascalia: '' },
    { tipo: 'dati', nome: 'Dati tecnici', durata: '', quota_max: '', quota_min: '' },
    { tipo: 'titolo', nome: 'Titolo sezione', testo: 'Difficoltà lungo il sentiero', icona: 'attenzione' },
    {
      tipo: 'testo',
      nome: 'Difficoltà lungo il sentiero',
      testo:
        'Percorso di media lunghezza con dislivello modesto. Nessun tratto esposto, alcuni brevi tratti con buona pendenza.\n\nConsigliate scarpe o scarponcini da trekking con suola antiscivolo.',
    },
    { tipo: 'titolo', nome: 'Titolo sezione', testo: 'Necessario', icona: 'zaino' },
    {
      tipo: 'testo',
      nome: 'Necessario',
      testo:
        "- Scarpe o scarponcini da trekking (**obbligatorio**)\n- Almeno 2 litri d'acqua\n- Pranzo al sacco e spuntini\n- Abbigliamento a strati\n- K-way per vento o pioggia\n- Crema solare, cappello e occhiali da sole",
    },
    { tipo: 'titolo', nome: 'Titolo sezione', testo: 'Descrizione del percorso', icona: 'sentiero' },
    {
      tipo: 'testo',
      nome: 'Descrizione del percorso',
      testo: 'Partenza e arrivo: …\n\nDal paese saliamo fino a …, poi …',
    },
    {
      tipo: 'riquadro',
      nome: 'Avviso meteo',
      stile: 'attenzione',
      icona: 'pioggia',
      testo:
        "In caso di meteo incerto gli organizzatori possono annullare l'escursione o farla comunque con chi se la sente.",
    },
    { tipo: 'pulsante', nome: 'Pulsante traccia (facoltativo)', testo: 'Apri la traccia del percorso', url: '' },
    { tipo: 'titolo', nome: 'Titolo sezione', testo: 'Auto e punti di ritrovo', icona: 'auto' },
    {
      tipo: 'testo',
      nome: 'Auto e punti di ritrovo',
      testo:
        "- Ritrovo principale: … alle ore … (link Google Maps)\n- Partenza dell'escursione: … alle ore …\n- Rientro previsto: ore …\n- Punti di ritrovo secondari per chi non ha l'auto: da concordare nelle chat",
    },
    { tipo: 'grafica', nome: 'montagne' },
    { tipo: 'titolo', nome: 'Titolo sezione', testo: "Com'è andata", icona: 'foto' },
    { tipo: 'testo', nome: "Racconto (dopo l'uscita)", testo: '' },
    { tipo: 'galleria', nome: "Foto dell'uscita", foto: [] },
  ]);
}

/** Converte il testo modificato sulla pagina nel formato salvato (**grassetto**, *corsivo*, "- " elenchi). */
export function inMd(el: Element): string {
  const linea = (n: Node): string =>
    [...n.childNodes]
      .map((x) => {
        if (x.nodeType === Node.TEXT_NODE) return (x.textContent ?? '').replace(/\n/g, ' ');
        if (!(x instanceof Element)) return '';
        const t = x.tagName,
          dentro = linea(x);
        if (t === 'BR') return '\n';
        if ((t === 'B' || t === 'STRONG') && dentro.trim()) return '**' + dentro + '**';
        if ((t === 'I' || t === 'EM') && dentro.trim()) return '*' + dentro + '*';
        if (t === 'U' && dentro.trim()) return '__' + dentro + '__';
        const sty = (x.getAttribute('style') || '').toLowerCase();
        if (dentro.trim() && (t === 'MARK' || /background/.test(sty))) return '==' + dentro + '==';
        if (
          dentro.trim() &&
          ((t === 'SPAN' && x.classList.contains('rosso')) || t === 'FONT' || /(^|;)\s*color/.test(sty))
        )
          return '^^' + dentro + '^^';
        if (t === 'A') {
          const u = x.getAttribute('href') || '';
          return /^https:\/\//.test(u) ? u : dentro;
        }
        if (['P', 'DIV', 'UL', 'OL', 'LI'].includes(t)) return '\n\n' + blocchiMd(x) + '\n\n';
        return dentro;
      })
      .join('');
  const blocchiMd = (n: Element): string => {
    if (n.tagName === 'UL' || n.tagName === 'OL')
      return [...n.children].map((li) => '- ' + linea(li).replace(/\n+/g, ' ').trim()).join('\n');
    return linea(n);
  };
  return linea(el)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function ridimensiona(file: File): Promise<Blob> {
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, ko) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = ko;
      i.src = src;
    });
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height);
    // WebP dove il browser lo sa creare (Chrome, Edge, Firefox, Android), più leggero a parità di qualità; Safari
    // restituisce un PNG al posto del WebP e allora si usa il JPEG come prima (change foto-leggere)
    const webp = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.8));
    if (webp?.type === 'image/webp') return webp;
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
    if (!blob) throw new Error('Foto non leggibile');
    return blob;
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** Riduce la foto a 1600 px (WebP o JPEG) e la carica nell'archivio: restituisce l'indirizzo /foto/... */
export async function caricaFoto(file: File): Promise<string> {
  let blob: Blob;
  try {
    blob = await ridimensiona(file);
  } catch {
    throw new Error('Foto non leggibile: usa un file JPG, PNG o WebP.');
  }
  let r: Response;
  try {
    r = await fetch('/api/admin/foto', {
      method: 'POST',
      headers: { 'content-type': blob.type || 'image/jpeg' },
      body: blob,
      credentials: 'same-origin',
    });
  } catch {
    throw new Error('Serve la connessione a internet per caricare le foto.');
  }
  const d = (await r.json().catch(() => ({}))) as { url?: string; errore?: string };
  if (!r.ok || !d.url) throw new Error(d.errore || 'Caricamento non riuscito');
  return d.url;
}

/** Legge un file GPX, calcola numeri e profilo e carica un file nuovo con i soli punti: restituisce i campi del blocco
 *  "Traccia GPX" (change traccia-gpx, iscrizioni-e-presenze-ferme). */
export async function caricaTraccia(file: File): Promise<Record<string, unknown>> {
  if (file.size > 5 * 1024 * 1024) throw new Error('Traccia troppo grande (max 5 MB).');
  const punti = leggiGpx(await file.text());
  const riassunto = riassumi(punti);
  let r: Response;
  try {
    r = await fetch('/api/admin/tracce', {
      method: 'POST',
      headers: { 'content-type': 'application/gpx+xml' },
      body: gpxPubblico(punti),
      credentials: 'same-origin',
    });
  } catch {
    throw new Error('Serve la connessione a internet per caricare la traccia.');
  }
  const d = (await r.json().catch(() => ({}))) as { url?: string; errore?: string };
  if (!r.ok || !d.url) throw new Error(d.errore || 'Caricamento non riuscito');
  const nome = file.name.replace(/[^\w .()-]/g, '').slice(0, 76) || 'traccia';
  return { ...riassunto, file: d.url, nome_file: /\.gpx$/i.test(nome) ? nome : nome + '.gpx' };
}
