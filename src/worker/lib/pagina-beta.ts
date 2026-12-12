import { esc } from '../../shared/formatta';

// Pagina "Vetta in costruzione" davanti al sito in prova (change beta-parola-segreta).
// Generata dal Worker senza script: un modulo HTML che manda la parola a /accesso-beta.
// Colori e caratteri di DESIGN.md: bordeaux, Barlow dai file locali, segnavia bianco-bordeaux-bianco in vetta.

const MONTAGNE = `<svg class="montagne" viewBox="0 0 1200 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <defs>
    <pattern id="strisce" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="5" height="10" fill="#730b2d"/>
    </pattern>
  </defs>
  <circle cx="930" cy="90" r="38" fill="#ffffff" opacity=".12"/>
  <path d="M0 380V250L120 180L210 225L330 130L430 210L520 160L600 70L690 170L780 130L880 200L990 140L1100 210L1200 170V380Z" fill="#8f1a3f"/>
  <path d="M600 70L636 110L620 104L606 116L590 104L564 110Z" fill="#ffffff" opacity=".9"/>
  <path d="M0 380V300L160 240L300 290L450 230L600 310L760 250L920 300L1060 260L1200 290V380Z" fill="#5a0823"/>
  <path d="M600 380L632 345L586 314L636 280L578 246L624 212L588 178" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="10 9"/>
  <path d="M588 178L612 140L596 110L600 72" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9" opacity=".75"/>
  <g>
    <rect x="583" y="168" width="3" height="18" fill="#ffffff"/>
    <rect x="614" y="168" width="3" height="18" fill="#ffffff"/>
    <rect x="576" y="160" width="48" height="10" rx="2" fill="#ffffff"/>
    <rect x="576" y="160" width="48" height="10" rx="2" fill="url(#strisce)"/>
  </g>
  <line x1="600" y1="72" x2="600" y2="34" stroke="#ffffff" stroke-width="2.5"/>
  <rect x="601" y="34" width="30" height="18" fill="#ffffff"/>
  <rect x="601" y="40" width="30" height="6" fill="#730b2d"/>
</svg>`;

/** HTML completo della pagina; `avviso` è il messaggio d'errore sotto il campo. */
export function paginaBeta(ritorno: string, avviso?: string): string {
  const errore = avviso ? `<p class="errore" id="errore" role="alert">${esc(avviso)}</p>` : '';
  return `<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#730b2d">
<title>Vetta in costruzione · Tre Quinti Trekking</title>
<link rel="icon" href="/img/logo.png">
<link rel="stylesheet" href="/fonts/caratteri.css">
<style>
  *{box-sizing:border-box}
  html,body{margin:0}
  body{min-height:100vh;display:flex;flex-direction:column;background:#efebe9;color:#33292c;
    font:400 17px/1.55 Barlow,system-ui,sans-serif}
  /* altezza che segue la larghezza (380/1200 del disegno), così la bandierina in vetta non si taglia */
  .cielo{position:relative;background:#730b2d;height:clamp(260px,max(min(46vh,380px),31.7vw),600px);overflow:hidden}
  .montagne{position:absolute;inset:0;width:100%;height:100%;display:block}
  .marchio{position:absolute;top:20px;left:24px;height:44px;width:auto}
  main{flex:1;display:flex;justify-content:center;padding:0 16px 48px}
  .scheda{position:relative;width:100%;max-width:30rem;margin-top:-56px;background:#fff;border-radius:20px;
    padding:32px 28px 28px;box-shadow:0 12px 40px rgba(43,29,34,.14)}
  .segnavia{display:block;width:48px;height:12px;margin:0 0 16px;border-radius:2px;
    background:linear-gradient(#fff 0 33%,#730b2d 33% 67%,#fff 67%);border:1px solid #e6dcdf}
  .etichetta{display:inline-block;margin:0 0 8px;padding:2px 12px;border-radius:999px;background:#f6ecd9;
    color:#7a4f0c;font:600 12px/1.6 'Barlow Semi Condensed',system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase}
  h1{margin:0 0 12px;color:#730b2d;font:700 clamp(32px,7vw,42px)/1.05 'Barlow Semi Condensed','Arial Narrow',system-ui,sans-serif;letter-spacing:-.01em}
  p{margin:0 0 16px}
  .piccolo{color:#6b5f63;font-size:15px}
  label{display:block;margin:24px 0 6px;font:600 16px/1.3 'Barlow Semi Condensed',system-ui,sans-serif}
  input{width:100%;min-height:48px;padding:10px 14px;border:1px solid #e6dcdf;border-radius:8px;font:inherit;color:inherit;background:#fff}
  input:focus{outline:2px solid #730b2d;outline-offset:2px;border-color:#730b2d}
  input[aria-invalid=true]{border-color:#b3261e}
  .errore{margin:8px 0 0;color:#b3261e;font-size:15px}
  button{margin-top:16px;width:100%;min-height:48px;border:0;border-radius:999px;background:#730b2d;color:#fff;
    font:600 18px/1 'Barlow Semi Condensed',system-ui,sans-serif;cursor:pointer}
  button:hover{background:#8f1a3f}
  button:focus-visible{outline:2px solid #730b2d;outline-offset:2px}
  footer{padding:0 16px 24px;text-align:center;color:#6b5f63;font-size:14px}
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
    <p class="piccolo">Se hai la parola segreta, puoi già incamminarti e goderti il panorama.</p>
    <form method="post" action="/accesso-beta">
      <input type="hidden" name="ritorno" value="${esc(ritorno)}">
      <label for="parola">Parola segreta</label>
      <input id="parola" name="parola" type="text" required maxlength="200" autocomplete="off" autocapitalize="none"
        autocorrect="off" spellcheck="false" enterkeyhint="go"${avviso ? ' aria-invalid="true" aria-describedby="errore" autofocus' : ''}>
      ${errore}
      <button type="submit">Incamminati</button>
    </form>
  </section>
</main>
<footer>Tre Quinti Trekking Team. Il sito definitivo arriva presto, un passo alla volta.</footer>
</body>
</html>`;
}
