import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Blocco } from '../../src/shared/blocchi';
import { blocchiPredefiniti } from '../../src/shared/pagine-predefinite';
import { pulisciVersioni } from '../../src/worker/versioni';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota } from './utenti';

// Scenari dalla spec pagine-sito della change storico-pagine.

type Bozza = {
  blocchi: Blocco[];
  versione: number;
  modifiche: boolean;
  in_modifica: { nome: string; minuti: number } | null;
};
type Versione = { id: number; titolo: string; nota: string | null; creato: string; autore: string | null };

let d = '';
beforeEach(async () => {
  await svuota();
  d = await creaDirettivo();
});

const bozza = async (slug: string, cookie = d) =>
  (await chiama(`/api/admin/pagine-sito/${slug}/bozza`, { cookie })).json<Bozza>();
const salva = (slug: string, blocchi: unknown[], versione: number, cookie = d) =>
  chiama(`/api/admin/pagine-sito/${slug}/bozza`, { method: 'PUT', cookie, body: { blocchi, versione } });
const pubblica = (slug: string, versione: number, nota?: string) =>
  chiama(`/api/admin/pagine-sito/${slug}/pubblica`, { method: 'POST', cookie: d, body: { versione, nota } });
const versioni = async (slug: string) =>
  (await chiama(`/api/admin/pagine-sito/${slug}/versioni`, { cookie: d })).json<Versione[]>();
const conTitolo = (blocchi: Blocco[], titolo: string) =>
  blocchi.map((x) => (x.tipo === 'intestazione' ? { ...x, titolo } : x));

/** Modifica e pubblica la pagina con un titolo nuovo nell'intestazione. */
async function pubblicaTitolo(slug: string, titolo: string, nota?: string) {
  const b = await bozza(slug);
  const s = await salva(slug, conTitolo(b.blocchi, titolo), b.versione);
  const { versione } = await s.json<{ versione: number }>();
  expect((await pubblica(slug, versione, nota)).status).toBe(200);
}

describe('Storico delle versioni', () => {
  it('pubblicazione con nota: in cima la versione con nome, data e nota', async () => {
    await pubblicaTitolo('associazione', 'Chi siamo', 'Nuovo direttivo');
    const elenco = await versioni('associazione');
    expect(elenco).toHaveLength(2);
    expect(elenco[0]).toMatchObject({ titolo: 'Associazione', nota: 'Nuovo direttivo', autore: 'Anna Direttivo' });
    expect(elenco[0]?.creato).toMatch(/^\d{4}-\d{2}-\d{2} /);
    // alla prima pubblicazione di una pagina di base si tiene anche il contenuto di partenza
    expect(elenco[1]).toMatchObject({ nota: 'Contenuto originale del sito', autore: null });
    const originale = await (
      await chiama(`/api/admin/versioni/${elenco[1]?.id}`, { cookie: d })
    ).json<{
      blocchi: Blocco[];
    }>();
    expect(originale.blocchi).toEqual(blocchiPredefiniti('associazione'));
  });

  it('una pubblicazione in conflitto non lascia versioni', async () => {
    const b = await bozza('faq');
    await salva('faq', conTitolo(b.blocchi, 'Domande'), b.versione);
    expect((await pubblica('faq', 0)).status).toBe(409);
    expect(await versioni('faq')).toEqual([]);
  });

  it('un socio semplice non vede lo storico', async () => {
    const s = await creaSocio(d);
    const r = await chiama('/api/admin/pagine-sito/associazione/versioni', { cookie: s.cookie });
    expect(r.status).toBe(403);
    expect((await r.json<{ errore: string }>()).errore).toBe('Riservato al direttivo.');
  });
});

