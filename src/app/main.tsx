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
import { Layout } from './componenti/Layout';
import { registraServiceWorker } from './pwa/registra';
import { Home } from './pagine/Home';
import { Associazione, Contatti, Convenzioni, Faq, NonTrovata, Privacy, Statuto } from './pagine/Statiche';
import { PaginaNuova } from './componenti/BlocchiSito';
import { Area } from './pagine/area/Area';
import { Contenuti, GestioneUscite, Richieste, Soci } from './pagine/area/Direttivo';
import { Consumi } from './pagine/area/Consumi';
import { FoglioSoci } from './pagine/area/FoglioSoci';
import { PagineSito } from './pagine/area/PagineSito';
import { Bacheca, MieUscite, Profilo, Proponi, UsciteSoci } from './pagine/area/Schede';
import { PrimoAccesso } from './pagine/PrimoAccesso';
import { Uscita } from './pagine/Uscita';
import { Uscite } from './pagine/Uscite';
import './stili.css';
import { avviaTema } from './tema';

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
  defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false, networkMode: 'always' } },
});

const rotte: RouteObject[] = [
  {
    element: <Layout />,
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
      { path: 'privacy', element: <Privacy /> },
      { path: 'statuto', element: <Statuto /> },
      { path: 'primo-accesso', element: <PrimoAccesso /> },
      {
        path: 'area',
        element: <Area />,
        children: [
          { index: true, element: <Bacheca /> },
          { path: 'uscite', element: <UsciteSoci /> },
          { path: 'mie', element: <MieUscite /> },
          { path: 'proponi', element: <Proponi /> },
          { path: 'profilo', element: <Profilo /> },
          { path: 'direttivo', element: <Richieste /> },
          { path: 'direttivo/soci', element: <Soci /> },
          { path: 'direttivo/uscite', element: <GestioneUscite /> },
          { path: 'direttivo/contenuti', element: <Contenuti /> },
          { path: 'direttivo/pagine', element: <PagineSito /> },
          // statistiche e assistente si scaricano a parte, solo quando il direttivo li apre (change strumenti-direttivo)
          {
            path: 'direttivo/statistiche',
            lazy: () => import('./pagine/area/Statistiche').then((m) => ({ Component: m.Statistiche })),
          },
          {
            path: 'direttivo/prossima-uscita',
            lazy: () => import('./pagine/area/Statistiche').then((m) => ({ Component: m.ProssimaUscita })),
          },
          {
            path: 'direttivo/registro',
            lazy: () => import('./pagine/area/Registro').then((m) => ({ Component: m.Registro })),
          },
          { path: 'direttivo/foglio-soci', element: <FoglioSoci /> },
          { path: 'direttivo/consumi', element: <Consumi /> },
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
];

// L'anteprima (npm run build:anteprima) è fatta di soli file statici: gli indirizzi stanno dopo il #
// e le chiamate alle API le risponde un server finto in memoria.
const ANTEPRIMA = import.meta.env.MODE === 'anteprima';

avviaTema();

function monta() {
  const router = ANTEPRIMA ? createHashRouter(rotte) : createBrowserRouter(rotte);
  const radice = document.getElementById('radice');
  if (radice)
    createRoot(radice).render(
      <StrictMode>
        <QueryClientProvider client={client}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </StrictMode>,
    );
}

if (ANTEPRIMA)
  void import('./anteprima/server').then((m) => {
    m.avviaAnteprima();
    monta();
  });
else {
  monta();
  registraServiceWorker();
}
