import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { passwordAttiva, passwordInvariata, sessioneAperta } from '../../src/worker/lib/accessi';
import { batchSe } from '../../src/worker/lib/batch';
import { creaSessione, hashToken } from '../../src/worker/lib/sessione';
import { chiama } from './helpers';
import { PW_DIRETTIVO, creaDirettivo, creaSocio, entra, svuota } from './utenti';

// Change accessi-chiusi-insieme, spec autenticazione "Chiusura degli accessi": per ogni strada si guarda cosa resta di
// un account con tutti gli accessi possibili. Solo dati inventati.

const EMAIL = 'socio@esempio.it';
const SECONDARIA = 'mario@gmail.com';
let dir = '';
let mio = 0;

beforeEach(async () => {
  await svuota();
  dir = await creaDirettivo();
  mio = (await env.DB.prepare("SELECT id FROM utenti WHERE email = 'presidente@esempio.it'").first<number>('id')) ?? 0;
});

/** Socio con due dispositivi, due account Google, un invito valido, un assistente AI e il link del calendario. */
async function conTutto(opz: { cambia?: boolean } = { cambia: true }) {
  const s = await creaSocio(dir, EMAIL, opz);
  const altra = await entra(EMAIL, s.password);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO email_utenti (email, utente_id) VALUES (?, ?)').bind(SECONDARIA, s.id),
    env.DB.prepare(
      "INSERT INTO accessi_esterni (utente_id, provider, soggetto, email) VALUES (?1, 'google', 'g-1', ?2), (?1, 'google', 'g-2', 'altro@gmail.com')",
    ).bind(s.id, SECONDARIA),
    env.DB.prepare(
      "INSERT INTO inviti (utente_id, origine, richiesto_da, stato, token_hash, inviato, scade) VALUES (?, 'https://x.it', ?, 'inviato', 'impronta', datetime('now'), datetime('now', '+7 days'))",
    ).bind(s.id, mio),
    env.DB.prepare(
      "INSERT INTO collegamenti_connettore (utente_id, client_id, client, permesso, creato) VALUES (?, 'app', 'Claude', 'modifiche', ?)",
    ).bind(s.id, Date.now()),
    env.DB.prepare("UPDATE utenti SET calendario_token = 'vecchio-link' WHERE id = ?").bind(s.id),
  ]);
  return { ...s, altra };
}

