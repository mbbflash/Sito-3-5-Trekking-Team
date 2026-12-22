import type { Server } from 'node:http';
import { expect, test, type Page } from '@playwright/test';
import { avviaAnteprima } from './anteprima-server';

// Impaginazione sorvegliata (change impaginazione-sorvegliata, spec flusso-contributi): giro di tutte le schermate
// dell'anteprima a 390 e 1440 px, con le sezioni chiuse aperte, alla ricerca di colonne schiacciate, griglie
// sbilanciate e pagine più larghe dello schermo. Nato dal difetto della PR 198 in Direttivo › Sito › Pagine.
// Una rotta nuova in src/app/main.tsx si aggiunge a uno di questi elenchi nella stessa PR.

const PUBBLICHE = [
  '',
  'eventi',
  'associazione',
  'convenzioni',
  'faq',
  'contatti',
  'sostienici',
  'privacy',
  'statuto',
  'conferma-posto',
  'disdici',
  'primo-accesso',
  'pagina-che-non-esiste',
];
const AREA = [
  'area',
  'area/uscite',
  'area/mie',
  'area/traguardi',
  'area/proponi',
  'area/profilo',
  'area/collega?h=esempio',
  'area/conferma/codice-di-esempio-0123',
];
const DIRETTIVO = [
  'area/direttivo',
  'area/direttivo/richieste',
  'area/direttivo/ricevute',
  'area/direttivo/soci',
  'area/direttivo/uscite',
  'area/direttivo/contenuti',
  'area/direttivo/pagine',
  'area/direttivo/pagine/home',
  'area/direttivo/statistiche',
  'area/direttivo/prossima-uscita',
  'area/direttivo/registro',
  'area/direttivo/foglio-soci',
  'area/direttivo/social',
  'area/direttivo/impostazioni',
  'area/direttivo/consumi',
  'area/direttivo/uscite/nuova',
];

let server: Server;
let base = '';

test.beforeAll(async () => {
  ({ base, server } = await avviaAnteprima());
});

test.afterAll(() => {
  server?.close();
});

/** Le tre regole, eseguite nella pagina; restituisce una riga per ogni problema trovato. */
function controlla(): string[] {
  const out: string[] = [];
  const visibile = (el: Element) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 0 && r.height > 0;
  };
  const nome = (el: Element) =>
    el.tagName.toLowerCase() +
    (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).join('.') : '');
  const percorso = (el: Element) => {
    const parti: string[] = [];
    for (let e: Element | null = el, i = 0; e && e !== document.body && i < 4; e = e.parentElement, i++)
      parti.unshift(nome(e));
    return parti.join(' > ');
  };

  // 1. pagina più larga dello schermo: si indica l'elemento più interno che esce a destra
  if (document.documentElement.scrollWidth > window.innerWidth + 1) {
    const fuori = [...document.querySelectorAll('body *')].filter(
      (e) => visibile(e) && e.getBoundingClientRect().right > window.innerWidth + 1,
    );
    const ultimo = fuori.find((e) => !fuori.some((f) => f !== e && e.contains(f))) ?? fuori[0];
    out.push(
      `pagina più larga dello schermo (${document.documentElement.scrollWidth} px)` +
        (ultimo ? `: ${percorso(ultimo)} arriva a ${Math.round(ultimo.getBoundingClientRect().right)} px` : ''),
    );
  }

  // 2. testo a capo lettera per lettera: colonna schiacciata
  const giro = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const visti = new Set<Element>();
  for (let n = giro.nextNode(); n; n = giro.nextNode()) {
    const testo = (n.textContent ?? '').trim();
    const el = n.parentElement;
    if (testo.length < 6 || !el || visti.has(el) || !visibile(el)) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    const righe = new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size;
    if (righe >= 3 && testo.length / righe < 5) {
      visti.add(el);
      out.push(`testo schiacciato "${testo.slice(0, 30)}" su ${righe} righe: ${percorso(el)}`);
    }
  }

  // 3. griglia con una cella bassa e larga accanto a una alta e stretta
  for (const g of document.querySelectorAll('body *')) {
    const s = getComputedStyle(g);
    if (!s.display.includes('grid') || !visibile(g)) continue;
    if (s.gridTemplateColumns.split(' ').filter(Boolean).length < 2) continue;
    const figli = [...g.children].filter(visibile).map((c) => ({ c, r: c.getBoundingClientRect() }));
    for (const a of figli)
      for (const b of figli) {
        if (a === b || Math.abs(a.r.top - b.r.top) > 4) continue;
        if (a.r.height < 70 && b.r.height > 4 * a.r.height && b.r.height > 250 && a.r.width > 1.6 * b.r.width)
          out.push(
            `griglia sbilanciata ${percorso(g)}: ${nome(a.c)} (${Math.round(a.r.width)} px) prende la colonna larga, ${nome(b.c)} resta in ${Math.round(b.r.width)} px`,
          );
      }
  }
  return [...new Set(out)];
}

