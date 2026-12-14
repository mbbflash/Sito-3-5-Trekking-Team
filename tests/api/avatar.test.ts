import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { AVATAR_BASE, codificaAvatar } from '../../src/shared/quiz/avatar';
import { unisci } from '../../src/worker/persone';
import { chiama } from './helpers';
import { creaDirettivo, creaSocio, nuovoEvento, svuota, traGiorni } from './utenti';

// Scenari dalla spec area-soci "Avatar da escursionista" e "Dove compare l'avatar" (change area-socio-arricchita).

const GIULIA = 'v3:f:2:curly:3:none:sun:cap:1:2:risata:piccolo:3:1:borraccia:vetta:corti:2:1';

let direttivo = '';
let socio = { id: 0, cookie: '' };

const me = async (cookie: string) =>
  (await (await chiama('/api/me', { cookie })).json<{ utente: { avatar?: string | null } | null }>()).utente;
const salva = (cookie: string, avatar: unknown) =>
  chiama('/api/profilo/avatar', { method: 'POST', cookie, body: { avatar } });

beforeEach(async () => {
  await svuota();
  direttivo = await creaDirettivo();
  socio = await creaSocio(direttivo);
});

describe('Avatar da escursionista', () => {
  it('senza avatar /api/me dice null, così il sito mostra le iniziali', async () => {
    expect((await me(socio.cookie))?.avatar).toBeNull();
  });

  it("salva l'avatar scelto e lo restituisce in /api/me", async () => {
    const r = await salva(socio.cookie, GIULIA);
    expect(await r.json()).toEqual({ ok: true, avatar: GIULIA });
    expect((await me(socio.cookie))?.avatar).toBe(GIULIA);
  });

  it('un codice con valori inesistenti o troppo lungo diventa un avatar con i valori ammessi', async () => {
    const strano =
      'v3:x:99:mohawk:3:none:sun:corona:1:2:risata:piccolo:3:1:borraccia:vetta:corti:2:1' + ':9'.repeat(200);
    await salva(socio.cookie, strano);
    const salvato = (await me(socio.cookie))?.avatar ?? '';
    expect(salvato).not.toBe(strano);
    expect(salvato).toMatch(/^v3:f:0:long:3:none:sun:none:1:/);
    // del testo ricevuto non resta nulla
    await salva(socio.cookie, '<img src=x onerror=alert(1)>');
    expect((await me(socio.cookie))?.avatar).toBe(codificaAvatar(AVATAR_BASE));
  });

  it('"Togli avatar" torna alle iniziali', async () => {
    await salva(socio.cookie, GIULIA);
    expect(await (await salva(socio.cookie, null)).json()).toEqual({ ok: true, avatar: null });
    expect((await me(socio.cookie))?.avatar).toBeNull();
  });

  it('senza accesso non si salva', async () => {
    expect((await chiama('/api/profilo/avatar', { method: 'POST', body: { avatar: GIULIA } })).status).toBe(401);
  });
});

describe("Dove compare l'avatar", () => {
  it('lo vede il direttivo nell’elenco iscritti, non gli altri soci né il pubblico', async () => {
    await salva(socio.cookie, GIULIA);
    const altro = await creaSocio(direttivo, 'altro@esempio.it');
    const id = await nuovoEvento({ titolo: 'Pania', data: traGiorni(5), aperto_non_soci: 1 });
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: socio.cookie, body: {} });
    await chiama(`/api/eventi/${id}/iscrivi`, { method: 'POST', cookie: altro.cookie, body: {} });

    const iscritti = await (
      await chiama(`/api/admin/eventi/${id}/iscritti`, { cookie: direttivo })
    ).json<{ utente_id: number; avatar: string | null }[]>();
    expect(iscritti.find((x) => x.utente_id === socio.id)?.avatar).toBe(GIULIA);

    // nulla di quello che vede l'altro socio o un visitatore contiene il codice
    for (const [url, cookie] of [
      ['/api/me', altro.cookie],
      ['/api/eventi', altro.cookie],
      ['/api/eventi', ''],
      ['/api/mie', altro.cookie],
      ['/api/mie/compagni', altro.cookie],
      [`/api/eventi/${id}/pagina`, ''],
    ] as const) {
      const testo = await (await chiama(url, cookie ? { cookie } : {})).text();
      expect(testo, url).not.toContain(GIULIA);
    }
    expect((await me(altro.cookie))?.avatar).toBeNull();
  });

  it("unendo due righe della stessa persona l'avatar resta", async () => {
    const doppia = await creaSocio(direttivo, 'doppia@esempio.it');
    await salva(doppia.cookie, GIULIA);
    expect(await unisci(env.DB, socio.id, doppia.id)).toBe(true);
    const u = await env.DB.prepare('SELECT avatar FROM utenti WHERE id = ?').bind(socio.id).first();
    expect(u).toEqual({ avatar: GIULIA });
  });
});
