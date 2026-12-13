export type GameType = 'Valorant' | 'League of Legends' | 'Overwatch' | 'Rainbow Six';

export type ReputationBadgeType =
  | 'Boa Call'
  | 'Sem Tilt'
  | 'Trabalho em Equipe'
  | 'Pontual';

export interface FavoriteCharacter {
  id: string;
  name: string;
  icon: string;
}

export interface UserGameProfile {
  game: GameType;
  gamerTag: string;
  rank: string;
  rankIcon?: string;
  favoriteCharacters: FavoriteCharacter[];
}

export interface SoloStatus {
  active: boolean;
  game: GameType;
  role: string;
  note?: string;
  updatedAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  bio?: string;
  defaultTag?: string;
  avatarUri?: string;
  bannerUrl?: string;
  followingIds: string[];
  followersCount: number;
  reputation: Record<ReputationBadgeType, number>;
  soloStatus?: SoloStatus;
  gameProfiles: Partial<Record<GameType, UserGameProfile>>;
}

export interface Candidate {
  userId: string;
  userName: string;
  gamerTag: string;
  rank?: string;
  favoriteCharacters?: string[];
  status: 'pending' | 'accepted';
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export interface Lobby {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorTag: string;
  game: GameType;
  title: string;
  rankRequired: string;
  roleNeeded: string;
  rankIcon?: string;
  currentPlayers: number;
  maxPlayers: number;
  tags: string[];
  status: 'open' | 'full';
  createdAt: string;
  expiresAt: string;
  candidates: Candidate[];
  messages: ChatMessage[];
  endorsedUserIds: string[];
}