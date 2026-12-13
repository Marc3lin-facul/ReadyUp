import { GameType, ReputationBadgeType } from '../types';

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
    defaultRanks: [
      'Ferro',
      'Bronze',
      'Prata',
      'Ouro',
      'Platina',
      'Diamante',
      'Ascendente',
      'Imortal',
      'Radiante',
    ],
  },
  'League of Legends': {
    id: 'League of Legends',
    shortName: 'LoL (Flex)',
    color: '#0AC8B9',
    roles: ['Topo', 'Selva', 'Meio', 'Atirador', 'Suporte', 'Preencher'],
    defaultRanks: [
      'Ferro',
      'Bronze',
      'Prata',
      'Ouro',
      'Platina',
      'Esmeralda',
      'Diamante',
      'Mestre',
      'Grão-Mestre',
      'Desafiante',
    ],
  },
  Overwatch: {
    id: 'Overwatch',
    shortName: 'Overwatch 2',
    color: '#FA9C1E',
    roles: ['Tanque', 'Dano (DPS)', 'Suporte', 'Flex'],
    defaultRanks: [
      'Bronze',
      'Prata',
      'Ouro',
      'Platina',
      'Diamante',
      'Mestre',
      'Grão-Mestre',
      'Campeão',
    ],
  },
  'Rainbow Six': {
    id: 'Rainbow Six',
    shortName: 'Rainbow Six',
    color: '#3B82F6',
    roles: ['Entry Fragger', 'Hard Breacher', 'Suporte', 'Roamer', 'Âncora', 'Flex'],
    defaultRanks: [
      'Cobre',
      'Bronze',
      'Prata',
      'Ouro',
      'Platina',
      'Esmeralda',
      'Diamante',
      'Campeão',
    ],
  },
};

export const RANK_COLORS: Record<string, string> = {
  Cobre: '#B45309',
  Ferro: '#71717A',
  Bronze: '#CD7F32',
  Prata: '#CBD5E1',
  Ouro: '#FACC15',
  Platina: '#22D3EE',
  Esmeralda: '#10B981',
  Diamante: '#818CF8',
  Ascendente: '#34D399',
  Mestre: '#C084FC',
  Imortal: '#F43F5E',
  'Grão-Mestre': '#FB7185',
  Radiante: '#FEF08A',
  Desafiante: '#38BDF8',
  Campeão: '#F43F5E',
};

export const VIBE_TAGS = [
  'Mic Obrigatório',
  'Sem Tilt',
  'Tryhard',
  'Call Ativa',
  'Crossplay',
  'Subir Elo',
];

export const REPUTATION_BADGES: {
  id: ReputationBadgeType;
  icon: 'mic' | 'happy' | 'people' | 'time';
  color: string;
}[] = [
  { id: 'Boa Call', icon: 'mic', color: '#58A6FF' },
  { id: 'Sem Tilt', icon: 'happy', color: '#3FB950' },
  { id: 'Trabalho em Equipe', icon: 'people', color: '#D2A8FF' },
  { id: 'Pontual', icon: 'time', color: '#E3B341' },
];