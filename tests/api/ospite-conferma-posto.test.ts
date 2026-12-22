import { env } from 'cloudflare:workers';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { casella, emailValida, nomeValido } from '../../src/shared/testo';
import { accodaPromemoria, accodaUscita, scadiOspiti } from '../../src/worker/avvisi';
import { inviaEmailInCoda } from '../../src/worker/conferme';
import { GMAIL_URL, svuotaCacheToken } from '../../src/worker/lib/email';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari della change ospite-conferma-posto (spec iscrizioni-uscite "Conferma del posto dell'ospite",
// "Posto non confermato in tempo", "Risposta uguale a chi è già iscritto"). Solo dati inventati.

const segreti = env as unknown as Record<string, string | undefined>;
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
let inviate: { a: string; testo: string }[] = [];
let chiavePrivata = '';
let gmailGiu = true;
let consegnate = 0;
let direttivo = '';

const da64 = (s: string): string =>
  new TextDecoder().decode(
    Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, '')), (c) => c.charCodeAt(0)),
  );
function leggi(raw: string) {
  const corpo =
    /Content-Type: text\/plain[^\r]*\r\nContent-Transfer-Encoding: base64\r\n\r\n([A-Za-z0-9+/=\r\n]+?)\r\n--/.exec(
      raw,
    );
  return { a: /^To: (.*)$/m.exec(raw)?.[1]?.trim() ?? '', testo: da64(corpo?.[1] ?? '').replace(/\s+/g, ' ') };
}

beforeAll(async () => {
  const coppia = (await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  )) as CryptoKeyPair;
  let b = '';
  for (const x of new Uint8Array((await crypto.subtle.exportKey('pkcs8', coppia.privateKey)) as ArrayBuffer))
    b += String.fromCharCode(x);
  chiavePrivata = `-----BEGIN PRIVATE KEY-----\n${btoa(b)}\n-----END PRIVATE KEY-----`;
});

beforeEach(async () => {
  await svuota();
  svuotaCacheToken();
  inviate = [];
  consegnate = 0;
  segreti.SESSION_SECRET = 'segreto-di-prova-per-i-link';
  segreti.GMAIL_UTENTE = 'noreply@trequintitrekking.it';
  segreti.GMAIL_SA_EMAIL = 'sito@progetto.iam.gserviceaccount.com';
  segreti.GMAIL_SA_KEY = chiavePrivata;
  // finché il test non chiama spedisci() il servizio è fermo: le email restano in coda
  gmailGiu = true;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = typeof url === 'string' ? url : url instanceof URL ? url.toString() : url.url;
      if (gmailGiu) return new Response('fermo', { status: 503 });
      if (u === TOKEN_URL) return Response.json({ access_token: 'accesso', expires_in: 3600 });
      if (u !== GMAIL_URL) return new Response('non previsto', { status: 500 });
      consegnate++;
      inviate.push(leggi(da64((JSON.parse(String(init?.body)) as { raw: string }).raw)));
      return Response.json({ id: 'email-finta' });
    }),
  );
  direttivo = await creaDirettivo();
});
afterEach(() => {
  delete segreti.GMAIL_UTENTE;
  delete segreti.GMAIL_SA_EMAIL;
  delete segreti.GMAIL_SA_KEY;
  delete segreti.SESSION_SECRET;
  vi.unstubAllGlobals();
});

/**
 * Riaccende il servizio e aspetta che tutto sia partito, compresi gli invii in sottofondo avviati dalle richieste: ogni
 * riga segnata come inviata deve essere arrivata al servizio finto.
 */
