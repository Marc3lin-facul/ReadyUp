import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  User,
  GameType,
  UserGameProfile,
  ReputationBadgeType,
  SoloStatus,
} from '../types';

interface SignUpInput {
  name: string;
  email: string;
  password: string;
  defaultTag?: string;
}

interface AuthContextData {
  user: User | null;
  allUsers: User[];
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (data: SignUpInput) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updated: Partial<User>) => Promise<void>;
  saveGameProfile: (gameProfile: UserGameProfile) => Promise<void>;
  removeGameProfile: (game: GameType) => Promise<void>;
  updateSoloStatus: (soloStatus: SoloStatus) => Promise<void>;
  toggleFollow: (targetUserId: string) => Promise<void>;
  endorseUser: (targetUserId: string, badges: ReputationBadgeType[]) => Promise<void>;
  getUserById: (targetUserId: string) => User | undefined;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

const SESSION_KEY = '@ReadyUp:session_v2';
const USERS_DB_KEY = '@ReadyUp:users_v2';

const DEFAULT_REPUTATION: Record<ReputationBadgeType, number> = {
  'Boa Call': 0,
  'Sem Tilt': 0,
  'Trabalho em Equipe': 0,
  Pontual: 0,
};

const SEED_USERS: User[] = [
  {
    id: 'user-demo-1',
    name: 'Marcelo',
    email: 'teste@readyup.com',
    password: '123456',
    bio: 'Jogando ranqueadas à noite. Foco em comunicação limpa e subida de elo.',
    defaultTag: 'Marcelo#BR1',
    bannerUrl:
      'https://media.valorant-api.com/playercards/9fb348bc-41a0-91ad-8a3e-818035c4e561/wideart.png',
    followingIds: ['user-other-1'],
    followersCount: 14,
    reputation: { 'Boa Call': 8, 'Sem Tilt': 11, 'Trabalho em Equipe': 9, Pontual: 6 },
    soloStatus: {
      active: false,
      game: 'Valorant',
      role: 'Controlador',
      note: 'Pronto para completar 5-stack!',
      updatedAt: new Date().toISOString(),
    },
    gameProfiles: {
      Valorant: {
        game: 'Valorant',
        gamerTag: 'Marcelo#BR1',
        rank: 'Platina',
        rankIcon:
          'https://media.valorant-api.com/competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04/17/largeicon.png',
        favoriteCharacters: [
          {
            id: 'omen',
            name: 'Omen',
            icon: 'https://media.valorant-api.com/agents/8e253930-4c05-31dd-1b6c-968525494517/displayicon.png',
          },
        ],
      },
      'League of Legends': {
        game: 'League of Legends',
        gamerTag: 'Marcelo#LOL',
        rank: 'Esmeralda',
        rankIcon:'https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests/emerald.png',
        favoriteCharacters: [],
      },
    },
  },
  {
    id: 'user-other-1',
    name: 'LucasVLR',
    email: 'lucas@readyup.com',
    bio: 'IGL e iniciador no Valorant. Sempre fechando party fechada.',
    defaultTag: 'LucasVLR#7741',
    bannerUrl:
      'https://media.valorant-api.com/playercards/efaf392c-412d-d44f-4413-dd9596244235/wideart.png',
    followingIds: [],
    followersCount: 32,
    reputation: { 'Boa Call': 19, 'Sem Tilt': 15, 'Trabalho em Equipe': 21, Pontual: 12 },
    gameProfiles: {
      Valorant: {
        game: 'Valorant',
        gamerTag: 'LucasVLR#7741',
        rank: 'Diamante',
        rankIcon:
          'https://media.valorant-api.com/competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04/20/largeicon.png',
        favoriteCharacters: [
          {
            id: 'sova',
            name: 'Sova',
            icon: 'https://media.valorant-api.com/agents/320b2a48-4d9b-a075-30f1-1f93a9b638fa/displayicon.png',
          },
        ],
      },
    },
  },
  {
    id: 'user-other-2',
    name: 'MinaMid',
    email: 'mina@readyup.com',
    bio: 'Main Mid/Sup no LoL e Mercy no Overwatch. Sem rage!',
    defaultTag: 'MinaMid#BR1',
    bannerUrl:
      'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Ahri_0.jpg',
    followingIds: [],
    followersCount: 27,
    reputation: { 'Boa Call': 10, 'Sem Tilt': 24, 'Trabalho em Equipe': 18, Pontual: 15 },
    soloStatus: {
      active: true,
      game: 'League of Legends',
      role: 'Suporte',
      note: 'Livre agora para Flex Ouro/Esmeralda',
      updatedAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
    },
    gameProfiles: {
      'League of Legends': {
        game: 'League of Legends',
        gamerTag: 'MinaMid#BR1',
        rank: 'Esmeralda',
        rankIcon:
          'https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/ranked-emblem/emblem-emerald.png',
        favoriteCharacters: [
          {
            id: 'Ahri',
            name: 'Ahri',
            icon: 'https://ddragon.leagueoflegends.com/cdn/16.24.1/img/champion/Ahri.png',
          },
        ],
      },
      Overwatch: {
        game: 'Overwatch',
        gamerTag: 'Mina#1942',
        rank: 'Diamante',
        favoriteCharacters: [],
      },
    },
  },
  {
    id: 'user-other-3',
    name: 'KaelR6',
    email: 'kael@readyup.com',
    bio: 'Suporte tático no Rainbow Six e Duelista no Valorant.',
    defaultTag: 'Ubi: Kael.IFRJ',
    followingIds: [],
    followersCount: 19,
    reputation: { 'Boa Call': 14, 'Sem Tilt': 9, 'Trabalho em Equipe': 16, Pontual: 11 },
    soloStatus: {
      active: true,
      game: 'Valorant',
      role: 'Duelista',
      note: 'Tenho mic, disponível para completar +1',
      updatedAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
    },
    gameProfiles: {
      'Rainbow Six': {
        game: 'Rainbow Six',
        gamerTag: 'Ubi: Kael.IFRJ',
        rank: 'Platina',
        favoriteCharacters: [],
      },
      Valorant: {
        game: 'Valorant',
        gamerTag: 'Kael#VLR',
        rank: 'Platina',
        rankIcon:
          'https://media.valorant-api.com/competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04/17/largeicon.png',
        favoriteCharacters: [],
      },
    },
  },
];

