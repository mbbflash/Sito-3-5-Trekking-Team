import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Navigate,
  RouterProvider,
  createBrowserRouter,
  createHashRouter,
  useLocation,
  useParams,
  type RouteObject,
} from 'react-router';
import { ConfermaProvider } from './componenti/Conferma';
import { Avvisi } from './componenti/Avvisi';
import { ErrorePagina } from './componenti/ErrorePagina';
import { Layout } from './componenti/Layout';
import { uscitaInSospeso } from './pwa/dispositivo';
import { registraServiceWorker } from './pwa/registra';
import { ErroreApi } from './api';
import { avviaSegnalazioneErrori } from './segnala-errori';
import { Home } from './pagine/Home';
import { Associazione, Contatti, Convenzioni, Faq, NonTrovata } from './pagine/Statiche';
import { PaginaNuova } from './componenti/BlocchiSito';
import { Uscita } from './pagine/Uscita';
import { Uscite } from './pagine/Uscite';
import './stili.css';
import { avviaTema } from './tema';
import { ricordaAmico } from './amico';
import { transizioneTraPagine } from './transizioni';

/** /uscite e /uscite/:id portano a /eventi con la stessa vista (app installata e anteprima con dati finti). */
function VersoEventi() {
  const { id } = useParams();
  const { search } = useLocation();
  return <Navigate replace to={`/eventi${id ? `/${id}` : ''}${search}`} />;
}

// Frontend React del sito (change migrazione-stack), servito su / dal Worker.

// networkMode 'always': le query partono anche senza rete, perché le risposte salvate arrivano dal service worker
// o dalla copia dell'area soci; altrimenti TanStack Query le metterebbe in pausa.
const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      networkMode: 'always',
      // si riprova solo dove ha senso: errori del server (5xx) con la rete presente, al massimo due volte. Un 401,
      // 403 o 404 non cambia riprovando, e senza rete risponde già la copia salvata.
      retry: (volte, e) => volte < 2 && e instanceof ErroreApi && e.stato >= 500 && !e.offline,
    },
  },
});

// Area soci, pannello del direttivo e primo accesso si scaricano a parte, solo quando qualcuno li apre, così la home
// resta leggera (change primo-caricamento-leggero). Dopo la prima visita il service worker li tiene in cache.
const schede = () => import('./pagine/area/Schede');
const direttivo = () => import('./pagine/area/Direttivo');

