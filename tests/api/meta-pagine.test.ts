import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { scartoRoma } from '../../src/worker/meta-pagine';
import { chiama } from './helpers';
import { nuovoEvento, svuota } from './utenti';

// Scenari della change anteprima-link-e-ricerca (spec sito-pubblico "Titolo e anteprima dei link per ogni pagina",
// "Pagine che non esistono", "Dati strutturati per i motori di ricerca", "Mappa del sito" e "Indicazioni per i motori
// di ricerca"). Solo dati inventati.

beforeEach(async () => {
  await svuota();
});

const SITO = 'https://trequintitrekking.it';

const pagina = async (indirizzo: string) => {
  const r = await chiama(indirizzo);
  return { stato: r.status, html: await r.text(), r };
};
const meta = (html: string, chiave: string) =>
  new RegExp(`<meta (?:property|name)="${chiave}" content="([^"]*)"`).exec(html)?.[1];
const titolo = (html: string) => /<title>([^<]*)<\/title>/.exec(html)?.[1];
const datiStrutturati = (html: string) => {
  const m = /<script type="application\/ld\+json">([^<]*)<\/script>/.exec(html);
  return m?.[1] ? (JSON.parse(m[1]) as Record<string, unknown>) : null;
};

const eventoConPagina = (campi: Record<string, string | number | null> = {}) =>
  nuovoEvento({
    tipo: 'escursione',
    titolo: 'Monte Forato',
    data: '2027-07-12',
    ora: '08:00',
    ritrovo: 'Piazzale Don Baroni',
    difficolta: 'E',
    km: 12.5,
    dislivello: 800,
    prezzo: 5,
    posti: 20,
    descrizione: 'Anello panoramico sulle Apuane.',
    pagina: JSON.stringify([{ tipo: 'intestazione', titolo: 'Monte Forato', testo: '', foto: '/foto/forato.jpg' }]),
    pagina_pubblicata: 1,
    ...campi,
  });

describe('titolo e anteprima dei link', () => {
  it("evento: titolo con la data, descrizione con i dati, foto dell'intestazione, canonico sul dominio", async () => {
    const id = await eventoConPagina();
    const { stato, html } = await pagina(`${SITO}/eventi/${id}`);
    expect(stato).toBe(200);
    expect(titolo(html)).toBe('Monte Forato, 12 luglio 2027 | Tre Quinti Trekking');
    expect(meta(html, 'og:title')).toBe('Monte Forato, 12 luglio 2027 | Tre Quinti Trekking');
    const descrizione = meta(html, 'og:description') ?? '';
    expect(descrizione).toContain('lunedì 12 luglio 2027, ore 08:00');
    expect(descrizione).toContain('12,5 km');
    expect(meta(html, 'description')).toBe(descrizione);
    expect(meta(html, 'og:image')).toBe(`${SITO}/foto/forato.jpg`);
    expect(meta(html, 'og:url')).toBe(`${SITO}/eventi/${id}`);
    expect(meta(html, 'twitter:card')).toBe('summary_large_image');
    expect(html).toContain(`<link rel="canonical" href="${SITO}/eventi/${id}">`);
    expect(meta(html, 'robots')).toBeUndefined();
  });

  it("pagina del sito: titolo con il nome dell'associazione", async () => {
    const { stato, html } = await pagina(`${SITO}/associazione`);
    expect(stato).toBe(200);
    expect(titolo(html)).toBe('Associazione | Tre Quinti Trekking');
    expect(html).toContain(`<link rel="canonical" href="${SITO}/associazione">`);
  });

  it('pagina nuova pubblicata dal direttivo: titolo e primo testo', async () => {
    await env.DB.prepare(
      "INSERT INTO pagine (slug, titolo, pubblicata, di_base, nel_menu) VALUES ('rifugi', 'Rifugi amici', ?, 0, 1)",
    )
      .bind(JSON.stringify([{ tipo: 'testo', testo: 'I rifugi dove ci fermiamo più spesso.' }]))
      .run();
    const { stato, html } = await pagina(`${SITO}/rifugi`);
    expect(stato).toBe(200);
    expect(titolo(html)).toBe('Rifugi amici | Tre Quinti Trekking');
    expect(meta(html, 'og:description')).toBe('I rifugi dove ci fermiamo più spesso.');
  });

  it("home: titolo del sito e dati dell'associazione", async () => {
    const { html } = await pagina(`${SITO}/`);
    expect(titolo(html)).toBe('Tre Quinti Trekking | Escursioni e trekking in compagnia');
    expect(datiStrutturati(html)?.['@type']).toBe('SportsOrganization');
  });

  it('area soci e primo accesso: noindex', async () => {
    for (const p of ['/area', '/area/direttivo/soci', '/primo-accesso']) {
      const { stato, html } = await pagina(SITO + p);
      expect(stato, p).toBe(200);
      expect(meta(html, 'robots'), p).toBe('noindex');
    }
  });

  it("anteprima di una PR: canonico e foto sull'indirizzo da cui è aperta", async () => {
    const { html } = await pagina('/associazione');
    expect(html).toContain('<link rel="canonical" href="https://trequinti.test/associazione">');
    expect(meta(html, 'og:image')).toBe('https://trequinti.test/img/associazione.jpg');
  });

  it('i caratteri speciali del titolo restano testo', async () => {
    const id = await eventoConPagina({ titolo: 'Cena "sociale" <b>&</b>' });
    const { html } = await pagina(`${SITO}/eventi/${id}`);
    expect(html).not.toContain('<b>&</b>');
    expect(meta(html, 'og:title')).toContain('&quot;sociale&quot;');
  });
});

