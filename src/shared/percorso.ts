/**
 * Dati del percorso scritti nelle box di "Nuova uscita" (change uscita-dalle-box) e testi della pagina che ne
 * nascono: Descrizione del percorso, Auto e punti di ritrovo e il link della traccia. Gli stessi testi li usa il
 * modulo (pagina nuova) e il server (uscita modificata), così la pagina resta allineata alle box.
 */
export interface DatiPercorso {
  /** località di partenza del sentiero */
  partenza: string;
  /** ora di partenza a piedi, "HH:MM" */
  ora_partenza: string;
  /** rientro previsto, "HH:MM" */
  rientro: string;
  /** link della traccia (Wikiloc, Komoot…) */
  traccia: string;
}

export const PERCORSO_VUOTO: DatiPercorso = { partenza: '', ora_partenza: '', rientro: '', traccia: '' };

/** Legge la colonna salvata (JSON) senza mai fallire. */
export function leggiPercorso(v: unknown): DatiPercorso {
  try {
    const o = (typeof v === 'string' ? JSON.parse(v) : v) as Partial<DatiPercorso> | null;
    if (!o || typeof o !== 'object') return { ...PERCORSO_VUOTO };
    const s = (x: unknown) => (typeof x === 'string' ? x : '');
    return { partenza: s(o.partenza), ora_partenza: s(o.ora_partenza), rientro: s(o.rientro), traccia: s(o.traccia) };
  } catch {
    return { ...PERCORSO_VUOTO };
  }
}

/** Link sicuro: solo http(s), altrimenti vuoto. */
export const linkTraccia = (v: string): string => (/^https?:\/\/\S+$/i.test(v.trim()) ? v.trim() : '');

/** Link Google Maps che cerca il luogo di ritrovo. */
export const linkMappa = (luogo: string): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(luogo)}`;

/** Testo della sezione "Descrizione del percorso": nessun «…», le righe senza dato si saltano. */
export function testoDescrizione(descrizione: string, p: DatiPercorso): string {
  const righe: string[] = [];
  if (p.partenza.trim()) righe.push(`Partenza e arrivo: ${p.partenza.trim()}`);
  if (descrizione.trim()) righe.push(descrizione.trim());
  return righe.join('\n\n');
}

/** Testo della sezione "Auto e punti di ritrovo". */
export function testoRitrovo(ritrovo: string, ora: string, p: DatiPercorso): string {
  const righe: string[] = [];
  if (ritrovo.trim())
    righe.push(`- Ritrovo principale: [${ritrovo.trim()}](${linkMappa(ritrovo.trim())})${ora ? `, ore ${ora}` : ''}`);
  if (p.partenza.trim() || p.ora_partenza)
    righe.push(
      `- Partenza dell'escursione: ${[p.partenza.trim(), p.ora_partenza && `ore ${p.ora_partenza}`].filter(Boolean).join(', ')}`,
    );
  if (p.rientro) righe.push(`- Rientro previsto: ore ${p.rientro}`);
  righe.push("- Punti di ritrovo secondari per chi non ha l'auto: da concordare nelle chat");
  return righe.join('\n');
}

interface BloccoMinimo {
  tipo: string;
  nome?: string;
  testo?: string;
  url?: string;
}

/**
 * Aggiorna nei blocchi della pagina le sezioni che nascono dalle box; il resto della pagina non si tocca.
 * Restituisce i blocchi nuovi (copia).
 */
export function aggiornaBlocchiPercorso<T extends BloccoMinimo>(
  blocchi: T[],
  d: { descrizione: string; ritrovo: string; ora: string; percorso: DatiPercorso },
): T[] {
  return blocchi.map((b) => {
    if (b.tipo === 'testo' && b.nome === 'Descrizione del percorso') {
      const t = testoDescrizione(d.descrizione, d.percorso);
      return t ? { ...b, testo: t } : b;
    }
    if (b.tipo === 'testo' && b.nome === 'Auto e punti di ritrovo')
      return { ...b, testo: testoRitrovo(d.ritrovo, d.ora, d.percorso) };
    if (b.tipo === 'pulsante' && b.nome === 'Pulsante traccia (facoltativo)')
      return { ...b, url: linkTraccia(d.percorso.traccia) };
    return b;
  });
}

/** Dati delle box da cui nascono i testi della pagina di un'uscita nuova. */
export interface DatiBox {
  descrizione: string;
  ritrovo: string;
  ora: string;
  durata: string;
  percorso: DatiPercorso;
}

/**
 * Uscita nuova con la pagina già scritta: riporta nella pagina solo le box cambiate da `prima` a `dopo` (change
 * uscite-senza-sorprese). Una descrizione riscritta a mano, o copiata dall'uscita rifatta, resta e cambia solo la partenza.
 */
export function riallineaPagina<T extends BloccoMinimo>(blocchi: T[], prima: DatiBox, dopo: DatiBox): T[] {
  const vecchi = aggiornaBlocchiPercorso(blocchi, prima);
  const nuovi = aggiornaBlocchiPercorso(blocchi, dopo);
  return blocchi.map((b, i) => {
    if (b.tipo === 'dati') return prima.durata === dopo.durata ? b : { ...b, durata: dopo.durata };
    const v = vecchi[i] ?? b;
    const n = nuovi[i] ?? b;
    if (v.testo === n.testo && v.url === n.url) return b;
    if (b.nome === 'Descrizione del percorso' && b.testo !== v.testo) {
      const riga = (d: DatiBox) => testoDescrizione('', d.percorso);
      const da = riga(prima);
      return da && b.testo?.startsWith(da) ? { ...b, testo: (riga(dopo) + b.testo.slice(da.length)).trim() } : b;
    }
    return n;
  });
}