async function resta(id: number) {
  const r = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM sessioni WHERE utente_id = ?1) AS sessioni,
       (SELECT COALESCE(group_concat(soggetto), '') FROM (SELECT soggetto FROM accessi_esterni WHERE utente_id = ?1 ORDER BY id)) AS google,
       (SELECT COUNT(*) FROM inviti WHERE utente_id = ?1 AND stato IN ('in_coda', 'inviato')) AS inviti,
       (SELECT COUNT(*) FROM collegamenti_connettore WHERE utente_id = ?1) AS assistenti,
       calendario_token = 'vecchio-link' AS calendario, google_auto FROM utenti WHERE id = ?1`,
  )
    .bind(id)
    .first();
  return r;
}

const TUTTO = { sessioni: 4, google: 'g-1,g-2', inviti: 1, assistenti: 1, calendario: 1, google_auto: 1 };
const accetta = async (email: string, password: string) =>
  (await chiama('/api/login', { method: 'POST', body: { email, password } })).status;

describe('Dal pannello del direttivo', () => {
  it('"Nuova password" chiude tutto', async () => {
    const s = await conTutto();
    expect((await resta(s.id))?.google).toBe(TUTTO.google);
    const r = await chiama(`/api/admin/soci/${s.id}/reset`, { method: 'POST', cookie: dir });
    const { password } = await r.json<{ password: string }>();
    expect(await resta(s.id)).toEqual({
      sessioni: 0,
      google: '',
      inviti: 0,
      assistenti: 0,
      calendario: 0,
      google_auto: 0,
    });
    expect(await accetta(EMAIL, s.password)).toBe(401);
    expect(await accetta(EMAIL, password)).toBe(200);
  });

  it('"Rimuovi Google" chiude tutto tranne il calendario e cambia la password', async () => {
    const s = await conTutto();
    const r = await chiama(`/api/admin/soci/${s.id}/collegamenti/google`, { method: 'DELETE', cookie: dir });
    expect((await r.json<{ password: string }>()).password).toBeTruthy();
    expect(await resta(s.id)).toEqual({
      sessioni: 0,
      google: '',
      inviti: 0,
      assistenti: 0,
      calendario: 1,
      google_auto: 0,
    });
    expect(await accetta(EMAIL, s.password)).toBe(401);
  });

  it('disattivare toglie dispositivi, inviti e assistenti, che non tornano riattivando', async () => {
    const s = await conTutto();
    await env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo' WHERE id = ?").bind(s.id).run();
    for (const attivo of [0, 1])
      expect((await chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: dir, body: { attivo } })).status).toBe(
        200,
      );
    expect(await resta(s.id)).toEqual({ ...TUTTO, sessioni: 0, inviti: 0, assistenti: 0 });
  });

  it('dare o togliere il ruolo Direttivo fa rientrare la persona e scollega gli assistenti', async () => {
    const s = await conTutto();
    await chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: dir, body: { direttivo: true } });
    expect(await resta(s.id)).toEqual({ ...TUTTO, sessioni: 0, assistenti: 0 });
    await env.DB.prepare(
      "INSERT INTO collegamenti_connettore (utente_id, client_id, client, permesso, creato) VALUES (?, 'app', 'Claude', 'modifiche', 1)",
    )
      .bind(s.id)
      .run();
    await entra(EMAIL, s.password);
    await chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: dir, body: { direttivo: false } });
    expect(await resta(s.id)).toEqual({ ...TUTTO, sessioni: 0, assistenti: 0 });
  });

  it('una modifica della tessera non chiude niente', async () => {
    const s = await conTutto();
    const prima = await resta(s.id);
    await chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: dir, body: { tessera: 'sostenitore' } });
    expect(await resta(s.id)).toEqual(prima);
  });

  it("togliere un'email chiude dispositivi, inviti e il Google con quell'indirizzo; la password scelta resta", async () => {
    const s = await conTutto();
    const r = await chiama(`/api/admin/soci/${s.id}/email`, {
      method: 'DELETE',
      cookie: dir,
      body: { email: SECONDARIA },
    });
    expect(await r.json()).toEqual({ ok: true });
    expect(await resta(s.id)).toEqual({ ...TUTTO, sessioni: 0, google: 'g-2', inviti: 0, assistenti: 0 });
    expect(await accetta(EMAIL, s.password)).toBe(200);
  });

  it("togliere un'email cambia una password temporanea mai cambiata", async () => {
    const s = await conTutto({ cambia: false });
    const r = await chiama(`/api/admin/soci/${s.id}/email`, {
      method: 'DELETE',
      cookie: dir,
      body: { email: SECONDARIA },
    });
    const { password } = await r.json<{ password: string }>();
    expect(await accetta(EMAIL, s.password)).toBe(401);
    expect(await accetta(EMAIL, password)).toBe(200);
  });

  it("un'email che non è sua non chiude niente", async () => {
    const s = await conTutto();
    const prima = await resta(s.id);
    const r = await chiama(`/api/admin/soci/${s.id}/email`, {
      method: 'DELETE',
      cookie: dir,
      body: { email: 'nessuno@esempio.it' },
    });
    expect(r.status).toBe(404);
    expect(await resta(s.id)).toEqual(prima);
  });

  it("cambiare l'email principale annulla gli inviti partiti per la vecchia", async () => {
    const s = await conTutto();
    const prima = await resta(s.id);
    await chiama(`/api/admin/soci/${s.id}/email/principale`, {
      method: 'POST',
      cookie: dir,
      body: { email: SECONDARIA },
    });
    expect(await resta(s.id)).toEqual({ ...prima, inviti: 0 });
  });

  it('unire due righe chiude i dispositivi di quella che resta se riceve il ruolo Direttivo', async () => {
    const s = await creaSocio(dir);
    const altro = await creaSocio(dir, 'altra@esempio.it');
    await env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo' WHERE id = ?").bind(altro.id).run();
    await chiama(`/api/admin/soci/${s.id}/unisci`, { method: 'POST', cookie: dir, body: { altro: altro.id } });
    expect(await resta(s.id)).toMatchObject({ sessioni: 0 });
    expect(await env.DB.prepare('SELECT ruolo FROM utenti WHERE id = ?').bind(s.id).first('ruolo')).toBe('direttivo');
  });

  it('unire due righe senza cambi di ruolo lascia i dispositivi, ma non riaccende Google tolto apposta', async () => {
    const s = await creaSocio(dir);
    const altro = await creaSocio(dir, 'altra@esempio.it');
    await env.DB.prepare('UPDATE utenti SET google_auto = 0 WHERE id = ?').bind(altro.id).run();
    const prima = (await resta(s.id))?.sessioni;
    await chiama(`/api/admin/soci/${s.id}/unisci`, { method: 'POST', cookie: dir, body: { altro: altro.id } });
    expect(await resta(s.id)).toMatchObject({ sessioni: prima, google_auto: 0 });
  });
});

describe('Dal Profilo', () => {
  it('cambiare password chiude il resto e toglie solo gli account Google scelti', async () => {
    const s = await conTutto();
    const me = await (
      await chiama('/api/me', { cookie: s.cookie })
    ).json<{ accesso: { google_elenco: { id: number; email: string }[] } }>();
    const strano = me.accesso.google_elenco.find((g) => g.email === 'altro@gmail.com');
    const r = await chiama('/api/password', {
      method: 'POST',
      cookie: s.cookie,
      body: { vecchia: s.password, nuova: 'password-tutta-nuova', scollega: [strano?.id], nuovo_calendario: true },
    });
    expect(r.status).toBe(200);
    expect(await resta(s.id)).toEqual({
      sessioni: 1,
      google: 'g-1',
      inviti: 0,
      assistenti: 0,
      calendario: 0,
      google_auto: 0,
    });
    expect((await chiama('/api/mie', { cookie: s.cookie })).status).toBe(200);
    expect((await chiama('/api/mie', { cookie: s.altra })).status).toBe(401);
  });

  it('senza scelte Google e calendario restano', async () => {
    const s = await conTutto();
    await chiama('/api/password', {
      method: 'POST',
      cookie: s.cookie,
      body: { vecchia: s.password, nuova: 'password-tutta-nuova' },
    });
    expect(await resta(s.id)).toEqual({ ...TUTTO, sessioni: 1, inviti: 0, assistenti: 0 });
  });

  it("non si tolgono gli account Google di un'altra persona", async () => {
    const s = await conTutto();
    const altro = await creaSocio(dir, 'altra@esempio.it');
    const suoi = await env.DB.prepare('SELECT id FROM accessi_esterni').all<{ id: number }>();
    const r = await chiama('/api/sessioni/esci-altre', {
      method: 'POST',
      cookie: altro.cookie,
      body: { scollega: suoi.results.map((x) => x.id) },
    });
    expect(r.status).toBe(200);
    expect((await resta(s.id))?.google).toBe('g-1,g-2');
  });

  it('"Esci dagli altri" toglie gli assistenti e gli account scelti, mai l\'ultimo modo di entrare', async () => {
    const s = await conTutto();
    const { results } = await env.DB.prepare('SELECT id FROM accessi_esterni ORDER BY id').all<{ id: number }>();
    const ids = results.map((x) => x.id);
    await env.DB.prepare('UPDATE utenti SET ha_password = 0 WHERE id = ?').bind(s.id).run();
    const prima = await resta(s.id);
    const no = await chiama('/api/sessioni/esci-altre', { method: 'POST', cookie: s.cookie, body: { scollega: ids } });
    expect(no.status).toBe(400);
    expect(await resta(s.id)).toEqual(prima);
    const si = await chiama('/api/sessioni/esci-altre', {
      method: 'POST',
      cookie: s.cookie,
      body: { scollega: ids.slice(1) },
    });
    expect(si.status).toBe(200);
    expect(await resta(s.id)).toEqual({ ...TUTTO, sessioni: 1, google: 'g-1', assistenti: 0, google_auto: 0 });
  });

  it('scollegare Google chiude gli altri dispositivi', async () => {
    const s = await conTutto();
    expect((await chiama('/api/collegamenti/google', { method: 'DELETE', cookie: s.cookie })).status).toBe(200);
    expect(await resta(s.id)).toEqual({ ...TUTTO, sessioni: 1, google: '', inviti: 0, google_auto: 0 });
  });

  it('la password attuale si prova al massimo 8 volte in 15 minuti', async () => {
    const s = await creaSocio(dir);
    const prova = (vecchia: string) =>
      chiama('/api/password', { method: 'POST', cookie: s.cookie, body: { vecchia, nuova: 'password-tutta-nuova' } });
    for (let i = 0; i < 8; i++) expect((await prova('sbagliata')).status).toBe(400);
    expect((await prova(s.password)).status).toBe(429);
  });
});

describe('Richieste insieme', () => {
  it('batchSe non cambia niente se la condizione è falsa', async () => {
    const cambia = env.DB.prepare("UPDATE utenti SET nome = 'Altro' WHERE id = ?").bind(mio);
    expect(await batchSe(env.DB, passwordInvariata(mio, 'altro-hash'), [cambia])).toBeNull();
    expect(await env.DB.prepare('SELECT nome FROM utenti WHERE id = ?').bind(mio).first('nome')).toBe('Anna');
    const r = await batchSe(env.DB, { sql: '1 = ?', valori: [1] }, [cambia]);
    expect(r?.[0]?.meta.changes).toBe(1);
  });

  it('un errore vero non passa per condizione falsa', async () => {
    const rotta = env.DB.prepare('INSERT INTO email_utenti (email, utente_id) VALUES (NULL, NULL)');
    await expect(batchSe(env.DB, { sql: '1 = 1', valori: [] }, [rotta])).rejects.toThrow();
  });

  it('un login iniziato prima di "Nuova password" non apre una sessione', async () => {
    const s = await creaSocio(dir);
    const letto = await env.DB.prepare('SELECT hash FROM utenti WHERE id = ?').bind(s.id).first<string>('hash');
    await chiama(`/api/admin/soci/${s.id}/reset`, { method: 'POST', cookie: dir });
    expect(await creaSessione(env, s.id, 'password', passwordInvariata(s.id, letto ?? ''))).toBeNull();
    expect((await resta(s.id))?.sessioni).toBe(0);
  });

  it('una password temporanea spenta o un dispositivo appena uscito non bastano più per scrivere', async () => {
    const s = await creaSocio(dir, EMAIL);
    const impronta = await hashToken(s.cookie.replace('__Host-tq_sessione=', ''));
    const vale = async () => [
      !!(await batchSe(env.DB, passwordAttiva(s.id), [])),
      !!(await batchSe(env.DB, sessioneAperta(s.id, impronta), [])),
    ];
    expect(await vale()).toEqual([true, true]);
    await env.DB.prepare('UPDATE utenti SET ha_password = 0 WHERE id = ?').bind(s.id).run();
    await env.DB.prepare('DELETE FROM sessioni WHERE utente_id = ?').bind(s.id).run();
    expect(await vale()).toEqual([false, false]);
  });

  it('due modifiche dello stesso socio non si annullano a vicenda', async () => {
    const s = await creaSocio(dir);
    await Promise.all([
      chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: dir, body: { attivo: 0 } }),
      chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: dir, body: { tessera: 'sostenitore' } }),
      chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: dir, body: { quota_anno: '2025' } }),
    ]);
    expect(
      await env.DB.prepare('SELECT attivo, disattivato_da, tessera, quota_anno FROM utenti WHERE id = ?')
        .bind(s.id)
        .first(),
    ).toEqual({ attivo: 0, disattivato_da: 'direttivo', tessera: 'sostenitore', quota_anno: 2025 });
  });

  it('due direttivi che si tolgono il ruolo a vicenda: uno resta', async () => {
    const s = await creaSocio(dir);
    await env.DB.prepare("UPDATE utenti SET ruolo = 'direttivo' WHERE id = ?").bind(s.id).run();
    const r = await Promise.all([
      chiama(`/api/admin/soci/${s.id}`, { method: 'POST', cookie: dir, body: { direttivo: false } }),
      chiama(`/api/admin/soci/${mio}`, { method: 'POST', cookie: s.cookie, body: { direttivo: false } }),
    ]);
    expect(r.map((x) => x.status)).toContain(200);
    expect(
      await env.DB.prepare("SELECT COUNT(*) AS n FROM utenti WHERE ruolo = 'direttivo' AND attivo = 1").first('n'),
    ).toBe(1);
  });

  it("un link d'invito usato due volte insieme vale una volta sola", async () => {
    const { id } = await creaSocio(dir, EMAIL, { cambia: false });
    const token = 'gettone-di-prova-abbastanza-lungo';
    await env.DB.prepare(
      "INSERT INTO inviti (utente_id, origine, richiesto_da, stato, token_hash, inviato, scade) VALUES (?, 'https://x.it', ?, 'inviato', ?, datetime('now'), datetime('now', '+7 days'))",
    )
      .bind(id, mio, await hashToken(token))
      .run();
    const usa = (password: string) =>
      chiama('/api/primo-accesso', { method: 'POST', body: { token, password } }).then((r) => r.status);
    const esiti = await Promise.all([usa('prima-password-1'), usa('seconda-password')]);
    expect(esiti.sort()).toEqual([200, 400]);
    expect((await resta(id))?.sessioni).toBe(1);
  });
});

it('il direttivo che toglie una sua email secondaria resta collegato', async () => {
  await env.DB.prepare("INSERT INTO email_utenti (email, utente_id) VALUES ('anna@gmail.com', ?)").bind(mio).run();
  const altra = await entra('presidente@esempio.it', PW_DIRETTIVO);
  const r = await chiama(`/api/admin/soci/${mio}/email`, {
    method: 'DELETE',
    cookie: dir,
    body: { email: 'anna@gmail.com' },
  });
  expect(await r.json()).toEqual({ ok: true });
  expect((await chiama('/api/admin/soci', { cookie: dir })).status).toBe(200);
  expect((await chiama('/api/admin/soci', { cookie: altra })).status).toBe(401);
});
