import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { annoGruppo, totaliGruppo } from '../../src/worker/gioco';
import type { Riconoscimento } from '../../src/shared/gioco';
import { annoRoma } from '../../src/shared/testo';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari dalle spec livelli-e-badge ("Obiettivo di gruppo", "Badge speciali e punti nell'area del socio") e
// gestione-direttivo ("Badge speciali", "Assegnazione di badge e punti", "Obiettivi del gruppo"), change
// livelli-badge-sfide. Solo dati inventati.

let direttivo = '';
let socio = { id: 0, cookie: '' };

const creaBadge = async (nome = 'Apripista') => {
  const r = await chiama('/api/admin/badge-speciali', {
    method: 'POST',
    cookie: direttivo,
    body: { nome, descrizione: 'Davanti a tutti', icona: 'segnavia' },
  });
  expect(r.status).toBe(200);
  return (await r.json<{ id: number }>()).id;
};
const assegna = (body: Record<string, unknown>, id = socio.id) =>
  chiama(`/api/admin/soci/${id}/riconoscimenti`, { method: 'POST', cookie: direttivo, body });
const miei = async (cookie = socio.cookie) =>
  (await chiama('/api/mie/riconoscimenti', { cookie })).json<Riconoscimento[]>();
const registro = async () =>
  (
    await env.DB.prepare(
      "SELECT azione, oggetto, dettaglio FROM registro_direttivo WHERE azione IN ('badge','riconoscimento','obiettivi') ORDER BY id",
    ).all<{
      azione: string;
      oggetto: string;
      dettaglio: string | null;
    }>()
  ).results;

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  socio = await creaSocio(direttivo);
});

