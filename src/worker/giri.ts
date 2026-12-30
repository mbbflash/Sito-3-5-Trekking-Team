// I due giri che partono ogni ora (triggers.crons in wrangler.jsonc, change giro-orario-leggero). Cloudflare conta tempo
// di calcolo e chiamate esterne per ogni esecuzione: email e fogli Google separati hanno ognuno il suo limite.

import { inviaAvvisami } from './avvisami';
import { accodaPromemoria, scadiOspiti } from './avvisi';
import { avvisaScadenze } from './avvisi-tecnici';
import { allineaCalendario } from './calendario-direttivo';
import { inviaEmailInCoda } from './conferme';
import { copiaSuiFogli } from './copia-fogli';
import { avvisaErroriNuovi, riepilogoSettimanale } from './errori';
import { allineaCoda, allineaTutte, USCITE_DI_CONTROLLO, USCITE_PER_GIRO } from './fogli-uscite';
import { emailNelGiro, inviaCoda } from './inviti';
import { scadiConferme } from './lista-attesa';
import { accodaNovita } from './novita';
import { inviaPromemoriaPresenze } from './presenze';
import { sincronizzaSoci } from './soci-foglio';
import { riprovaWrapped } from './wrapped';

/** Ogni ora in punto: scadenze ed email. Uguale al cron in wrangler.jsonc. */
export const CRON_AVVISI = '0 * * * *';
/** Ogni ora, venti minuti dopo: fogli Google. Uguale al cron in wrangler.jsonc. */
export const CRON_FOGLI = '20 * * * *';

/** Chiamate esterne del riepilogo settimanale oltre alle email (consumi Cloudflare e GitHub, copie, token). */
const LETTURE_RIEPILOGO = 10;

interface Passo {
  passo: string;
  esito: 'ok' | 'errore';
  ms: number;
  errore?: string;
}

/**
 * Passi di un giro, uno alla volta: l'errore di uno non ferma gli altri. Alla fine una riga sola nei log, con la durata
 * di ognuno e senza dati di persone.
 */
function giro(nome: string) {
  const passi: Passo[] = [];
  return {
    async passo<T>(passo: string, fai: () => Promise<T>): Promise<T | undefined> {
      const da = Date.now();
      try {
        const r = await fai();
        passi.push({ passo, esito: 'ok', ms: Date.now() - da });
        return r;
      } catch (e) {
        const errore = e instanceof Error ? e.message : 'errore sconosciuto';
        passi.push({ passo, esito: 'errore', ms: Date.now() - da, errore });
        return undefined;
      }
    },
    fine(): Passo[] {
      const scrivi = passi.some((p) => p.esito === 'errore') ? console.error : console.log;
      scrivi({ messaggio: `Giro ${nome}`, giro: nome, passi });
      return passi;
    },
  };
}

/** Scadenze ed email in coda, dentro le chiamate esterne di un'esecuzione. */
export async function giroAvvisi(env: Env): Promise<Passo[]> {
  const g = giro('avvisi');
  // conferme dei subentri dalla lista d'attesa scadute (change lista-attesa), poi i posti degli ospiti che non hanno
  // confermato (change ospite-conferma-posto): i fogli delle uscite li aggiorna il giro dei fogli
  await g.passo('conferme scadute', () => scadiConferme(env.DB));
  await g.passo('ospiti scaduti', () => scadiOspiti(env));
  // avviso degli errori nuovi e, il lunedì dalle 8, riepilogo settimanale (change errori-e-riepilogo): si contano le
  // email partite più le letture del riepilogo
  const altre = await g.passo('errori e riepilogo', async () => {
    const n = await avvisaErroriNuovi(env);
    const r = await riepilogoSettimanale(env);
    return n + (r > 0 ? r + LETTURE_RIEPILOGO : 0);
  });
  // chiavi del sito che scadono tra 30 o 7 giorni (change avvisi-chiavi-in-scadenza)
  const scadenze = await g.passo('chiavi in scadenza', () => avvisaScadenze(env));
  // uscite non ancora arrivate nel Google Calendar del direttivo (change calendario-direttivo)
  const calendario = await g.passo('calendario del direttivo', () => allineaCalendario(env));
  let resto = emailNelGiro((altre ?? LETTURE_RIEPILOGO) + (scadenze ?? 0) + (calendario ?? 0));
  const spedisci = async (nome: string, invia: (max: number) => Promise<{ inviati: number; errori: number }>) => {
    const r = await g.passo(nome, () => invia(resto));
    resto -= r ? r.inviati + r.errori : 0;
  };
  await spedisci('primo accesso', (max) => inviaCoda(env, { max }));
  // promemoria delle presenze al direttivo, la mattina dopo le uscite (change registro-presenze)
  await spedisci('promemoria presenze', (max) => inviaPromemoriaPresenze(env, { max }));
  // avviso all'apertura delle iscrizioni, nell'ora prima (change avvisami-iscrizioni)
  await spedisci('apertura iscrizioni', (max) => inviaAvvisami(env, { max }));
  // promemoria della sera prima, dalle 17 (change email-conferme-iscrizioni), e riepilogo "Nuovi eventi" del lunedì
  // (change area-soci-nuove-funzioni); poi conferme e avvisi rimasti in coda (change avvisi-email-iscritti)
  await g.passo('promemoria in coda', () => accodaPromemoria(env));
  await g.passo('nuovi eventi in coda', () => accodaNovita(env));
  await g.passo('conferme e avvisi', () => inviaEmailInCoda(env, { max: resto }));
  return g.fine();
}

/** Fogli Google, uno dopo l'altro: così l'accesso a Google si chiede una volta sola. */
export async function giroFogli(env: Env, f: typeof fetch = fetch): Promise<Passo[]> {
  const g = giro('fogli');
  await g.passo('soci', async () => {
    const r = await sincronizzaSoci(env, f);
    if (r?.errore) throw new Error(r.errore);
  });
  // prima la coda dei cambiamenti, poi a turno qualche uscita di controllo (change fogli-da-allineare)
  await g.passo('uscite', async () => {
    const n = await allineaCoda(env, f);
    await allineaTutte(env, f, Math.min(USCITE_DI_CONTROLLO, USCITE_PER_GIRO - n));
  });
  await g.passo('vecchia app', async () => {
    const r = await copiaSuiFogli(env, { subito: true, seCambiata: true, f });
    if (r.errore) throw new Error(r.errore);
  });
  // presenze non ancora finite nel foglio Wrapped, una uscita per giro (change wrapped-dal-sito)
  await g.passo('wrapped', () => riprovaWrapped(env, f));
  return g.fine();
}
