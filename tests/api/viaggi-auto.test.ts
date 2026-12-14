import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { unisci } from '../../src/worker/persone';
import { salvaAutoUscite } from '../../src/worker/viaggi-auto';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari dalla spec iscrizioni-uscite "Auto salvate delle uscite passate", "Compagni di viaggio" e "Non comparire tra
// i compagni di viaggio" (change area-socio-arricchita). Solo nomi inventati.

let direttivo = '';
let io = { id: 0, cookie: '' };

/** Socio inventato senza accesso: basta la riga per comparire nelle auto. */
async function persona(nome: string, cognome: string, campi = ''): Promise<number> {
  const r = await env.DB.prepare(
    `INSERT INTO utenti (email, nome, cognome, hash, salt, ruolo, cambio_password${campi ? ', ' + campi : ''})
     VALUES (?, ?, ?, 'x', 'x', 'socio', 0${campi ? ', 1' : ''}) RETURNING id`,
  )
    .bind(`${nome}.${cognome}@esempio.it`.toLowerCase(), nome, cognome)
    .first<{ id: number }>();
  return r?.id ?? 0;
}

const iscrivi = (evento: number, utente: number, campi: { auto?: number; posti_auto?: number } = {}) =>
  env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id, auto, posti_auto) VALUES (?, ?, ?, ?)')
    .bind(evento, utente, campi.auto ?? 0, campi.posti_auto ?? 0)
    .run();

const coppie = async (evento: number) =>
  (
    await env.DB.prepare('SELECT autista_id, passeggero_id FROM viaggi_auto WHERE evento_id = ? ORDER BY passeggero_id')
      .bind(evento)
      .all<{ autista_id: number; passeggero_id: number }>()
  ).results;

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  io = await creaSocio(direttivo);
});

describe('Auto salvate delle uscite passate', () => {
  it("salva le coppie autista e passeggero tra soci dell'uscita di ieri, senza ospiti", async () => {
    const ieri = await nuovoEvento({ titolo: 'Pania', data: traGiorni(-1) });
    const giulia = await persona('Giulia', 'Rossi');
    const paolo = await persona('Paolo', 'Bianchi');
    await iscrivi(ieri, io.id, { auto: 1, posti_auto: 4 });
    await iscrivi(ieri, giulia);
    await env.DB.prepare("INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite) VALUES (?, 'Ospite', 'o@x.it')")
      .bind(ieri)
      .run();
    await iscrivi(ieri, paolo);
    expect(await salvaAutoUscite(env.DB)).toEqual({ uscite: 1, coppie: 2 });
    expect(await coppie(ieri)).toEqual(
      [
        { autista_id: io.id, passeggero_id: giulia },
        { autista_id: io.id, passeggero_id: paolo },
      ].sort((a, b) => a.passeggero_id - b.passeggero_id),
    );
    const e = await env.DB.prepare('SELECT auto_salvate FROM eventi WHERE id = ?')
      .bind(ieri)
      .first<{ auto_salvate: string | null }>();
    expect(e?.auto_salvate).toBeTruthy();
  });

  it('non salva uscite annullate, future o in bozza e non ricalcola quelle già salvate', async () => {
    const giulia = await persona('Giulia', 'Rossi');
    const annullata = await nuovoEvento({ titolo: 'Annullata', data: traGiorni(-3), stato: 'annullata' });
    const futura = await nuovoEvento({ titolo: 'Futura', data: traGiorni(3) });
    const bozza = await nuovoEvento({ titolo: 'Bozza', data: traGiorni(-3), bozza: 1 });
    const fatta = await nuovoEvento({ titolo: 'Fatta', data: traGiorni(-2) });
    for (const e of [annullata, futura, bozza, fatta]) {
      await iscrivi(e, io.id, { auto: 1, posti_auto: 2 });
      await iscrivi(e, giulia);
    }
    expect(await salvaAutoUscite(env.DB)).toEqual({ uscite: 1, coppie: 1 });
    for (const e of [annullata, futura, bozza]) expect(await coppie(e)).toEqual([]);
    // dopo il salvataggio le auto restano quelle: un cambio successivo non le ricalcola
    await env.DB.prepare('UPDATE iscrizioni SET auto = 0, posti_auto = 0 WHERE evento_id = ?').bind(fatta).run();
    expect(await salvaAutoUscite(env.DB)).toEqual({ uscite: 0, coppie: 0 });
    expect(await coppie(fatta)).toEqual([{ autista_id: io.id, passeggero_id: giulia }]);
  });

  it('ricostruisce le uscite vecchie con i passaggi abituali', async () => {
    const giulia = await persona('Giulia', 'Rossi');
    const paolo = await persona('Paolo', 'Bianchi');
    const vecchia = await nuovoEvento({ titolo: 'Vecchia', data: traGiorni(-400) });
    // due auto: Paolo viaggia di solito con Giulia, quindi sale da lei anche se l'altra auto è più vuota
    await iscrivi(vecchia, io.id, { auto: 1, posti_auto: 4 });
    await iscrivi(vecchia, giulia, { auto: 1, posti_auto: 1 });
    await env.DB.prepare('UPDATE utenti SET passaggio_abituale = ? WHERE id = ?').bind(giulia, paolo).run();
    await iscrivi(vecchia, paolo);
    await salvaAutoUscite(env.DB);
    expect(await coppie(vecchia)).toEqual([{ autista_id: giulia, passeggero_id: paolo }]);
  });
});

