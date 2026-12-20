// Attributi delle caselle sì/no disegnate come interruttore (change interruttori e ritocchi-moderni, guida web moderna
// switch): role="switch" per i lettori di schermo dei browser che non conoscono `switch`, e l'attributo HTML `switch`
// che Safari riconosce già. React scrive gli attributi sconosciuti solo con un testo, quindi switch="".
// Uso: <input type="checkbox" {...INTERRUTTORE} checked={...} onChange={...} />
export const INTERRUTTORE = { role: 'switch', switch: '' } as const;
