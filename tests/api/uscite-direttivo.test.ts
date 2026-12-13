import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari delle spec gestione-direttivo e iscrizioni-uscite sulle uscite e i partecipanti
// (change strumenti-direttivo, gruppo 3). Solo dati inventati.

beforeEach(async () => {
  await svuota();
});

interface RigaIscritto {
  id: number;
  nome: string;
  utente_id: number | null;
  confermato: number;
  nota_direttivo: string | null;
  disdetto: string | null;
  partenza: number;
  passaggio_id: number | null;
  uscite_fatte: number;
}

const iscritti = async (d: string, ev: number) =>
  (await chiama(`/api/admin/eventi/${ev}/iscritti`, { cookie: d })).json<RigaIscritto[]>();
const direttivo = (d: string, id: number, body: Record<string, unknown>) =>
  chiama(`/api/admin/iscrizioni/${id}/direttivo`, { method: 'POST', cookie: d, body });
const iscrivi = (ev: number, utente: number, extra: Record<string, unknown> = {}) =>
  env.DB.prepare(
    `INSERT INTO iscrizioni (evento_id, utente_id, ${Object.keys(extra).join(', ')}${Object.keys(extra).length ? ', ' : ''}creato)
     VALUES (?, ?, ${Object.keys(extra)
       .map(() => '?')
       .join(', ')}${Object.keys(extra).length ? ', ' : ''}datetime('now'))
     RETURNING id`,
  )
    .bind(ev, utente, ...Object.values(extra))
    .first<{ id: number }>()
    .then((r) => r?.id ?? 0);
const ospite = (ev: number, nome: string, email: string | null, extra = '') =>
  env.DB.prepare(
    `INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite${extra ? ', in_attesa' : ''}) VALUES (?, ?, ?${extra ? ', 1' : ''}) RETURNING id`,
  )
    .bind(ev, nome, email)
    .first<{ id: number }>()
    .then((r) => r?.id ?? 0);

describe('stato delle uscite', () => {
  it('annullata: resta in elenco con lo stato, chiude le iscrizioni e finisce nel registro', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const ev = await nuovoEvento({ titolo: 'Pania', data: traGiorni(10), aperto_non_soci: 1 });
    const r = await chiama(`/api/admin/eventi/${ev}/stato`, {
      method: 'POST',
      cookie: d,
      body: { stato: 'annullata' },
    });
    expect(r.status).toBe(200);
    const pubblici = await (await chiama('/api/eventi')).json<{ id: number; stato: string }[]>();
    expect(pubblici.find((x) => x.id === ev)?.stato).toBe('annullata');
    const socio = await chiama(`/api/eventi/${ev}/iscrivi`, { method: 'POST', cookie: s.cookie, body: {} });
    expect(socio.status).toBe(400);
    expect(await socio.text()).toContain('annullata');
    const osp = await chiama(`/api/eventi/${ev}/ospite`, {
      method: 'POST',
      body: { nome: 'Ospite Prova', email: 'ospite@esempio.it', privacy: true },
    });
    expect(osp.status).toBe(400);
    const reg = await env.DB.prepare('SELECT azione, dettaglio FROM registro_direttivo').all();
    expect(reg.results).toEqual([{ azione: 'stato_uscita', dettaglio: 'annullata' }]);
    // di nuovo in programma
    await chiama(`/api/admin/eventi/${ev}/stato`, { method: 'POST', cookie: d, body: { stato: '' } });
    expect((await chiama(`/api/eventi/${ev}/iscrivi`, { method: 'POST', cookie: s.cookie, body: {} })).status).toBe(
      200,
    );
  });

  it('stato non valido e socio semplice', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const ev = await nuovoEvento({ titolo: 'Pania', data: traGiorni(10) });
    expect(
      (await chiama(`/api/admin/eventi/${ev}/stato`, { method: 'POST', cookie: d, body: { stato: 'boh' } })).status,
    ).toBe(400);
    expect(
      (await chiama(`/api/admin/eventi/${ev}/stato`, { method: 'POST', cookie: s.cookie, body: { stato: '' } })).status,
    ).toBe(403);
  });
});

