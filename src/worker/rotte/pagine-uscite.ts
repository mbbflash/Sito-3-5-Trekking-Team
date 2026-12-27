import { pulisciBlocchi } from '../../shared/blocchi';
import { controllaPagina } from '../../shared/controlli-pagina';
import { corpoGrezzo, idDa, type App, type Ctx } from '../app';
import { errore, json } from '../lib/risposte';
import { testo } from '../../shared/testo';
import { batchSe, type Condizione } from '../lib/batch';
import { hashToken } from '../lib/sessione';
import { salvaVersione } from '../versioni';
import { ALTRI } from './pagine';
import { leggiBlocchi } from './pubbliche';

// Pagine delle uscite con la bozza separata (change pagine-modificabili, spec pagine-uscite "Pubblicazione"):
// `pagina` è la versione che vedono i visitatori, `pagina_bozza` quella in modifica (NULL = uguale).
const ID = ':id{[0-9]+}';
type Contenuto = { pagina: string | null; pagina_bozza: string | null };
type RigaPaginaUscita = Contenuto & { titolo: string; pagina_pubblicata: number };

/**
 * Versione della pagina che si vede nell'editor (change dettagli-revisione): l'impronta del suo contenuto. Cambia anche
 * quando le box dell'uscita riscrivono la pagina, e non serve una colonna da tenere aggiornata.
 */
export const versioneUscita = (e: Contenuto): Promise<string> => hashToken(e.pagina_bozza ?? e.pagina ?? '');

/** Vera finché la pagina è quella letta: chi scrive nel frattempo non viene coperto. */
export const invariata = (id: number, e: Contenuto): Condizione => ({
  sql: 'EXISTS (SELECT 1 FROM eventi WHERE id = ? AND COALESCE(pagina_bozza, pagina) IS ?)',
  valori: [id, e.pagina_bozza ?? e.pagina],
});

export function rottePagineUscite(app: App): void {
  const riga = (c: Ctx) =>
    c.env.DB.prepare('SELECT titolo, pagina, pagina_bozza, pagina_pubblicata FROM eventi WHERE id = ?')
      .bind(idDa(c))
      .first<RigaPaginaUscita>();

  app.put(`/api/admin/eventi/${ID}/pagina/bozza`, async (c) => {
    const e = await riga(c);
    if (!e) return errore('Uscita non trovata.', 404);
    const corpo = await corpoGrezzo(c);
    const blocchi = pulisciBlocchi(corpo.blocchi);
    const testoBlocchi = JSON.stringify(blocchi);
    // stesso contenuto già salvato: è un nuovo tentativo dopo una risposta persa per strada, non un conflitto
    if (corpo.versione !== (await versioneUscita(e)) && testoBlocchi !== (e.pagina_bozza ?? e.pagina))
      return errore(ALTRI, 409);
    const uguale = testoBlocchi === JSON.stringify(leggiBlocchi(e.pagina)) && e.pagina !== null;
    // chi salva e quando, per l'avviso "sta modificando" (change storico-pagine)
    const pagina_bozza = uguale ? null : testoBlocchi;
    const fatto = await batchSe(c.env.DB, invariata(idDa(c), e), [
      c.env.DB.prepare(
        "UPDATE eventi SET pagina_bozza = ?, in_modifica_da = ?, in_modifica_dal = datetime('now') WHERE id = ?",
      ).bind(pagina_bozza, c.var.io.id, idDa(c)),
    ]);
    if (!fatto) return errore(ALTRI, 409);
    const versione = await versioneUscita({ pagina: e.pagina, pagina_bozza });
    return json({ ok: true, versione, blocchi, modifiche: !uguale });
  });

  app.post(`/api/admin/eventi/${ID}/pagina/pubblica`, async (c) => {
    const e = await riga(c);
    if (!e) return errore('Uscita non trovata.', 404);
    const corpo = await corpoGrezzo(c);
    if (corpo.versione !== (await versioneUscita(e))) return errore(ALTRI, 409);
    const blocchi = pulisciBlocchi(leggiBlocchi(e.pagina_bozza ?? e.pagina));
    const { errori } = controllaPagina(blocchi);
    if (errori[0]) return errore(`Prima di pubblicare sistema: ${errori[0].testo}.`);
    const pagina = JSON.stringify(blocchi);
    const fatto = await batchSe(c.env.DB, invariata(idDa(c), e), [
      c.env.DB.prepare('UPDATE eventi SET pagina = ?, pagina_bozza = NULL, pagina_pubblicata = 1 WHERE id = ?').bind(
        pagina,
        idDa(c),
      ),
      salvaVersione(c.env.DB, {
        tipo: 'uscita',
        rif: String(idDa(c)),
        titolo: e.titolo,
        blocchi,
        nota: testo(corpo.nota, 200),
        autoreId: c.var.io.id,
      }),
    ]);
    if (!fatto) return errore(ALTRI, 409);
    return json({ ok: true, versione: await versioneUscita({ pagina, pagina_bozza: null }) });
  });

  app.post(`/api/admin/eventi/${ID}/pagina/scarta`, async (c) => {
    const e = await riga(c);
    if (!e) return errore('Uscita non trovata.', 404);
    if (e.pagina === null)
      return errore('Questa pagina non è mai stata pubblicata: non c’è una versione a cui tornare.');
    if ((await corpoGrezzo(c)).versione !== (await versioneUscita(e))) return errore(ALTRI, 409);
    const fatto = await batchSe(c.env.DB, invariata(idDa(c), e), [
      c.env.DB.prepare('UPDATE eventi SET pagina_bozza = NULL WHERE id = ?').bind(idDa(c)),
    ]);
    if (!fatto) return errore(ALTRI, 409);
    return json({ ok: true });
  });

  // toglie la pagina dal sito senza perderla: torna visibile solo al direttivo
  app.post(`/api/admin/eventi/${ID}/pagina/nascondi`, async (c) => {
    await c.env.DB.prepare('UPDATE eventi SET pagina_pubblicata = 0 WHERE id = ?').bind(idDa(c)).run();
    return json({ ok: true });
  });
}