const rotte: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      {
        // errore di una schermata: messaggio in italiano dentro il layout del sito (change interfaccia-affidabile)
        errorElement: <ErrorePagina />,
        children: [
          { index: true, element: <Home /> },
          { path: 'eventi', element: <Uscite /> },
          { path: 'eventi/:id', element: <Uscita /> },
          // vecchi indirizzi: sul sito vero li rimanda già il Worker con un 301 (change uscite-diventano-eventi)
          { path: 'uscite', element: <VersoEventi /> },
          { path: 'uscite/:id', element: <VersoEventi /> },
          { path: 'associazione', element: <Associazione /> },
          { path: 'convenzioni', element: <Convenzioni /> },
          { path: 'faq', element: <Faq /> },
          { path: 'contatti', element: <Contatti /> },
          // informativa e statuto: testi lunghi scaricati solo quando servono (change primo-caricamento-170)
          { path: 'privacy', lazy: () => import('./pagine/Legali').then((m) => ({ Component: m.Privacy })) },
          { path: 'statuto', lazy: () => import('./pagine/Legali').then((m) => ({ Component: m.Statuto })) },
          {
            // link della prima email all'ospite (change ospite-conferma-posto)
            path: 'conferma-posto',
            lazy: () => import('./pagine/ConfermaPosto').then((m) => ({ Component: m.ConfermaPosto })),
          },
          {
            // link delle email per cancellare l'iscrizione di un ospite (change email-conferme-iscrizioni)
            path: 'disdici',
            lazy: () => import('./pagine/Disdici').then((m) => ({ Component: m.Disdici })),
          },
          {
            path: 'primo-accesso',
            lazy: () => import('./pagine/PrimoAccesso').then((m) => ({ Component: m.PrimoAccesso })),
          },
          {
            path: 'area',
            lazy: () => import('./pagine/area/Area').then((m) => ({ Component: m.Area })),
            children: [
              { index: true, lazy: () => schede().then((m) => ({ Component: m.Bacheca })) },
              { path: 'uscite', lazy: () => schede().then((m) => ({ Component: m.UsciteSoci })) },
              { path: 'mie', lazy: () => schede().then((m) => ({ Component: m.MieUscite })) },
              { path: 'traguardi', lazy: () => schede().then((m) => ({ Component: m.Traguardi })) },
              { path: 'proponi', lazy: () => schede().then((m) => ({ Component: m.Proponi })) },
              { path: 'profilo', lazy: () => schede().then((m) => ({ Component: m.Profilo })) },
              // collegamento di un assistente AI al pannello del direttivo (change connettore-mcp-direttivo)
              { path: 'collega', lazy: () => import('./pagine/area/Collega').then((m) => ({ Component: m.Collega })) },
              // conferma nel sito di un'azione irreversibile preparata da un assistente AI
              {
                path: 'conferma/:codice',
                lazy: () => import('./pagine/area/Conferma').then((m) => ({ Component: m.Conferma })),
              },
              // ingresso del direttivo sulle uscite, le più usate (change direttivo-snello)
              { path: 'direttivo', lazy: () => direttivo().then((m) => ({ Component: m.GestioneUscite })) },
              { path: 'direttivo/richieste', lazy: () => direttivo().then((m) => ({ Component: m.Richieste })) },
              { path: 'direttivo/soci', lazy: () => direttivo().then((m) => ({ Component: m.Soci })) },
              { path: 'direttivo/uscite', lazy: () => direttivo().then((m) => ({ Component: m.GestioneUscite })) },
              { path: 'direttivo/contenuti', lazy: () => direttivo().then((m) => ({ Component: m.Contenuti })) },
              {
                path: 'direttivo/pagine',
                lazy: () => import('./pagine/area/PagineSito').then((m) => ({ Component: m.PagineSito })),
              },
              // statistiche e assistente si scaricano a parte, solo quando il direttivo li apre (change strumenti-direttivo)
              {
                path: 'direttivo/statistiche',
                lazy: () => import('./pagine/area/Statistiche').then((m) => ({ Component: m.SchedaStatistiche })),
              },
              {
                path: 'direttivo/prossima-uscita',
                lazy: () => import('./pagine/area/Statistiche').then((m) => ({ Component: m.ProssimaUscita })),
              },
              {
                path: 'direttivo/registro',
                lazy: () => import('./pagine/area/Registro').then((m) => ({ Component: m.Registro })),
              },
              {
                path: 'direttivo/foglio-soci',
                lazy: () => import('./pagine/area/FoglioSoci').then((m) => ({ Component: m.FoglioSoci })),
              },
              // ricevute di donazione e di quota, a parte e solo per il direttivo (change ricevute-direttivo)
              {
                path: 'direttivo/ricevute',
                lazy: () => import('./pagine/area/RicevuteDirettivo').then((m) => ({ Component: m.RicevuteDirettivo })),
              },
              {
                path: 'direttivo/social',
                lazy: () => import('./pagine/area/Social').then((m) => ({ Component: m.Social })),
              },
              {
                path: 'direttivo/impostazioni',
                lazy: () => import('./pagine/area/Impostazioni').then((m) => ({ Component: m.Impostazioni })),
              },
              {
                path: 'direttivo/consumi',
                lazy: () => import('./pagine/area/Consumi').then((m) => ({ Component: m.Consumi })),
              },
              // percorso "Nuova uscita" a passi, anche per modificare i dati (change uscite-guidate)
              {
                path: 'direttivo/uscite/nuova',
                lazy: () => import('./pagine/area/NuovaUscita').then((m) => ({ Component: m.NuovaUscita })),
              },
              {
                path: 'direttivo/uscite/:id/modifica',
                lazy: () => import('./pagine/area/NuovaUscita').then((m) => ({ Component: m.NuovaUscita })),
              },
              {
                // l'editor delle pagine si scarica a parte, solo quando il direttivo lo apre
                path: 'direttivo/uscite/:id/pagina',
                lazy: () => import('./pagine/area/Editor').then((m) => ({ Component: m.Editor })),
              },
              {
                path: 'direttivo/pagine/:slug',
                lazy: () => import('./pagine/area/EditorPagina').then((m) => ({ Component: m.EditorPagina })),
              },
            ],
          },
          // pagine nuove create dal direttivo (change pagine-modificabili): le rotte fisse qui sopra vengono prima
          { path: ':indirizzo', element: <PaginaNuova /> },
          { path: '*', element: <NonTrovata /> },
        ],
      },
    ],
  },
];

// L'anteprima (npm run build:anteprima) è fatta di soli file statici: gli indirizzi stanno dopo il #
// e le chiamate alle API le risponde un server finto in memoria.
const ANTEPRIMA = import.meta.env.MODE === 'anteprima';

avviaTema();
// codice del link "Porta un amico" nell'indirizzo, ricordato per i moduli ospite e adesione (change area-soci-nuove-funzioni)
ricordaAmico();

// "Esci" premuto senza rete: al ritorno del segnale /api/me chiude prima quell'accesso (change dispositivo-pulito)
addEventListener('online', () => {
  if (uscitaInSospeso()) void client.invalidateQueries({ queryKey: ['me'] });
});

function monta() {
  const router = ANTEPRIMA ? createHashRouter(rotte) : createBrowserRouter(rotte);
  // Ogni navigazione (link, useNavigate, moduli) chiede la dissolvenza solo nell'app installata
  // (change transizioni-app-installata): nel browser normale transizioneTraPagine() è falsa e nulla cambia.
  const naviga = router.navigate.bind(router);
  router.navigate = ((a: Parameters<typeof naviga>[0], b?: Parameters<typeof naviga>[1]) =>
    typeof a === 'number'
      ? naviga(a)
      : naviga(a, { ...b, viewTransition: transizioneTraPagine() })) as typeof router.navigate;
  const radice = document.getElementById('radice');
  if (radice)
    createRoot(radice).render(
      <StrictMode>
        <QueryClientProvider client={client}>
          <ConfermaProvider>
            <RouterProvider router={router} />
            <Avvisi />
          </ConfermaProvider>
        </QueryClientProvider>
      </StrictMode>,
    );
}

if (ANTEPRIMA)
  void import('./anteprima/avvio').then((m) => {
    m.avviaAnteprima();
    monta();
  });
else {
  // gli errori del browser finiscono nel registro del sito (change errori-e-riepilogo); il Worker li scarta se è spento
  avviaSegnalazioneErrori();
  monta();
  registraServiceWorker();
}
