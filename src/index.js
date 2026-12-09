// Tre Quinti Trekking - Cloudflare Worker (API + pagina)
import PAGINA from './pagina.html?raw';

const SESSIONE_GIORNI = 30;
const ITERAZIONI = 100000;

// ---------- utilità ----------
const json = (dati, status = 200, extra = {}) =>
  new Response(JSON.stringify(dati), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });
const errore = (msg, status = 400) => json({ errore: msg }, status);
// risposte pubbliche che il service worker può conservare per l'uso offline (mai dati personali)
const OFFLINE = { 'x-offline': 'si' };

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const casuale = (n) => crypto.getRandomValues(new Uint8Array(n));

async function hashPassword(password, saltB64) {
  const salt = saltB64 ? Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0)) : casuale(16);
  const chiave = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: ITERAZIONI, hash: 'SHA-256' }, chiave, 256);
  return { hash: b64(bits), salt: b64(salt) };
}

function confrontoSicuro(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// password temporanea leggibile (senza caratteri ambigui)
function passwordTemporanea() {
  const alfabeto = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const r = casuale(12);
  let p = '';
  for (const x of r) p += alfabeto[x % alfabeto.length];
  return p.slice(0, 4) + '-' + p.slice(4, 8) + '-' + p.slice(8);
}

const oggiRoma = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
// ---------- pagine delle uscite (blocchi) ----------
const TIPI_BLOCCO = ['titolo', 'testo', 'foto', 'galleria', 'pulsante', 'separatore', 'dati', 'riquadro', 'grafica'];
const ICONE_OK = ['', 'scarpone', 'zaino', 'acqua', 'attenzione', 'orologio', 'sole', 'pioggia', 'neve', 'montagna', 'info', 'cibo', 'bussola', 'sentiero', 'auto', 'luogo', 'calendario', 'foto', 'persone', 'idea', 'cuore', 'stella'];
const STILI_OK = ['info', 'attenzione', 'consiglio'];
const GRAFICHE_OK = ['montagne', 'sentiero', 'bosco', 'segnavia'];
const urlSicuro = (u) => typeof u === 'string' && (/^https:\/\/[^\s"'<>]+$/.test(u) || /^\/foto\/[a-z0-9-]+\.(jpg|png|webp)$/.test(u)) && u.length < 600;
function pulisciBlocchi(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 80).filter((b) => b && TIPI_BLOCCO.includes(b.tipo)).map((b) => {
    const r = pulisciUno(b); if (r && b.nome && b.tipo !== 'grafica') r.nome = testo(b.nome, 60); return r;
  }).filter(Boolean);
}
function pulisciUno(b) {
  {
    if (b.tipo === 'titolo') return { tipo: 'titolo', testo: testo(b.testo, 150), icona: ICONE_OK.includes(b.icona) ? b.icona : '', allinea: ['centro', 'destra'].includes(b.allinea) ? b.allinea : '' };
    if (b.tipo === 'riquadro') return { tipo: 'riquadro', testo: testo(b.testo, 3000), icona: ICONE_OK.includes(b.icona) ? b.icona : 'info', stile: STILI_OK.includes(b.stile) ? b.stile : 'info' };
    if (b.tipo === 'grafica') return { tipo: 'grafica', nome: GRAFICHE_OK.includes(b.nome) ? b.nome : 'montagne' };
    if (b.tipo === 'testo') return { tipo: 'testo', testo: testo(b.testo, 6000), allinea: ['centro', 'destra'].includes(b.allinea) ? b.allinea : '', dim: ['grande', 'piccolo'].includes(b.dim) ? b.dim : '' };
    if (b.tipo === 'foto') return { tipo: 'foto', url: urlSicuro(b.url) ? b.url : '', didascalia: testo(b.didascalia, 200) };
    if (b.tipo === 'galleria') return { tipo: 'galleria', foto: (Array.isArray(b.foto) ? b.foto : []).filter((f) => f && urlSicuro(f.url)).slice(0, 40).map((f) => ({ url: f.url, didascalia: testo(f.didascalia, 200) })) };
    if (b.tipo === 'pulsante') return { tipo: 'pulsante', testo: testo(b.testo, 60) || 'Apri', url: urlSicuro(b.url) ? b.url : '' };
    if (b.tipo === 'dati') return { tipo: 'dati', durata: testo(b.durata, 30), quota_max: testo(b.quota_max, 20), quota_min: testo(b.quota_min, 20) };
    return { tipo: 'separatore' };
  }
}

const emailValida = (e) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length < 200;
const testo = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

async function corpo(req) {
  try { return await req.json(); } catch { return {}; }
}

function leggiCookie(req, nome) {
  const c = req.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|; )' + nome + '=([^;]+)'));
  return m ? m[1] : null;
}

async function utenteCorrente(req, env) {
  const token = leggiCookie(req, 'tq_sessione');
  if (!token) return null;
  const r = await env.DB.prepare(
    `SELECT u.id, u.email, u.nome, u.cognome, u.telefono, u.ruolo, u.cambio_password, u.quota_anno, u.tessera
     FROM sessioni s JOIN utenti u ON u.id = s.utente_id
     WHERE s.token = ? AND s.scadenza > ? AND u.attivo = 1`
  ).bind(token, Date.now()).first();
  return r || null;
}

// limite tentativi: 8 tentativi falliti ogni 15 minuti per IP+email
async function controllaTentativi(env, chiave) {
  const ora = Date.now();
  const r = await env.DB.prepare('SELECT conteggio, dal FROM tentativi_login WHERE chiave = ?').bind(chiave).first();
  if (r && ora - r.dal < 15 * 60 * 1000 && r.conteggio >= 8) return false;
  return true;
}
async function registraFallimento(env, chiave) {
  const ora = Date.now();
  const r = await env.DB.prepare('SELECT conteggio, dal FROM tentativi_login WHERE chiave = ?').bind(chiave).first();
  if (!r || ora - r.dal >= 15 * 60 * 1000) {
    await env.DB.prepare('INSERT OR REPLACE INTO tentativi_login (chiave, conteggio, dal) VALUES (?, 1, ?)').bind(chiave, ora).run();
  } else {
    await env.DB.prepare('UPDATE tentativi_login SET conteggio = conteggio + 1 WHERE chiave = ?').bind(chiave).run();
  }
}

// ---------- calendario .ics ----------
function ics(eventi, urlBase) {
  const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const righe = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tre Quinti Trekking//Calendario//IT', 'X-WR-CALNAME:Tre Quinti Trekking', 'X-WR-TIMEZONE:Europe/Rome'];
  for (const e of eventi) {
    const d = e.data.replace(/-/g, '');
    righe.push('BEGIN:VEVENT', `UID:evento-${e.id}@trequinti`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`);
    if (e.ora) {
      const [h, m] = e.ora.split(':');
      righe.push(`DTSTART;TZID=Europe/Rome:${d}T${h}${m}00`);
      const fine = String(Math.min(23, +h + 8)).padStart(2, '0');
      righe.push(`DTEND;TZID=Europe/Rome:${d}T${fine}${m}00`);
    } else {
      righe.push(`DTSTART;VALUE=DATE:${d}`);
    }
    righe.push(`SUMMARY:${esc(e.titolo)}`);
    if (e.ritrovo) righe.push(`LOCATION:${esc(e.ritrovo)}`);
    const desc = [e.difficolta && `Difficoltà: ${e.difficolta}`, e.km && `${e.km} km`, e.dislivello && `${e.dislivello} m D+`, e.descrizione, urlBase].filter(Boolean).join('\n');
    righe.push(`DESCRIPTION:${esc(desc)}`, 'END:VEVENT');
  }
  righe.push('END:VCALENDAR');
  return righe.join('\r\n');
}

// ---------- router ----------
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = url.pathname;
    const m = req.method;

    try {
      if (p === '/' || p === '/index.html') {
        return new Response(PAGINA, {
          headers: {
            'content-type': 'text/html; charset=utf-8',
            'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:",
            'x-frame-options': 'DENY',
          },
        });
      }

      let mf = p.match(/^\/foto\/([a-z0-9-]+\.(jpg|png|webp))$/);
      if (mf && m === 'GET') {
        if (!env.FOTO) return new Response('Archivio foto non configurato', { status: 404 });
        const o = await env.FOTO.get('foto/' + mf[1]);
        if (!o) return new Response('Foto non trovata', { status: 404 });
        return new Response(o.body, { headers: { 'content-type': o.httpMetadata?.contentType || 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' } });
      }

      if (p === '/calendario.ics') {
        const { results } = await env.DB.prepare("SELECT * FROM eventi WHERE data >= date('now','-60 day') ORDER BY data").all();
        return new Response(ics(results, url.origin), { headers: { 'content-type': 'text/calendar; charset=utf-8' } });
      }

      if (!p.startsWith('/api/')) return new Response('Non trovato', { status: 404 });

      // protezione CSRF semplice: le richieste che modificano devono venire dallo stesso sito
      if (m !== 'GET') {
        const origine = req.headers.get('origin');
        if (origine && origine !== url.origin) return errore('Origine non valida', 403);
      }

      // ===== PUBBLICO =====
      if (p === '/api/eventi' && m === 'GET') {
        const { results } = await env.DB.prepare(
          `SELECT e.id, e.titolo, e.tipo, e.data, e.ora, e.ritrovo, e.difficolta, e.km, e.dislivello, e.descrizione, e.posti,
                  e.aperto_non_soci, e.prezzo, e.scadenza, e.pagina_pubblicata AS ha_pagina,
                  (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id) AS iscritti
           FROM eventi e WHERE e.data >= date('now') ORDER BY e.data, e.ora`
        ).all();
        return json(results, 200, OFFLINE);
      }

      if (p === '/api/numeri' && m === 'GET') {
        const s = await env.DB.prepare(`SELECT
          (SELECT COUNT(*) FROM utenti WHERE attivo = 1) AS soci,
          (SELECT COUNT(*) FROM eventi WHERE tipo = 'escursione' AND data < date('now')) AS uscite,
          (SELECT COUNT(*) FROM iscrizioni i JOIN eventi e ON e.id = i.evento_id WHERE e.data < date('now')) AS presenze`).first();
        return json(s, 200, { 'cache-control': 'public, max-age=600', ...OFFLINE });
      }
      if (p === '/api/archivio' && m === 'GET') {
        const { results } = await env.DB.prepare(
          `SELECT id, titolo, tipo, data, difficolta, km, dislivello, pagina_pubblicata AS ha_pagina, (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id) AS partecipanti
           FROM eventi e WHERE data < date('now') ORDER BY data DESC LIMIT 300`
        ).all();
        return json(results, 200, OFFLINE);
      }

      if (p === '/api/richiesta' && m === 'POST') {
        const b = await corpo(req);
        const nome = testo(b.nome, 80), cognome = testo(b.cognome, 80), email = testo(b.email, 200).toLowerCase();
        if (!nome || !cognome || !emailValida(email)) return errore('Compila nome, cognome e una email valida.');
        if (!b.privacy) return errore("Serve il consenso all'informativa privacy.");
        if (testo(b.sito)) return json({ ok: true }); // campo trappola anti-spam
        const gia = await env.DB.prepare("SELECT id FROM richieste WHERE email = ? AND stato = 'nuova'").bind(email).first();
        if (gia) return json({ ok: true });
        const tessera = b.tessera === 'sostenitore' ? 'sostenitore' : 'partecipante';
        await env.DB.prepare('INSERT INTO richieste (nome, cognome, email, telefono, tessera, note, privacy) VALUES (?,?,?,?,?,?,1)')
          .bind(nome, cognome, email, testo(b.telefono, 30), tessera, testo(b.note, 1000)).run();
        return json({ ok: true });
      }

      let mm = p.match(/^\/api\/eventi\/(\d+)\/ospite$/);
      if (mm && m === 'POST') {
        const ev = await env.DB.prepare('SELECT * FROM eventi WHERE id = ?').bind(mm[1]).first();
        if (!ev || !ev.aperto_non_soci) return errore('Questa uscita è riservata ai soci.', 403);
        if (ev.scadenza && ev.scadenza < oggiRoma()) return errore('Le iscrizioni sono chiuse.');
        const b = await corpo(req);
        const nome = testo(b.nome, 160), email = testo(b.email, 200).toLowerCase();
        if (!nome || !emailValida(email) || !b.privacy) return errore('Compila nome, email e accetta la privacy.');
        if (testo(b.sito)) return json({ ok: true });
        const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM iscrizioni WHERE evento_id = ?').bind(ev.id).first();
        if (ev.posti && n.n >= ev.posti) return errore('Posti esauriti.');
        const doppia = await env.DB.prepare('SELECT id FROM iscrizioni WHERE evento_id = ? AND email_ospite = ?').bind(ev.id, email).first();
        if (doppia) return errore('Risulti già iscritto a questa uscita.');
        await env.DB.prepare('INSERT INTO iscrizioni (evento_id, nome_ospite, email_ospite, telefono_ospite, note) VALUES (?,?,?,?,?)')
          .bind(ev.id, nome, email, testo(b.telefono, 30), testo(b.note, 500)).run();
        return json({ ok: true });
      }

      let mp = p.match(/^\/api\/eventi\/(\d+)\/pagina$/);
      if (mp && m === 'GET') {
        const e = await env.DB.prepare(`SELECT e.*, (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id) AS iscritti FROM eventi e WHERE e.id = ?`).bind(mp[1]).first();
        if (!e) return errore('Pagina non trovata.', 404);
        if (!e.pagina_pubblicata) {
          const chi = await utenteCorrente(req, env);
          if (!chi || chi.ruolo !== 'direttivo') return errore('Pagina non trovata.', 404);
        }
        let blocchi = []; try { blocchi = JSON.parse(e.pagina || '[]'); } catch {}
        delete e.pagina;
        return json({ evento: e, blocchi }, 200, e.pagina_pubblicata ? OFFLINE : {});
      }

      // primo avvio: crea il primo account del direttivo (solo se non esiste nessun utente)
      if (p === '/api/setup' && m === 'POST') {
        const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM utenti').first();
        if (c.n > 0) return errore('Configurazione già fatta.', 403);
        const b = await corpo(req);
        if (env.SETUP_CODE && b.codice !== env.SETUP_CODE) return errore('Codice di configurazione errato.', 403);
        const email = testo(b.email, 200).toLowerCase();
        if (!emailValida(email) || !testo(b.nome) || !testo(b.cognome) || (b.password || '').length < 10)
          return errore('Servono nome, cognome, email e una password di almeno 10 caratteri.');
        const { hash, salt } = await hashPassword(b.password);
        await env.DB.prepare("INSERT INTO utenti (email, nome, cognome, hash, salt, ruolo, cambio_password) VALUES (?,?,?,?,?,'direttivo',0)")
          .bind(email, testo(b.nome, 80), testo(b.cognome, 80), hash, salt).run();
        return json({ ok: true });
      }
      if (p === '/api/setup' && m === 'GET') {
        const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM utenti').first();
        return json({ serve: c.n === 0 });
      }

      if (p === '/api/login' && m === 'POST') {
        const b = await corpo(req);
        const email = testo(b.email, 200).toLowerCase();
        const chiave = (req.headers.get('cf-connecting-ip') || '') + '|' + email;
        if (!(await controllaTentativi(env, chiave))) return errore('Troppi tentativi. Riprova tra 15 minuti.', 429);
        const u = await env.DB.prepare('SELECT * FROM utenti WHERE email = ? AND attivo = 1').bind(email).first();
        const prova = await hashPassword(String(b.password || ''), u ? u.salt : undefined);
        if (!u || !confrontoSicuro(prova.hash, u.hash)) {
          await registraFallimento(env, chiave);
          return errore('Email o password non corretti.', 401);
        }
        const token = b64(casuale(32)).replace(/[+/=]/g, '');
        await env.DB.prepare('DELETE FROM sessioni WHERE scadenza < ?').bind(Date.now()).run();
        await env.DB.prepare('INSERT INTO sessioni (token, utente_id, scadenza) VALUES (?,?,?)')
          .bind(token, u.id, Date.now() + SESSIONE_GIORNI * 864e5).run();
        await env.DB.prepare('DELETE FROM tentativi_login WHERE chiave = ?').bind(chiave).run();
        return json({ ok: true }, 200, {
          'set-cookie': `tq_sessione=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSIONE_GIORNI * 86400}`,
        });
      }

      if (p === '/api/logout' && m === 'POST') {
        const token = leggiCookie(req, 'tq_sessione');
        if (token) await env.DB.prepare('DELETE FROM sessioni WHERE token = ?').bind(token).run();
        return json({ ok: true }, 200, { 'set-cookie': 'tq_sessione=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0' });
      }

      // ===== AREA RISERVATA (soci) =====
      const io = await utenteCorrente(req, env);
      if (p === '/api/me') return json(io ? { utente: io } : { utente: null });
      if (!io) return errore('Accesso richiesto.', 401);

      if (p === '/api/password' && m === 'POST') {
        const b = await corpo(req);
        const u = await env.DB.prepare('SELECT hash, salt FROM utenti WHERE id = ?').bind(io.id).first();
        const prova = await hashPassword(String(b.vecchia || ''), u.salt);
        if (!confrontoSicuro(prova.hash, u.hash)) return errore('La password attuale non è corretta.');
        if ((b.nuova || '').length < 10) return errore('La nuova password deve avere almeno 10 caratteri.');
        const { hash, salt } = await hashPassword(b.nuova);
        await env.DB.prepare('UPDATE utenti SET hash = ?, salt = ?, cambio_password = 0 WHERE id = ?').bind(hash, salt, io.id).run();
        const token = leggiCookie(req, 'tq_sessione');
        await env.DB.prepare('DELETE FROM sessioni WHERE utente_id = ? AND token != ?').bind(io.id, token).run();
        return json({ ok: true });
      }

      if (io.cambio_password) return errore('Prima di continuare cambia la password temporanea.', 403);

      if (p === '/api/profilo' && m === 'POST') {
        const b = await corpo(req);
        await env.DB.prepare('UPDATE utenti SET telefono = ? WHERE id = ?').bind(testo(b.telefono, 30), io.id).run();
        return json({ ok: true });
      }

      mm = p.match(/^\/api\/eventi\/(\d+)\/iscrivi$/);
      if (mm && m === 'POST') {
        const ev = await env.DB.prepare('SELECT * FROM eventi WHERE id = ?').bind(mm[1]).first();
        if (!ev) return errore('Uscita non trovata.', 404);
        if (ev.data < oggiRoma()) return errore('Uscita già passata.');
        if (ev.scadenza && ev.scadenza < oggiRoma()) return errore('Le iscrizioni sono chiuse.');
        const b = await corpo(req);
        const gia = await env.DB.prepare('SELECT id FROM iscrizioni WHERE evento_id = ? AND utente_id = ?').bind(ev.id, io.id).first();
        if (!gia) {
          const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM iscrizioni WHERE evento_id = ?').bind(ev.id).first();
          if (ev.posti && n.n >= ev.posti) return errore('Posti esauriti.');
        }
        const auto = b.auto ? 1 : 0;
        const posti = auto ? Math.max(0, Math.min(8, parseInt(b.posti_auto) || 0)) : 0;
        await env.DB.prepare(
          `INSERT INTO iscrizioni (evento_id, utente_id, auto, posti_auto, note) VALUES (?,?,?,?,?)
           ON CONFLICT(evento_id, utente_id) DO UPDATE SET auto = excluded.auto, posti_auto = excluded.posti_auto, note = excluded.note`
        ).bind(ev.id, io.id, auto, posti, testo(b.note, 500)).run();
        return json({ ok: true });
      }
      if (mm && m === 'DELETE') {
        await env.DB.prepare('DELETE FROM iscrizioni WHERE evento_id = ? AND utente_id = ?').bind(mm[1], io.id).run();
        return json({ ok: true });
      }

      if (p === '/api/mie' && m === 'GET') {
        const { results } = await env.DB.prepare(
          `SELECT e.id, e.titolo, e.data, e.ora, e.ritrovo, i.auto, i.posti_auto, i.note
           FROM iscrizioni i JOIN eventi e ON e.id = i.evento_id
           WHERE i.utente_id = ? ORDER BY e.data DESC`
        ).bind(io.id).all();
        return json(results);
      }

      if (p === '/api/proposte' && m === 'POST') {
        const b = await corpo(req);
        if (!testo(b.titolo) || !testo(b.descrizione)) return errore('Servono un titolo e una descrizione.');
        await env.DB.prepare('INSERT INTO proposte (utente_id, titolo, periodo, descrizione) VALUES (?,?,?,?)')
          .bind(io.id, testo(b.titolo, 150), testo(b.periodo, 100), testo(b.descrizione, 3000)).run();
        return json({ ok: true });
      }

      if (p === '/api/documenti' && m === 'GET') {
        const { results } = await env.DB.prepare('SELECT * FROM documenti ORDER BY categoria, creato DESC').all();
        return json(results);
      }
      if (p === '/api/avvisi' && m === 'GET') {
        const { results } = await env.DB.prepare('SELECT * FROM avvisi ORDER BY creato DESC LIMIT 30').all();
        return json(results);
      }

      // ===== DIRETTIVO =====
      if (!p.startsWith('/api/admin/')) return errore('Non trovato', 404);
      if (io.ruolo !== 'direttivo') return errore('Riservato al direttivo.', 403);

      if (p === '/api/admin/richieste' && m === 'GET') {
        const { results } = await env.DB.prepare("SELECT * FROM richieste ORDER BY stato = 'nuova' DESC, creato DESC LIMIT 200").all();
        return json(results);
      }
      mm = p.match(/^\/api\/admin\/richieste\/(\d+)\/(approva|rifiuta)$/);
      if (mm && m === 'POST') {
        const r = await env.DB.prepare('SELECT * FROM richieste WHERE id = ?').bind(mm[1]).first();
        if (!r) return errore('Richiesta non trovata.', 404);
        if (mm[2] === 'rifiuta') {
          await env.DB.prepare("UPDATE richieste SET stato = 'rifiutata' WHERE id = ?").bind(r.id).run();
          return json({ ok: true });
        }
        const esiste = await env.DB.prepare('SELECT id FROM utenti WHERE email = ?').bind(r.email).first();
        if (esiste) return errore('Esiste già un socio con questa email.');
        const pw = passwordTemporanea();
        const { hash, salt } = await hashPassword(pw);
        await env.DB.prepare('INSERT INTO utenti (email, nome, cognome, telefono, hash, salt, quota_anno, tessera) VALUES (?,?,?,?,?,?,?,?)')
          .bind(r.email, r.nome, r.cognome, r.telefono, hash, salt, new Date().getFullYear(), r.tessera || 'partecipante').run();
        await env.DB.prepare("UPDATE richieste SET stato = 'approvata' WHERE id = ?").bind(r.id).run();
        return json({ ok: true, email: r.email, nome: r.nome, password: pw });
      }

      if (p === '/api/admin/soci' && m === 'GET') {
        const { results } = await env.DB.prepare('SELECT id, email, nome, cognome, telefono, ruolo, quota_anno, tessera, attivo, cambio_password FROM utenti ORDER BY cognome, nome').all();
        return json(results);
      }
      if (p === '/api/admin/soci' && m === 'POST') {
        // aggiunta manuale di un socio (es. iscritto di persona)
        const b = await corpo(req);
        const email = testo(b.email, 200).toLowerCase();
        if (!emailValida(email) || !testo(b.nome) || !testo(b.cognome)) return errore('Servono nome, cognome ed email.');
        const esiste = await env.DB.prepare('SELECT id FROM utenti WHERE email = ?').bind(email).first();
        if (esiste) return errore('Esiste già un socio con questa email.');
        const pw = passwordTemporanea();
        const { hash, salt } = await hashPassword(pw);
        await env.DB.prepare('INSERT INTO utenti (email, nome, cognome, telefono, hash, salt, quota_anno) VALUES (?,?,?,?,?,?,?)')
          .bind(email, testo(b.nome, 80), testo(b.cognome, 80), testo(b.telefono, 30), hash, salt, new Date().getFullYear()).run();
        return json({ ok: true, email, nome: testo(b.nome, 80), password: pw });
      }
      mm = p.match(/^\/api\/admin\/soci\/(\d+)\/reset$/);
      if (mm && m === 'POST') {
        const u = await env.DB.prepare('SELECT email, nome FROM utenti WHERE id = ?').bind(mm[1]).first();
        if (!u) return errore('Socio non trovato.', 404);
        const pw = passwordTemporanea();
        const { hash, salt } = await hashPassword(pw);
        await env.DB.prepare('UPDATE utenti SET hash = ?, salt = ?, cambio_password = 1 WHERE id = ?').bind(hash, salt, mm[1]).run();
        await env.DB.prepare('DELETE FROM sessioni WHERE utente_id = ?').bind(mm[1]).run();
        return json({ ok: true, email: u.email, nome: u.nome, password: pw });
      }
      mm = p.match(/^\/api\/admin\/soci\/(\d+)$/);
      if (mm && m === 'POST') {
        const b = await corpo(req);
        if (+mm[1] === io.id && (b.ruolo === 'socio' || b.attivo === 0)) return errore('Non puoi togliere a te stesso il ruolo o disattivarti.');
        const u = await env.DB.prepare('SELECT * FROM utenti WHERE id = ?').bind(mm[1]).first();
        if (!u) return errore('Socio non trovato.', 404);
        await env.DB.prepare('UPDATE utenti SET tessera = ? WHERE id = ?').bind(['partecipante', 'sostenitore'].includes(b.tessera) ? b.tessera : u.tessera, u.id).run();
        await env.DB.prepare('UPDATE utenti SET quota_anno = ?, ruolo = ?, attivo = ? WHERE id = ?').bind(
          b.quota_anno !== undefined ? (parseInt(b.quota_anno) || null) : u.quota_anno,
          ['socio', 'direttivo'].includes(b.ruolo) ? b.ruolo : u.ruolo,
          b.attivo !== undefined ? (b.attivo ? 1 : 0) : u.attivo,
          u.id
        ).run();
        if (b.attivo === 0) await env.DB.prepare('DELETE FROM sessioni WHERE utente_id = ?').bind(u.id).run();
        return json({ ok: true });
      }

      if (p === '/api/admin/eventi' && m === 'POST') {
        const b = await corpo(req);
        if (!testo(b.titolo) || !/^\d{4}-\d{2}-\d{2}$/.test(b.data || '')) return errore('Servono titolo e data.');
        const v = [testo(b.titolo, 150), b.tipo === 'evento' ? 'evento' : 'escursione', b.data, testo(b.ora, 5) || null, testo(b.ritrovo, 200), testo(b.difficolta, 12),
          b.km ? +b.km : null, b.dislivello ? parseInt(b.dislivello) : null, testo(b.descrizione, 3000),
          b.posti ? parseInt(b.posti) : null, b.aperto_non_soci ? 1 : 0, b.prezzo ? +b.prezzo : null,
          /^\d{4}-\d{2}-\d{2}$/.test(b.scadenza || '') ? b.scadenza : null];
        if (b.id) {
          await env.DB.prepare('UPDATE eventi SET titolo=?, tipo=?, data=?, ora=?, ritrovo=?, difficolta=?, km=?, dislivello=?, descrizione=?, posti=?, aperto_non_soci=?, prezzo=?, scadenza=? WHERE id=?').bind(...v, b.id).run();
        } else {
          await env.DB.prepare('INSERT INTO eventi (titolo, tipo, data, ora, ritrovo, difficolta, km, dislivello, descrizione, posti, aperto_non_soci, prezzo, scadenza) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(...v).run();
        }
        return json({ ok: true });
      }
      mm = p.match(/^\/api\/admin\/eventi\/(\d+)$/);
      if (mm && m === 'DELETE') {
        await env.DB.prepare('DELETE FROM iscrizioni WHERE evento_id = ?').bind(mm[1]).run();
        await env.DB.prepare('DELETE FROM eventi WHERE id = ?').bind(mm[1]).run();
        return json({ ok: true });
      }
      mm = p.match(/^\/api\/admin\/eventi\/(\d+)\/iscritti$/);
      if (mm && m === 'GET') {
        const { results } = await env.DB.prepare(
          `SELECT i.id, COALESCE(u.nome || ' ' || u.cognome, i.nome_ospite) AS nome,
                  COALESCE(u.telefono, i.telefono_ospite) AS telefono, COALESCE(u.email, i.email_ospite) AS email,
                  i.utente_id IS NULL AS ospite, i.auto, i.posti_auto, i.note
           FROM iscrizioni i LEFT JOIN utenti u ON u.id = i.utente_id
           WHERE i.evento_id = ? ORDER BY i.creato`
        ).bind(mm[1]).all();
        return json(results);
      }
      mm = p.match(/^\/api\/admin\/iscrizioni\/(\d+)$/);
      if (mm && m === 'DELETE') {
        await env.DB.prepare('DELETE FROM iscrizioni WHERE id = ?').bind(mm[1]).run();
        return json({ ok: true });
      }

      mm = p.match(/^\/api\/admin\/eventi\/(\d+)\/pagina$/);
      if (mm && m === 'POST') {
        const b = await corpo(req);
        const blocchi = pulisciBlocchi(b.blocchi);
        await env.DB.prepare('UPDATE eventi SET pagina = ?, pagina_pubblicata = ? WHERE id = ?')
          .bind(JSON.stringify(blocchi), b.pubblicata ? 1 : 0, mm[1]).run();
        return json({ ok: true, blocchi });
      }
      if (p === '/api/admin/foto' && m === 'POST') {
        if (!env.FOTO) return errore("Archivio foto non configurato: crea il bucket R2 (vedi LEGGIMI).", 500);
        const tipo = (req.headers.get('content-type') || '').split(';')[0];
        const est = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[tipo];
        if (!est) return errore('Formato non supportato: usa JPG, PNG o WebP.');
        const dati = await req.arrayBuffer();
        if (dati.byteLength > 5 * 1024 * 1024) return errore('Foto troppo grande (max 5 MB).');
        const nome = crypto.randomUUID() + '.' + est;
        await env.FOTO.put('foto/' + nome, dati, { httpMetadata: { contentType: tipo } });
        return json({ ok: true, url: '/foto/' + nome });
      }
      if (p === '/api/admin/pagine' && m === 'GET') {
        const { results } = await env.DB.prepare(
          `SELECT id, titolo, tipo, data, pagina_pubblicata FROM eventi WHERE pagina IS NOT NULL AND pagina != '[]' ORDER BY data DESC LIMIT 300`
        ).all();
        return json(results);
      }
      if (p === '/api/admin/eventi-tutti' && m === 'GET') {
        const { results } = await env.DB.prepare(
          `SELECT e.id, e.titolo, e.tipo, e.data, e.ora, e.ritrovo, e.difficolta, e.km, e.dislivello, e.descrizione, e.posti, e.aperto_non_soci, e.prezzo, e.scadenza,
                  e.pagina_pubblicata AS ha_pagina, (SELECT COUNT(*) FROM iscrizioni i WHERE i.evento_id = e.id) AS iscritti
           FROM eventi e ORDER BY e.data DESC LIMIT 300`
        ).all();
        return json(results);
      }
      mm = p.match(/^\/api\/admin\/eventi\/(\d+)\/bozza$/);
      if (mm && m === 'GET') {
        const e = await env.DB.prepare('SELECT pagina, pagina_pubblicata FROM eventi WHERE id = ?').bind(mm[1]).first();
        if (!e) return errore('Uscita non trovata.', 404);
        let blocchi = []; try { blocchi = JSON.parse(e.pagina || '[]'); } catch {}
        return json({ blocchi, pubblicata: !!e.pagina_pubblicata });
      }

      if (p === '/api/admin/proposte' && m === 'GET') {
        const { results } = await env.DB.prepare(
          `SELECT p.*, u.nome || ' ' || u.cognome AS autore, u.email, u.telefono FROM proposte p JOIN utenti u ON u.id = p.utente_id ORDER BY p.creato DESC`
        ).all();
        return json(results);
      }
      mm = p.match(/^\/api\/admin\/proposte\/(\d+)$/);
      if (mm && m === 'DELETE') {
        await env.DB.prepare('DELETE FROM proposte WHERE id = ?').bind(mm[1]).run();
        return json({ ok: true });
      }

      if (p === '/api/admin/documenti' && m === 'POST') {
        const b = await corpo(req);
        const u = testo(b.url, 500);
        if (!testo(b.titolo) || !/^https:\/\//.test(u)) return errore('Servono un titolo e un link https.');
        await env.DB.prepare('INSERT INTO documenti (titolo, url, categoria) VALUES (?,?,?)').bind(testo(b.titolo, 200), u, testo(b.categoria, 60) || 'Varie').run();
        return json({ ok: true });
      }
      mm = p.match(/^\/api\/admin\/documenti\/(\d+)$/);
      if (mm && m === 'DELETE') {
        await env.DB.prepare('DELETE FROM documenti WHERE id = ?').bind(mm[1]).run();
        return json({ ok: true });
      }
      if (p === '/api/admin/avvisi' && m === 'POST') {
        const b = await corpo(req);
        if (!testo(b.titolo) || !testo(b.testo)) return errore('Servono titolo e testo.');
        await env.DB.prepare('INSERT INTO avvisi (titolo, testo) VALUES (?,?)').bind(testo(b.titolo, 200), testo(b.testo, 4000)).run();
        return json({ ok: true });
      }
      mm = p.match(/^\/api\/admin\/avvisi\/(\d+)$/);
      if (mm && m === 'DELETE') {
        await env.DB.prepare('DELETE FROM avvisi WHERE id = ?').bind(mm[1]).run();
        return json({ ok: true });
      }

      return errore('Non trovato', 404);
    } catch (e) {
      console.error(e);
      return errore('Errore del server.', 500);
    }
  },
};
