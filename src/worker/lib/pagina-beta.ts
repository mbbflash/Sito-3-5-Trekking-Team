import { COLORI as C, conAlfa } from '../../shared/colori';
import { esc } from '../../shared/formatta';

// Pagina "Vetta in costruzione" davanti al sito in prova (change beta-avviso-costruzione).
// Generata dal Worker senza script: un modulo HTML con il solo pulsante OK, che va a /accesso-beta.
// Colori e caratteri di DESIGN.md: bordeaux, Barlow dai file locali, segnavia bianco-bordeaux-bianco in vetta.

/**
 * Montagne con il sentiero e il cantiere sotto la vetta, disegnate su 1800 unità di larghezza con la vetta a 1150.
 * Da telefono si inquadra la vetta al centro; da computer si vede tutta la catena sotto un cielo alto, con la scheda a
 * sinistra e la vetta a destra.
 */
const montagne = (
  classe: string,
  viewBox: string,
  id: string,
): string => `<svg class="montagne ${classe}" viewBox="${viewBox}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <defs>
    <pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="5" height="10" fill="${C.marchio}"/>
    </pattern>
  </defs>
  <circle cx="1480" cy="60" r="38" fill="${C.bianco}" opacity=".12"/>
  <path d="M0 380V230L90 190L200 240L330 150L450 220L550 250L670 180L760 225L880 130L980 210L1070 160L1150 70L1240 170L1330 130L1430 200L1540 140L1650 210L1750 170L1800 185V380Z" fill="${C.primario2}"/>
  <path d="M1150 70L1186 110L1170 104L1156 116L1140 104L1114 110Z" fill="${C.bianco}" opacity=".9"/>
  <path d="M0 380V280L140 250L300 300L430 260L550 300L710 240L850 290L1000 230L1150 310L1310 250L1470 300L1610 260L1750 290L1800 280V380Z" fill="${C.profondo}"/>
  <path d="M1150 380L1182 345L1136 314L1186 280L1128 246L1174 212L1138 178" fill="none" stroke="${C.bianco}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="10 9"/>
  <path d="M1138 178L1162 140L1146 110L1150 72" fill="none" stroke="${C.bianco}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9" opacity=".75"/>
  <rect x="1133" y="168" width="3" height="18" fill="${C.bianco}"/>
  <rect x="1164" y="168" width="3" height="18" fill="${C.bianco}"/>
  <rect x="1126" y="160" width="48" height="10" rx="2" fill="${C.bianco}"/>
  <rect x="1126" y="160" width="48" height="10" rx="2" fill="url(#${id})"/>
  <line x1="1150" y1="72" x2="1150" y2="34" stroke="${C.bianco}" stroke-width="2.5"/>
  <rect x="1151" y="34" width="30" height="18" fill="${C.bianco}"/>
  <rect x="1151" y="40" width="30" height="6" fill="${C.marchio}"/>
</svg>`;

const MONTAGNE =
  montagne('telefono', '550 0 1200 380', 'strisce-telefono') +
  montagne('computer', '0 -380 1800 760', 'strisce-computer');

/** HTML completo della pagina; `ritorno` è la pagina da aprire dopo OK. */
export function paginaBeta(ritorno: string): string {
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="${C.marchio}">
<title>Vetta in costruzione · Tre Quinti Trekking</title>
<link rel="icon" href="/img/logo.png">
<link rel="stylesheet" href="/fonts/caratteri.css">
<style>
  *{box-sizing:border-box}
  html,body{margin:0}
  body{min-height:100vh;display:flex;flex-direction:column;background:${C.pietra};color:${C.testo};
    font:400 17px/1.55 Barlow,system-ui,sans-serif}
  .cielo{position:relative;background:${C.marchio};height:clamp(220px,40vh,340px);overflow:hidden}
  .montagne{position:absolute;inset:0;width:100%;height:100%;display:block}
  .computer{display:none}
  .marchio{position:absolute;top:20px;left:24px;height:44px;width:auto}
  main{flex:1;display:flex;justify-content:center;padding:0 16px 48px}
  .scheda{position:relative;width:100%;max-width:30rem;margin-top:-56px;background:${C.bianco};border-radius:20px;
    padding:32px 28px 28px;box-shadow:0 12px 40px ${conAlfa(C.inchiostro, 0.14)}}
  .segnavia{display:block;width:48px;height:12px;margin:0 0 16px;border-radius:2px;
    background:linear-gradient(${C.bianco} 0 33%,${C.marchio} 33% 67%,${C.bianco} 67%);border:1px solid ${C.bordo}}
  .etichetta{display:inline-block;margin:0 0 8px;padding:2px 12px;border-radius:999px;background:${C.attenzioneBg};
    color:${C.attenzione};font:600 12px/1.6 'Barlow Semi Condensed',system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase}
  h1{margin:0 0 12px;color:${C.marchio};font:700 clamp(32px,7vw,42px)/1.05 'Barlow Semi Condensed','Arial Narrow',system-ui,sans-serif;letter-spacing:-.01em}
  p{margin:0 0 16px}
  .piccolo{color:${C.grigio};font-size:15px}
  button{margin-top:8px;width:100%;min-height:48px;border:0;border-radius:999px;background:${C.marchio};color:${C.bianco};
    font:600 18px/1 'Barlow Semi Condensed',system-ui,sans-serif;cursor:pointer}
  button:hover{background:${C.primario2}}
  button:focus-visible{outline:2px solid ${C.marchio};outline-offset:2px}
  footer{padding:0 16px 24px;text-align:center;color:${C.grigio};font-size:14px}
  /* da computer: montagne a tutto schermo, scheda a sinistra e centrata in altezza, vetta a destra */
  @media (min-width:900px){
    body{position:relative;background:${C.marchio}}
    .cielo{position:fixed;inset:0;height:auto}
    .telefono{display:none}
    .computer{display:block}
    .marchio{top:28px;left:max(32px,6vw);height:52px}
    main{position:relative;z-index:1;min-height:100vh;align-items:center;justify-content:flex-start;padding:104px max(32px,8vw) 64px}
    .scheda{margin-top:0;padding:36px 36px 32px;box-shadow:0 24px 64px ${conAlfa(C.profondo, 0.35)}}
    footer{position:absolute;z-index:1;bottom:20px;left:max(32px,8vw);padding:0;text-align:left;color:${conAlfa(C.bianco, 0.75)}}
  }
</style>
</head>
<body>
<header class="cielo">
  ${MONTAGNE}
  <img class="marchio" src="/img/marchio-bianco.png" alt="Tre Quinti Trekking">
</header>
<main>
  <section class="scheda" aria-labelledby="titolo">
    <span class="segnavia" aria-hidden="true"></span>
    <p class="etichetta">Sito in prova</p>
    <h1 id="titolo">Vetta in costruzione</h1>
    <p>Stiamo ancora segnando il sentiero del nuovo sito: qualche tratto è da sistemare e in cima c'è un cantiere aperto.</p>
    <p class="piccolo">Puoi già incamminarti e goderti il panorama: se qualcosa non va, avvisa il direttivo.</p>
    <form method="post" action="/accesso-beta">
      <input type="hidden" name="ritorno" value="${esc(ritorno)}">
      <button type="submit" autofocus>OK, entra</button>
    </form>
  </section>
</main>
<footer>Tre Quinti Trekking Team. Il sito definitivo arriva presto, un passo alla volta.</footer>
</body>
</html>`;
}
