import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

// Change un-solo-foglio-di-stile: i fogli di stile non tengono regole per classi che nessun componente usa più.
// Una classe è viva se il suo nome compare nel codice (componenti, pagine HTML, server) oppure se comincia con un
// prefisso composto a runtime, come `riq-${stile}` o 'ed-cf-' + stato. Quando un componente smette di usare una
// classe, la sua regola si toglie nella stessa PR.

// passati da vitest.config.ts: nei test un import di un .css, anche con ?raw, arriva vuoto
const fogli = env.TEST_FOGLI_STILE;

const codice = import.meta.glob(['/src/**/*.{ts,tsx,html}', '/*.html'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** Selettori di ogni regola (testo prima di "{" che non è una at-rule), con la riga dove cominciano. */
function selettori(css: string): { riga: number; sel: string }[] {
  const pulito = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const out: { riga: number; sel: string }[] = [];
  let inizio = 0;
  for (let i = 0; i < pulito.length; i++) {
    const c = pulito[i];
    if (c === '{') {
      const testa = pulito.slice(inizio, i).trim();
      if (testa && !testa.startsWith('@') && !/^(from|to|[\d.]+%)(\s*,\s*(from|to|[\d.]+%))*$/.test(testa)) {
        const riga = pulito.slice(0, inizio + pulito.slice(inizio).search(/\S/)).split('\n').length;
        for (const s of testa.split(/,(?![^(]*\))/)) out.push({ riga, sel: s.trim() });
      }
      inizio = i + 1;
    } else if (c === '}' || c === ';') inizio = i + 1;
  }
  return out;
}

describe('fogli di stile senza regole morte', () => {
  const testo = Object.values(codice).join('\n');
  const parole = new Set(testo.match(/[A-Za-z_][\w-]*/g));
  const prefissi = [
    ...new Set([...testo.matchAll(/([A-Za-z][\w-]*-)(?:\$\{|['"`]\s*\+)/g)].flatMap((m) => (m[1] ? [m[1]] : []))),
  ];
  const viva = (c: string) => parole.has(c) || prefissi.some((p) => c.startsWith(p));

  it('ogni classe e id dei selettori compare nel codice', () => {
    expect(Object.keys(fogli).length).toBeGreaterThan(5);
    expect(parole.has('btn')).toBe(true);
    const morti: string[] = [];
    for (const [file, css] of Object.entries(fogli))
      for (const { riga, sel } of selettori(css)) {
        const nomi = [...sel.replace(/\[[^\]]*\]/g, '').matchAll(/[.#]([A-Za-z_][\w-]*)/g)].flatMap((m) =>
          m[1] ? [m[1]] : [],
        );
        const assenti = nomi.filter((n) => !viva(n));
        if (assenti.length) morti.push(`${file}:${riga} ${sel} (${assenti.join(', ')})`);
      }
    expect(morti).toEqual([]);
  });

  it('il vecchio foglio storico non torna', () => {
    expect(Object.keys(fogli).some((f) => f.endsWith('stili-storici.css'))).toBe(false);
  });
});
