import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Blocco } from '../../src/shared/blocchi';
import { blocchiPredefiniti } from '../../src/shared/pagine-predefinite';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, svuota } from './utenti';

// Scenari dalle spec pagine-sito e sito-pubblico (change pagine-modificabili).

type Bozza = { blocchi: Blocco[]; pubblicati: Blocco[] | null; versione: number; modifiche: boolean };

let d = '';
beforeEach(async () => {
  await svuota();
  d = await creaDirettivo();
});

const bozza = async (slug: string, cookie = d) =>
  (await chiama(`/api/admin/pagine-sito/${slug}/bozza`, { cookie })).json<Bozza>();
const salva = (slug: string, blocchi: unknown[], versione: number, cookie = d) =>
  chiama(`/api/admin/pagine-sito/${slug}/bozza`, { method: 'PUT', cookie, body: { blocchi, versione } });
const azione = (nome: string, slug: string, versione: number, blocchi?: unknown[]) =>
  chiama(`/api/admin/pagine-sito/${slug}/${nome}`, { method: 'POST', cookie: d, body: { versione, blocchi } });
const pubblica = (slug: string, versione: number) => azione('pubblica', slug, versione);
const pubblicaPagina = async (slug: string) =>
  (await chiama(`/api/pagine/${slug}`)).json<{ titolo: string; blocchi: Blocco[] }>();

describe('Pagine del sito a blocchi', () => {
  it('una pagina mai modificata mostra il contenuto di partenza', async () => {
    const r = await chiama('/api/pagine/faq');
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toBe('public, max-age=60');
    const p = await r.json<{ blocchi: Blocco[] }>();
    expect(p.blocchi).toEqual(blocchiPredefiniti('faq'));
    const domande = p.blocchi.find((b) => b.tipo === 'domande');
    expect(domande?.tipo === 'domande' && domande.domande[1]?.d).toBe('Le escursioni hanno un costo?');
  });

  it('le pagine di base non si eliminano', async () => {
    const r = await chiama('/api/admin/pagine-sito/home', { method: 'DELETE', cookie: d });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toBe('Questa pagina non si può eliminare.');
    expect((await chiama('/api/pagine/home')).status).toBe(200);
  });

  it('un indirizzo sconosciuto risponde 404', async () => {
    expect((await chiama('/api/pagine/non-esiste')).status).toBe(404);
  });
});

