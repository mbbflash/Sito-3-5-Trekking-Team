import { MASSIMO_BLOCCHI, pulisciBlocchi, type Blocco } from './blocchi';

// Controlli prima di pubblicare una pagina (change pagine-modificabili, spec pagine-sito "Anteprima prima di
// pubblicare"). Gli avvisi non bloccano la pubblicazione, gli errori sì. Stesse regole nell'editor e nei test.

export type Problema = { indice: number; testo: string };
export type Controlli = { errori: Problema[]; avvisi: Problema[]; riepilogo: string[] };

/** Segno lasciato nei modelli dove va scritto qualcosa ("Partenza e arrivo: …"). */
const ESEMPIO = /(^|[\s:(])…/;

/** Testi scritti di un blocco, per i controlli e per il confronto tra versioni. */
export const testiDi = (b: Blocco): string[] => {
  switch (b.tipo) {
    case 'titolo':
    case 'testo':
    case 'riquadro':
      return [b.testo];
    case 'affiancati':
      return [b.titolo, b.testo];
    case 'intestazione':
      return [b.titolo, b.testo];
    case 'punti':
      return b.punti.flatMap((p) => [p.titolo, p.testo]);
    case 'domande':
      return b.domande.flatMap((d) => [d.d, d.r]);
    case 'invito':
      return [b.titolo, b.testo];
    default:
      return [];
  }
};

/** Foto con didascalia vuota, che i lettori di schermo non sanno descrivere. */
const fotoSenzaDescrizione = (b: Blocco): number => {
  if (b.tipo === 'foto') return b.url && !b.didascalia ? 1 : 0;
  if (b.tipo === 'affiancati') return b.foto && !b.didascalia ? 1 : 0;
  if (b.tipo === 'galleria') return b.foto.filter((f) => !f.didascalia).length;
  return 0;
};

const plurale = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`;

export function controllaPagina(blocchi: Blocco[], pubblicati: Blocco[] | null = null): Controlli {
  const errori: Problema[] = [];
  const avvisi: Problema[] = [];
  let senzaFoto = 0;
  let primaFoto = -1;
  blocchi.forEach((b, i) => {
    const n = fotoSenzaDescrizione(b);
    if (n) {
      senzaFoto += n;
      if (primaFoto < 0) primaFoto = i;
    }
    if (testiDi(b).some((t) => ESEMPIO.test(t)))
      avvisi.push({ indice: i, testo: 'Testo di esempio da completare (c\'è ancora "…")' });
    if (b.tipo === 'titolo' && !b.testo.trim()) errori.push({ indice: i, testo: 'Titolo vuoto' });
    if (b.tipo === 'intestazione' && !b.titolo.trim())
      errori.push({ indice: i, testo: "Titolo dell'intestazione vuoto" });
    if (b.tipo === 'pulsante' && !b.url) errori.push({ indice: i, testo: `Pulsante "${b.testo}" senza link` });
    if (b.tipo === 'traccia' && !b.file) errori.push({ indice: i, testo: 'Traccia GPX senza file' });
    if (b.tipo === 'intestazione')
      for (const p of b.pulsanti)
        if (p.testo && !p.url) errori.push({ indice: i, testo: `Pulsante "${p.testo}" senza link` });
    if (b.tipo === 'invito' && b.pulsante && !b.url)
      errori.push({ indice: i, testo: `Pulsante "${b.pulsante}" senza link` });
  });
  if (senzaFoto)
    avvisi.unshift({
      indice: primaFoto,
      testo: plurale(senzaFoto, 'foto senza descrizione', 'foto senza descrizione'),
    });
  return { errori, avvisi, riepilogo: pubblicati ? riepilogo(pubblicati, blocchi) : [] };
}

/** Perché una parte del blocco non arriva nel salvataggio: confronto tra com'è scritto e com'è dopo la pulizia. */
function perso(scritto: unknown, salvato: unknown, campo = ''): string | null {
  if (typeof scritto === 'string') {
    const t = scritto.trim();
    if (typeof salvato !== 'string' || t.length <= salvato.length) return null;
    if (campo === 'url') return 'Link non valido, non si salva: serve un indirizzo completo, che inizia con https://';
    if (!t.startsWith(salvato)) return null;
    const n = t.length - salvato.length;
    return `Testo troppo lungo: ${n === 1 ? "l'ultimo carattere non si salva" : `gli ultimi ${n} caratteri non si salvano`}`;
  }
  if (Array.isArray(scritto) && Array.isArray(salvato)) {
    const n = scritto.length - salvato.length;
    if (n > 0)
      return `Sono più di ${salvato.length}: ${n === 1 ? "l'ultimo non si salva" : `gli ultimi ${n} non si salvano`}`;
  }
  if (!scritto || typeof scritto !== 'object' || !salvato || typeof salvato !== 'object') return null;
  for (const [k, v] of Object.entries(scritto)) {
    const p = perso(v, (salvato as Record<string, unknown>)[k], k);
    if (p) return p;
  }
  return null;
}

/** Parti della pagina oltre i limiti, che il salvataggio taglierebbe in silenzio (change editor-che-non-perde). */
export function nonSalvati(blocchi: Blocco[], sito: boolean): Problema[] {
  const problemi = blocchi.slice(0, MASSIMO_BLOCCHI).flatMap((b, indice) => {
    // la traccia la calcola il sito, non si scrive a mano
    const testo = b.tipo === 'traccia' ? null : perso(b, pulisciBlocchi([b], sito)[0]);
    return testo ? [{ indice, testo }] : [];
  });
  if (blocchi.length > MASSIMO_BLOCCHI)
    problemi.push({
      indice: MASSIMO_BLOCCHI,
      testo: `La pagina ha più di ${MASSIMO_BLOCCHI} blocchi: da questo in poi non si salvano`,
    });
  return problemi;
}

/** Blocchi aggiunti, modificati e tolti rispetto alla versione pubblicata, in parole. */
export function differenze(prima: Blocco[], dopo: Blocco[]): { aggiunti: number; modificati: number; tolti: number } {
  const chiave = (b: Blocco) => JSON.stringify(b);
  const restiPrima = new Map<string, number>();
  for (const b of prima) restiPrima.set(chiave(b), (restiPrima.get(chiave(b)) ?? 0) + 1);
  const nuovi: Blocco[] = [];
  for (const b of dopo) {
    const k = chiave(b);
    const n = restiPrima.get(k) ?? 0;
    if (n) restiPrima.set(k, n - 1);
    else nuovi.push(b);
  }
  const vecchi = prima.filter((b) => {
    const k = chiave(b);
    const n = restiPrima.get(k) ?? 0;
    if (!n) return false;
    restiPrima.set(k, n - 1);
    return true;
  });
  // un blocco nuovo dello stesso tipo di uno tolto vale come modificato
  let modificati = 0;
  const tipiVecchi = vecchi.map((b) => b.tipo as string);
  for (const b of nuovi) {
    const k = tipiVecchi.indexOf(b.tipo);
    if (k >= 0) {
      tipiVecchi.splice(k, 1);
      modificati++;
    }
  }
  return { aggiunti: nuovi.length - modificati, modificati, tolti: tipiVecchi.length };
}

function riepilogo(prima: Blocco[], dopo: Blocco[]): string[] {
  const d = differenze(prima, dopo);
  const r: string[] = [];
  if (d.aggiunti) r.push(plurale(d.aggiunti, 'blocco aggiunto', 'blocchi aggiunti'));
  if (d.modificati) r.push(plurale(d.modificati, 'blocco modificato', 'blocchi modificati'));
  if (d.tolti) r.push(plurale(d.tolti, 'blocco tolto', 'blocchi tolti'));
  if (!r.length && JSON.stringify(prima) !== JSON.stringify(dopo)) r.push('Blocchi spostati');
  return r;
}
