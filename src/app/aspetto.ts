// Aspetto del sito per ognuno (change tema-stagionale, spec sito-pubblico): decorazioni di stagione, animazioni e
// testo grande. Come il tema chiaro e scuro, le scelte restano sul dispositivo (localStorage) e valgono anche per
// chi non ha fatto l'accesso; si applicano come attributi sulla radice, letti dal CSS.

import { useSyncExternalStore } from 'react';

export type Scelta = 'decorazioni' | 'animazioni' | 'testo';

/** Come si chiamano nel menu e cosa vale finché il visitatore non sceglie. */
export const SCELTE: { chiave: Scelta; nome: string; predefinita: boolean }[] = [
  { chiave: 'decorazioni', nome: 'Decorazioni di stagione', predefinita: true },
  { chiave: 'animazioni', nome: 'Animazioni', predefinita: true },
  { chiave: 'testo', nome: 'Testo grande', predefinita: false },
];

const chiave = (s: Scelta) => 'tq-' + s;
const ascoltatori = new Set<() => void>();

export function scelta(s: Scelta): boolean {
  const predefinita = SCELTE.find((x) => x.chiave === s)?.predefinita ?? true;
  try {
    const v = localStorage.getItem(chiave(s));
    return v === null ? predefinita : v === '1';
  } catch {
    return predefinita;
  }
}

/** data-decorazioni="no", data-animazioni="no", data-testo="grande" sulla radice. */
export function applicaAspetto(): void {
  const r = document.documentElement.dataset;
  r.decorazioni = scelta('decorazioni') ? 'si' : 'no';
  r.animazioni = scelta('animazioni') ? 'si' : 'no';
  r.testo = scelta('testo') ? 'grande' : 'normale';
}

export function cambiaScelta(s: Scelta, valore: boolean): void {
  try {
    const predefinita = SCELTE.find((x) => x.chiave === s)?.predefinita;
    if (valore === predefinita) localStorage.removeItem(chiave(s));
    else localStorage.setItem(chiave(s), valore ? '1' : '0');
  } catch {
    // senza localStorage la scelta vale fino alla chiusura della pagina
  }
  applicaAspetto();
  ascoltatori.forEach((f) => f());
}

const iscrivi = (f: () => void) => {
  ascoltatori.add(f);
  return () => ascoltatori.delete(f);
};

/** Valore di una scelta che si aggiorna quando il visitatore la cambia dal menu. */
export const useScelta = (s: Scelta): boolean =>
  useSyncExternalStore(
    iscrivi,
    () => scelta(s),
    () => SCELTE.find((x) => x.chiave === s)?.predefinita ?? true,
  );
