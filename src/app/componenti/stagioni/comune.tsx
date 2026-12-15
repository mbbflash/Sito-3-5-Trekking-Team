import type { CSSProperties, ReactNode } from 'react';
import './comune.css';

// Pezzi comuni delle decorazioni di stagione (change tema-stagionale). Il profilo delle montagne della testata è un
// SVG alto 120 px e largo quanto la pagina (viewBox 0 0 1000 120, deformato in larghezza): il crinale davanti passa
// per questi punti, quindi a ogni larghezza si sa a che altezza appoggiare lucine, uova e fiori.

const CRINALE: [number, number][] = [
  [0, 95],
  [150, 55],
  [270, 90],
  [430, 40],
  [570, 90],
  [700, 65],
  [1000, 120],
];
export const ALTEZZA = 120;

/** y del crinale (0 in alto, 120 in basso) a x tra 0 e 1000. */
export function cresta(x: number): number {
  for (let i = 1; i < CRINALE.length; i++) {
    const [x0, y0] = CRINALE[i - 1] ?? [0, ALTEZZA];
    const [x1, y1] = CRINALE[i] ?? [1000, ALTEZZA];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return ALTEZZA;
}

/** Posizione di un elemento appoggiato al crinale a x (0-1000), alzato di `su` pixel. */
export const sulCrinale = (x: number, su = 0, extra?: CSSProperties): CSSProperties => ({
  left: `${x / 10}%`,
  bottom: `${ALTEZZA - cresta(x) - 2 + su}px`,
  ...extra,
});

/**
 * Posizione nel cielo (classe `cielo`): x in percentuale da sinistra, y in pixel sopra il fondo della testata. Il
 * cielo usato è la fascia sopra le montagne e sotto il testo; da telefono si stringe verso le montagne.
 */
export const inCielo = (x: number, y: number, extra?: CSSProperties): CSSProperties =>
  ({
    left: `${x}%`,
    '--y': `${y}px`,
    ...extra,
  }) as CSSProperties;

/** Ritardo d'animazione come variabile CSS. */
export const ritardo = (s: number, extra?: CSSProperties): CSSProperties =>
  ({ '--r': `${s}s`, ...extra }) as CSSProperties;

/** SVG grande quanto il profilo delle montagne, per fili che seguono il crinale. */
export function SulleMontagne({ children }: { children: ReactNode }) {
  return (
    <svg className="st-monti" viewBox="0 0 1000 120" preserveAspectRatio="none">
      {children}
    </svg>
  );
}

/** Tracciato che segue il crinale da x0 a x1, `su` unità sopra. */
export function filo(x0: number, x1: number, su: number, passi = 24): string {
  const p: string[] = [];
  for (let i = 0; i <= passi; i++) {
    const x = x0 + ((x1 - x0) * i) / passi;
    // il filo pende un poco tra un punto e l'altro
    const pende = i % 2 ? 3 : 0;
    p.push(`${i ? 'L' : 'M'}${x.toFixed(1)} ${(cresta(x) - su + pende).toFixed(1)}`);
  }
  return p.join(' ');
}
