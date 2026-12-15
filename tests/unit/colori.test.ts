// Change palette-bordeaux-bosco (spec colori): ogni colore si scrive solo in src/app/colori.css e, per chi non legge
// le variabili CSS, in src/shared/colori.ts. Questo test controlla che i due file coincidano e che nel resto del
// codice non compaiano colori scritti a mano.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { COLORI, COLORI_SCURO } from '../../src/shared/colori';
import indexHtml from '../../index.html?raw';
import anteprimaHtml from '../../anteprima.html?raw';
import quizHtml from '../../quiz.html?raw';
import manifest from '../../public/manifest.webmanifest?raw';

// i .ts e .tsx arrivano con import.meta.glob; i .css dal binding TEST_FILE_CSS (vitest.config.ts), perché un import
// di un foglio di stile nei test arriva vuoto
const FILE: Record<string, string> = {
  ...import.meta.glob<string>('../../src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }),
  ...Object.fromEntries(env.TEST_FILE_CSS.map((f) => [`../../${f.nome}`, f.testo])),
};
const cssColori = FILE['../../src/app/colori.css'] ?? '';

// File esclusi, con il motivo:
const ESCLUSI = new Set([
  '../../src/app/colori.css', // la palette
  '../../src/shared/colori.ts', // la palette per email, canvas e Worker
  '../../src/app/componenti/LogoGoogle.tsx', // colori ufficiali del logo Google
  '../../src/app/aics/segnalibro.ts', // gira da solo sul sito AICS: non può importare la palette
  '../../src/worker/worker-configuration.d.ts', // tipi generati da wrangler
]);
// righe escluse: pelli e capelli degli avatar restano una scala realistica a parte
const RIGHE_ESCLUSE = [/^export const (PELLI|COLORI_CAPELLI) = /];

const camel = (n: string) => n.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());

function variabili(blocco: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of blocco.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})\s*;/g)) {
    const [, nome, valore] = m;
    if (nome && valore) out[camel(nome)] = valore;
  }
  return out;
}

const inizioScuro = cssColori.indexOf(":root[data-tema='scuro']");
const chiaro = variabili(cssColori.slice(0, inizioScuro));
const scuro = variabili(cssColori.slice(inizioScuro));

describe('palette unica', () => {
  it('colori.css e colori.ts hanno gli stessi valori nel tema chiaro', () => {
    expect(chiaro).toEqual(COLORI);
  });

  it('colori.css e colori.ts hanno gli stessi valori nel tema scuro', () => {
    expect(scuro).toEqual(COLORI_SCURO);
  });

  it('ogni ruolo del tema scuro esiste anche nel tema chiaro', () => {
    for (const nome of Object.keys(COLORI_SCURO)) expect(Object.keys(COLORI)).toContain(nome);
  });

  it('nessun colore scritto a mano fuori dalla palette', () => {
    const trovati: string[] = [];
    for (const [file, testo] of Object.entries(FILE)) {
      if (ESCLUSI.has(file)) continue;
      testo.split('\n').forEach((riga, i) => {
        if (RIGHE_ESCLUSE.some((r) => r.test(riga))) return;
        const senzaEntita = riga.replace(/&#\d+;/g, '').replace(/url\(#[^)]*\)/g, '');
        const colore = senzaEntita.match(/(?<![\w&$])#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b|\brgba?\(\s*\d/);
        if (colore) trovati.push(`${file.replace('../../', '')}:${i + 1} ${colore[0]}`);
      });
    }
    expect(trovati).toEqual([]);
  });

  it('il colore delle barre del browser è quello della palette', () => {
    const tema = (html: string) => /name="theme-color" content="(#[0-9a-f]{6})"/i.exec(html)?.[1]?.toLowerCase();
    expect(tema(indexHtml)).toBe(COLORI.marchio);
    expect(tema(anteprimaHtml)).toBe(COLORI.marchio);
    expect(tema(quizHtml)).toBe(COLORI.illBosco);
    const m = JSON.parse(manifest) as { theme_color: string; background_color: string };
    expect(m.theme_color).toBe(COLORI.marchio);
    expect(m.background_color).toBe(COLORI.sfondo);
  });
});
