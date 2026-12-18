// Filtro delle risposte del connettore (change connettore-mcp-direttivo, spec connettore-mcp "Contatti solo su
// richiesta"): dalle risposte del pannello tolgo contatti, dati anagrafici e segreti, e taglio gli elenchi lunghi.
// Lo strumento "contatti" è l'unico che salta il filtro dei contatti; i segreti non escono mai.

/** contatti e dati anagrafici: escono solo dallo strumento "contatti" */
const CONTATTI = new Set([
  'email',
  'telefono',
  'email_ospite',
  'telefono_ospite',
  'email_altre',
  'google_email',
  'emergenza',
  'emergenza_nome',
  'emergenza_telefono',
  'luogo_nascita',
  'data_nascita',
  'indirizzo',
  'cap',
  'comune',
  'provincia',
  'codice_fiscale',
  'zona_partenza',
]);

/** segreti e credenziali: non escono mai dal connettore */
const SEGRETI = new Set(['password', 'hash', 'salt', 'google_sub', 'calendario_token', 'codice_amico', 'token']);

/** righe massime di ogni elenco: oltre, l'assistente riceve le prime e un avviso */
export const MAX_RIGHE = 200;

export function filtra(dati: unknown, conContatti = false): unknown {
  if (Array.isArray(dati)) {
    const righe = dati.slice(0, MAX_RIGHE).map((x) => filtra(x, conContatti));
    return dati.length > MAX_RIGHE
      ? { righe, nota: `Elenco tagliato: ${MAX_RIGHE} righe su ${dati.length}. Restringi la richiesta.` }
      : righe;
  }
  if (dati && typeof dati === 'object') {
    const fuori: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(dati)) {
      if (SEGRETI.has(k) || (!conContatti && CONTATTI.has(k))) continue;
      fuori[k] = filtra(v, conContatti);
    }
    return fuori;
  }
  return dati;
}
