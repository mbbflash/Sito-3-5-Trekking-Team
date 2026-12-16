// Change pubblicazione-protetta: le anteprime delle PR girano con il codice e il wrangler.jsonc della PR, quindi un
// errore nella configurazione (l'id del database di produzione copiato nell'anteprima) porterebbe una PR sui dati
// veri dei soci. Questo test lo ferma in CI.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

/** JSON con commenti `//` e `/* *\/` e virgole finali: toglie commenti e virgole fuori dalle stringhe. */
export function leggiJsonc(testo: string): unknown {
  let out = '';
  let inStringa = false;
  for (let i = 0; i < testo.length; i++) {
    const c = testo[i] ?? '';
    if (inStringa) {
      out += c;
      if (c === '\\') out += testo[++i] ?? '';
      else if (c === '"') inStringa = false;
    } else if (c === '"') {
      inStringa = true;
      out += c;
    } else if (c === '/' && testo[i + 1] === '/') {
      while (i < testo.length && testo[i] !== '\n') i++;
      out += '\n';
    } else if (c === '/' && testo[i + 1] === '*') {
      i = testo.indexOf('*/', i + 2) + 1;
      if (i === 0) break;
    } else out += c;
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
}

interface Risorse {
  name?: string;
  routes?: unknown[];
  d1_databases?: { database_name: string; database_id: string }[];
  r2_buckets?: { bucket_name: string }[];
}
type Config = Risorse & { env?: Record<string, Risorse & { previews?: Risorse }> };

describe("configurazione dell'anteprima", () => {
  const cfg = leggiJsonc(env.TEST_WRANGLER) as Config;
  const anteprima = cfg.env?.anteprima;
  const db = new Set((cfg.d1_databases ?? []).flatMap((d) => [d.database_id, d.database_name]));
  const bucket = new Set((cfg.r2_buckets ?? []).map((b) => b.bucket_name));

  it('legge i commenti e le virgole finali senza toccare le stringhe', () => {
    expect(leggiJsonc('{ "a": "http://x", // nota\n "b": [1, 2,], /* c */ }')).toEqual({ a: 'http://x', b: [1, 2] });
  });

  it('il Worker di anteprima ha un nome suo e nessun dominio', () => {
    // senza "name" wrangler usa <nome>-anteprima
    expect(anteprima).toBeTruthy();
    expect(anteprima?.name ?? `${cfg.name}-anteprima`).not.toBe(cfg.name);
    expect(anteprima?.routes ?? []).toEqual([]);
  });

  for (const [nome, r] of [
    ['anteprima', anteprima],
    ['anteprime delle PR', anteprima?.previews],
  ] as const)
    it(`${nome}: database e bucket diversi da quelli di produzione`, () => {
      expect(r?.d1_databases?.length).toBeTruthy();
      for (const d of r?.d1_databases ?? []) {
        expect(db.has(d.database_id)).toBe(false);
        expect(db.has(d.database_name)).toBe(false);
      }
      for (const b of r?.r2_buckets ?? []) expect(bucket.has(b.bucket_name)).toBe(false);
    });
});
