// Cancella le anteprime (Worker Previews "pr-<numero>") delle PR non più aperte (change anteprime-pulite).
// Ogni anteprima crea due namespace di Durable Object (quiz e presenze in diretta) e il piano gratuito ne ammette 100 per account: senza pulizia,
// arrivati a 100 nessuna PR riceve più l'anteprima. Cloudflare non cancella da solo le Preview vecchie.
//
// Uso nel workflow Anteprima: node scripts/pulisci-anteprime.mjs
// Variabili: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, GITHUB_TOKEN, GITHUB_REPOSITORY.
// Facoltativa TENERE: numero di una PR da non cancellare anche se risulta chiusa (la PR della run in corso).

const WORKER = 'tre-quinti-trekking-anteprima';
const {
  CLOUDFLARE_API_TOKEN: cf,
  CLOUDFLARE_ACCOUNT_ID: conto,
  GITHUB_TOKEN: gh,
  GITHUB_REPOSITORY: repo,
} = process.env;
if (!cf || !conto || !gh || !repo) {
  console.log('Pulizia delle anteprime saltata: mancano token o account.');
  process.exit(0);
}
const base = `https://api.cloudflare.com/client/v4/accounts/${conto}/workers/workers/${WORKER}/previews`;
const intestazioniCf = { authorization: `Bearer ${cf}` };

/** Numeri delle PR aperte, da GitHub. */
async function aperte() {
  const numeri = new Set();
  for (let pagina = 1; pagina <= 10; pagina++) {
    const r = await fetch(`https://api.github.com/repos/${repo}/pulls?state=open&per_page=100&page=${pagina}`, {
      headers: { authorization: `Bearer ${gh}`, accept: 'application/vnd.github+json' },
    });
    if (!r.ok) throw new Error(`GitHub ${r.status}`);
    const lista = await r.json();
    for (const p of lista) numeri.add(p.number);
    if (lista.length < 100) break;
  }
  if (process.env.TENERE) numeri.add(Number(process.env.TENERE));
  return numeri;
}

/** Nomi delle anteprime esistenti, da Cloudflare; null se l'elenco non si può leggere. */
async function anteprime() {
  const nomi = [];
  for (let pagina = 1; pagina <= 20; pagina++) {
    const r = await fetch(`${base}?page=${pagina}&per_page=100`, { headers: intestazioniCf });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d?.success || !Array.isArray(d.result)) {
      console.log(`Elenco delle anteprime non leggibile (HTTP ${r.status}).`);
      return pagina === 1 ? null : nomi;
    }
    for (const p of d.result) if (typeof p?.name === 'string') nomi.push(p.name);
    const totale = d.result_info?.total_pages;
    if (d.result.length === 0 || (totale ? pagina >= totale : d.result.length < 100)) break;
  }
  return nomi;
}

const tenere = await aperte();
let nomi = await anteprime();
if (!nomi) {
  // senza elenco si provano i nomi delle ultime 300 PR chiuse; quelli che non esistono rispondono 404
  nomi = [];
  for (let pagina = 1; pagina <= 3; pagina++) {
    const r = await fetch(
      `https://api.github.com/repos/${repo}/pulls?state=closed&sort=updated&direction=desc&per_page=100&page=${pagina}`,
      { headers: { authorization: `Bearer ${gh}`, accept: 'application/vnd.github+json' } },
    );
    if (!r.ok) break;
    const lista = await r.json();
    for (const p of lista) nomi.push(`pr-${p.number}`);
    if (lista.length < 100) break;
  }
}
const daCancellare = nomi.filter((n) => {
  const m = /^pr-(\d+)$/.exec(n);
  return m && !tenere.has(Number(m[1]));
});
let cancellate = 0;
// a gruppi di 8, per non superare i limiti dell'API
for (let i = 0; i < daCancellare.length; i += 8) {
  const esiti = await Promise.all(
    daCancellare.slice(i, i + 8).map(async (nome) => {
      const r = await fetch(`${base}/${encodeURIComponent(nome)}`, { method: 'DELETE', headers: intestazioniCf });
      if (r.ok) return true;
      if (r.status !== 404) console.log(`${nome}: non cancellata (HTTP ${r.status})`);
      return false;
    }),
  );
  cancellate += esiti.filter(Boolean).length;
}
console.log(`Anteprime trovate: ${nomi.length}; cancellate quelle di PR chiuse: ${cancellate}.`);