describe('Badge speciali e punti', () => {
  it('il socio vede badge e punti con motivo, data e chi li ha dati', async () => {
    const b = await creaBadge();
    expect((await assegna({ badge: b, motivo: 'Ha aperto il sentiero' })).status).toBe(200);
    expect((await assegna({ punti: 20, motivo: 'Ha accompagnato il gruppo come apripista' })).status).toBe(200);
    const r = await miei();
    expect(r).toHaveLength(2);
    expect(r).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ badge_id: b, nome: 'Apripista', icona: 'segnavia', motivo: 'Ha aperto il sentiero' }),
        expect.objectContaining({ badge_id: null, punti: 20, motivo: 'Ha accompagnato il gruppo come apripista' }),
      ]),
    );
    expect(r[0]?.da).toMatch(/\.$/);
  });

  it('modificare un badge che non c’è più non lascia tracce nel registro', async () => {
    const r = await chiama('/api/admin/badge-speciali/9999', {
      method: 'PUT',
      cookie: direttivo,
      body: { nome: 'Fantasma', descrizione: '', icona: 'segnavia' },
    });
    expect(r.status).toBe(404);
    expect(await registro()).toEqual([]);
  });

  it('senza motivo il sito rifiuta', async () => {
    const r = await assegna({ punti: 10, motivo: '' });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toMatch(/motivo/);
  });

  it('punti fuori da 1-500 rifiutati', async () => {
    expect((await assegna({ punti: 0, motivo: 'x' })).status).toBe(400);
    expect((await assegna({ punti: 501, motivo: 'x' })).status).toBe(400);
  });

  it('lo stesso badge allo stesso socio una volta sola', async () => {
    const b = await creaBadge();
    await assegna({ badge: b, motivo: 'Prima volta' });
    const r = await assegna({ badge: b, motivo: 'Seconda volta' });
    expect(r.status).toBe(400);
    expect((await r.json<{ errore: string }>()).errore).toMatch(/già/);
  });

  it('lo stesso badge dato due volte insieme: uno passa, l’altro riceve il messaggio e non un errore 500', async () => {
    const b = await creaBadge();
    const r = await Promise.all([assegna({ badge: b, motivo: 'Uno' }), assegna({ badge: b, motivo: 'Due' })]);
    expect(r.map((x) => x.status).sort()).toEqual([200, 400]);
    expect((await miei()).filter((x) => x.badge_id === b)).toHaveLength(1);
  });

  it("l'icona deve essere del set del sito", async () => {
    const r = await chiama('/api/admin/badge-speciali', {
      method: 'POST',
      cookie: direttivo,
      body: { nome: 'Strano', icona: '<script>' },
    });
    expect(r.status).toBe(400);
  });

  it('togliere un riconoscimento lo fa sparire dall’area del socio', async () => {
    await assegna({ punti: 30, motivo: 'Foto della gita' });
    const [r] = await miei();
    expect((await chiama(`/api/admin/riconoscimenti/${r?.id}`, { method: 'DELETE', cookie: direttivo })).status).toBe(
      200,
    );
    expect(await miei()).toEqual([]);
  });

  it('eliminare un badge lo toglie a tutti i soci', async () => {
    const altro = await creaSocio(direttivo, 'altro@esempio.it');
    const b = await creaBadge();
    await assegna({ badge: b, motivo: 'a' });
    await assegna({ badge: b, motivo: 'b' }, altro.id);
    const g = await (
      await chiama('/api/admin/gioco', { cookie: direttivo })
    ).json<{ badge: { assegnati: number }[] }>();
    expect(g.badge[0]?.assegnati).toBe(2);
    const r = await chiama(`/api/admin/badge-speciali/${b}`, { method: 'DELETE', cookie: direttivo });
    expect(await r.json()).toMatchObject({ ok: true, tolti: 2 });
    expect(await miei()).toEqual([]);
    expect(await miei(altro.cookie)).toEqual([]);
  });

  it('il registro ha il nome del socio e mai il motivo', async () => {
    const b = await creaBadge();
    await assegna({ badge: b, motivo: 'Motivo riservato al socio' });
    await assegna({ punti: 5, motivo: 'Altro motivo riservato' });
    const v = await registro();
    expect(v.map((x) => x.azione)).toEqual(['badge', 'riconoscimento', 'riconoscimento']);
    expect(v[1]).toMatchObject({ oggetto: 'Mario Socio', dettaglio: 'badge “Apripista” dato' });
    expect(JSON.stringify(v)).not.toMatch(/riservat/);
  });

  it('solo il direttivo assegna', async () => {
    const r = await chiama(`/api/admin/soci/${socio.id}/riconoscimenti`, {
      method: 'POST',
      cookie: socio.cookie,
      body: { punti: 500, motivo: 'io' },
    });
    expect(r.status).toBe(403);
  });

  it('lo scarico dei miei dati comprende badge e punti', async () => {
    await assegna({ punti: 7, motivo: 'Torta per tutti' });
    const d = await (await chiama('/api/profilo/dati', { cookie: socio.cookie })).json<Record<string, unknown>>();
    expect(d.badge_e_punti_dal_direttivo).toEqual([expect.objectContaining({ punti: 7, motivo: 'Torta per tutti' })]);
  });
});