describe('Confronto e ripristino', () => {
  it('ripristino dopo un errore: la bozza torna a ieri, il sito no, il registro lo segna', async () => {
    await pubblicaTitolo('faq', 'Domande di ieri');
    await pubblicaTitolo('faq', 'Domande sbagliate');
    const [, ieri] = await versioni('faq');
    const b = await bozza('faq');
    const r = await chiama(`/api/admin/versioni/${ieri?.id}/ripristina`, {
      method: 'POST',
      cookie: d,
      body: { versione: b.versione },
    });
    expect(r.status).toBe(200);
    const dopo = await bozza('faq');
    expect(dopo.modifiche).toBe(true);
    expect(dopo.blocchi[0]).toMatchObject({ titolo: 'Domande di ieri' });
    const sito = await (await chiama('/api/pagine/faq')).json<{ blocchi: Blocco[] }>();
    expect(sito.blocchi[0]).toMatchObject({ titolo: 'Domande sbagliate' });
    // il ripristino non cancella le versioni successive
    expect(await versioni('faq')).toHaveLength(3);
    const voce = await env.DB.prepare(
      "SELECT dettaglio FROM registro_direttivo WHERE azione = 'pagina' ORDER BY id DESC LIMIT 1",
    ).first<{ dettaglio: string }>();
    expect(voce?.dettaglio).toBe('versione ripristinata');
  });

  it('il ripristino rispetta il controllo della versione', async () => {
    await pubblicaTitolo('faq', 'Prima');
    const [v] = await versioni('faq');
    const r = await chiama(`/api/admin/versioni/${v?.id}/ripristina`, {
      method: 'POST',
      cookie: d,
      body: { versione: 99 },
    });
    expect(r.status).toBe(409);
  });

  it('le versioni di una pagina nuova eliminata spariscono con lei', async () => {
    await chiama('/api/admin/pagine-sito', { method: 'POST', cookie: d, body: { titolo: 'Corso', slug: 'corso' } });
    await pubblicaTitolo('corso', 'Corso base');
    expect(await versioni('corso')).toHaveLength(1);
    await chiama('/api/admin/pagine-sito/corso', { method: 'DELETE', cookie: d });
    expect(await versioni('corso')).toEqual([]);
  });

  it('le pagine delle uscite hanno lo stesso storico', async () => {
    const id = await nuovoEvento({ titolo: 'Monte Prova', data: '2030-05-10' });
    const testo = (t: string) => [{ tipo: 'testo', testo: t }];
    const versione = async () =>
      (await (await chiama(`/api/admin/eventi/${id}/bozza`, { cookie: d })).json<{ versione: string }>()).versione;
    for (const t of ['Ritrovo in piazza', 'Ritrovo alla chiesa']) {
      await chiama(`/api/admin/eventi/${id}/pagina/bozza`, {
        method: 'PUT',
        cookie: d,
        body: { blocchi: testo(t), versione: await versione() },
      });
      await chiama(`/api/admin/eventi/${id}/pagina/pubblica`, {
        method: 'POST',
        cookie: d,
        body: { nota: t, versione: await versione() },
      });
    }
    const elenco = await (await chiama(`/api/admin/eventi/${id}/versioni`, { cookie: d })).json<Versione[]>();
    expect(elenco.map((v) => v.nota)).toEqual(['Ritrovo alla chiesa', 'Ritrovo in piazza']);
    expect(elenco[0]?.titolo).toBe('Monte Prova');
    const ripristina = (v: string) =>
      chiama(`/api/admin/versioni/${elenco[1]?.id}/ripristina`, { method: 'POST', cookie: d, body: { versione: v } });
    expect((await ripristina('vecchia')).status).toBe(409);
    expect((await ripristina(await versione())).status).toBe(200);
    const b = await (await chiama(`/api/admin/eventi/${id}/bozza`, { cookie: d })).json<Bozza>();
    expect(b.blocchi).toMatchObject(testo('Ritrovo in piazza'));
    const pubblica = await (await chiama(`/api/eventi/${id}/pagina`)).json<{ blocchi: Blocco[] }>();
    expect(pubblica.blocchi).toMatchObject(testo('Ritrovo alla chiesa'));
    // eliminando l'uscita si cancellano le sue versioni
    await chiama(`/api/admin/eventi/${id}`, { method: 'DELETE', cookie: d });
    const resti = await env.DB.prepare("SELECT COUNT(*) AS n FROM versioni_pagine WHERE tipo = 'uscita'").first<{
      n: number;
    }>();
    expect(resti?.n).toBe(0);
  });
});

describe('Avviso di modifica in corso', () => {
  it('chi apre la pagina vede chi l’ha salvata da poco, ma non sé stesso', async () => {
    const altro = await creaSocio(d, 'mattia@esempio.it');
    await env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo', nome = 'Mattia' WHERE id = ?").bind(altro.id).run();
    const b = await bozza('home', altro.cookie);
    await salva('home', conTitolo(b.blocchi, 'Ciao'), b.versione, altro.cookie);
    await env.DB.prepare("UPDATE pagine SET modificata = datetime('now', '-2 minutes') WHERE slug = 'home'").run();
    expect((await bozza('home')).in_modifica).toEqual({ nome: 'Mattia', minuti: 2 });
    expect((await bozza('home', altro.cookie)).in_modifica).toBeNull();
    // dopo 5 minuti l'avviso sparisce
    await env.DB.prepare("UPDATE pagine SET modificata = datetime('now', '-6 minutes') WHERE slug = 'home'").run();
    expect((await bozza('home')).in_modifica).toBeNull();
  });
});

describe('Conservazione delle versioni', () => {
  const inserisci = (rif: string, n: number, mesi: number) =>
    env.DB.batch(
      Array.from({ length: n }, () =>
        env.DB.prepare(
          "INSERT INTO versioni_pagine (tipo, rif, titolo, blocchi, creato) VALUES ('pagina', ?, 'Prova', '[]', datetime('now', ?))",
        ).bind(rif, `-${mesi} months`),
      ),
    );
  const conta = async (rif: string) =>
    (await env.DB.prepare('SELECT COUNT(*) AS n FROM versioni_pagine WHERE rif = ?').bind(rif).first<{ n: number }>())
      ?.n;

  it('una pagina modificata di rado tiene tutte le sue versioni, anche vecchie', async () => {
    await inserisci('rara', 4, 30);
    await pulisciVersioni(env.DB);
    expect(await conta('rara')).toBe(4);
  });

  it('oltre le ultime 10 si cancellano solo quelle più vecchie di 24 mesi', async () => {
    await inserisci('spesso', 8, 30);
    await inserisci('spesso', 12, 1);
    const { versioni: cancellate } = await pulisciVersioni(env.DB);
    expect(cancellate).toBe(8);
    expect(await conta('spesso')).toBe(12);
  });
});
