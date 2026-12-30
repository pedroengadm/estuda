"use client";

import { useMemo, useState } from "react";
import { IconeLinkExterno, IconePlaylist } from "@/components/icons";
import {
  AREAS_PLAYLISTS_RECOMENDADAS,
  PLAYLISTS_VERIFICADAS_EM,
  TOTAL_PLAYLISTS_RECOMENDADAS,
  urlPlaylist,
} from "@/lib/playlists";

function formatarDataIso(iso: string): string {
  const [ano, mes, dia] = iso.split("-");
  if (!ano || !mes || !dia) return iso;
  return `${dia}/${mes}/${ano}`;
}

const CHIP_BASE =
  "min-h-10 shrink-0 rounded-full border px-3.5 py-2 text-xs font-bold transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]";

/** Curadoria estática de playlists públicas: apenas links externos, sem incorporar mídia. */
export function PlaylistsRecomendadas() {
  const [areaSelecionada, setAreaSelecionada] = useState<string>("todas");

  const areasFiltradas = useMemo(
    () =>
      areaSelecionada === "todas"
        ? AREAS_PLAYLISTS_RECOMENDADAS
        : AREAS_PLAYLISTS_RECOMENDADAS.filter((area) => area.id === areaSelecionada),
    [areaSelecionada],
  );
  const areaAtual =
    areaSelecionada === "todas"
      ? null
      : (AREAS_PLAYLISTS_RECOMENDADAS.find((area) => area.id === areaSelecionada) ?? null);
  const totalExibido = areasFiltradas.reduce((total, area) => total + area.playlists.length, 0);

  return (
    <section
      id="playlists-recomendadas"
      aria-labelledby="titulo-playlists-recomendadas"
      className="space-y-4"
    >
      <div className="rounded-[28px] border border-white/10 bg-[#0b1628] p-5 text-white shadow-[0_14px_35px_rgba(0,0,0,0.2)]">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#17263f] text-[#ffd21f]">
            <IconePlaylist className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#ffd21f]">
              Curadoria por área
            </p>
            <h2
              id="titulo-playlists-recomendadas"
              className="mt-1 text-xl font-extrabold leading-tight tracking-[-0.02em] text-white"
            >
              Playlists recomendadas para estudar
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#9fb0c8]">
              Curadoria de playlists públicas do YouTube organizada pelas áreas do edital.{" "}
              {TOTAL_PLAYLISTS_RECOMENDADAS} indicações, com links que abrem o YouTube em uma nova
              aba.
            </p>
          </div>
        </div>
      </div>

      <p
        role="note"
        className="rounded-2xl border border-[#ffd21f]/20 bg-[#ffd21f]/[0.06] px-4 py-3 text-xs leading-relaxed text-[#cbd5e1]"
      >
        <strong className="font-extrabold text-[#ffe58a]">Aviso:</strong> as playlists são de canais
        externos do YouTube e pertencem aos respectivos criadores; não foram produzidas nem
        aprovadas pela plataforma, e não há parceria com os canais. Os links são públicos, mas as
        playlists podem ser alteradas ou removidas a qualquer momento. São recursos complementares,
        sem garantia de cobertura total do edital: consulte sempre o edital oficial.
      </p>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-1">
          <p id="filtro-playlists-label" className="text-xs font-bold uppercase tracking-[0.12em] text-[#cbd5e1]">
            Filtrar por área
          </p>
          <p aria-live="polite" className="text-[11px] font-semibold text-[#9fb0c8]">
            {areaAtual
              ? `${areaAtual.nome} · ${totalExibido} ${totalExibido === 1 ? "playlist" : "playlists"}`
              : `Todas as áreas · ${totalExibido} playlists`}
          </p>
        </div>

        <div
          role="group"
          aria-labelledby="filtro-playlists-label"
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0 [&::-webkit-scrollbar]:hidden"
        >
          <button
            type="button"
            aria-pressed={areaSelecionada === "todas"}
            onClick={() => setAreaSelecionada("todas")}
            className={`${CHIP_BASE} ${
              areaSelecionada === "todas"
                ? "border-[#ffd21f] bg-[#ffd21f] text-[#08101f]"
                : "border-white/10 bg-[#0b1628] text-[#cbd5e1] hover:border-[#ffd21f]/50 hover:text-white"
            }`}
          >
            Todas
          </button>
          {AREAS_PLAYLISTS_RECOMENDADAS.map((area) => {
            const ativa = areaSelecionada === area.id;
            return (
              <button
                key={area.id}
                type="button"
                aria-pressed={ativa}
                onClick={() => setAreaSelecionada(area.id)}
                className={`${CHIP_BASE} ${
                  ativa
                    ? "border-[#ffd21f] bg-[#ffd21f] text-[#08101f]"
                    : "border-white/10 bg-[#0b1628] text-[#cbd5e1] hover:border-[#ffd21f]/50 hover:text-white"
                }`}
              >
                {area.nome}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4">
        {areasFiltradas.map((area) => (
          <section
            key={area.id}
            aria-labelledby={`playlist-area-${area.id}`}
            className="space-y-2"
          >
            <div className="flex items-baseline justify-between gap-3 px-1">
              <h3
                id={`playlist-area-${area.id}`}
                className="text-sm font-extrabold tracking-[-0.01em] text-white"
              >
                {area.nome}
              </h3>
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-[0.12em] text-[#9fb0c8]">
                {area.playlists.length === 1 ? "1 playlist" : `${area.playlists.length} playlists`}
              </span>
            </div>

            <ul className="space-y-2.5">
              {area.playlists.map((playlist) => (
                <li key={playlist.youtubeId}>
                  <a
                    href={urlPlaylist(playlist.youtubeId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block rounded-[22px] border border-white/10 bg-[#0d1b30] p-4 shadow-[0_10px_24px_rgba(0,0,0,0.16)] transition hover:border-[#ffd21f]/50 hover:bg-[#101f35] active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd21f]"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block text-[15px] font-extrabold leading-snug tracking-[-0.01em] text-white">
                          {playlist.titulo}
                        </span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="inline-flex items-center rounded-full bg-[#17263f] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#ffd21f]">
                            {area.nome}
                          </span>
                          <span className="text-[11px] leading-snug text-[#9fb0c8]">
                            Canal:{" "}
                            <strong className="font-bold text-[#e2e8f0]">{playlist.canal}</strong>
                          </span>
                        </span>
                      </span>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#17263f] text-[#ffd21f] transition group-hover:bg-[#ffd21f] group-hover:text-[#08101f]">
                        <IconeLinkExterno className="h-4 w-4" />
                      </span>
                    </span>
                    <span className="mt-2.5 block text-xs leading-relaxed text-[#cbd5e1]">
                      {playlist.descricao}
                    </span>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#ffd21f]">
                      Abrir playlist no YouTube
                      <span aria-hidden="true">↗</span>
                      <span className="sr-only"> (abre em nova aba)</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="px-1 text-[11px] leading-relaxed text-[#8fa1ba]">
        Links públicos conferidos em {formatarDataIso(PLAYLISTS_VERIFICADAS_EM)}. Se uma playlist
        sair do ar ou mudar de conteúdo, remova-a desta lista.
      </p>
    </section>
  );
}