describe('Bozza e pubblicazione', () => {
  it('la bozza non è visibile finché non si pubblica', async () => {
    const b = await bozza('convenzioni');
    expect(b.versione).toBe(0);
    const blocchi = b.blocchi.map((x) => (x.tipo === 'intestazione' ? { ...x, titolo: 'Sconti per i soci' } : x));
    const r = await salva('convenzioni', blocchi, b.versione);
    expect(r.status).toBe(200);
    expect((await pubblicaPagina('convenzioni')).blocchi[0]).toMatchObject({ titolo: 'Convenzioni' });
    const elenco = await (
      await chiama('/api/admin/pagine-sito', { cookie: d })
    ).json<{ slug: string; stato: string }[]>();
    expect(elenco.find((p) => p.slug === 'convenzioni')?.stato).toBe('modifiche');
    expect(elenco.find((p) => p.slug === 'faq')?.stato).toBe('originale');

    const dopo = await bozza('convenzioni');
    expect((await pubblica('convenzioni', dopo.versione)).status).toBe(200);
    expect((await pubblicaPagina('convenzioni')).blocchi[0]).toMatchObject({ titolo: 'Sconti per i soci' });
    const fine = await (
      await chiama('/api/admin/pagine-sito', { cookie: d })
    ).json<{ slug: string; stato: string }[]>();
    expect(fine.find((p) => p.slug === 'convenzioni')?.stato).toBe('pubblicata');
  });

  it('scarta le modifiche torna alla versione pubblicata', async () => {
    const b = await bozza('faq');
    await salva('faq', [...b.blocchi, { tipo: 'testo', testo: 'Nuova riga' }], b.versione);
    expect((await bozza('faq')).modifiche).toBe(true);
    expect((await azione('scarta', 'faq', b.versione)).status).toBe(409);
    expect((await bozza('faq')).modifiche).toBe(true);
    expect((await azione('scarta', 'faq', b.versione + 1)).status).toBe(200);
    const dopo = await bozza('faq');
    expect(dopo.modifiche).toBe(false);
    expect(dopo.blocchi).toEqual(blocchiPredefiniti('faq'));
  });

  // change pagine-del-sito-sicure: la risposta si perde per strada e il telefono riprova
  it('lo stesso salvataggio o la stessa pubblicazione due volte non sono un conflitto', async () => {
    const b = await bozza('faq');
    const mia = [...b.blocchi, { tipo: 'testo', testo: 'Nuova riga' }];
    expect((await salva('faq', mia, b.versione)).status).toBe(200);
    const ancora = await salva('faq', mia, b.versione);
    expect(await ancora.json()).toMatchObject({ versione: b.versione + 1, modifiche: true });
    expect((await salva('faq', b.blocchi, b.versione)).status).toBe(409);

    const v = b.versione + 1;
    expect((await azione('pubblica', 'faq', v, mia)).status).toBe(200);
    expect(await (await azione('pubblica', 'faq', v, mia)).json()).toEqual({ ok: true, versione: v + 1 });
    expect((await azione('pubblica', 'faq', v, b.blocchi)).status).toBe(409);
    expect((await azione('pubblica', 'faq', v)).status).toBe(409);
    const conta = (t: string) => env.DB.prepare(`SELECT COUNT(*) AS n FROM ${t}`).first('n');
    // contenuto originale e pubblicazione, una volta sola
    expect(await conta("versioni_pagine WHERE rif = 'faq'")).toBe(2);
    expect(await conta("registro_direttivo WHERE dettaglio = 'pagina pubblicata'")).toBe(1);
  });

  it('una bozza tornata uguale alla pubblicata non ha più modifiche in sospeso', async () => {
    const b = await bozza('contatti');
    await salva('contatti', [...b.blocchi, { tipo: 'separatore' }], b.versione);
    const r = await salva('contatti', b.blocchi, b.versione + 1);
    expect((await r.json<{ modifiche: boolean }>()).modifiche).toBe(false);
  });

  it('i pulsanti senza link bloccano la pubblicazione, le foto senza descrizione no', async () => {
    const b = await bozza('contatti');
    await salva('contatti', [...b.blocchi, { tipo: 'pulsante', testo: 'Scrivici', url: '' }], b.versione);
    const r = await pubblica('contatti', b.versione + 1);
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toContain('Pulsante "Scrivici" senza link');
    await salva('contatti', [...b.blocchi, { tipo: 'foto', url: '/foto/abc.jpg', didascalia: '' }], b.versione + 1);
    expect((await pubblica('contatti', b.versione + 2)).status).toBe(200);
  });

  it('torna al contenuto originale rimette i blocchi del codice nella bozza', async () => {
    const b = await bozza('home');
    await salva('home', b.blocchi.slice(0, 2), b.versione);
    await pubblica('home', b.versione + 1);
    expect((await azione('originale', 'home', b.versione + 1)).status).toBe(409);
    expect((await azione('originale', 'home', b.versione + 2)).status).toBe(200);
    const dopo = await bozza('home');
    expect(dopo.modifiche).toBe(true);
    expect(dopo.blocchi).toEqual(blocchiPredefiniti('home'));
    expect((await pubblicaPagina('home')).blocchi).toHaveLength(2);
  });
});

describe('Pagine nuove', () => {
  const crea = (body: unknown) => chiama('/api/admin/pagine-sito', { method: 'POST', cookie: d, body });

  it('rifiuta gli indirizzi riservati e quelli non validi', async () => {
    for (const slug of ['area', 'uscite', 'faq', 'privacy', 'api', 'home-page', 'disdici', 'mcp']) {
      const r = await crea({ titolo: 'Prova', slug });
      expect((await r.json<{ errore: string }>()).errore).toBe('Questo indirizzo è già usato dal sito.');
    }
    for (const slug of ['A', 'corso base', '-corso', 'corso--base', 'x'.repeat(41)]) {
      expect((await crea({ titolo: 'Prova', slug })).status).toBe(400);
    }
  });

  it('è visibile e nel menu solo dopo la prima pubblicazione', async () => {
    expect((await crea({ titolo: 'Corso base', slug: 'corso-base', nel_menu: true })).status).toBe(200);
    expect((await chiama('/api/pagine/corso-base')).status).toBe(404);
    expect(await (await chiama('/api/menu')).json()).toEqual([]);
    const b = await bozza('corso-base');
    expect(b.blocchi[0]).toMatchObject({ tipo: 'intestazione', titolo: 'Corso base' });
    expect((await pubblica('corso-base', b.versione)).status).toBe(200);
    expect((await chiama('/api/pagine/corso-base')).status).toBe(200);
    expect(await (await chiama('/api/menu')).json()).toEqual([{ slug: 'corso-base', titolo: 'Corso base' }]);
  });

  it('si elimina e la voce finisce nel registro', async () => {
    await crea({ titolo: 'Ciaspolate', slug: 'ciaspolate' });
    expect((await chiama('/api/admin/pagine-sito/ciaspolate', { method: 'DELETE', cookie: d })).status).toBe(200);
    expect((await bozza('ciaspolate')).blocchi).toBeUndefined();
    const { results } = await env.DB.prepare(
      'SELECT azione, oggetto, dettaglio FROM registro_direttivo ORDER BY id',
    ).all();
    expect(results).toEqual([
      { azione: 'pagina', oggetto: 'Ciaspolate', dettaglio: 'pagina creata' },
      { azione: 'pagina', oggetto: 'Ciaspolate', dettaglio: 'pagina eliminata' },
    ]);
  });

  it('il menu segue l’ordine scelto', async () => {
    await crea({ titolo: 'Uno', slug: 'uno', nel_menu: true });
    await crea({ titolo: 'Due', slug: 'due', nel_menu: true });
    for (const slug of ['uno', 'due']) await pubblica(slug, (await bozza(slug)).versione);
    await chiama('/api/admin/menu', { method: 'PUT', cookie: d, body: { ordine: ['due', 'uno', 'home'] } });
    const menu = await (await chiama('/api/menu')).json<{ slug: string }[]>();
    expect(menu.map((m) => m.slug)).toEqual(['due', 'uno']);
  });
});

