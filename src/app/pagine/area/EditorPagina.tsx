import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useRef } from 'react';
import { Link, useParams } from 'react-router';
import type { Blocco } from '../../../shared/blocchi';
import { GUIDA, eGuida } from '../../../shared/guida';
import { api, messaggioDi } from '../../api';
import { rinfresca } from '../../query';
import { VistaPagina } from '../../componenti/BlocchiSito';
import { img } from '../../img';
import { EditorBlocchi, type StatoPagina } from './editor/EditorBlocchi';
import type { FunzioniStorico, VoceStorico } from './editor/storico';

// Editor di una pagina del sito (change pagine-modificabili, spec pagine-sito): bozza con versione, salvataggio
// automatico, anteprima e pubblicazione. Si carica a parte, solo quando il direttivo lo apre.

type BozzaPagina = {
  slug: string;
  titolo: string;
  di_base: boolean;
  blocchi: Blocco[];
  pubblicati: Blocco[] | null;
  modifiche: boolean;
  mai_pubblicata: boolean;
  versione: number;
  in_modifica: { nome: string; minuti: number } | null;
};
const VOCI_MENU = ['Eventi', 'Associazione', 'Convenzioni', 'FAQ', 'Contatti'];

/** Barra del sito sopra la pagina, come la vedono i visitatori (solo disegno, i link non portano via). */
export function TestataSito() {
  return (
    <div className="ed-testata" aria-hidden="true">
      <img src={img('marchio-bianco.png')} alt="" />
      <span className="ed-testata-voci">
        {VOCI_MENU.map((v) => (
          <span key={v}>{v}</span>
        ))}
      </span>
    </div>
  );
}

export function EditorPagina() {
  const { slug = '' } = useParams();
  const q = useQuery({
    queryKey: ['bozza-pagina', slug],
    queryFn: () => api<BozzaPagina>(`/api/admin/pagine-sito/${encodeURIComponent(slug)}/bozza`),
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
  if (q.isError)
    return (
      <div className="card">
        <p className="msg err">{messaggioDi(q.error)}</p>
        <Link className="btn sec pic" to="/area/direttivo/pagine">
          ← Pagine del sito
        </Link>
      </div>
    );
  if (!q.data) return <div className="card vuoto-msg">Carico la pagina…</div>;
  return <Tela key={slug} d={q.data} />;
}

function Tela({ d }: { d: BozzaPagina }) {
  const qc = useQueryClient();
  // versione letta dal server: cresce a ogni salvataggio, serve per accorgersi delle modifiche di altri
  const versione = useRef(d.versione);
  const stato: StatoPagina = d.mai_pubblicata ? 'bozza' : d.modifiche ? 'modifiche' : 'pubblicata';
  // le versioni della guida per la prima uscita si vedono tutte su /prima-uscita (change guida-prima-uscita)
  const pubblico = eGuida(d.slug) ? GUIDA : d.slug;
  const aggiorna = async () => {
    await rinfresca(`/api/pagine/${pubblico}`, '/api/menu');
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['admin', 'pagine-sito'] }),
      qc.invalidateQueries({ queryKey: ['pagina-sito', pubblico] }),
      qc.invalidateQueries({ queryKey: ['menu'] }),
    ]);
  };
  const rileggi = async () => {
    const n = await api<BozzaPagina>(`/api/admin/pagine-sito/${d.slug}/bozza`);
    versione.current = n.versione;
    return n.blocchi;
  };
  const storico = useMemo<FunzioniStorico>(
    () => ({
      elenco: () => api<VoceStorico[]>(`/api/admin/pagine-sito/${d.slug}/versioni`),
      leggi: async (id) => (await api<{ blocchi: Blocco[] }>(`/api/admin/versioni/${id}`)).blocchi,
      ripristina: async (id) => {
        const r = await api<{ versione: number; blocchi: Blocco[] }>(`/api/admin/versioni/${id}/ripristina`, {
          method: 'POST',
          body: { versione: versione.current },
        });
        versione.current = r.versione;
        void qc.invalidateQueries({ queryKey: ['admin', 'pagine-sito'] });
        return r.blocchi;
      },
    }),
    [d.slug, qc],
  );
  return (
    <EditorBlocchi
      chiave={'pagina:' + d.slug}
      storico={storico}
      inModifica={d.in_modifica}
      titolo={d.titolo}
      indietro={{ a: '/area/direttivo/pagine', testo: 'Pagine' }}
      sito
      iniziali={d.blocchi}
      pubblicati={d.mai_pubblicata ? null : d.pubblicati}
      statoIniziale={stato}
      messaggioIniziale="Scegli un blocco per modificarlo. Le modifiche si salvano da sole: i visitatori le vedono solo quando premi Pubblica."
      salva={async (blocchi) => {
        const r = await api<{ versione: number; modifiche: boolean }>(`/api/admin/pagine-sito/${d.slug}/bozza`, {
          method: 'PUT',
          body: { blocchi, versione: versione.current },
        });
        versione.current = r.versione;
        void qc.invalidateQueries({ queryKey: ['admin', 'pagine-sito'] });
        return r;
      }}
      pubblica={async (nota, blocchi) => {
        const r = await api<{ versione: number }>(`/api/admin/pagine-sito/${d.slug}/pubblica`, {
          method: 'POST',
          body: { versione: versione.current, nota, blocchi },
        });
        versione.current = r.versione;
        await aggiorna();
      }}
      scarta={
        d.mai_pubblicata
          ? undefined
          : async () => {
              await api(`/api/admin/pagine-sito/${d.slug}/scarta`, {
                method: 'POST',
                body: { versione: versione.current },
              });
              return rileggi();
            }
      }
      originale={
        d.di_base
          ? async () => {
              await api(`/api/admin/pagine-sito/${d.slug}/originale`, {
                method: 'POST',
                body: { versione: versione.current },
              });
              return rileggi();
            }
          : undefined
      }
      testata={<TestataSito />}
      anteprima={(blocchi) => (
        <>
          <TestataSito />
          <VistaPagina blocchi={blocchi} />
        </>
      )}
    />
  );
}
