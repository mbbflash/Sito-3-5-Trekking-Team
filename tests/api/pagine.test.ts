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
      pubblicati: [{ tipo: 'separatore' }],
      modifiche: false,
      versione: expect.any(String),
      in_modifica: null,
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
    // primi byte veri del formato: il server li controlla (revisione del 16 dicembre)
    const firme: Record<string, number[]> = {
      'image/webp': [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50],
      'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
      'image/jpeg': [0xff, 0xd8, 0xff],
    };
    corpo.set((firme[tipo] ?? []).slice(0, byte));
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

  it('un file che dice di essere una foto ma non lo è viene rifiutato', async () => {
    const r = await exports.default.fetch(
      new Request(BASE + '/api/admin/foto', {
        method: 'POST',
        headers: { 'content-type': 'image/jpeg', cookie: d },
        body: new TextEncoder().encode('<html>non sono una foto</html>'),
      }),
    );
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ errore: 'Il file non è una foto JPG, PNG o WebP.' });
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

// change pagine-modificabili: la bozza della pagina di un'uscita è separata dalla versione visibile
describe('Bozza separata dalla pagina pubblicata', () => {
  const testo = (t: string) => [
    { tipo: 'titolo', testo: 'Ritrovo' },
    { tipo: 'testo', testo: t },
  ];
  const versione = async () =>
    (await (await chiama(`/api/admin/eventi/${id}/bozza`, { cookie: d })).json<{ versione: string }>()).versione;
  const salvaBozza = async (blocchi: unknown[], letta?: string) =>
    chiama(`/api/admin/eventi/${id}/pagina/bozza`, {
      method: 'PUT',
      cookie: d,
      body: { blocchi, versione: letta ?? (await versione()) },
    });
  const pubblica = async (letta?: string) =>
    chiama(`/api/admin/eventi/${id}/pagina/pubblica`, {
      method: 'POST',
      cookie: d,
      body: { versione: letta ?? (await versione()) },
    });
  const pubblico = async () => (await chiama(`/api/eventi/${id}/pagina`)).json<{ blocchi: { testo?: string }[] }>();

  it('le modifiche restano nella bozza finché non si pubblica', async () => {
    await salvaBozza(testo('Piazza della chiesa alle 8'));
    expect((await chiama(`/api/eventi/${id}/pagina`)).status).toBe(404);
    expect((await pubblica()).status).toBe(200);
    expect((await pubblico()).blocchi[1]?.testo).toBe('Piazza della chiesa alle 8');

    // modifica di una pagina già online: i visitatori vedono ancora il ritrovo precedente
    await salvaBozza(testo('Parcheggio del campo sportivo alle 7'));
    expect((await pubblico()).blocchi[1]?.testo).toBe('Piazza della chiesa alle 8');
    const b = await (
      await chiama(`/api/admin/eventi/${id}/bozza`, { cookie: d })
    ).json<{
      blocchi: { testo?: string }[];
      pubblicati: { testo?: string }[];
      modifiche: boolean;
    }>();
    expect(b.modifiche).toBe(true);
    expect(b.blocchi[1]?.testo).toBe('Parcheggio del campo sportivo alle 7');
    expect(b.pubblicati[1]?.testo).toBe('Piazza della chiesa alle 8');

    await pubblica();
    expect((await pubblico()).blocchi[1]?.testo).toBe('Parcheggio del campo sportivo alle 7');
  });

  it('scarta le modifiche e nascondi la pagina', async () => {
    await salvaBozza(testo('Prima versione'));
    await pubblica();
    await salvaBozza(testo('Da buttare'));
    const scarta = (v: string) =>
      chiama(`/api/admin/eventi/${id}/pagina/scarta`, { method: 'POST', cookie: d, body: { versione: v } });
    expect((await scarta('vecchia')).status).toBe(409);
    expect((await scarta(await versione())).status).toBe(200);
    const b = await (await chiama(`/api/admin/eventi/${id}/bozza`, { cookie: d })).json<{ modifiche: boolean }>();
    expect(b.modifiche).toBe(false);
    await chiama(`/api/admin/eventi/${id}/pagina/nascondi`, { method: 'POST', cookie: d });
    expect((await chiama(`/api/eventi/${id}/pagina`)).status).toBe(404);
  });

  // change dettagli-revisione
  it('due editor aperti insieme: il secondo non copre il lavoro del primo', async () => {
    const letta = await versione();
    const primo = await salvaBozza(testo('Scritto dal primo'), letta);
    const dopo = (await primo.json<{ versione: string }>()).versione;
    expect(dopo).toBe(await versione());

    const secondo = await salvaBozza(testo('Scritto dal secondo'), letta);
    expect(secondo.status).toBe(409);
    expect((await secondo.json<{ errore: string }>()).errore).toContain('Qualcun altro');
    expect((await pubblica(letta)).status).toBe(409);
    // la risposta si è persa e il primo riprova con la versione vecchia: il contenuto è già il suo
    expect((await salvaBozza(testo('Scritto dal primo'), letta)).status).toBe(200);
    // senza versione (una scheda aperta da prima di questa regola) non si scrive
    const muto = await chiama(`/api/admin/eventi/${id}/pagina/bozza`, {
      method: 'PUT',
      cookie: d,
      body: { blocchi: [] },
    });
    expect(muto.status).toBe(409);

    // chi ha la versione giusta continua a salvare e pubblica
    const r = await salvaBozza(testo('Scritto ancora dal primo'), dopo);
    const v = (await r.json<{ versione: string }>()).versione;
    expect((await pubblica(v)).status).toBe(200);
    expect((await pubblico()).blocchi[1]?.testo).toBe('Scritto ancora dal primo');
  });

  it('due salvataggi arrivati nello stesso momento: ne passa uno solo', async () => {
    const letta = await versione();
    const esiti = await Promise.all([salvaBozza(testo('Uno'), letta), salvaBozza(testo('Due'), letta)]);
    expect(esiti.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  it('un pulsante senza link blocca la pubblicazione', async () => {
    await salvaBozza([{ tipo: 'pulsante', testo: 'Traccia', url: '' }]);
    const r = await pubblica();
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toContain('Pulsante "Traccia" senza link');
  });

  it('solo il direttivo salva le bozze', async () => {
    const { cookie } = await creaSocio(d);
    const r = await chiama(`/api/admin/eventi/${id}/pagina/bozza`, { method: 'PUT', cookie, body: { blocchi: [] } });
    expect(r.status).toBe(403);
  });
});
