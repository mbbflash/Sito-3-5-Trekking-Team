import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

// Cosa si carica all'avvio del Worker (change risposte-piu-veloci): il connettore per assistenti AI ha più di cento
// strumenti da preparare e si importa solo alla prima richiesta che lo usa, con import().

const SORGENTI = import.meta.glob<string>('/src/**/*.ts', { query: '?raw', import: 'default', eager: true });

/** File raggiunti da `da` con gli import normali, senza quelli di soli tipi e gli import(). */
function caricatiCon(da: string): Set<string> {
  const visti = new Set<string>();
  const daFare = [da];
  for (let f = daFare.pop(); f; f = daFare.pop()) {
    if (visti.has(f)) continue;
    visti.add(f);
    for (const m of (SORGENTI[f] ?? '').matchAll(
      /^(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?'(\.[^']+)'/gm,
    )) {
      const base = new URL(m[1] ?? '', 'http://x' + f).pathname;
      const file = [`${base}.ts`, `${base}/index.ts`].find((x) => x in SORGENTI);
      if (file) daFare.push(file);
    }
  }
  return visti;
}

describe('avvio del Worker', () => {
  it('non carica il connettore per assistenti AI', () => {
    const caricati = caricatiCon('/src/worker/index.ts');
    // il percorso degli import funziona: le rotte del connettore ci sono, il resto no
    expect(caricati).toContain('/src/worker/mcp/rotte.ts');
    expect(caricati.size).toBeGreaterThan(50);
    const connettore = ['catalogo', 'letture', 'scritture', 'esecuzione', 'conferme', 'server', 'guide'];
    expect(connettore.map((x) => `/src/worker/mcp/${x}.ts`).filter((x) => !(x in SORGENTI) || caricati.has(x))).toEqual(
      [],
    );
  });

  it('gira vicino al database, anche nell’anteprima', () => {
    expect(env.TEST_WRANGLER.match(/"placement": \{ "region": "aws:eu-central-1" \}/g)).toHaveLength(1);
  });
});