async function guarda(page: Page, rotta: string, problemi: string[]) {
  await page.goto(base + '#/' + rotta);
  await page.locator('#app').waitFor();
  // aspetta che spariscano i "Carico…" e che arrivino le parti caricate a parte
  await page
    .waitForFunction(() => !/Carico[^a-z]/.test(document.querySelector('#app')?.textContent ?? ''), null, {
      timeout: 5000,
    })
    .catch(() => undefined);
  await page.waitForTimeout(250);
  await page.$$eval('details', (ds) => ds.forEach((d) => ((d as HTMLDetailsElement).open = true)));
  for (const p of await page.evaluate(controlla)) problemi.push(`/${rotta}: ${p}`);
}

async function entra(page: Page) {
  await page.goto(base + '#/area');
  await page.getByLabel('Email').fill('demo@trequinti.it');
  await page.getByLabel('Password').fill('sentieri');
  await page.getByRole('button', { name: 'Entra' }).click();
  await expect(page.getByRole('heading', { name: /Ciao/ })).toBeVisible();
}

/** Prime rotte dei link della pagina che corrispondono al filtro (per evento e uscita di esempio). */
async function link(page: Page, rotta: string, filtro: RegExp, quanti: number) {
  await page.goto(base + '#/' + rotta);
  let rotte: string[] = [];
  await expect
    .poll(async () => {
      const href = await page.$$eval('#app a[href]', (as) => as.map((a) => a.getAttribute('href') ?? ''));
      rotte = [...new Set(href.map((h) => h.replace(/^.*#\//, '').replace(/^\//, '')).filter((h) => filtro.test(h)))];
      return rotte.length;
    })
    .toBeGreaterThanOrEqual(quanti);
  return rotte.slice(0, quanti);
}

for (const larghezza of [390, 1440]) {
  test.describe(`impaginazione a ${larghezza} px`, () => {
    test.use({ viewport: { width: larghezza, height: 900 } });

    test('pagine pubbliche e pagina evento', async ({ page }) => {
      const problemi: string[] = [];
      const eventi = await link(page, 'eventi', /^eventi\/[^/]+$/, 1);
      for (const r of [...PUBBLICHE, ...eventi]) await guarda(page, r, problemi);
      expect(problemi).toEqual([]);
    });

    test('area soci', async ({ page }) => {
      const problemi: string[] = [];
      await entra(page);
      for (const r of AREA) await guarda(page, r, problemi);
      expect(problemi).toEqual([]);
    });

    test('pannello del direttivo ed editor', async ({ page }) => {
      test.slow();
      page.on('dialog', (d) => void d.accept());
      const problemi: string[] = [];
      await entra(page);
      const editor = await link(
        page,
        'area/direttivo/uscite',
        /^area\/direttivo\/uscite\/[^/]+\/(modifica|pagina)$/,
        2,
      );
      for (const r of [...DIRETTIVO, ...editor]) await guarda(page, r, problemi);
      expect(problemi).toEqual([]);
    });
  });
}
