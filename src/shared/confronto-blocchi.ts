import type { Blocco } from './blocchi';
import { testiDi } from './controlli-pagina';

// Confronto tra due versioni di una pagina (change storico-pagine, spec pagine-sito "Confronto e ripristino").
// I blocchi uguali si allineano con la sottosequenza comune più lunga; tra due blocchi uguali, un blocco tolto e
// uno aggiunto dello stesso tipo valgono come "cambiato", e un blocco identico finito altrove come "spostato".
// Usato dal pannello Storico e dalla finestra Pubblica.

export type StatoRiga = 'uguale' | 'aggiunto' | 'tolto' | 'cambiato' | 'spostato';
export type Cambio = { prima: string; dopo: string };
export type RigaConfronto = { stato: StatoRiga; prima?: Blocco; dopo?: Blocco; cambi: Cambio[] };

const chiave = (b: Blocco) => JSON.stringify(b);

/** Testi diversi tra due blocchi dello stesso tipo, nell'ordine in cui compaiono. */
function cambiDi(prima: Blocco, dopo: Blocco): Cambio[] {
  const a = testiDi(prima);
  const b = testiDi(dopo);
  const cambi: Cambio[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++)
    if ((a[i] ?? '') !== (b[i] ?? '')) cambi.push({ prima: a[i] ?? '', dopo: b[i] ?? '' });
  return cambi;
}

export function confronta(prima: Blocco[], dopo: Blocco[]): RigaConfronto[] {
  const a = prima.map(chiave);
  const b = dopo.map(chiave);
  const pa = (i: number) => prima[i] as Blocco;
  const pd = (j: number) => dopo[j] as Blocco;
  // lunghezze della sottosequenza comune più lunga dei suffissi, in una tabella piatta
  const larghezza = b.length + 1;
  const lcs = new Array<number>((a.length + 1) * larghezza).fill(0);
  const L = (i: number, j: number) => lcs[i * larghezza + j] ?? 0;
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      lcs[i * larghezza + j] = a[i] === b[j] ? L(i + 1, j + 1) + 1 : Math.max(L(i + 1, j), L(i, j + 1));

  const righe: (RigaConfronto | null)[] = [];
  let tolti: number[] = [];
  let aggiunti: number[] = [];
  const chiudi = () => {
    // nello stesso tratto un blocco tolto e uno aggiunto dello stesso tipo sono lo stesso blocco cambiato
    const coppie = aggiunti.map((j) => ({ j, coppia: -1 }));
    for (const i of tolti) {
      if (b.includes(a[i] ?? '')) continue; // identico altrove: spostato, non cambiato
      const libero = coppie.find((x) => x.coppia < 0 && pd(x.j).tipo === pa(i).tipo);
      if (libero) libero.coppia = i;
    }
    for (const i of tolti)
      if (!coppie.some((x) => x.coppia === i)) righe.push({ stato: 'tolto', prima: pa(i), cambi: [] });
    for (const { j, coppia } of coppie)
      righe.push(
        coppia >= 0
          ? { stato: 'cambiato', prima: pa(coppia), dopo: pd(j), cambi: cambiDi(pa(coppia), pd(j)) }
          : { stato: 'aggiunto', dopo: pd(j), cambi: [] },
      );
    tolti = [];
    aggiunti = [];
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      chiudi();
      righe.push({ stato: 'uguale', prima: pa(i), dopo: pd(j), cambi: [] });
      i++;
      j++;
    } else if (j < b.length && (i >= a.length || L(i, j + 1) >= L(i + 1, j))) aggiunti.push(j++);
    else tolti.push(i++);
  }
  chiudi();

  // un blocco tolto in un punto e aggiunto identico in un altro è stato spostato
  for (let k = 0; k < righe.length; k++) {
    const r = righe[k];
    if (r?.stato !== 'aggiunto' || !r.dopo) continue;
    const c = chiave(r.dopo);
    const k2 = righe.findIndex((x) => x?.stato === 'tolto' && x.prima !== undefined && chiave(x.prima) === c);
    if (k2 < 0) continue;
    righe[k] = { stato: 'spostato', prima: r.dopo, dopo: r.dopo, cambi: [] };
    righe[k2] = null;
  }
  return righe.filter((r): r is RigaConfronto => r !== null);
}

/** Riassunto in parole delle differenze ("1 blocco cambiato, 2 aggiunti"). */
export function riassunto(righe: RigaConfronto[]): string[] {
  const conta = (s: StatoRiga) => righe.filter((r) => r.stato === s).length;
  const parti: [number, string, string][] = [
    [conta('aggiunto'), 'blocco aggiunto', 'blocchi aggiunti'],
    [conta('cambiato'), 'blocco modificato', 'blocchi modificati'],
    [conta('spostato'), 'blocco spostato', 'blocchi spostati'],
    [conta('tolto'), 'blocco tolto', 'blocchi tolti'],
  ];
  return parti.filter(([n]) => n).map(([n, uno, tanti]) => `${n} ${n === 1 ? uno : tanti}`);
}
