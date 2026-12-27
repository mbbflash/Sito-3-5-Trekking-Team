import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { PERCORSO_VUOTO, testoRitrovo } from '../../src/shared/percorso';
import { chiama } from './helpers';
import { creaDirettivo, nuovoEvento, svuota, traGiorni } from './utenti';

// Change uscita-dalle-box: le box del percorso si salvano e la pagina si riallinea da sola.
let direttivo: string;

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
});

const salva = (corpo: Record<string, unknown>) =>
  chiama('/api/admin/eventi', { method: 'POST', cookie: direttivo, body: corpo });

const PAGINA = [
  { tipo: 'testo', nome: 'Descrizione del percorso', testo: 'vecchio' },
  { tipo: 'testo', nome: 'Auto e punti di ritrovo', testo: 'vecchio' },
  { tipo: 'pulsante', nome: 'Pulsante traccia (facoltativo)', testo: 'Apri la traccia del percorso', url: '' },
  { tipo: 'testo', nome: 'Necessario', testo: 'scarponi' },
];

describe('Box del percorso', () => {
  it('modificando le box la pagina si aggiorna, il resto resta com’era', async () => {
    const base = { titolo: 'Pania', data: traGiorni(5), ora: '08:00', ritrovo: 'Stazione di Diecimo' };
    const scritta = PAGINA.map((b) =>
      b.nome === 'Descrizione del percorso'
        ? { ...b, testo: 'Su per la cresta.' }
        : b.nome === 'Auto e punti di ritrovo'
          ? { ...b, testo: testoRitrovo(base.ritrovo, base.ora, PERCORSO_VUOTO) }
          : b,
    );
    const r = await salva({ ...base, descrizione: 'Su per la cresta.', pagina: scritta });
    const { id } = await r.json<{ id: number }>();
    const percorso_dati = {
      partenza: 'Piglionico',
      ora_partenza: '09:00',
      rientro: '17:30',
      traccia: 'https://example.com/t',
    };
    expect((await salva({ ...base, id, descrizione: 'Su per la cresta.', percorso_dati })).status).toBe(200);
    const e = await env.DB.prepare('SELECT pagina, percorso_dati FROM eventi WHERE id = ?')
      .bind(id)
      .first<{ pagina: string; percorso_dati: string }>();
    expect(JSON.parse(e?.percorso_dati ?? '{}')).toEqual(percorso_dati);
    const b = JSON.parse(e?.pagina ?? '[]') as { nome: string; testo?: string; url?: string }[];
    const di = (n: string) => b.find((x) => x.nome === n);
    expect(di('Descrizione del percorso')?.testo).toBe('Partenza e arrivo: Piglionico\n\nSu per la cresta.');
    expect(di('Auto e punti di ritrovo')?.testo).toContain('ore 08:00');
    expect(di('Auto e punti di ritrovo')?.testo).toContain("Partenza dell'escursione: Piglionico, ore 09:00");
    expect(di('Auto e punti di ritrovo')?.testo).toContain('Rientro previsto: ore 17:30');
    expect(di('Auto e punti di ritrovo')?.testo).not.toContain('…');
    expect(di('Pulsante traccia (facoltativo)')?.url).toBe('https://example.com/t');
    expect(di('Necessario')?.testo).toBe('scarponi');
  });

  // change uscite-modificate-bene
  it('cambiando altri dati i testi scritti a mano restano, anche nella bozza', async () => {
    const box = { titolo: 'Pania', data: traGiorni(5), ora: '08:00', ritrovo: 'Lucca', descrizione: 'Breve.' };
    const percorso_dati = { partenza: 'Bosco', ora_partenza: '', rientro: '', traccia: '' };
    const pagina = JSON.stringify([
      { tipo: 'testo', nome: 'Descrizione del percorso', testo: 'Partenza e arrivo: Bosco\n\nRacconto lungo.' },
      {
        tipo: 'testo',
        nome: 'Auto e punti di ritrovo',
        testo: '- Ritrovo principale: Lucca\n- Secondo ritrovo: casello',
      },
    ]);
    const id = await nuovoEvento({
      ...box,
      posti: 10,
      percorso_dati: JSON.stringify(percorso_dati),
      pagina,
      pagina_bozza: pagina.replace('Racconto lungo', 'Racconto nuovo'),
      pagina_pubblicata: 1,
    });
    const leggi = () =>
      env.DB.prepare('SELECT pagina, pagina_bozza, posti FROM eventi WHERE id = ?')
        .bind(id)
        .first<{ pagina: string; pagina_bozza: string; posti: number }>();
    const versioni = () => env.DB.prepare('SELECT COUNT(*) AS n FROM versioni_pagine').first<number>('n');
    await salva({ ...box, id, posti: 12, percorso_dati });
    expect(await leggi()).toEqual({
      pagina,
      pagina_bozza: pagina.replace('Racconto lungo', 'Racconto nuovo'),
      posti: 12,
    });
    expect(await versioni()).toBe(0);
    // cambia il ritrovo: solo la sua riga, e la pagina online entra nello storico
    await salva({ ...box, id, ritrovo: 'Viareggio', posti: 12, percorso_dati });
    const e = await leggi();
    expect(e?.pagina).toContain('Viareggio');
    expect(e?.pagina).toContain('Secondo ritrovo: casello');
    expect(e?.pagina).toContain('Racconto lungo.');
    expect(e?.pagina_bozza).toContain('Racconto nuovo.');
    expect(await versioni()).toBe(1);
  });

  it('uscita eliminata o cambiata da un altro: non si copre il suo lavoro', async () => {
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), posti: 10 });
    const elenco = await (await chiama('/api/admin/eventi', { cookie: direttivo })).json<Record<string, unknown>[]>();
    const letta = elenco.find((e) => e.id === id);
    const base = { id, titolo: 'Pania', data: traGiorni(5) };
    expect((await salva({ ...base, posti: 12, letta })).status).toBe(200);
    const r = await salva({ ...base, posti: 15, letta });
    expect(r.status).toBe(409);
    expect(await env.DB.prepare('SELECT posti FROM eventi WHERE id = ?').bind(id).first<number>('posti')).toBe(12);
    await chiama(`/api/admin/eventi/${id}`, { method: 'DELETE', cookie: direttivo });
    expect((await salva({ ...base, posti: 15 })).status).toBe(404);
  });

  it('un link della traccia non http viene scartato', async () => {
    const r = await salva({
      titolo: 'Prana',
      data: traGiorni(3),
      percorso_dati: { partenza: 'Prana', traccia: 'javascript:alert(1)', ora_partenza: '9', rientro: '' },
    });
    const { id } = await r.json<{ id: number }>();
    const e = await env.DB.prepare('SELECT percorso_dati FROM eventi WHERE id = ?')
      .bind(id)
      .first<{ percorso_dati: string }>();
    expect(JSON.parse(e?.percorso_dati ?? '{}')).toEqual({
      partenza: 'Prana',
      ora_partenza: '',
      rientro: '',
      traccia: '',
    });
  });
});
