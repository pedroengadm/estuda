import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  IconeAdmin,
  IconeAjuda,
  IconeAlvo,
  IconeGrafico,
  IconePlaylist,
  IconeProva,
  IconeSetaDireita,
  IconeUsuario,
} from "@/components/icons";
import { getPapel } from "@/lib/queries";

export const metadata: Metadata = { title: "Mais" };

type ItemMais = {
  href: string;
  rotulo: string;
  descricao: string;
  Icone: (props: { className?: string }) => ReactNode;
};

const ITENS_BASE: ItemMais[] = [
  {
    href: "/mais/simulados",
    rotulo: "Simulados",
    descricao: "Provas por ano e simulado misto para estudar com calma.",
    Icone: IconeProva,
  },
  {
    href: "/mais/estudo-complementar",
    rotulo: "Estudo complementar",
    descricao: "Playlists públicas do YouTube por área do edital.",
    Icone: IconePlaylist,
  },
  {
    href: "/desempenho",
    rotulo: "Desempenho",
    descricao: "Aproveitamento, ofensiva e estatísticas de estudo.",
    Icone: IconeGrafico,
  },
  {
    href: "/mais/raio-x",
    rotulo: "Raio-X PMBA",
    descricao: "Nível estimado de preparação e prioridades de estudo.",
    Icone: IconeAlvo,
  },
  {
    href: "/perfil",
    rotulo: "Perfil",
    descricao: "Seus dados, concurso e cargo.",
    Icone: IconeUsuario,
  },
  {
    href: "/mais/sugestoes",
    rotulo: "Como podemos melhorar?",
    descricao: "Envie uma sugestão, relate um erro ou problema.",
    Icone: IconeAjuda,
  },
];

function CartaoMais({ href, rotulo, descricao, Icone }: ItemMais) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 rounded-3xl bg-white p-5 shadow-sm shadow-slate-200/70 transition hover:bg-blue-50/40 active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-blue-50 text-blue-700">
        <Icone className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold text-slate-900">{rotulo}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-slate-600">{descricao}</span>
      </span>
      <IconeSetaDireita className="h-5 w-5 shrink-0 text-slate-500" />
    </Link>
  );
}

export default async function MaisPage() {
  const papel = await getPapel();
  const itens: ItemMais[] =
    papel === "admin"
      ? [
          ...ITENS_BASE.slice(0, -1),
          {
            href: "/admin",
            rotulo: "Admin",
            descricao: "Questões, materiais, planos e alunos.",
            Icone: IconeAdmin,
          },
          ITENS_BASE[ITENS_BASE.length - 1],
        ]
      : ITENS_BASE;

  return (
    <div className="animate-fade-up space-y-5">
      <section>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Mais</h1>
        <p className="mt-1 text-sm text-slate-600">Outras áreas do app.</p>
      </section>

      <div className="space-y-3">
        {itens.map((item) => (
          <CartaoMais key={item.href} {...item} />
        ))}
      </div>
    </div>
  );
}
