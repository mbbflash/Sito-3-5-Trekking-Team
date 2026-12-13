import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { BASE } from './helpers';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';
import { exports } from 'cloudflare:workers';

// Scenari dalla spec pagine-uscite.

let d = '';
let id = 0;
beforeEach(async () => {
  await svuota();
  d = await creaDirettivo();
  id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(6) });
});

describe('Salvataggio dei blocchi', () => {
  it('scarta i blocchi non ammessi e limita i campi', async () => {
    const blocchi = [
      { tipo: 'titolo', testo: 'Ciao', icona: 'scarpone', allinea: 'centro' },
      { tipo: 'script', testo: '<script>' },
      { tipo: 'riquadro', testo: 'Attenzione', icona: 'inventata', stile: 'strano' },
      { tipo: 'grafica', nome: 'drago' },
      { tipo: 'foto', url: 'javascript:alert(1)', didascalia: 'x' },
      { tipo: 'pulsante', testo: '', url: 'https://esempio.it' },
      { tipo: 'separatore', extra: 1 },
    ];
    const r = await chiama(`/api/admin/eventi/${id}/pagina`, {
      method: 'POST',
      cookie: d,
      body: { blocchi, pubblicata: false },
    });
    const b = await r.json<{ blocchi: unknown[] }>();
    expect(b.blocchi).toEqual([
      { tipo: 'titolo', testo: 'Ciao', icona: 'scarpone', allinea: 'centro' },
      { tipo: 'riquadro', testo: 'Attenzione', icona: 'info', stile: 'info' },
      { tipo: 'grafica', nome: 'montagne' },
      { tipo: 'foto', url: '', didascalia: 'x' },
      { tipo: 'pulsante', testo: 'Apri', url: 'https://esempio.it' },
      { tipo: 'separatore' },
    ]);
  });

  it('accetta le foto caricate su R2 e le gallerie con al massimo 40 foto', async () => {
    const foto = Array.from({ length: 45 }, (_, i) => ({ url: `/foto/f${i}.jpg`, didascalia: `n${i}` }));
    const r = await chiama(`/api/admin/eventi/${id}/pagina`, {
      method: 'POST',
      cookie: d,
      body: {
        blocchi: [
          { tipo: 'galleria', foto: [...foto, { url: '/foto/../x.jpg' }] },
          { tipo: 'foto', url: '/foto/abc-1.webp' },
        ],
      },
    });
    const b = await r.json<{ blocchi: [{ foto: unknown[] }, { url: string }] }>();
    expect(b.blocchi[0].foto).toHaveLength(40);
    expect(b.blocchi[1].url).toBe('/foto/abc-1.webp');
  });

  // change privacy-senza-terzi: un'immagine di un altro sito manderebbe l'IP del visitatore a quel sito
  it('svuota le foto prese da altri siti e lascia i pulsanti esterni', async () => {
    const r = await chiama(`/api/admin/eventi/${id}/pagina`, {
      method: 'POST',
      cookie: d,
      body: {
        blocchi: [
          { tipo: 'foto', url: 'https://esempio.it/immagine.jpg' },
          { tipo: 'galleria', foto: [{ url: 'https://esempio.it/a.jpg' }, { url: '/foto/b.png' }] },
          { tipo: 'pulsante', testo: 'Iscriviti', url: 'https://www.esempio.it/iscrizioni' },
        ],
      },
    });
    const b = await r.json<{ blocchi: [{ url: string }, { foto: { url: string }[] }, { url: string }] }>();
    expect(b.blocchi[0].url).toBe('');
    expect(b.blocchi[1].foto.map((f) => f.url)).toEqual(['/foto/b.png']);
    expect(b.blocchi[2].url).toBe('https://www.esempio.it/iscrizioni');
  });
});