async function spedisci() {
  gmailGiu = false;
  await vi.waitFor(
    async () => {
      await env.DB.prepare("UPDATE avvisi_email SET stato = 'in_coda', tentativi = 0 WHERE stato = 'errore'").run();
      await inviaEmailInCoda(env, { pausaMs: 0, max: 50 });
      const r = await env.DB.prepare(
        `SELECT SUM(stato = 'in_coda') AS coda, SUM(stato = 'inviato') AS inviate FROM
           (SELECT stato FROM avvisi_email UNION ALL SELECT stato FROM email_conferme)`,
      ).first<{ coda: number | null; inviate: number | null }>();
      expect(r?.coda ?? 0).toBe(0);
      expect(r?.inviate ?? 0).toBe(consegnate);
    },
    { timeout: 4000, interval: 50 },
  );
  gmailGiu = true;
  return inviate.splice(0);
}
const MODULO = { nome: 'Luca Prova', email: 'luca@esempio.it', note: 'guarda www.esempio.it', privacy: true };
const invia = async (id: number, extra: Record<string, unknown> = {}) =>
  chiama(`/api/eventi/${id}/ospite`, { method: 'POST', body: { ...MODULO, attesa: true, ...extra } });
const righe = async (id: number) =>
  (
    await env.DB.prepare('SELECT * FROM iscrizioni WHERE evento_id = ? ORDER BY id')
      .bind(id)
      .all<{ id: number; da_verificare: number; verifica_entro: string | null; in_attesa: number }>()
  ).results;
const linkDi = (t: string) => /\/conferma-posto\?t=([^\s)]+)/.exec(t)?.[1] ?? '';
const conferma = (t: string) => chiama('/api/ospite/conferma', { method: 'POST', body: { t: decodeURIComponent(t) } });
const aperta = (extra: Record<string, unknown> = {}) =>
  nuovoEvento({ titolo: 'Monte Prova', data: traGiorni(20), aperto_non_soci: 1, ...extra });

describe("Conferma del posto dell'ospite", () => {
  it('prima email senza niente di scritto nel modulo, poi conferma con il pulsante e riepilogo completo', async () => {
    const id = await aperta();
    expect(await (await invia(id)).json()).toEqual({ ok: true, da_confermare: true, email: true });
    const [prima] = await spedisci();
    expect(prima?.a).toBe('luca@esempio.it');
    expect(prima?.testo).toContain('Conferma il posto');
    expect(prima?.testo).not.toContain('www.esempio.it');
    expect(prima?.testo).not.toContain('Luca');
    const [r] = await righe(id);
    expect(r).toMatchObject({ da_verificare: 1 });
    expect(r?.verifica_entro).toBeTruthy();

    const t = linkDi(prima?.testo ?? '');
    const g = await chiama(`/api/ospite/iscrizione?t=${t}`);
    expect(await g.json()).toMatchObject({ da_confermare: true, nome: '' });
    expect((await righe(id))[0]?.da_verificare).toBe(1);

    expect(await (await conferma(t)).json()).toEqual({ ok: true, in_attesa: false });
    expect((await righe(id))[0]).toMatchObject({ da_verificare: 0, verifica_entro: null });
    const [seconda, altra] = await spedisci();
    expect(seconda?.testo).toContain('ti confermiamo l');
    expect(seconda?.testo).toContain('Luca');
    expect(seconda?.testo).not.toContain('www.esempio.it');
    expect(altra).toBeUndefined();
    // un secondo tocco non cambia nulla e non manda altre email
    expect((await conferma(t)).status).toBe(200);
    expect(await spedisci()).toEqual([]);
    expect((await conferma('falso')).status).toBe(404);
  });

  it('con le email spente il posto vale subito, come prima', async () => {
    const id = await aperta();
    delete segreti.GMAIL_UTENTE;
    expect(await (await invia(id)).json()).toEqual({ ok: true });
    expect((await righe(id))[0]?.da_verificare).toBe(0);
    expect((await invia(id)).status).toBe(400);
  });

  it('un indirizzo da confermare non riceve promemoria né avvisi, e il direttivo può confermare a mano', async () => {
    const id = await aperta({ data: traGiorni(1) });
    await invia(id);
    await spedisci();
    const sera = new Date();
    sera.setUTCHours(20, 0, 0, 0);
    await accodaPromemoria(env, sera);
    expect(await accodaUscita(env.DB, id, 'cambio')).toBe(0);
    expect(await spedisci()).toEqual([]);
    const [r] = await righe(id);
    const elenco = await chiama(`/api/admin/eventi/${id}/iscritti`, { cookie: direttivo });
    expect(await elenco.json()).toMatchObject([{ da_verificare: 1 }]);
    // senza dirlo apposta (come fa il connettore) l'ospite resta da confermare
    await chiama(`/api/admin/iscrizioni/${r?.id}/conferma`, { method: 'POST', cookie: direttivo });
    expect((await righe(id))[0]?.da_verificare).toBe(1);
    await chiama(`/api/admin/iscrizioni/${r?.id}/conferma`, {
      method: 'POST',
      cookie: direttivo,
      body: { ospite: true },
    });
    expect((await righe(id))[0]?.da_verificare).toBe(0);
    expect(await accodaUscita(env.DB, id, 'cambio')).toBe(1);
  });

  it("chi è in lista d'attesa subentra solo dopo la conferma", async () => {
    const id = await aperta({ posti: 1, lista_attesa: 'tutti' });
    const socio = await creaSocio(direttivo, 'socio1@esempio.it');
    await env.DB.prepare('INSERT INTO iscrizioni (evento_id, utente_id) VALUES (?, ?)').bind(id, socio.id).run();
    expect(await (await invia(id)).json()).toEqual({ ok: true, da_confermare: true, email: true, in_attesa: true });
    const email = await spedisci();
    const t = linkDi(email.find((m) => m.a === 'luca@esempio.it')?.testo ?? '');
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'DELETE', cookie: socio.cookie });
    expect((await righe(id))[0]).toMatchObject({ in_attesa: 1, da_verificare: 1 });
    expect(await (await conferma(t)).json()).toEqual({ ok: true, in_attesa: false });
    const dopo = (await spedisci()).filter((m) => m.a === 'luca@esempio.it');
    expect(dopo).toHaveLength(1);
    expect(dopo[0]?.testo).toContain('si è liberato un posto');
  });
});

