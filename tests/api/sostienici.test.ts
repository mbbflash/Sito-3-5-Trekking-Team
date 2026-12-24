import { beforeEach, describe, expect, it } from 'vitest';
import type { Blocco } from '../../src/shared/blocchi';
import { IBAN } from '../../src/shared/conto';
import { blocchiPredefiniti } from '../../src/shared/pagine-predefinite';
import { chiama } from './helpers';
import { creaDirettivo, svuota, svuotaCache } from './utenti';

// Scenari della spec donazioni (change sostienici-donazioni). Solo dati inventati.

const SITO = 'https://trequintitrekking.it';
type Pagina = { titolo: string; blocchi: Blocco[] };

let d = '';
beforeEach(async () => {
  await svuota();
  d = await creaDirettivo();
});

const accendi = (acceso: boolean) =>
  chiama('/api/admin/impostazioni/funzioni', { method: 'PUT', cookie: d, body: { chiave: 'donazioni', acceso } });

describe('Pagina Sostienici', () => {
  it('interruttore mai toccato: spento, la pagina non esiste e non è nella mappa del sito', async () => {
    const imp = await (await chiama('/api/impostazioni')).json<{ funzioni: Record<string, boolean> }>();
    expect(imp.funzioni.donazioni).toBe(false);
    expect((await chiama('/api/pagine/sostienici')).status).toBe(404);
    expect((await chiama(`${SITO}/sostienici`)).status).toBe(404);
    expect(await (await chiama(`${SITO}/sitemap.xml`)).text()).not.toContain('sostienici');
    expect(await (await chiama(`${SITO}/llms-full.txt`)).text()).not.toContain('sostienici');
  });

  it('interruttore acceso: pagina con testo fiscale e riquadro per il bonifico', async () => {
    expect((await accendi(true)).status).toBe(200);
    const r = await chiama('/api/pagine/sostienici');
    expect(r.status).toBe(200);
    const p = await r.json<Pagina>();
    expect(p.titolo).toBe('Sostienici');
    expect(p.blocchi).toEqual(blocchiPredefiniti('sostienici'));
    const testo = JSON.stringify(p.blocchi);
    expect(testo).toContain('30%');
    expect(testo).toContain('10% del reddito');
    expect(testo).toContain('art. 83');
    expect(testo).toContain('contanti');
    expect(testo).toContain('PayPal e con la carta arriveranno in futuro');
    expect(testo).toContain('92073950468');
    expect(testo).toContain('131120');
    expect(p.blocchi.some((b) => b.tipo === 'donazione')).toBe(true);
    expect((await chiama(`${SITO}/sostienici`)).status).toBe(200);
    expect(await (await chiama(`${SITO}/sitemap.xml`)).text()).toContain(`<loc>${SITO}/sostienici</loc>`);
    await svuotaCache();
    const llms = await (await chiama(`${SITO}/llms-full.txt`)).text();
    expect(llms).toContain(`${SITO}/sostienici`);
    expect(llms).toContain(`IBAN: ${IBAN}`);
  });

  it("un campo iban mandato dall'editor viene scartato", async () => {
    const b = await (
      await chiama('/api/admin/pagine-sito/sostienici/bozza', { cookie: d })
    ).json<{ blocchi: Blocco[]; versione: number }>();
    const blocchi = b.blocchi.map((x) =>
      x.tipo === 'donazione' ? { ...x, iban: 'IT00X0000000000000000000000', causale: 'Donazione' } : x,
    );
    const s = await chiama('/api/admin/pagine-sito/sostienici/bozza', {
      method: 'PUT',
      cookie: d,
      body: { blocchi, versione: b.versione },
    });
    expect(s.status).toBe(200);
    const salvati = (await s.json<{ blocchi: Blocco[] }>()).blocchi;
    const don = salvati.find((x) => x.tipo === 'donazione');
    expect(don).toEqual({ tipo: 'donazione', causale: 'Donazione', nota: expect.any(String) });
    expect(JSON.stringify(salvati)).not.toContain('IT00X');
    expect(IBAN).toMatch(/^IT\d{2}[A-Z]\d{22}$/);
  });
});
