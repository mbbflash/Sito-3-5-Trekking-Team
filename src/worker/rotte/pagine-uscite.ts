import { pulisciBlocchi } from '../../shared/blocchi';
import { controllaPagina } from '../../shared/controlli-pagina';
import { corpoGrezzo, idDa, type App, type Ctx } from '../app';
import { errore, json } from '../lib/risposte';
import { leggiBlocchi } from './pubbliche';

// Pagine delle uscite con la bozza separata (change pagine-modificabili, spec pagine-uscite "Pubblicazione"):
// `pagina` è la versione che vedono i visitatori, `pagina_bozza` quella in modifica (NULL = uguale).
const ID = ':id{[0-9]+}';
type RigaPaginaUscita = { pagina: string | null; pagina_bozza: string | null; pagina_pubblicata: number };

export function rottePagineUscite(app: App): void {
  const riga = (c: Ctx) =>
    c.env.DB.prepare('SELECT pagina, pagina_bozza, pagina_pubblicata FROM eventi WHERE id = ?')
      .bind(idDa(c))
      .first<RigaPaginaUscita>();

  app.put(`/api/admin/eventi/${ID}/pagina/bozza`, async (c) => {
    const e = await riga(c);
    if (!e) return errore('Uscita non trovata.', 404);
    const blocchi = pulisciBlocchi((await corpoGrezzo(c)).blocchi);
    const testo = JSON.stringify(blocchi);
    const uguale = testo === JSON.stringify(leggiBlocchi(e.pagina)) && e.pagina !== null;
    await c.env.DB.prepare('UPDATE eventi SET pagina_bozza = ? WHERE id = ?')
      .bind(uguale ? null : testo, idDa(c))
      .run();
    return json({ ok: true, blocchi, modifiche: !uguale });
  });

  app.post(`/api/admin/eventi/${ID}/pagina/pubblica`, async (c) => {
    const e = await riga(c);
    if (!e) return errore('Uscita non trovata.', 404);
    const blocchi = pulisciBlocchi(leggiBlocchi(e.pagina_bozza ?? e.pagina));
    const { errori } = controllaPagina(blocchi);
    if (errori[0]) return errore(`Prima di pubblicare sistema: ${errori[0].testo}.`);
    await c.env.DB.prepare('UPDATE eventi SET pagina = ?, pagina_bozza = NULL, pagina_pubblicata = 1 WHERE id = ?')
      .bind(JSON.stringify(blocchi), idDa(c))
      .run();
    return json({ ok: true });
  });

  app.post(`/api/admin/eventi/${ID}/pagina/scarta`, async (c) => {
    const e = await riga(c);
    if (!e) return errore('Uscita non trovata.', 404);
    if (e.pagina === null)
      return errore('Questa pagina non è mai stata pubblicata: non c’è una versione a cui tornare.');
    await c.env.DB.prepare('UPDATE eventi SET pagina_bozza = NULL WHERE id = ?').bind(idDa(c)).run();
    return json({ ok: true });
  });

  // toglie la pagina dal sito senza perderla: torna visibile solo al direttivo
  app.post(`/api/admin/eventi/${ID}/pagina/nascondi`, async (c) => {
    await c.env.DB.prepare('UPDATE eventi SET pagina_pubblicata = 0 WHERE id = ?').bind(idDa(c)).run();
    return json({ ok: true });
  });
}
