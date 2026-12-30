import dados from "./playlists.json";

export type PlaylistRecomendada = {
  youtubeId: string;
  titulo: string;
  canal: string;
  descricao: string;
};

export type AreaPlaylists = {
  id: string;
  nome: string;
  playlists: PlaylistRecomendada[];
};

export const PLAYLISTS_VERIFICADAS_EM: string = dados.verificadoEm;

export const AREAS_PLAYLISTS_RECOMENDADAS: AreaPlaylists[] = dados.areas;

export const TOTAL_PLAYLISTS_RECOMENDADAS = AREAS_PLAYLISTS_RECOMENDADAS.reduce(
  (total, area) => total + area.playlists.length,
  0,
);

export function urlPlaylist(youtubeId: string): string {
  return `https://www.youtube.com/playlist?list=${encodeURIComponent(youtubeId)}`;
}
