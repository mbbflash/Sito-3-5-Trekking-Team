import { describe, expect, it } from 'vitest';

// Change componenti-divisi: nessun file dell'interfaccia cresce oltre MAX_RIGHE. Quando una schermata si avvicina al
// limite si divide in una cartella con un file per scheda o per passo (come direttivo/, schede/, nuova-uscita/,
// iscritti/), non si alza il limite. Escluso il server finto dell'anteprima, che è solo un elenco di dati di prova.

const MAX_RIGHE = 1100;
const ESCLUSI = new Set(['src/app/anteprima/server.ts']);

const file = import.meta.glob(['/src/app/**/*.{ts,tsx}', '/src/quiz/**/*.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('dimensione dei file dell’interfaccia', () => {
  it(`nessun file oltre ${MAX_RIGHE} righe`, () => {
    expect(Object.keys(file).length).toBeGreaterThan(50);
    const lunghi = Object.entries(file)
      .map(([p, t]) => [p.replace(/^\//, ''), t.split('\n').length] as const)
      .filter(([p, n]) => n > MAX_RIGHE && !ESCLUSI.has(p));
    expect(lunghi).toEqual([]);
  });
});
