import { InvitoDonazioni, NonTrovata, PaginaSito } from '../componenti/BlocchiSito';

// Associazione, Convenzioni, FAQ e Contatti sono pagine a blocchi modificabili dal direttivo (change
// pagine-modificabili); Privacy e Statuto restano testi fissi scritti nel codice, in Legali.tsx, scaricato solo quando
// qualcuno apre quelle pagine (change primo-caricamento-170).

// in fondo l'invito a donare, se il direttivo ha acceso le donazioni (change sostienici-donazioni)
export const Associazione = () => <PaginaSito slug="associazione" coda={<InvitoDonazioni />} />;
export const Convenzioni = () => <PaginaSito slug="convenzioni" />;
export const Faq = () => <PaginaSito slug="faq" />;
export const Contatti = () => <PaginaSito slug="contatti" />;
export { NonTrovata };
