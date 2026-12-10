export type GameType = 'Valorant' | 'League of Legends' | 'Overwatch' | 'Rainbow Six';

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  gamerTag: string; // Ex: Player#BR1 ou Discord
  favoriteGame: GameType;
  avatarUri?: string;
}

export interface Candidate {
  userId: string;
  userName: string;
  gamerTag: string;
  status: 'pending' | 'accepted';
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
  characterName?: string;
  characterIcon?: string;
  rankIcon?: string;
  currentPlayers: number; // Ex: 4
  maxPlayers: number;     // Ex: 5
  tags: string[];         // Ex: ['Mic Obrigatório', 'Sem Tilt']
  status: 'open' | 'full';
  createdAt: string;
  candidates: Candidate[];
}