describe('Compagni di viaggio', () => {
  /** Uscita passata in cui `autista` porta `passeggeri`, tutti iscritti. */
  async function viaggio(giorni: number, autista: number, passeggeri: number[], stato = '') {
    const e = await nuovoEvento({ titolo: `Uscita ${giorni}`, data: traGiorni(giorni), stato });
    for (const u of [autista, ...passeggeri]) await iscrivi(e, u);
    for (const p of passeggeri)
      await env.DB.prepare('INSERT INTO viaggi_auto (evento_id, autista_id, passeggero_id) VALUES (?, ?, ?)')
        .bind(e, autista, p)
        .run();
    return e;
  }

  const compagni = async (cookie = io.cookie) =>
    (await chiama('/api/mie/compagni', { cookie })).json<{
      compagni: { nome: string | null; volte: number }[];
      diversi: number;
      nascondi: boolean;
    }>();

  it('mostra i tre compagni più frequenti con nome e iniziale, e quanti soci diversi', async () => {
    const giulia = await persona('Giulia', 'Rossi');
    const paolo = await persona('Paolo', 'Bianchi');
    const anna = await persona('Anna', 'Verdi');
    const luca = await persona('Luca', 'Neri');
    // con Giulia 3 volte (guida lei, guido io, insieme come passeggeri), con Paolo 2, con Anna e Luca 1
    await viaggio(-40, giulia, [io.id]);
    await viaggio(-30, io.id, [giulia, paolo]);
    await viaggio(-20, anna, [io.id, giulia]);
    await viaggio(-10, io.id, [paolo]);
    await viaggio(-5, luca, [io.id]);
    // un'uscita annullata non conta
    await viaggio(-3, io.id, [luca], 'annullata');
    const r = await compagni();
    expect(r.compagni).toEqual([
      { nome: 'Giulia R.', volte: 3 },
      { nome: 'Paolo B.', volte: 2 },
      // a pari volte prima chi ho visto più di recente
      { nome: 'Luca N.', volte: 1 },
    ]);
    expect(r.diversi).toBe(4);
    expect(r.nascondi).toBe(false);
  });

  it("chi ha scelto di non comparire o non è più attivo resta contato come un'altra persona", async () => {
    const giulia = await persona('Giulia', 'Rossi', 'nascondi_compagni');
    const paolo = await persona('Paolo', 'Bianchi');
    await env.DB.prepare('UPDATE utenti SET attivo = 0 WHERE id = ?').bind(paolo).run();
    await viaggio(-20, io.id, [giulia, paolo]);
    await viaggio(-10, giulia, [io.id]);
    const r = await (await chiama('/api/mie/compagni', { cookie: io.cookie })).text();
    expect(JSON.parse(r)).toMatchObject({
      compagni: [
        { nome: null, volte: 2 },
        { nome: null, volte: 1 },
      ],
      diversi: 2,
    });
    // il nome non esce mai dal server
    expect(r).not.toContain('Giulia');
    expect(r).not.toContain('Paolo');
  });

  it('la scelta di non comparire vale subito per gli altri soci', async () => {
    const altro = await creaSocio(direttivo, 'altro@esempio.it');
    await env.DB.prepare("UPDATE utenti SET nome = 'Giulia', cognome = 'Rossi' WHERE id = ?").bind(altro.id).run();
    await viaggio(-10, io.id, [altro.id]);
    expect((await compagni()).compagni).toEqual([{ nome: 'Giulia R.', volte: 1 }]);
    const r = await chiama('/api/profilo/compagni', { method: 'POST', cookie: altro.cookie, body: { nascondi: true } });
    expect(await r.json()).toEqual({ ok: true, nascondi: true });
    expect((await compagni(altro.cookie)).nascondi).toBe(true);
    expect((await compagni()).compagni).toEqual([{ nome: null, volte: 1 }]);
    await chiama('/api/profilo/compagni', { method: 'POST', cookie: altro.cookie, body: { nascondi: false } });
    expect((await compagni()).compagni).toEqual([{ nome: 'Giulia R.', volte: 1 }]);
  });

  it("con l'anno conta solo le uscite di quell'anno (change anno-con-tre-quinti)", async () => {
    const giulia = await persona('Giulia', 'Rossi');
    const paolo = await persona('Paolo', 'Bianchi');
    await viaggio(-400, giulia, [io.id]);
    await viaggio(-401, paolo, [io.id]);
    await viaggio(-10, giulia, [io.id]);
    const anno = traGiorni(-10).slice(0, 4);
    const r = await (
      await chiama(`/api/mie/compagni?anno=${anno}`, { cookie: io.cookie })
    ).json<{
      compagni: { nome: string | null; volte: number }[];
      diversi: number;
    }>();
    expect(r.compagni).toEqual([{ nome: 'Giulia R.', volte: 1 }]);
    expect(r.diversi).toBe(1);
    // un anno scritto male si ignora: tutti gli anni
    const tutti = await (await chiama('/api/mie/compagni?anno=xx', { cookie: io.cookie })).json<{ diversi: number }>();
    expect(tutti.diversi).toBe(2);
  });

  it('senza accesso non risponde', async () => {
    expect((await chiama('/api/mie/compagni')).status).toBe(401);
    expect((await chiama('/api/profilo/compagni', { method: 'POST', body: { nascondi: true } })).status).toBe(401);
  });

  it('unendo due righe della stessa persona i viaggi passano alla riga che resta', async () => {
    const doppia = await persona('Mario', 'Socio', 'nascondi_compagni');
    const giulia = await persona('Giulia', 'Rossi');
    await viaggio(-20, doppia, [giulia]);
    await viaggio(-10, giulia, [doppia]);
    expect(await unisci(env.DB, io.id, doppia)).toBe(true);
    const r = await env.DB.prepare('SELECT autista_id, passeggero_id FROM viaggi_auto ORDER BY evento_id').all<{
      autista_id: number;
      passeggero_id: number;
    }>();
    expect(r.results).toEqual([
      { autista_id: io.id, passeggero_id: giulia },
      { autista_id: giulia, passeggero_id: io.id },
    ]);
    const u = await env.DB.prepare('SELECT nascondi_compagni FROM utenti WHERE id = ?').bind(io.id).first();
    expect(u).toEqual({ nascondi_compagni: 1 });
  });
});