describe('conferma, nota e disdetta degli iscritti', () => {
  it('conferma e nota condivise; la nota non arriva al socio e non va nel registro', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const ev = await nuovoEvento({ titolo: 'Pania', data: traGiorni(10) });
    const id = await iscrivi(ev, s.id);
    expect((await direttivo(d, id, { confermato: true, nota_direttivo: 'Porta i bastoncini' })).status).toBe(200);
    const riga = (await iscritti(d, ev)).find((x) => x.id === id);
    expect([riga?.confermato, riga?.nota_direttivo]).toEqual([1, 'Porta i bastoncini']);
    expect(await (await chiama('/api/mie', { cookie: s.cookie })).text()).not.toContain('bastoncini');
    const reg = await env.DB.prepare('SELECT azione, dettaglio FROM registro_direttivo ORDER BY id').all();
    expect(JSON.stringify(reg.results)).not.toContain('bastoncini');
    expect(reg.results.map((x) => x.azione)).toEqual(['conferma', 'nota_iscritto']);
    expect((await direttivo(s.cookie, id, { confermato: true })).status).toBe(403);
  });

  it('disdetto: in fondo, non conta nei posti, libera il posto per la coda e si può annullare', async () => {
    const d = await creaDirettivo();
    const a = await creaSocio(d, 'a@esempio.it');
    const b = await creaSocio(d, 'b@esempio.it');
    const ev = await nuovoEvento({ titolo: 'Pania', data: traGiorni(10), posti: 1, lista_attesa: 'tutti' });
    const ia = await iscrivi(ev, a.id);
    const ib = await iscrivi(ev, b.id, { in_attesa: 1 });
    await direttivo(d, ia, { disdetto: true });
    const l = await iscritti(d, ev);
    // b subentra al posto di a, che resta barrato in fondo
    expect(l.map((x) => x.id)).toEqual([ib, ia]);
    expect(l.find((x) => x.id === ia)?.disdetto).toBeTruthy();
    const tutti = await (
      await chiama('/api/admin/eventi-tutti', { cookie: d })
    ).json<{ id: number; iscritti: number }[]>();
    expect(tutti.find((x) => x.id === ev)?.iscritti).toBe(1);
    await direttivo(d, ia, { disdetto: false });
    expect((await iscritti(d, ev)).find((x) => x.id === ia)?.disdetto).toBeNull();
  });

  it('passaggio solo per l uscita: solo verso un iscritto con l auto, mai con se stesso', async () => {
    const d = await creaDirettivo();
    const a = await creaSocio(d, 'a@esempio.it');
    const b = await creaSocio(d, 'b@esempio.it');
    const ev = await nuovoEvento({ titolo: 'Pania', data: traGiorni(10) });
    const ia = await iscrivi(ev, a.id, { auto: 1, posti_auto: 3 });
    const ib = await iscrivi(ev, b.id);
    expect((await direttivo(d, ib, { passaggio_id: ib })).status).toBe(400);
    expect((await direttivo(d, ia, { passaggio_id: ib })).status).toBe(400);
    expect((await direttivo(d, ib, { passaggio_id: ia })).status).toBe(200);
    expect((await iscritti(d, ev)).find((x) => x.id === ib)?.passaggio_id).toBe(ia);
    // l'autista va direttamente alla partenza: il passeggero torna libero
    await direttivo(d, ia, { partenza: true });
    expect((await iscritti(d, ev)).find((x) => x.id === ib)?.passaggio_id).toBeNull();
  });
});

