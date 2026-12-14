// Segnalibro "Compila AICS" (change attivazione-assicurazione-aics, spec aics).
//
// Il modulo Nuovo socio del portale AICS è una pagina ASP.NET WebForms: alcune scelte (provincia di nascita e di
// residenza, codice fiscale, qualifica e attività sociale) ricaricano tutta la pagina. Un segnalibro perde il suo codice a
// ogni ricarica, quindi il modulo si compila in una finestra nuova aperta dal segnalibro: il codice resta nella pagina
// di partenza e segue la finestra nuova a ogni ricarica, come farebbe una persona.
//
// La funzione `compilaAics` deve restare autonoma (nessun import, nessuna variabile esterna): il suo testo diventa il
// link del segnalibro. Non preme mai Conferma e non scarica codice da altri indirizzi.

export function compilaAics(): void {
  // versione mostrata nel riepilogo: si aumenta a ogni modifica, così il direttivo sa di ritrascinare il segnalibro
  const VERSIONE = 1;
  const PREFISSO = 'TQAICS1:';
  const P = 'ctl00_ContentPlaceHolder2_Tab1_Tab_Soci_DetSoci_';
  const ARANCIO = '3px solid #e8590c';

  interface Dati {
    v: number;
    cognome: string;
    nome: string;
    sesso: string;
    nascita: string;
    catastale: string;
    provinciaNascita: string | null;
    cf: string;
    indirizzo: string;
    cap: string;
    provincia: string;
    comune: string;
    email: string;
    cellulare: string;
    qualifica: string;
    attivita: string;
  }
  interface Campo {
    id: string;
    nome: string;
    /** valore voluto; null = da scegliere a mano */
    v: string | null;
    tipo: 'testo' | 'tendina' | 'spunta';
    /** la scelta ricarica la pagina */
    ricarica?: boolean;
    /** come cercare la voce della tendina: per valore (predefinito), per codice catastale o per nome del comune */
    cerca?: 'codice' | 'nome';
  }
  type Finestra = Window &
    typeof globalThis & { __tqaics?: number; jQuery?: (el: Element) => { trigger: (e: string) => void } };

  const avvisa = (t: string) => window.alert('Compila AICS\n\n' + t);
  const cognomeQui = document.getElementById(P + 'Txt_Soci_Cognom') as HTMLInputElement | null;
  if (
    !/(^|\.)aicsnetwork\.net$/i.test(location.hostname) ||
    !/Circoli_Soci_Dettaglio\.aspx$/i.test(location.pathname) ||
    !/[?&]oper=I(&|$)/i.test(location.search) ||
    !cognomeQui
  ) {
    avvisa('Apri il portale AICS su Soci > Nuovo socio e premi il segnalibro in quella pagina.');
    return;
  }
  if (cognomeQui.value.trim()) {
    avvisa('Questo modulo ha già un cognome: il segnalibro lavora solo su un Nuovo socio vuoto.');
    return;
  }

  const normale = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  /** Voce della tendina che corrisponde al campo, oppure null. */
  const voce = (sel: HTMLSelectElement, c: Campo): HTMLOptionElement | null => {
    const v = c.v ?? '';
    const opzioni = Array.from(sel.options).filter((o) => o.value !== '');
    let trovate: HTMLOptionElement[];
    if (c.cerca === 'codice') {
      const re = new RegExp('(^|[^A-Z0-9])' + v + '([^A-Z0-9]|$)', 'i');
      trovate = opzioni.filter((o) => o.value.toUpperCase() === v.toUpperCase() || re.test(o.text));
    } else if (c.cerca === 'nome') {
      trovate = opzioni.filter((o) => normale(o.text.split(' - ')[0] ?? '') === normale(v));
    } else trovate = opzioni.filter((o) => o.value === v);
    return trovate.length === 1 ? (trovate[0] ?? null) : null;
  };

  const giusto = (el: HTMLElement, c: Campo): boolean => {
    if (c.tipo === 'spunta') return (el as HTMLInputElement).checked;
    if (c.tipo === 'testo') return (el as HTMLInputElement).value.trim() === (c.v ?? '');
    const sel = el as HTMLSelectElement;
    const o = voce(sel, c);
    return !!o && sel.value === o.value;
  };

  /** Evidenzia il campo (per le tendine con ricerca anche il riquadro che si vede al posto della tendina). */
  const evidenzia = (el: HTMLElement) => {
    el.style.outline = ARANCIO;
    const vicino = el.nextElementSibling as HTMLElement | null;
    if (vicino && /select2/.test(vicino.className)) vicino.style.outline = ARANCIO;
  };

  const riquadro = (doc: Document, html: string): HTMLDivElement => {
    let box = doc.getElementById('tqaics-riquadro') as HTMLDivElement | null;
    if (!box) {
      box = doc.createElement('div');
      box.id = 'tqaics-riquadro';
      box.setAttribute(
        'style',
        'position:fixed;right:16px;bottom:16px;z-index:2147483647;max-width:420px;background:#fff;color:#222;' +
          'border:3px solid #730B2D;border-radius:10px;padding:14px 16px;font:14px/1.45 Arial,sans-serif;' +
          'box-shadow:0 6px 24px rgba(0,0,0,.25)',
      );
      doc.body.appendChild(box);
    }
    box.innerHTML = '<b>Compila AICS</b> <small>(segnalibro v' + VERSIONE + ')</small><br>' + html;
    return box;
  };
  const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => '&#' + ch.charCodeAt(0) + ';');

  const leggiAppunti = async (): Promise<string> => {
    try {
      return (await navigator.clipboard.readText()).trim();
    } catch {
      return '';
    }
  };

  void (async () => {
    let testo = await leggiAppunti();
    if (!testo.startsWith(PREFISSO))
      testo = (
        window.prompt('Incolla qui (Ctrl+V) i dati copiati con "Compila AICS" dal sito e premi OK.') ?? ''
      ).trim();
    if (!testo.startsWith(PREFISSO)) {
      avvisa('Non trovo i dati del sito. Nel sito premi "Compila AICS" sulla richiesta, poi di nuovo il segnalibro.');
      return;
    }
    let d: Dati;
    try {
      d = JSON.parse(testo.slice(PREFISSO.length)) as Dati;
    } catch {
      avvisa('I dati copiati non sono leggibili: ripeti "Compila AICS" dal sito.');
      return;
    }
    if (d.v !== 1) {
      avvisa('I dati vengono da una versione diversa del sito: ritrascina il segnalibro dalla pagina del sito.');
      return;
    }
    // i dati personali non restano negli appunti
    try {
      await navigator.clipboard.writeText('');
    } catch {
      /* il browser non lo permette: pazienza */
    }

    const campi: Campo[] = [
      { id: 'Txt_Soci_Cognom', nome: 'Cognome', v: d.cognome, tipo: 'testo' },
      { id: 'Txt_Soci_Nome', nome: 'Nome', v: d.nome, tipo: 'testo' },
      { id: 'DDL_Soci_Sesso', nome: 'Sesso', v: d.sesso, tipo: 'tendina' },
      { id: 'Txt_Soci_NasDat', nome: 'Data di nascita', v: d.nascita, tipo: 'testo' },
      { id: 'DDL_Soci_NasPro', nome: 'Provincia di nascita', v: d.provinciaNascita, tipo: 'tendina', ricarica: true },
      { id: 'DDL_Soci_NasCom', nome: 'Luogo di nascita', v: d.catastale, tipo: 'tendina', cerca: 'codice' },
      { id: 'Txt_Soci_CodFis', nome: 'Codice fiscale', v: d.cf, tipo: 'testo', ricarica: true },
      { id: 'Txt_Soci_ResInd', nome: 'Indirizzo', v: d.indirizzo, tipo: 'testo' },
      { id: 'Txt_Soci_ResCap', nome: 'CAP', v: d.cap, tipo: 'testo' },
      { id: 'DDL_Soci_ResPro', nome: 'Provincia di residenza', v: d.provincia, tipo: 'tendina', ricarica: true },
      { id: 'DDL_Soci_ResCom', nome: 'Comune di residenza', v: d.comune, tipo: 'tendina', cerca: 'nome' },
      { id: 'Txt_Soci_Email', nome: 'E-mail', v: d.email, tipo: 'testo' },
      { id: 'Txt_Soci_TelCel', nome: 'Cellulare', v: d.cellulare || null, tipo: 'testo' },
      { id: 'DDL_Qualifica_Sociale', nome: 'Qualifica sociale', v: d.qualifica, tipo: 'tendina', ricarica: true },
      { id: 'DDL_Attivita_Sociale', nome: 'Attività sociale', v: d.attivita, tipo: 'tendina', ricarica: true },
      { id: 'Chk_Soci_TesSta', nome: 'Da stampare', v: 'si', tipo: 'spunta' },
    ];

    const w = window.open(location.href, 'tqaics' + Date.now()) as Finestra | null;
    if (!w) {
      avvisa('Il browser ha bloccato la finestra nuova: consenti le finestre popup per aicsnetwork.net e riprova.');
      return;
    }
    const qui = riquadro(document, 'Compilo il socio nella finestra nuova, aspetta…');

    /** Aspetta che nella finestra nuova ci sia una pagina del modulo appena caricata. */
    const pagina = () =>
      new Promise<Document | null>((ok) => {
        const inizio = Date.now();
        const giro = () => {
          try {
            const doc = w.document;
            if (w.__tqaics === undefined && doc.readyState === 'complete' && doc.getElementById(P + 'Txt_Soci_Cognom'))
              return ok(doc);
          } catch {
            /* pagina in caricamento */
          }
          if (w.closed || Date.now() - inizio > 60000) return ok(null);
          setTimeout(giro, 250);
        };
        giro();
      });

    const ricaricati = new Set<string>();
    const esito = new Map<string, string>();
    let doc: Document | null = null;
    for (let giro = 0; giro < 12; giro++) {
      doc = await pagina();
      if (!doc) {
        riquadro(document, 'La finestra nuova non risponde o è stata chiusa: nessun dato è stato salvato su AICS.');
        return;
      }
      const vista = doc.defaultView as Finestra;
      vista.__tqaics = giro;
      if (giro === 0 && (doc.getElementById(P + 'Txt_Soci_Cognom') as HTMLInputElement).value.trim()) {
        riquadro(doc, 'Questo modulo ha già un cognome: mi fermo e non cambio nulla.');
        return;
      }
      riquadro(doc, 'Compilo i campi, aspetta… (la pagina si ricarica qualche volta)');
      let ricarica = false;
      for (const c of campi) {
        const el = doc.getElementById(P + c.id) as HTMLInputElement | HTMLSelectElement | null;
        if (!el) {
          esito.set(c.nome, 'campo non trovato');
          continue;
        }
        if (!c.v) {
          esito.set(c.nome, 'da scegliere a mano');
          continue;
        }
        if (giusto(el, c)) {
          esito.set(c.nome, 'ok');
          continue;
        }
        // un campo che ricarica la pagina si imposta una volta sola: se poi è diverso, lo guarda una persona
        if (c.ricarica && ricaricati.has(c.id)) {
          esito.set(c.nome, 'da controllare');
          continue;
        }
        if (c.tipo === 'spunta') (el as HTMLInputElement).checked = true;
        else if (c.tipo === 'testo') el.value = c.v;
        else {
          const o = voce(el as HTMLSelectElement, c);
          if (!o) {
            esito.set(c.nome, 'da scegliere a mano');
            continue;
          }
          el.value = o.value;
        }
        if (c.ricarica) {
          ricaricati.add(c.id);
          // come una persona: l'evento change fa partire il ricaricamento del portale
          el.dispatchEvent(new vista.Event('change', { bubbles: true }));
          ricarica = true;
          break;
        }
        if (c.tipo === 'tendina' && vista.jQuery) vista.jQuery(el).trigger('change');
        else el.dispatchEvent(new vista.Event('change', { bubbles: true }));
        esito.set(c.nome, 'ok');
      }
      if (!ricarica) break;
    }
    if (!doc) return;

    const mancano: string[] = [];
    for (const c of campi) {
      const stato = esito.get(c.nome) ?? 'da controllare';
      if (stato === 'ok') continue;
      mancano.push(c.nome + ' (' + stato + ')');
      const el = doc.getElementById(P + c.id);
      if (el) evidenzia(el);
    }
    riquadro(
      doc,
      (mancano.length
        ? 'Da completare a mano, bordati in arancione:<br>• ' + mancano.map(esc).join('<br>• ') + '<br><br>'
        : 'Tutti i campi sono compilati.<br><br>') +
        'Ora premi <b>Controlla se il codice fiscale è duplicato</b>, guarda i dati e, se è tutto giusto, ' +
        '<b>Conferma</b>. Il segnalibro non ha salvato nulla.',
    );
    w.focus();
    qui.innerHTML =
      '<b>Compila AICS</b><br>Fatto: controlla la finestra nuova e premi Conferma lì. Questa scheda si può chiudere.';
  })();
}

/** Link del segnalibro: tutto il codice sta nel link, nessuno script scaricato da altri indirizzi. */
export const LINK_SEGNALIBRO = 'javascript:' + encodeURIComponent('(' + compilaAics.toString() + ')();void 0');
