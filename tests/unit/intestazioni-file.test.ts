import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { chiama } from '../api/helpers';

// Spec piattaforma-sicurezza "File del frontend serviti senza il Worker" (change file-statici-diretti).

const regole = () => {
  const r: Record<string, Record<string, string>> = {};
  let dove = '';
  for (const riga of env.TEST_INTESTAZIONI_FILE.split('\n')) {
    if (!riga.trim() || riga.startsWith('#')) continue;
    if (!riga.startsWith(' ')) r[(dove = riga.trim())] = {};
    else {
      const [nome = '', ...valore] = riga.split(':');
      (r[dove] ??= {})[nome.trim().toLowerCase()] = valore.join(':').trim();
    }
  }
  return r;
};

describe('Intestazioni dei file serviti senza il Worker', () => {
  it('sono le stesse delle risposte del Worker, senza cache lunga', async () => {
    const r = regole();
    expect(Object.keys(r)).toEqual(['/*']);
    const file = r['/*'] ?? {};
    const risposta = await chiama('/api/non-esiste');
    expect(Object.keys(file).sort()).toEqual([
      'referrer-policy',
      'strict-transport-security',
      'x-content-type-options',
    ]);
    for (const [nome, valore] of Object.entries(file)) expect(risposta.headers.get(nome), nome).toBe(valore);
  });

  it('solo i file senza dati saltano il Worker, sw.js no', () => {
    const elenco = /"run_worker_first": \[([^\]]*)\]/.exec(env.TEST_WRANGLER)?.[1] ?? '';
    expect(elenco.match(/"[^"]+"/g)).toEqual([
      '"/*"',
      '"!/assets/*"',
      '"!/img/*"',
      '"!/fonts/*"',
      '"!/manifest.webmanifest"',
    ]);
  });
});
