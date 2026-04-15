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

export interface User {
  id: number;
  email: string;
  username: string;
  passwordHash: string;
  createdAt: string;
  isPublic: boolean;
}

export interface SafeUser {
  id: number;
  email: string;
  username: string;
  createdAt: string;
  isPublic: boolean;
}

export type CardStatus = "owned" | "wishlist";

export interface UserCard {
  userId: number;
  cardId: string;
  status: CardStatus;
  createdAt: string;
}

export interface Binder {
  id: number;
  userId: number;
  slug: string;
  name: string;
  description?: string;
  isPublic: boolean;
  createdAt: string;
}

export interface BinderCard {
  binderId: number;
  cardId: string;
  position: number;
}

export interface BinderWithCards extends Binder {
  username?: string;
  cards: { cardId: string; position: number }[];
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
