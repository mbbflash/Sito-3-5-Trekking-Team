import { exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { BASE } from './helpers';

// Spec piattaforma-sicurezza "Rimando al dominio principale", sito-pubblico "Vecchi indirizzi di Google Sites" e
// "Indicazioni per i motori di ricerca", pwa "App aperta o installata dalla beta" (change dominio-principale).

const apri = (indirizzo: string, metodo = 'GET'): Promise<Response> =>
  exports.default.fetch(
    new Request(indirizzo, {
      method: metodo,
      redirect: 'manual',
      ...(metodo === 'POST' ? { headers: { 'content-type': 'application/json' }, body: '{}' } : {}),
    }),
  );

describe('rimando al dominio principale', () => {
  it('beta: stessa pagina e stessa query sul dominio principale, 301 con cache di un giorno', async () => {
    const r = await apri('https://beta.trequintitrekking.it/uscite/12?vista=mese');
    expect(r.status).toBe(301);
    expect(r.headers.get('location')).toBe('https://trequintitrekking.it/uscite/12?vista=mese');
    expect(r.headers.get('cache-control')).toBe('max-age=86400');
  });

  it('www: rimanda al dominio principale', async () => {
    const r = await apri('https://www.trequintitrekking.it/');
    expect(r.status).toBe(301);
    expect(r.headers.get('location')).toBe('https://trequintitrekking.it/');
  });

  it('un POST dalla beta riceve 308, che non lo trasforma in GET', async () => {
    const r = await apri('https://beta.trequintitrekking.it/api/login', 'POST');
    expect(r.status).toBe(308);
    expect(r.headers.get('location')).toBe('https://trequintitrekking.it/api/login');
  });

  it('i vecchi indirizzi di Google Sites sulla beta vanno direttamente al dominio principale', async () => {
    const r = await apri('https://beta.trequintitrekking.it/home-page');
    expect(r.headers.get('location')).toBe('https://trequintitrekking.it/home-page');
  });

  it('dominio principale, quiz e altri host rispondono senza rimando', async () => {
    for (const indirizzo of [
      'https://trequintitrekking.it/',
      'https://quiz.trequintitrekking.it/',
      BASE + '/',
      'https://beta.trequintitrekking.it.esempio.it/',
    ]) {
      const r = await apri(indirizzo);
      expect(r.status, indirizzo).toBe(200);
    }
  });
});

describe('service worker della beta', () => {
  it('su beta /sw.js è uno script che svuota le cache e si cancella, senza rimando', async () => {
    const r = await apri('https://beta.trequintitrekking.it/sw.js');
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toContain('javascript');
    const testo = await r.text();
    expect(testo).toContain('caches.delete');
    expect(testo).toContain('registration.unregister');
    expect(testo).toContain('https://trequintitrekking.it');
  });

  it('sul dominio principale /sw.js non è lo script di chiusura', async () => {
    const r = await apri('https://trequintitrekking.it/sw.js');
    expect(await r.text()).not.toContain('registration.unregister');
  });
});

describe('vecchi indirizzi di Google Sites', () => {
  const casi: [string, string][] = [
    ['/home-page', '/'],
    ['/home-page/', '/'],
    ['/prossima-escursione', '/eventi'],
    ['/cena-fine-anno', '/eventi'],
    ['/archivio-escursioni', '/eventi?vista=archivio'],
    ['/archivio-escursioni/monte-corchia', '/eventi?vista=archivio'],
    ['/associazione/comitato-direttivo', '/associazione'],
    ['/associazione/storia', '/associazione'],
  ];
  for (const [vecchio, nuovo] of casi)
    it(`${vecchio} rimanda a ${nuovo}`, async () => {
      const r = await apri('https://trequintitrekking.it' + vecchio);
      expect(r.status).toBe(301);
      expect(r.headers.get('location')).toBe(nuovo);
    });

  it('le pagine con lo stesso indirizzo nei due siti rispondono senza rimando', async () => {
    for (const p of ['/associazione', '/convenzioni', '/contatti', '/faq'])
      expect((await apri('https://trequintitrekking.it' + p)).status, p).toBe(200);
  });

  it('una sottopagina della vecchia home non è rimandata', async () => {
    expect((await apri('https://trequintitrekking.it/home-page/altro')).status).not.toBe(301);
  });

  it('il dominio del quiz non applica i rimandi', async () => {
    expect((await apri('https://quiz.trequintitrekking.it/home-page')).status).not.toBe(301);
  });
});

describe('robots.txt', () => {
  it('esclude area soci, API e primo accesso', async () => {
    const r = await apri('https://trequintitrekking.it/robots.txt');
    expect(r.status).toBe(200);
    const testo = await r.text();
    for (const riga of ['Disallow: /area', 'Disallow: /api/', 'Disallow: /primo-accesso'])
      expect(testo).toContain(riga);
  });
});
