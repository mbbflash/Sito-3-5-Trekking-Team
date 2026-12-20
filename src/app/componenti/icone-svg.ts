// Icone a tratto e grafiche delle pagine, copiate dal sito storico (DESIGN.md: niente emoji come icone).
// Sono stringhe costanti scritte nel codice, mai dati degli utenti: per questo si possono inserire come HTML.

export const ICONE: Record<string, string> = {
  // storia "Il tuo anno con 3/5" (change anno-storia-animata): riprendi, pausa, chiudi, video
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pausa: '<path d="M8 5v14M16 5v14"/>',
  chiudi: '<path d="M6 6l12 12M18 6L6 18"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3"/>',
  // uscita senza rete (change uscita-senza-rete): salvata sul telefono, posizione GPS, senza rete
  salvata: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>',
  mirino: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  senzarete:
    '<path d="M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0"/><path d="M12 19h.01M3 3l18 18"/>',
  giu: '<path d="M6 9l6 6 6-6"/>',
  // barra in basso da telefono (change menu-telefono): home, altro (tre punti), freccia delle righe
  casa: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  altro: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  avanti: '<path d="M9 6l6 6-6 6"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  scarpone: '<path d="M4 4h6v7l7 2a3 3 0 0 1 3 3v2H4z"/><path d="M4 18v2h16"/><path d="M10 8h2M10 11h3"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  idea: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  megafono: '<path d="M3 11v2a1 1 0 0 0 1 1h3l8 5V5L7 10H4a1 1 0 0 0-1 1z"/><path d="M19 9a4 4 0 0 1 0 6"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  foto: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h0"/>',
  persone:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  luogo: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  telefono: '<path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 12l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  documento:
    '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M8.5 13h7M8.5 17h5"/>',
  auto: '<path d="M5 16V11l2-5h10l2 5v5"/><path d="M3 16h18v3H3z"/><circle cx="7.5" cy="13" r=".5"/><circle cx="16.5" cy="13" r=".5"/>',
  // ruota dentata con otto denti: la versione a raggi si confondeva col sole del tema chiaro (change direttivo-ordinato)
  ingranaggio:
    '<circle cx="12" cy="12" r="3"/><path d="M19 9.7 21.4 9.9v4.2l-2.4.2-.4 1.1 1.5 1.8-2.9 2.9-1.8-1.5-1.1.4-.2 2.4H9.9l-.2-2.4-1.1-.4-1.8 1.5-2.9-2.9 1.5-1.8-.4-1.1-2.4-.2V9.9l2.4-.2.4-1.1-1.5-1.8 2.9-2.9 1.8 1.5 1.1-.4.2-2.4h4.2l.2 2.4 1.1.4 1.8-1.5 2.9 2.9-1.5 1.8z"/>',
  posta: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  campanella: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  zaino: '<path d="M7 8a5 5 0 0 1 10 0v12H7z"/><path d="M9 4.5V3h6v1.5M7 13h10M10 13v3h4v-3"/>',
  acqua: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9.5 15a2.5 2.5 0 0 0 2.5 2.5"/>',
  attenzione: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h0"/>',
  orologio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sole: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
  pioggia:
    '<path d="M7 15a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.5 1.5A3.5 3.5 0 0 1 17.5 15z"/><path d="M8 18l-1 2M12 18l-1 2M16 18l-1 2"/>',
  neve: '<path d="M12 2v20M3.5 7l17 10M3.5 17l17-10"/><path d="m9.5 3.5 2.5 2 2.5-2M9.5 20.5l2.5-2 2.5 2"/>',
  montagna: '<path d="m2 20 7-12 4 6 3-4 6 10z"/><path d="m8 10 1 1.5 1-1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h0"/>',
  cibo: '<path d="M6 3v8a2 2 0 0 0 4 0V3M8 11v10M15 21V3c2.5 0 4 2 4 6s-1.5 5-4 5"/>',
  bussola: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  sentiero:
    '<path d="M7 21c0-4 10-5 10-9s-6-3-6-6 3-3 3-3"/><circle cx="17" cy="20" r="1"/><circle cx="7" cy="4" r="1"/>',
  cuore: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  condividi:
    '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
  stella: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
};

export const GRAFICHE: Record<string, string> = {
  montagne:
    '<svg viewBox="0 0 800 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90 120 30l70 35 120-60 110 70 90-40 130 50 160-60v65z" fill="var(--tenue)"/><path d="M0 90 160 55l120 25 150-45 140 45 110-25 120 35v0z" fill="var(--segnavia)" opacity=".85"/></svg>',
  sentiero:
    '<svg viewBox="0 0 800 60" aria-hidden="true"><path d="M10 40c90-30 160 20 250 0s150-30 250-5 170 15 280-10" fill="none" stroke="var(--segnavia)" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/><g fill="var(--segnavia)"><path d="M260 40l9-16 9 16z"/><path d="M540 36l9-16 9 16z"/></g></svg>',
  bosco:
    '<svg viewBox="0 0 800 70" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="var(--segnavia)">' +
    [40, 95, 150, 300, 340, 520, 560, 610, 740]
      .map(
        (x, i) =>
          `<path d="M${x} 68l${14 + (i % 3) * 4}-${40 + (i % 4) * 6} ${14 + (i % 3) * 4} ${40 + (i % 4) * 6}z" opacity="${0.55 + (i % 3) * 0.15}"/>`,
      )
      .join('') +
    '</g><path d="M0 68h800" stroke="var(--bordo)" stroke-width="2"/></svg>',
  segnavia:
    '<svg viewBox="0 0 120 60" aria-hidden="true"><rect x="20" y="10" width="80" height="40" rx="4" fill="#fff" stroke="var(--bordo)"/><rect x="20" y="10" width="80" height="13" fill="var(--segnavia)"/><rect x="20" y="37" width="80" height="13" fill="var(--segnavia)"/></svg>',
};