describe('Obiettivo di gruppo', () => {
  it('solo totali, senza nomi, e obiettivi del direttivo', async () => {
    const anno = annoRoma();
    const ev = await nuovoEvento({ titolo: 'Pania', data: `${anno}-01-10`, tipo: 'escursione', dislivello: 900 });
    await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(ev, socio.id).run();
    await env.DB.prepare("INSERT INTO iscrizioni (evento_id, nome_ospite) VALUES (?, 'Ospite Prova')").bind(ev).run();
    const mesi = Array(12).fill(null);
    mesi[0] = 60;
    const o = await chiama('/api/admin/gioco/obiettivi', {
      method: 'PUT',
      cookie: direttivo,
      body: { anno, obiettivo: 177000, mesi },
    });
    expect(o.status).toBe(200);
    const r = await chiama('/api/gruppo');
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('max-age=600');
    const testo = await r.text();
    expect(testo).not.toMatch(/Mario|Socio|Ospite|Pania/);
    const g = JSON.parse(testo);
    // a gennaio l'uscita del 10 può non essere ancora passata: i conti si controllano solo se lo è
    expect(g).toMatchObject({ anno, obiettivo: 177000 });
    expect(g.mesi).toEqual(expect.arrayContaining([expect.objectContaining({ mese: `${anno}-01`, obiettivo: 60 })]));
  });

  it('conta salita e presenze delle uscite fatte dell’anno, la cena senza salita', async () => {
    const ieri = traGiorni(-1);
    const ev = await nuovoEvento({ titolo: 'Procinto', data: ieri, tipo: 'escursione', dislivello: 700 });
    const cena = await nuovoEvento({ titolo: 'Cena', data: ieri, tipo: 'evento', dislivello: 100 });
    const annullata = await nuovoEvento({ titolo: 'Annullata', data: ieri, stato: 'annullata', dislivello: 900 });
    await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?), (?, ?), (?, ?)')
      .bind(ev, socio.id, cena, socio.id, annullata, socio.id)
      .run();
    await env.DB.prepare("INSERT INTO iscrizioni (evento_id, nome_ospite) VALUES (?, 'Ospite')").bind(ev).run();
    const g = await totaliGruppo(env.DB, ieri);
    // metri saliti insieme: ognuno dei due presenti all'escursione conta i suoi 700 m
    expect(g).toMatchObject({ salita: 1400, presenze: 3 });
    expect(g.mesi).toEqual([{ mese: ieri.slice(0, 7), presenze: 3, obiettivo: null }]);
  });

  it('senza obiettivo dell’anno restituisce null', async () => {
    const g = await (await chiama('/api/gruppo')).json<{ obiettivo: number | null }>();
    expect(g.obiettivo).toBeNull();
  });
});

// Spec iscrizioni-uscite "Totali del gruppo di un anno" (change anno-storia-animata). Solo dati inventati.
describe('Totali del gruppo di un anno', () => {
  it('solo i numeri sommati delle uscite fatte dell’anno', async () => {
    const ieri = traGiorni(-1);
    const anno = Number(ieri.slice(0, 4));
    const ev = await nuovoEvento({ titolo: 'Procinto', data: ieri, tipo: 'escursione', km: 12, dislivello: 700 });
    const cena = await nuovoEvento({ titolo: 'Cena', data: ieri, tipo: 'evento', km: 3, dislivello: 100 });
    const vecchia = await nuovoEvento({ titolo: 'Vecchia', data: `${anno - 1}-06-01`, tipo: 'escursione', km: 9 });
    const altro = await creaSocio(direttivo, 'altro.socio@esempio.it');
    await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?), (?, ?), (?, ?), (?, ?)')
      .bind(ev, socio.id, ev, altro.id, cena, socio.id, vecchia, socio.id)
      .run();
    await env.DB.prepare("INSERT INTO iscrizioni (evento_id, nome_ospite) VALUES (?, 'Ospite Prova')").bind(ev).run();
    const g = await annoGruppo(env.DB, anno, traGiorni(0));
    // tre presenti all'escursione: 36 km e 2.100 m sommati; la cena conta come presenza ma senza km
    expect(g).toEqual({ anno, escursioni: 1, presenze: 4, persone: 3, km: 36, salita: 2100 });

    const r = await chiama(`/api/mie/anno-gruppo?anno=${anno}`, { cookie: socio.cookie });
    expect(r.status).toBe(200);
    const testo = await r.text();
    expect(testo).not.toMatch(/Procinto|Ospite|esempio|Mario/);
  });

  it('anno non valido: 400', async () => {
    for (const a of ['', '2019', '26', String(annoRoma() + 2), 'abcd'])
      expect((await chiama(`/api/mie/anno-gruppo?anno=${a}`, { cookie: socio.cookie })).status).toBe(400);
  });

  it('senza accesso: 401', async () => {
    expect((await chiama(`/api/mie/anno-gruppo?anno=2026`)).status).toBe(401);
  });
});