describe('pagine che non esistono', () => {
  it("indirizzo sconosciuto: 404 con l'applicazione", async () => {
    const { stato, html, r } = await pagina(`${SITO}/pagina-che-non-esiste`);
    expect(stato).toBe(404);
    expect(html).toContain('id="radice"');
    expect(meta(html, 'robots')).toBe('noindex');
    expect(r.headers.get('content-security-policy')).toBeTruthy();
  });

  it('evento in bozza, senza pagina pubblicata o inesistente: 404', async () => {
    const bozza = await eventoConPagina({ bozza: 1 });
    const senza = await eventoConPagina({ pagina_pubblicata: 0 });
    for (const id of [bozza, senza, 999999]) expect((await pagina(`${SITO}/eventi/${id}`)).stato, String(id)).toBe(404);
  });

  it('pagina nuova non ancora pubblicata: 404', async () => {
    await env.DB.prepare(
      "INSERT INTO pagine (slug, titolo, bozza, di_base, nel_menu) VALUES ('bozza-segreta', 'Bozza', '[]', 0, 0)",
    ).run();
    expect((await pagina(`${SITO}/bozza-segreta`)).stato).toBe(404);
  });
});

describe('dati strutturati', () => {
  it('evento: Event con inizio nel fuso di Roma, ritrovo, quota e stato', async () => {
    const id = await eventoConPagina();
    const d = datiStrutturati((await pagina(`${SITO}/eventi/${id}`)).html);
    expect(d?.['@type']).toBe('Event');
    expect(d?.startDate).toBe('2027-07-12T08:00:00+02:00');
    expect(d?.eventStatus).toBe('https://schema.org/EventScheduled');
    expect(d?.location).toMatchObject({ name: 'Piazzale Don Baroni' });
    expect(d?.offers).toMatchObject({ price: 5, priceCurrency: 'EUR', availability: 'https://schema.org/InStock' });
  });

  it('evento annullato', async () => {
    const id = await eventoConPagina({ stato: 'annullata' });
    const d = datiStrutturati((await pagina(`${SITO}/eventi/${id}`)).html);
    expect(d?.eventStatus).toBe('https://schema.org/EventCancelled');
  });

  it('un titolo non può chiudere lo script', async () => {
    const id = await eventoConPagina({ titolo: 'Gita </script><script>alert(1)</script>' });
    const { html } = await pagina(`${SITO}/eventi/${id}`);
    expect(html).not.toContain('<script>alert(1)');
    expect(datiStrutturati(html)?.name).toBe('Gita </script><script>alert(1)</script>');
  });

  it("fuso di Roma: +01:00 d'inverno, +02:00 d'estate", () => {
    expect(scartoRoma('2027-01-10')).toBe('+01:00');
    expect(scartoRoma('2027-07-12')).toBe('+02:00');
  });
});

describe('mappa del sito e robots.txt', () => {
  it('sitemap con pagine pubbliche ed eventi pubblicati, senza bozze né area soci', async () => {
    const pubblicato = await eventoConPagina();
    const bozza = await eventoConPagina({ bozza: 1 });
    await env.DB.prepare(
      "INSERT INTO pagine (slug, titolo, pubblicata, pubblicata_il, di_base, nel_menu) VALUES ('rifugi', 'Rifugi', '[]', '2026-12-01 10:00:00', 0, 1)",
    ).run();
    const r = await chiama(`${SITO}/sitemap.xml`);
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toContain('xml');
    const xml = await r.text();
    expect(xml).toContain(`<loc>${SITO}/eventi</loc>`);
    expect(xml).toContain(`<loc>${SITO}/associazione</loc>`);
    expect(xml).toContain(`<loc>${SITO}/eventi/${pubblicato}</loc>`);
    expect(xml).toContain(`<url><loc>${SITO}/rifugi</loc><lastmod>2026-12-01</lastmod></url>`);
    expect(xml).not.toContain(`/eventi/${bozza}<`);
    expect(xml).not.toContain('/area');
  });

  it('robots.txt indica la mappa del sito', async () => {
    const testo = await (await chiama(`${SITO}/robots.txt`)).text();
    expect(testo).toContain('Disallow: /area');
    expect(testo).toContain('Sitemap: https://trequintitrekking.it/sitemap.xml');
  });
});
