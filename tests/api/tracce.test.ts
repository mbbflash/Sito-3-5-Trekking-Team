import { env, exports } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { BASE, chiama } from './helpers';
import { creaDirettivo, svuota } from './utenti';

// File delle tracce GPX (change traccia-gpx, spec pagine-uscite). Coordinate inventate.

const GPX = `<?xml version="1.0"?><gpx version="1.1" creator="prova"><trk><trkseg>
<trkpt lat="44.0" lon="10.5"><ele>500</ele></trkpt><trkpt lat="44.01" lon="10.5"><ele>600</ele></trkpt>
</trkseg></trk></gpx>`;

const carica = (cookie: string | null, corpo: string) =>
  exports.default.fetch(
    new Request(BASE + '/api/admin/tracce', {
      method: 'POST',
      headers: { 'content-type': 'application/gpx+xml', ...(cookie ? { cookie } : {}) },
      body: corpo,
    }),
  );

describe('Tracce GPX su R2', () => {
  beforeEach(svuota);

  it('il direttivo carica un GPX e chiunque lo scarica come file', async () => {
    const d = await creaDirettivo();
    const r = await carica(d, GPX);
    expect(r.status).toBe(200);
    const { url } = await r.json<{ url: string }>();
    expect(url).toMatch(/^\/tracce\/[a-f0-9-]+\.gpx$/);
    const f = await chiama(url);
    expect(f.status).toBe(200);
    expect(f.headers.get('content-type')).toBe('application/gpx+xml');
    expect(f.headers.get('content-disposition')).toContain('attachment');
    expect(await f.text()).toContain('<trkpt');
  });

  it('rifiuta un GPX con altro oltre al percorso (change iscrizioni-e-presenze-ferme)', async () => {
    const d = await creaDirettivo();
    const prima = (await env.FOTO.list({ prefix: 'tracce/' })).objects.length;
    for (const extra of [
      '<metadata><author><name>Lia</name></author></metadata>',
      '<!-- Lia -->',
      '<wpt lat="1" lon="1"/>',
    ]) {
      const r = await carica(d, GPX.replace('<trk>', extra + '<trk>'));
      expect(r.status).toBe(400);
      expect(await r.json()).toEqual({ errore: 'Il file ha dati in più del percorso: ricarica la pagina e riprova.' });
    }
    expect((await carica(d, GPX.replace('</ele>', '</ele><time>2026-01-01T08:00:00Z</time>'))).status).toBe(400);
    expect((await env.FOTO.list({ prefix: 'tracce/' })).objects).toHaveLength(prima);
  });

  it('rifiuta un file che non è un GPX e chi non è del direttivo', async () => {
    const d = await creaDirettivo();
    const prima = (await env.FOTO.list({ prefix: 'tracce/' })).objects.length;
    const r = await carica(d, '<html><script>alert(1)</script></html>');
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ errore: 'Il file non è un GPX valido.' });
    expect((await env.FOTO.list({ prefix: 'tracce/' })).objects).toHaveLength(prima);
    expect((await carica(null, GPX)).status).toBe(401);
    expect((await chiama('/tracce/non-esiste.gpx')).status).toBe(404);
  });
});