describe('uscite fatte e avvisi', () => {
  it('uscite fatte: conferme, stati, coda e disdette; per gli ospiti per email, una volta per uscita', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const passata = await nuovoEvento({ titolo: 'Passata', data: traGiorni(-30) });
    const annullata = await nuovoEvento({ titolo: 'Annullata', data: traGiorni(-20), stato: 'annullata' });
    const conConferme = await nuovoEvento({ titolo: 'Confermata', data: traGiorni(-10) });
    const futura = await nuovoEvento({ titolo: 'Futura', data: traGiorni(10) });
    await iscrivi(passata, s.id);
    await iscrivi(annullata, s.id);
    await iscrivi(conConferme, s.id); // non confermato in un'uscita dove altri lo sono: non conta
    const altro = await creaSocio(d, 'altro@esempio.it');
    await iscrivi(conConferme, altro.id, { confermato: 1 });
    await iscrivi(futura, s.id);
    await ospite(passata, 'Ospite Uno', 'ospite@esempio.it');
    await ospite(passata, 'Ospite Uno', 'ospite@esempio.it');
    await ospite(futura, 'Ospite Uno', 'ospite@esempio.it');
    const l = await iscritti(d, futura);
    expect(l.find((x) => x.utente_id === s.id)?.uscite_fatte).toBe(1);
    expect(l.find((x) => x.utente_id === null)?.uscite_fatte).toBe(1);
  });

  it('avvisi: tessera scaduta, scade prima dell uscita, cartacea, ospite socio, senza email; esclusi coda e disdetti', async () => {
    const d = await creaDirettivo();
    const scaduto = await creaSocio(d, 'scaduto@esempio.it');
    const scadePrima = await creaSocio(d, 'prima@esempio.it');
    const ok = await creaSocio(d, 'ok@esempio.it');
    const anno = Number(traGiorni(0).slice(0, 4));
    await env.DB.prepare('UPDATE utenti SET scadenza = ? WHERE id = ?').bind(traGiorni(-5), scaduto.id).run();
    await env.DB.prepare('UPDATE utenti SET scadenza = ? WHERE id = ?').bind(traGiorni(20), scadePrima.id).run();
    await env.DB.prepare('UPDATE utenti SET scadenza = ? WHERE id = ?')
      .bind(`${anno + 1}-12-31`, ok.id)
      .run();
    await env.DB.prepare('INSERT INTO schede_soci (utente_id, tessera_preparata, tessera_consegnata) VALUES (?, 1, 1)')
      .bind(ok.id)
      .run();
    const ev = await nuovoEvento({ titolo: 'Pania', data: traGiorni(40) });
    await iscrivi(ev, scaduto.id);
    await iscrivi(ev, scadePrima.id);
    await iscrivi(ev, ok.id);
    await ospite(ev, 'Socio Travestito', 'ok@esempio.it');
    await ospite(ev, 'Senza Email', null);
    await ospite(ev, 'In Coda', null, 'coda');
    const r = await chiama(`/api/admin/eventi/${ev}/avvisi`, { cookie: d });
    expect(r.status).toBe(200);
    const avvisi = (await r.json<{ nome: string; testo: string }[]>()).map((x) => `${x.nome}: ${x.testo}`);
    expect(avvisi).toContain('Mario Socio: tessera scaduta');
    expect(avvisi.some((x) => x.includes("scade prima dell'uscita"))).toBe(true);
    expect(avvisi).toContain('Socio Travestito: è socio, ma si è iscritto come ospite');
    expect(avvisi).toContain('Senza Email: iscritto senza email');
    expect(avvisi.some((x) => x.startsWith('In Coda'))).toBe(false);
    expect(avvisi.filter((x) => x.includes('cartacea')).length).toBe(2);
  });
});

describe('scelta del ritrovo', () => {
  it('il socio e l ospite scelgono di andare alla partenza; il socio non vede conferme e note', async () => {
    const d = await creaDirettivo();
    const s = await creaSocio(d);
    const ev = await nuovoEvento({ titolo: 'Pania', data: traGiorni(10), aperto_non_soci: 1 });
    await chiama(`/api/eventi/${ev}/iscrivi`, { method: 'POST', cookie: s.cookie, body: { partenza: true } });
    await chiama(`/api/eventi/${ev}/ospite`, {
      method: 'POST',
      body: { nome: 'Ospite Prova', email: 'ospite@esempio.it', privacy: true, partenza: true },
    });
    const l = await iscritti(d, ev);
    expect(l.map((x) => x.partenza)).toEqual([1, 1]);
    const mie = await (await chiama('/api/mie', { cookie: s.cookie })).json<Record<string, unknown>[]>();
    expect(mie[0]?.partenza).toBe(1);
    expect(Object.keys(mie[0] ?? {})).not.toContain('confermato');
    expect(Object.keys(mie[0] ?? {})).not.toContain('nota_direttivo');
    // si cambia idea finché l'iscrizione è aperta
    await chiama(`/api/eventi/${ev}/iscrivi`, { method: 'POST', cookie: s.cookie, body: { partenza: false } });
    expect((await iscritti(d, ev)).find((x) => x.utente_id === s.id)?.partenza).toBe(0);
  });
});
