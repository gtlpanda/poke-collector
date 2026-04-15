export interface CardPrices {
  low?: number | null;
  mid?: number | null;
  high?: number | null;
  market?: number | null;
  directLow?: number | null;
}

export interface TcgPlayerData {
  url?: string;
  updatedAt?: string;
  prices?: CardPrices;
}

export interface PokemonCard {
  id: string;
  name: string;
  number: string;
  rarity: string;
  imageSmall: string;
  imageLarge: string;
  setId: string;
  setName: string;
  artist?: string;
  types?: string[];
  supertype: string;
  hp?: string;
  tcgplayer?: TcgPlayerData;
}

export interface SetInfo {
  id: string;
  name: string;
  series: string;
  releaseDate: string;
  total: number;
  images: {
    symbol: string;
    logo: string;
  };
}

export type RarityFilter = "all" | string;
