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

/** Curadoria estática de playlists públicas: apenas links externos, sem incorporar mídia. */
export function PlaylistsRecomendadas() {
  return (
    <section
      id="playlists-recomendadas"
      aria-labelledby="titulo-playlists-recomendadas"
      className="space-y-3"
    >
      <div className="rounded-[28px] bg-[#08101f] p-5 text-[#fbf8f2] shadow-sm shadow-slate-900/15">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#162744] text-[#e4b94f]">
            <IconePlaylist className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#e4b94f]">
              Estudo complementar
            </p>
            <h2
              id="titulo-playlists-recomendadas"
              className="mt-1 text-xl font-extrabold leading-tight tracking-[-0.02em] text-[#fbf8f2]"
            >
              Playlists recomendadas para estudar
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#c7d0dd]">
              Curadoria de playlists públicas do YouTube organizada pelas áreas do edital.{" "}
              {TOTAL_PLAYLISTS_RECOMENDADAS} indicações, com links que abrem o YouTube em uma nova
              aba.
            </p>
          </div>
        </div>
      </div>

      <p
        role="note"
        className="rounded-2xl border border-[#e6ddcb] bg-[#fffdf8] px-4 py-3 text-[11px] leading-relaxed text-[#4f5b6e]"
      >
        <strong className="font-extrabold text-[#0b1220]">Aviso:</strong> as playlists são de
        canais externos do YouTube e pertencem aos respectivos criadores; não foram produzidas
        nem aprovadas pela plataforma, e não há parceria com os canais. Os links são públicos,
        mas as playlists podem ser alteradas ou removidas a qualquer momento. São recursos
        complementares, sem garantia de cobertura total do edital: consulte sempre o edital
        oficial.
      </p>

      <div className="space-y-4">
        {AREAS_PLAYLISTS_RECOMENDADAS.map((area) => (
          <section
            key={area.id}
            aria-labelledby={`playlist-area-${area.id}`}
            className="space-y-2"
          >
            <div className="flex items-baseline justify-between gap-3 px-1">
              <h3
                id={`playlist-area-${area.id}`}
                className="text-sm font-extrabold tracking-[-0.01em] text-[#0b1220]"
              >
                {area.nome}
              </h3>
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-[0.12em] text-[#667085]">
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
                    className="group block rounded-[22px] border border-[#0b1220]/10 bg-[#fffdf8] p-4 shadow-sm shadow-slate-200/60 transition hover:border-[#c79a2e] hover:bg-[#fffaf0] active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a77b18]"
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block text-[15px] font-extrabold leading-snug tracking-[-0.01em] text-[#0b1220]">
                          {playlist.titulo}
                        </span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="inline-flex items-center rounded-full bg-[#f3ead6] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#7d5c12]">
                            {area.nome}
                          </span>
                          <span className="text-[11px] leading-snug text-[#667085]">
                            Canal:{" "}
                            <strong className="font-bold text-[#384357]">{playlist.canal}</strong>
                          </span>
                        </span>
                      </span>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f3ead6] text-[#7d5c12] transition group-hover:bg-[#08101f] group-hover:text-[#e4b94f]">
                        <IconeLinkExterno className="h-4 w-4" />
                      </span>
                    </span>
                    <span className="mt-2.5 block text-xs leading-relaxed text-[#4f5b6e]">
                      {playlist.descricao}
                    </span>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#7d5c12]">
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

      <p className="px-1 text-[10px] leading-relaxed text-[#667085]">
        Links públicos conferidos em {formatarDataIso(PLAYLISTS_VERIFICADAS_EM)}. Se uma playlist
        sair do ar ou mudar de conteúdo, remova-a desta lista.
      </p>
    </section>
  );
}