describe('Contenuto sicuro dei blocchi del sito', () => {
  it('scarta i video incorporati e svuota i link pericolosi', async () => {
    const b = await bozza('contatti');
    const blocchi = [
      ...b.blocchi,
      { tipo: 'video', url: 'https://www.youtube.com/embed/abc' },
      { tipo: 'iframe', html: '<iframe src="https://maps.google.com">' },
      {
        tipo: 'contatti',
        email: 'a@b.it',
        canali: [{ icona: 'chat', titolo: 'Prova', testo: '', url: 'javascript:alert(1)' }],
      },
      { tipo: 'fascia', foto: 'https://altro.sito/foto.jpg' },
      { tipo: 'persone', persone: [{ nome: 'Anna', ruolo: 'Presidente', foto: '/img/../segreti.jpg' }] },
    ];
    const r = await salva('contatti', blocchi, b.versione);
    const { blocchi: salvati } = await r.json<{ blocchi: Blocco[] }>();
    expect(salvati.some((x) => (x.tipo as string) === 'video' || (x.tipo as string) === 'iframe')).toBe(false);
    const contatti = salvati.filter((x) => x.tipo === 'contatti').pop();
    expect(contatti?.tipo === 'contatti' && contatti.canali[0]?.url).toBe('');
    expect(salvati.find((x) => x.tipo === 'fascia')).toMatchObject({ foto: '' });
    expect(salvati.find((x) => x.tipo === 'persone')).toMatchObject({ persone: [{ foto: '' }] });
  });

  it("l'intestazione sta sempre in cima e il modulo di adesione solo in Associazione", async () => {
    const b = await bozza('faq');
    const r = await salva('faq', [{ tipo: 'testo', testo: 'Ciao' }, { tipo: 'adesione' }, ...b.blocchi], b.versione);
    const { blocchi } = await r.json<{ blocchi: Blocco[] }>();
    expect(blocchi[0]?.tipo).toBe('intestazione');
    expect(blocchi.some((x) => x.tipo === 'adesione')).toBe(false);
    const a = await bozza('associazione');
    const r2 = await salva(
      'associazione',
      a.blocchi.filter((x) => x.tipo !== 'adesione'),
      a.versione,
    );
    const { blocchi: b2 } = await r2.json<{ blocchi: Blocco[] }>();
    expect(b2.filter((x) => x.tipo === 'adesione')).toHaveLength(1);
  });
});

describe('Modifica riservata al direttivo', () => {
  it('un socio semplice riceve 403', async () => {
    const { cookie } = await creaSocio(d);
    const r = await salva('faq', [], 0, cookie);
    expect(r.status).toBe(403);
    expect((await r.json<{ errore: string }>()).errore).toBe('Riservato al direttivo.');
  });

  it('senza accesso le rotte di modifica non rispondono', async () => {
    expect((await chiama('/api/admin/pagine-sito')).status).toBe(401);
  });

  it('due persone sulla stessa pagina: la seconda riceve 409 senza sovrascrivere', async () => {
    const b = await bozza('faq');
    expect((await salva('faq', [...b.blocchi, { tipo: 'testo', testo: 'Prima' }], b.versione)).status).toBe(200);
    const r = await salva('faq', [...b.blocchi, { tipo: 'testo', testo: 'Seconda' }], b.versione);
    expect(r.status).toBe(409);
    expect((await r.json<{ errore: string }>()).errore).toContain('Qualcun altro ha modificato questa pagina');
    const dopo = await bozza('faq');
    expect(dopo.blocchi.at(-1)).toMatchObject({ testo: 'Prima' });
  });

  it('la pubblicazione finisce nel registro con il titolo della pagina', async () => {
    await pubblica('contatti', 0);
    const v = await env.DB.prepare('SELECT azione, oggetto, dettaglio FROM registro_direttivo').first();
    expect(v).toEqual({ azione: 'pagina', oggetto: 'Contatti', dettaglio: 'pagina pubblicata' });
  });
});
