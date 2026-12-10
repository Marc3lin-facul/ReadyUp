import { GameType } from '../types';

export interface GameConfig {
  id: GameType;
  shortName: string;
  color: string;
  roles: string[];
  defaultRanks: string[];
}

export const GAMES_CONFIG: Record<GameType, GameConfig> = {
  Valorant: {
    id: 'Valorant',
    shortName: 'Valorant',
    color: '#FF4655',
    roles: ['Duelista', 'Controlador', 'Iniciador', 'Sentinela', 'Flex'],
    defaultRanks: ['Ferro', 'Bronze', 'Prata', 'Ouro', 'Platina', 'Diamante', 'Ascendente', 'Imortal'],
  },
  'League of Legends': {
    id: 'League of Legends',
    shortName: 'LoL (Flex)',
    color: '#0AC8B9',
    roles: ['Topo', 'Selva', 'Meio', 'Atirador', 'Suporte', 'Preencher'],
    defaultRanks: ['Ferro', 'Bronze', 'Prata', 'Ouro', 'Platina', 'Esmeralda', 'Diamante', 'Mestre+'],
  },
  Overwatch: {
    id: 'Overwatch',
    shortName: 'Overwatch 2',
    color: '#FA9C1E',
    roles: ['Tanque', 'Dano (DPS)', 'Suporte', 'Flex'],
    defaultRanks: ['Bronze', 'Prata', 'Ouro', 'Platina', 'Diamante', 'Mestre', 'Grão-Mestre'],
  },
  'Rainbow Six': {
    id: 'Rainbow Six',
    shortName: 'Rainbow Six',
    color: '#3B82F6',
    roles: ['Entry Fragger', 'Hard Breacher', 'Suporte', 'Roamer', 'Âncora', 'Flex'],
    defaultRanks: ['Cobre', 'Bronze', 'Prata', 'Ouro', 'Platina', 'Esmeralda', 'Diamante', 'Campeão'],
  },
};

export const VIBE_TAGS = [
  'Mic Obrigatório',
  'Sem Tilt',
  'Tryhard',
  'Comunicação Call',
  'Crossplay',
  'Foco em Subir Elo',
];