describe('Pubblicazione', () => {
  it('una bozza è visibile solo al direttivo; pubblicata è visibile a tutti e conservabile offline', async () => {
    await chiama(`/api/admin/eventi/${id}/pagina`, {
      method: 'POST',
      cookie: d,
      body: { blocchi: [{ tipo: 'testo', testo: 'Ciao' }], pubblicata: false },
    });
    expect((await chiama(`/api/eventi/${id}/pagina`)).status).toBe(404);
    const s = await creaSocio(d);
    expect((await chiama(`/api/eventi/${id}/pagina`, { cookie: s.cookie })).status).toBe(404);
    const anteprima = await chiama(`/api/eventi/${id}/pagina`, { cookie: d });
    expect(anteprima.status).toBe(200);
    expect(anteprima.headers.get('x-offline')).toBeNull();

    await chiama(`/api/admin/eventi/${id}/pagina`, {
      method: 'POST',
      cookie: d,
      body: { blocchi: [{ tipo: 'testo', testo: 'Ciao' }], pubblicata: true },
    });
    const r = await chiama(`/api/eventi/${id}/pagina`);
    expect(r.status).toBe(200);
    expect(r.headers.get('x-offline')).toBe('si');
    const b = await r.json<{ evento: Record<string, unknown>; blocchi: unknown[] }>();
    expect(b.evento.titolo).toBe('Pania');
    expect(b.evento).not.toHaveProperty('pagina');
    expect(b.evento.iscritti).toBe(0);
    expect(b.blocchi).toEqual([{ tipo: 'testo', testo: 'Ciao', allinea: '', dim: '' }]);
  });

  it('bozza e elenco delle pagine per il direttivo', async () => {
    await chiama(`/api/admin/eventi/${id}/pagina`, {
      method: 'POST',
      cookie: d,
      body: { blocchi: [{ tipo: 'separatore' }], pubblicata: true },
    });
    expect(await (await chiama(`/api/admin/eventi/${id}/bozza`, { cookie: d })).json()).toEqual({
      blocchi: [{ tipo: 'separatore' }],
      pubblicata: true,
    });
    const pagine = await (await chiama('/api/admin/pagine', { cookie: d })).json<{ id: number }[]>();
    expect(pagine.map((p) => p.id)).toEqual([id]);
    expect((await chiama('/api/admin/eventi/9999/bozza', { cookie: d })).status).toBe(404);
    expect((await chiama('/api/eventi/9999/pagina')).status).toBe(404);
  });
});

describe('Foto su R2', () => {
  async function carica(tipo: string, byte: number): Promise<Response> {
    const corpo = new Uint8Array(byte);
    return exports.default.fetch(
      new Request(BASE + '/api/admin/foto', {
        method: 'POST',
        headers: { 'content-type': tipo, cookie: d },
        body: corpo,
      }),
    );
  }

  it('carica una foto e la serve con cache lunga', async () => {
    const r = await carica('image/webp', 1000);
    const { url } = await r.json<{ url: string }>();
    expect(url).toMatch(/^\/foto\/[a-f0-9-]+\.webp$/);
    const f = await chiama(url);
    expect(f.status).toBe(200);
    expect(f.headers.get('content-type')).toBe('image/webp');
    expect(f.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
  });

  it('rifiuta formati non ammessi e file oltre 5 MB', async () => {
    expect(await (await carica('image/gif', 10)).json()).toEqual({
      errore: 'Formato non supportato: usa JPG, PNG o WebP.',
    });
    expect(await (await carica('image/jpeg', 5 * 1024 * 1024 + 1)).json()).toEqual({
      errore: 'Foto troppo grande (max 5 MB).',
    });
  });

  it('risponde 404 per una foto che non esiste', async () => {
    expect((await chiama('/foto/non-esiste.jpg')).status).toBe(404);
  });

  it('il caricamento è riservato al direttivo', async () => {
    const r = await exports.default.fetch(
      new Request(BASE + '/api/admin/foto', {
        method: 'POST',
        headers: { 'content-type': 'image/png' },
        body: new Uint8Array(3),
      }),
    );
    expect(r.status).toBe(401);
    expect(await env.DB.prepare('SELECT 1').first()).toBeTruthy();
  });
});
