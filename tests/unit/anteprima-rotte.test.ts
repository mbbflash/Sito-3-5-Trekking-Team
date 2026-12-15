import { expect, it } from 'vitest';
import { rispondi } from '../../src/app/anteprima/server';

// Ogni API del Worker deve avere una risposta nel server finto dell'anteprima (change manutenzione-codice, spec
// anteprima "Server finto allineato alle API"): se manca, l'anteprima risponde "Non disponibile nell'anteprima" e la
// schermata nuova si rompe solo lì, senza che nessuno se ne accorga.

const SORGENTI = import.meta.glob(['../../src/worker/**/*.ts'], {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

/** API che l'anteprima non deve imitare, con il motivo. */
const ESCLUSE: [RegExp, string][] = [[/^\/api\/quiz\//, 'il quiz della serata ha pagine sue, fuori dall’anteprima']];

/** Rotte `app.get('/api/...')` e simili scritte nel codice del Worker. */
function rotteDelWorker(): { metodo: string; percorso: string; file: string }[] {
  const rotte = [];
  for (const [file, testo] of Object.entries(SORGENTI))
    for (const m of testo.matchAll(/app\.(get|post|put|delete|patch|all)\(\s*[`'"](\/api\/[^`'"]+)[`'"]/g))
      rotte.push({ metodo: m[1] === 'all' ? 'GET' : (m[1] ?? 'get').toUpperCase(), percorso: m[2] ?? '', file });
  return rotte;
}

/** Percorso d'esempio: i parametri numerici diventano 1, gli altri "esempio". */
const esempio = (p: string) =>
  p.replace(/:id\{[^}]+\}|\$\{ID\}|:id\b/g, '1').replace(/:[a-z_]+(\{[^}]+\})?|\*/gi, 'esempio');

it('ogni API del Worker ha una risposta nel server finto dell’anteprima', async () => {
  const rotte = rotteDelWorker().filter((r) => !ESCLUSE.some(([re]) => re.test(r.percorso)));
  // un controllo sul controllo: se la ricerca delle rotte smettesse di funzionare il test passerebbe sempre
  expect(rotte.length).toBeGreaterThan(100);
  // si entra come la persona demo, che è del direttivo, così rispondono anche le rotte riservate
  const accesso = await rispondi('/api/login', 'POST', { email: 'demo@trequinti.it', password: 'sentieri' }, undefined);
  expect(accesso.status).toBe(200);
  const mancanti = [];
  for (const r of rotte) {
    const risposta = await rispondi(esempio(r.percorso), r.metodo, {}, undefined);
    if (risposta.status === 404 && (await risposta.text()).includes('Non disponibile nell'))
      mancanti.push(`${r.metodo} ${r.percorso} (${r.file.replace('../../src/worker/', '')})`);
  }
  expect(mancanti, 'aggiungi queste rotte a src/app/anteprima/server.ts').toEqual([]);
});
