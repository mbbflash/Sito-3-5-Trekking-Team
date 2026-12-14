// Copia FINTA del modulo Nuovo socio del portale AICS, per provare il segnalibro "Compila AICS"
// (change attivazione-assicurazione-aics). Riproduce solo la struttura che serve al segnalibro: gli stessi id dei campi
// e le stesse scelte che ricaricano tutta la pagina (ASP.NET WebForms, nessun aggiornamento parziale). Nessun dato del
// circolo né dei soci: comuni e codici sono pubblici, le persone sono inventate.
import type { BrowserContext } from '@playwright/test';

export const URL_AICS = 'https://www.aicsnetwork.net/AICSnw/Circoli_Soci_Dettaglio.aspx?oper=I&soci_progre=0&uid=prova';
const P = 'ctl00$ContentPlaceHolder2$Tab1$Tab_Soci$DetSoci$';
const I = 'ctl00_ContentPlaceHolder2_Tab1_Tab_Soci_DetSoci_';

const PROVINCE = ['', 'EE', 'LU', 'PI'];
const COMUNI_NASCITA: Record<string, [string, string][]> = {
  LU: [
    ['1001', 'Altopascio - A241'],
    ['1002', 'Lucca - E715'],
  ],
  PI: [['2001', 'San Giuliano Terme - A562']],
  EE: [['9001', 'Romania - Z129']],
};
const COMUNI_RESIDENZA: Record<string, [string, string][]> = {
  LU: [
    ['3001', 'Capannori'],
    ['3002', 'Lucca'],
    ['3003', 'Forte dei Marmi'],
  ],
  PI: [['4001', 'San Giuliano Terme']],
};

export interface Aics {
  /** valori ricevuti a ogni invio del modulo, nell'ordine */
  invii: Record<string, string>[];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ricarica = (nome: string) => `javascript:setTimeout('__doPostBack(\\'${P}${nome}\\',\\'\\')', 0)`;

function tendina(nome: string, voci: [string, string][], v: Record<string, string>, postback = false): string {
  const scelto = v[P + nome] ?? '';
  return (
    `<select name="${P}${nome}" id="${I}${nome}" class="grf_combo"${postback ? ` onchange="${ricarica(nome)}"` : ''}>` +
    voci
      .map(
        ([val, t]) => `<option value="${esc(val)}"${val === scelto ? ' selected="selected"' : ''}>${esc(t)}</option>`,
      )
      .join('') +
    `</select><span class="select2 select2-container"></span>`
  );
}
function testo(nome: string, v: Record<string, string>, postback = false): string {
  return `<input name="${P}${nome}" type="text" id="${I}${nome}" value="${esc(v[P + nome] ?? '')}"${postback ? ` onchange="${ricarica(nome)}"` : ''}>`;
}

/** Pagina del modulo con i valori dell'ultimo invio (vuota alla prima apertura). */
export function paginaAics(v: Record<string, string>, primaVolta: boolean): string {
  const prov = (nome: string) =>
    tendina(
      nome,
      PROVINCE.map((p) => [p, p]),
      v,
      true,
    );
  const nasPro = v[P + 'DDL_Soci_NasPro'] ?? '';
  const resPro = v[P + 'DDL_Soci_ResPro'] ?? '';
  const stampa = primaVolta || v[P + 'Chk_Soci_TesSta'] === 'on';
  return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><title>AiCS NETWORK - Area intranet (finta)</title>
<script>function __doPostBack(t,a){var f=document.forms[0];f.__EVENTTARGET.value=t;f.__EVENTARGUMENT.value=a;f.submit();}</script>
</head><body><form method="post" action="" id="aspnetForm">
<input type="hidden" name="__EVENTTARGET" value=""><input type="hidden" name="__EVENTARGUMENT" value="">
<label>Cognome ${testo('Txt_Soci_Cognom', v)}</label>
<label>Nome ${testo('Txt_Soci_Nome', v)}</label>
<label>Sesso ${tendina(
    'DDL_Soci_Sesso',
    [
      ['', ''],
      ['M', 'M'],
      ['F', 'F'],
    ],
    v,
  )}</label>
<label>Data di nascita ${testo('Txt_Soci_NasDat', v)}</label>
<label>Provincia ${prov('DDL_Soci_NasPro')}</label>
<label>Luogo di nascita ${tendina('DDL_Soci_NasCom', [['', ''], ...(COMUNI_NASCITA[nasPro] ?? [])], v)}</label>
<label>Codice fiscale ${testo('Txt_Soci_CodFis', v, true)}</label>
<label>Indirizzo ${testo('Txt_Soci_ResInd', v)}</label>
<label>CAP ${testo('Txt_Soci_ResCap', v)}</label>
<label>Provincia ${prov('DDL_Soci_ResPro')}</label>
<label>Comune ${tendina('DDL_Soci_ResCom', [['', ''], ...(COMUNI_RESIDENZA[resPro] ?? [])], v)}</label>
<label>E-mail ${testo('Txt_Soci_Email', v)}</label>
<label>Cellulare ${testo('Txt_Soci_TelCel', v)}</label>
<label>Newsletter ${tendina(
    'DDL_Newsletter',
    [
      ['N', 'No'],
      ['Si', 'Si'],
    ],
    primaVolta ? { [P + 'DDL_Newsletter']: 'Si' } : v,
  )}</label>
<label>Da stampare <input id="${I}Chk_Soci_TesSta" type="checkbox" name="${P}Chk_Soci_TesSta"${stampa ? ' checked="checked"' : ''}></label>
<label>Qualifica sociale ${tendina(
    'DDL_Qualifica_Sociale',
    [
      ['', ''],
      ['AT', 'Atleta'],
      ['SO', 'Socio'],
    ],
    v,
    true,
  )}</label>
<label>Attività sociale ${tendina(
    'DDL_Attivita_Sociale',
    [
      ['', ''],
      ['A0005', 'AMBIENTE - Educazione ambientale - A0005 - NO RASD - NO CONI'],
      ['T0005', 'TURISMO - Escursionismo turistico - T0005 - NO RASD - NO CONI'],
    ],
    v,
    true,
  )}</label>
<input type="submit" name="ctl00$ContentPlaceHolder2$Tab1$Tab_Soci$Img_Registra" value="CONFERMA">
</form></body></html>`;
}

/** Serve il portale finto al posto di quello vero: nessuna richiesta esce verso AICS. */
export async function portaleFinto(context: BrowserContext): Promise<Aics> {
  const stato: Aics = { invii: [] };
  await context.route('https://www.aicsnetwork.net/**', async (route) => {
    const req = route.request();
    let valori: Record<string, string> = {};
    if (req.method() === 'POST') {
      valori = Object.fromEntries(new URLSearchParams(req.postData() ?? ''));
      stato.invii.push(valori);
    }
    await route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: paginaAics(valori, req.method() !== 'POST'),
    });
  });
  return stato;
}