describe('Posto non confermato in tempo', () => {
  const scaduta = (id: number) =>
    env.DB.prepare("UPDATE iscrizioni SET verifica_entro = datetime('now', '-1 minute') WHERE evento_id = ?")
      .bind(id)
      .run();

  it("con l'email ferma in coda da più di 4 giorni il posto si libera (change limiti-moduli-pubblici)", async () => {
    const id = await aperta();
    await invia(id);
    const creato = (giorni: number) =>
      env.DB.prepare("UPDATE iscrizioni SET creato = datetime('now', ?) WHERE evento_id = ?")
        .bind(`-${giorni} days`, id)
        .run();
    await creato(3);
    expect(await scadiOspiti(env)).toBe(0);
    await creato(5);
    expect(await scadiOspiti(env)).toBe(1);
    expect(await righe(id)).toEqual([]);
    // con l'email saltata o non riuscita decide il direttivo
    await invia(id);
    await creato(5);
    await env.DB.prepare("UPDATE avvisi_email SET stato = 'saltato' WHERE evento_id = ?").bind(id).run();
    expect(await scadiOspiti(env)).toBe(0);
  });

  it('le 48 ore partono dalla prima email spedita e una copia non le allunga', async () => {
    const id = await aperta();
    await invia(id);
    expect((await righe(id))[0]?.verifica_entro).toBeNull();
    expect(await scadiOspiti(env)).toBe(0);
    await spedisci();
    const entro = '2030-01-01 00:00:00';
    const ore = (Date.parse(`${(await righe(id))[0]?.verifica_entro?.replace(' ', 'T')}Z`) - Date.now()) / 3600_000;
    expect(ore).toBeGreaterThan(47.9);
    expect(ore).toBeLessThan(48.1);
    await env.DB.prepare('UPDATE iscrizioni SET verifica_entro = ? WHERE evento_id = ?').bind(entro, id).run();
    await invia(id);
    expect(await spedisci()).toHaveLength(1);
    expect((await righe(id))[0]?.verifica_entro).toBe(entro);
    // al massimo due email in 24 ore per la stessa iscrizione
    await invia(id);
    expect(await spedisci()).toEqual([]);
  });

  it('scaduto il tempo il posto passa al primo della coda; mai vicino alla data o con le email ferme', async () => {
    const id = await aperta({ posti: 1, lista_attesa: 'tutti' });
    const vicina = await aperta({ data: traGiorni(2) });
    await invia(id);
    await invia(vicina);
    await spedisci();
    const socio = await creaSocio(direttivo, 'socio1@esempio.it');
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio.cookie, body: { attesa: true } });
    await scaduta(id);
    await scaduta(vicina);
    delete segreti.GMAIL_UTENTE;
    expect(await scadiOspiti(env)).toBe(0);
    segreti.GMAIL_UTENTE = 'noreply@trequintitrekking.it';
    expect(await scadiOspiti(env)).toBe(1);
    expect(await righe(id)).toMatchObject([{ in_attesa: 0, da_verificare: 0 }]);
    expect(await righe(vicina)).toHaveLength(1);
  });
});