const SEED_BANNERS: Record<string, string> = {
  'user-demo-1':
    'https://media.valorant-api.com/playercards/9fb348bc-41a0-91ad-8a3e-818035c4e561/wideart.png',
  'user-other-1':
    'https://media.valorant-api.com/playercards/efaf392c-412d-d44f-4413-dd9596244235/wideart.png',
  'user-other-2':
    'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Ahri_0.jpg',
  'user-other-3':
    'https://media.valorant-api.com/playercards/9fb348bc-41a0-91ad-8a3e-818035c4e561/wideart.png',
};

function normalizeUser(raw: any): User {
  return {
    ...raw,
    bannerUrl: raw.bannerUrl || SEED_BANNERS[raw.id],
    defaultTag: raw.defaultTag || raw.gamerTag || '',
    followingIds: raw.followingIds || [],
    followersCount: typeof raw.followersCount === 'number' ? raw.followersCount : 0,
    reputation: { ...DEFAULT_REPUTATION, ...(raw.reputation || {}) },
    gameProfiles: raw.gameProfiles || {},
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>(SEED_USERS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoredData();
  }, []);

  async function loadStoredData() {
    try {
      const usersJson = await AsyncStorage.getItem(USERS_DB_KEY);
      let loadedUsers: User[] = SEED_USERS;

      if (!usersJson) {
        await AsyncStorage.setItem(USERS_DB_KEY, JSON.stringify(SEED_USERS));
      } else {
        loadedUsers = (JSON.parse(usersJson) as any[]).map(normalizeUser);
      }
      setAllUsers(loadedUsers);

      const storedUser = await AsyncStorage.getItem(SESSION_KEY);
      if (storedUser) {
        const parsed = normalizeUser(JSON.parse(storedUser));
        const synced = loadedUsers.find((u) => u.id === parsed.id) || parsed;
        const { password: _, ...safe } = synced;
        setUser(safe);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setIsLoading(false);
    }
  }

  async function persistUsers(nextUsers: User[], updatedCurrentUser?: User | null) {
    setAllUsers(nextUsers);
    await AsyncStorage.setItem(USERS_DB_KEY, JSON.stringify(nextUsers));

    if (updatedCurrentUser !== undefined) {
      if (updatedCurrentUser) {
        const { password: _, ...safe } = updatedCurrentUser;
        setUser(safe);
        await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(safe));
      } else {
        setUser(null);
        await AsyncStorage.removeItem(SESSION_KEY);
      }
    }
  }

  async function signIn(email: string, password: string) {
    const foundUser = allUsers.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );

    if (!foundUser) {
      throw new Error('E-mail ou senha inválidos.');
    }

    const { password: _, ...safeUser } = normalizeUser(foundUser);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    setUser(safeUser);
  }

  async function signUp(data: SignUpInput) {
    const exists = allUsers.some((u) => u.email.toLowerCase() === data.email.trim().toLowerCase());
    if (exists) {
      throw new Error('Este e-mail já está cadastrado.');
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      password: data.password,
      defaultTag: data.defaultTag?.trim() || '',
      followingIds: [],
      followersCount: 0,
      reputation: { ...DEFAULT_REPUTATION },
      gameProfiles: {},
    };

    const nextUsers = [...allUsers, newUser];
    await persistUsers(nextUsers, newUser);
  }

  async function signOut() {
    await AsyncStorage.removeItem(SESSION_KEY);
    setUser(null);
  }

  async function updateProfile(updated: Partial<User>) {
    if (!user) return;
    const nextCurrent = normalizeUser({ ...user, ...updated });
    const nextUsers = allUsers.map((u) => (u.id === user.id ? { ...u, ...updated } : u));
    await persistUsers(nextUsers, nextCurrent);
  }

  async function saveGameProfile(gameProfile: UserGameProfile) {
    if (!user) return;
    const nextGameProfiles = {
      ...user.gameProfiles,
      [gameProfile.game]: gameProfile,
    };
    await updateProfile({ gameProfiles: nextGameProfiles });
  }

  async function removeGameProfile(game: GameType) {
    if (!user) return;
    const nextGameProfiles = { ...user.gameProfiles };
    delete nextGameProfiles[game];
    await updateProfile({ gameProfiles: nextGameProfiles });
  }

  async function updateSoloStatus(soloStatus: SoloStatus) {
    await updateProfile({ soloStatus });
  }

  async function toggleFollow(targetUserId: string) {
    if (!user || user.id === targetUserId) return;
    const isFollowing = user.followingIds.includes(targetUserId);

    const nextFollowing = isFollowing
      ? user.followingIds.filter((id) => id !== targetUserId)
      : [...user.followingIds, targetUserId];

    const nextUsers = allUsers.map((u) => {
      if (u.id === user.id) {
        return { ...u, followingIds: nextFollowing };
      }
      if (u.id === targetUserId) {
        const delta = isFollowing ? -1 : 1;
        return { ...u, followersCount: Math.max(0, (u.followersCount || 0) + delta) };
      }
      return u;
    });

    const nextCurrent = { ...user, followingIds: nextFollowing };
    await persistUsers(nextUsers, nextCurrent);
  }

  async function endorseUser(targetUserId: string, badges: ReputationBadgeType[]) {
    if (!user || user.id === targetUserId || badges.length === 0) return;

    const nextUsers = allUsers.map((u) => {
      if (u.id !== targetUserId) return u;
      const nextRep = { ...DEFAULT_REPUTATION, ...(u.reputation || {}) };
      for (const b of badges) {
        nextRep[b] = (nextRep[b] || 0) + 1;
      }
      return { ...u, reputation: nextRep };
    });

    await persistUsers(nextUsers);
  }

  function getUserById(targetUserId: string): User | undefined {
    return allUsers.find((u) => u.id === targetUserId);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        allUsers,
        isLoading,
        signIn,
        signUp,
        signOut,
        updateProfile,
        saveGameProfile,
        removeGameProfile,
        updateSoloStatus,
        toggleFollow,
        endorseUser,
        getUserById,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);