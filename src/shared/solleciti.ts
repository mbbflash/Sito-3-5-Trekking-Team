// Testi dei solleciti di rinnovo e posta in CCN (change strumenti-direttivo, spec solleciti-rinnovo).

import { IBAN } from './conto';
import { statoTessera, type DatiTessera } from './tessera';

/** IBAN dell'associazione per le quote (lo stesso del modulo di adesione e delle donazioni). */
export { IBAN };
export const OGGETTO_SOLLECITO = 'Rinnovo tessera Tre Quinti Trekking APS';
/** Oltre questa lunghezza degli indirizzi molti programmi di posta tagliano il link mailto. */
export const LIMITE_CCN = 1500;

export type CanaleSollecito = 'whatsapp' | 'telegram' | 'email' | 'voce' | 'email_gruppo';
export const CANALI_SOLLECITO: CanaleSollecito[] = ['whatsapp', 'telegram', 'email', 'voce', 'email_gruppo'];
export const NOME_CANALE: Record<CanaleSollecito, string> = {
  whatsapp: 'WhatsApp',
  telegram: 'Telegram',
  email: 'Email',
  voce: 'di persona o al telefono',
  email_gruppo: 'Email di gruppo',
};

/** "2027-03-15" diventa "15/03/2027". */
export const dataIt = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

const PAGAMENTO = [
  `Puoi rinnovarla con un bonifico a Tre Quinti Trekking APS, IBAN ${IBAN},`,
  'causale "Partecipante - Nome Cognome" oppure "Sostenitore - Nome Cognome".',
];

/** Messaggio di sollecito per un socio, da modificare prima dell'invio. */
export function messaggioSollecito(
  s: DatiTessera & { nome: string; numero_tessera: string | null },
  oggi: string,
): string {
  const t = statoTessera(s, oggi);
  const nome = s.nome.trim().split(/\s+/)[0] ?? s.nome;
  const tessera = s.numero_tessera ? ` n° ${s.numero_tessera}` : '';
  let quando: string;
  if (t.stato === 'scaduta') quando = t.scadenza ? `è scaduta il ${dataIt(t.scadenza)}` : 'risulta scaduta';
  else if (t.giorni === 0) quando = 'scade oggi';
  else if (t.giorni === 1) quando = 'scade domani';
  else quando = t.scadenza ? `scadrà il ${dataIt(t.scadenza)} (tra ${t.giorni ?? 0} giorni)` : 'è in scadenza';
  return [
    `Ciao ${nome}!`,
    '',
    `Ti scriviamo dalla Tre Quinti Trekking APS: la tua tessera${tessera} ${quando}.`,
    t.stato === 'scaduta'
      ? 'Per continuare a partecipare alle nostre escursioni e attività ti invitiamo a rinnovarla appena possibile.'
      : 'Per continuare a partecipare alle nostre escursioni e attività senza interruzioni ti invitiamo a rinnovarla per tempo.',
    ...PAGAMENTO,
    'Per qualsiasi informazione rispondi pure a questo messaggio.',
    '',
    'A presto sui sentieri!',
    'Il direttivo Tre Quinti Trekking APS',
  ].join('\n');
}

/** Testo dell'email di gruppo in CCN, senza dati personali. */
export const TESTO_SOLLECITO_GRUPPO = [
  'Ciao,',
  '',
  'ti scriviamo dalla Tre Quinti Trekking APS: la tua tessera è scaduta o in scadenza.',
  'Per continuare a partecipare alle nostre escursioni e attività ti invitiamo a rinnovarla appena possibile.',
  ...PAGAMENTO,
  'Per qualsiasi informazione rispondi pure a questa email.',
  '',
  'A presto sui sentieri!',
  'Il direttivo Tre Quinti Trekking APS',
].join('\n');

/**
 * Link per aprire la posta con gli indirizzi in CCN, senza duplicati. Se gli indirizzi superano LIMITE_CCN il link
 * non li contiene e `daCopiare` dice di copiarli negli appunti da incollare a mano.
 */
export function postaInCcn(
  email: (string | null | undefined)[],
  oggetto: string,
  corpo: string,
): { href: string; indirizzi: string[]; daCopiare: boolean } {
  const indirizzi = [...new Set(email.map((e) => (e ?? '').trim().toLowerCase()).filter((e) => e.includes('@')))];
  const ccn = indirizzi.join(',');
  const resto = `subject=${encodeURIComponent(oggetto)}&body=${encodeURIComponent(corpo)}`;
  const daCopiare = ccn.length > LIMITE_CCN;
  return {
    href: daCopiare ? `mailto:?${resto}` : `mailto:?bcc=${encodeURIComponent(ccn)}&${resto}`,
    indirizzi,
    daCopiare,
  };
}