describe('Risposta uguale a chi è già iscritto', () => {
  it('stesso esito per una casella nuova e per una già iscritta, scritta anche in altri modi', async () => {
    const id = await aperta();
    const prima = await (await invia(id, { email: 'mario.rossi@gmail.com' })).json();
    for (const email of ['MARIO.rossi@gmail.com', 'mariorossi+gita@googlemail.com', 'm.ariorossi@gmail.com'])
      expect(await (await invia(id, { email })).json()).toEqual(prima);
    expect(await righe(id)).toHaveLength(1);
  });

  it("a uscita piena la risposta è la stessa, con e senza lista d'attesa", async () => {
    const chiusa = await aperta({ posti: 1 });
    await invia(chiusa);
    for (const email of [MODULO.email, 'nuovo@esempio.it'])
      expect(await (await invia(chiusa, { email })).json()).toEqual({ errore: 'Posti esauriti.' });
    const coda = await aperta({ posti: 1, lista_attesa: 'tutti' });
    await invia(coda);
    const attese = { ok: true, da_confermare: true, email: true, in_attesa: true };
    for (const email of [MODULO.email, 'nuovo@esempio.it'])
      expect(await (await invia(coda, { email })).json()).toEqual(attese);
  });

  it('chi è stato segnato disdetto può iscriversi di nuovo', async () => {
    const id = await aperta();
    await invia(id);
    await env.DB.prepare("UPDATE iscrizioni SET disdetto = datetime('now') WHERE evento_id = ?").bind(id).run();
    await invia(id);
    expect(await righe(id)).toHaveLength(2);
  });
});

describe('Nome e indirizzo', () => {
  it('controlla nome, indirizzo e casella', async () => {
    for (const n of ["Niccolò D'Amico", 'Anna-Maria Rossi', 'G. B. Łukasz', 'Nicolò D’Amico'])
      expect(nomeValido(n)).toBe(true);
    for (const n of ['Vai su https://esempio.it', 'Luca <b>', '...', 'Luca\nRossi']) expect(nomeValido(n)).toBe(false);
    for (const e of ['a@b.it', 'a.b+c@sotto.dominio.it']) expect(emailValida(e)).toBe(true);
    for (const e of ['a@b.it,c@d.it', '<a@b.it>', 'a b@c.it', 'a@b', '"a"@b.it']) expect(emailValida(e)).toBe(false);
    expect(casella('A.b+x@Gmail.com')).toBe('ab@gmail.com');
    expect(casella('a.b+x@esempio.it')).toBe('a.b@esempio.it');
    const id = await aperta();
    expect((await invia(id, { nome: 'Vai su https://esempio.it' })).status).toBe(400);
  });
});
