import AsyncStorage from '@react-native-async-storage/async-storage';
import { Candidate, ChatMessage, Lobby } from '../types';

const LOBBIES_KEY = '@ReadyUp:lobbies_v3';
export const LOBBY_TTL_MINUTES = 30;

export function isLobbyExpired(lobby: Lobby): boolean {
  if (!lobby.expiresAt) return false;
  return Date.now() >= new Date(lobby.expiresAt).getTime();
}

export function getRemainingMinutes(lobby: Lobby): number {
  if (!lobby.expiresAt) return LOBBY_TTL_MINUTES;
  const diffMs = new Date(lobby.expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / 60000));
}

const SEED_LOBBIES: Lobby[] = [
  {
    id: 'lobby-seed-1',
    creatorId: 'user-other-1',
    creatorName: 'LucasVLR',
    creatorTag: 'LucasVLR#7741',
    game: 'Valorant',
    title: 'Fechando 5-stack Platina/Diamante agora',
    rankRequired: 'Platina',
    roleNeeded: 'Controlador',
    rankIcon:
      'https://media.valorant-api.com/competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04/17/largeicon.png',
    currentPlayers: 4,
    maxPlayers: 5,
    tags: ['Mic Obrigatório', 'Sem Tilt', 'Tryhard'],
    status: 'open',
    createdAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() + 26 * 60 * 1000).toISOString(),
    candidates: [],
    endorsedUserIds: [],
    messages: [
      {
        id: 'msg-seed-1',
        senderId: 'user-other-1',
        senderName: 'LucasVLR',
        text: 'Estamos no lobby já, quem jogar de Omen ou Brimstone só chamar!',
        createdAt: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
      },
    ],
  },
  {
    id: 'lobby-seed-2',
    creatorId: 'user-other-2',
    creatorName: 'MinaMid',
    creatorTag: 'MinaMid#BR1',
    game: 'League of Legends',
    title: 'Flex Ranqueada Ouro/Esmeralda - Falta +1',
    rankRequired: 'Esmeralda',
    roleNeeded: 'Selva',
    rankIcon:
      'https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/ranked-emblem/emblem-emerald.png',
    currentPlayers: 4,
    maxPlayers: 5,
    tags: ['Call Ativa', 'Sem Tilt'],
    status: 'open',
    createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() + 18 * 60 * 1000).toISOString(),
    candidates: [],
    endorsedUserIds: [],
    messages: [],
  },
  {
    id: 'lobby-seed-3',
    creatorId: 'user-other-3',
    creatorName: 'KaelR6',
    creatorTag: 'Ubi: Kael.IFRJ',
    game: 'Rainbow Six',
    title: 'Ranked 4/5 procurando suporte / hard breacher',
    rankRequired: 'Platina',
    roleNeeded: 'Hard Breacher',
    currentPlayers: 4,
    maxPlayers: 5,
    tags: ['Mic Obrigatório', 'Call Ativa'],
    status: 'open',
    createdAt: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    expiresAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // Exemplo expirado
    candidates: [],
    endorsedUserIds: [],
    messages: [],
  },
];

export async function getLobbies(): Promise<Lobby[]> {
  const raw = await AsyncStorage.getItem(LOBBIES_KEY);
  let lobbies: Lobby[] = raw ? JSON.parse(raw) : SEED_LOBBIES;

  if (!raw) {
    await AsyncStorage.setItem(LOBBIES_KEY, JSON.stringify(SEED_LOBBIES));
  }

  // Lobbies ativos aparecem primeiro; lobbies expirados vão para o fim da fila
  return lobbies
    .map((l) => ({
      ...l,
      messages: l.messages || [],
      endorsedUserIds: l.endorsedUserIds || [],
      expiresAt:
        l.expiresAt ||
        new Date(new Date(l.createdAt).getTime() + LOBBY_TTL_MINUTES * 60000).toISOString(),
    }))
    .sort((a, b) => {
      const expA = isLobbyExpired(a) ? 1 : 0;
      const expB = isLobbyExpired(b) ? 1 : 0;
      if (expA !== expB) return expA - expB;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
}

export async function getLobbyById(id: string): Promise<Lobby | undefined> {
  const lobbies = await getLobbies();
  return lobbies.find((item) => item.id === id);
}

export async function createLobby(
  data: Omit<Lobby, 'id' | 'createdAt' | 'expiresAt' | 'status' | 'candidates' | 'messages' | 'endorsedUserIds'>
): Promise<Lobby> {
  const lobbies = await getLobbies();
  const now = Date.now();
  const newLobby: Lobby = {
    ...data,
    id: `lobby-${now}`,
    status: data.currentPlayers >= data.maxPlayers ? 'full' : 'open',
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + LOBBY_TTL_MINUTES * 60000).toISOString(),
    candidates: [],
    messages: [],
    endorsedUserIds: [],
  };

  const updated = [newLobby, ...lobbies];
  await AsyncStorage.setItem(LOBBIES_KEY, JSON.stringify(updated));
  return newLobby;
}

export async function updateLobby(id: string, updates: Partial<Lobby>): Promise<Lobby> {
  const lobbies = await getLobbies();
  let updatedLobby: Lobby | undefined;

  const next = lobbies.map((item) => {
    if (item.id === id) {
      updatedLobby = { ...item, ...updates };
      return updatedLobby;
    }
    return item;
  });

  if (!updatedLobby) {
    throw new Error('Lobby não encontrado.');
  }

  await AsyncStorage.setItem(LOBBIES_KEY, JSON.stringify(next));
  return updatedLobby;
}

export async function renewLobby(id: string): Promise<Lobby> {
  const now = Date.now();
  return updateLobby(id, {
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + LOBBY_TTL_MINUTES * 60000).toISOString(),
  });
}

export async function deleteLobby(id: string): Promise<void> {
  const lobbies = await getLobbies();
  const filtered = lobbies.filter((item) => item.id !== id);
  await AsyncStorage.setItem(LOBBIES_KEY, JSON.stringify(filtered));
}

export async function requestToJoinLobby(
  lobbyId: string,
  candidate: Omit<Candidate, 'status'>
): Promise<Lobby> {
  const lobby = await getLobbyById(lobbyId);
  if (!lobby) throw new Error('Lobby não encontrado.');

  const alreadyRequested = lobby.candidates.some((c) => c.userId === candidate.userId);
  if (alreadyRequested) {
    throw new Error('Você já solicitou entrada neste lobby.');
  }

  const nextCandidates: Candidate[] = [...lobby.candidates, { ...candidate, status: 'pending' }];
  return updateLobby(lobbyId, { candidates: nextCandidates });
}

export async function acceptCandidate(lobbyId: string, userId: string): Promise<Lobby> {
  const lobby = await getLobbyById(lobbyId);
  if (!lobby) throw new Error('Lobby não encontrado.');

  const nextCandidates = lobby.candidates.map((c) =>
    c.userId === userId ? { ...c, status: 'accepted' as const } : c
  );

  const nextPlayers = Math.min(lobby.maxPlayers, lobby.currentPlayers + 1);
  const nextStatus = nextPlayers >= lobby.maxPlayers ? 'full' : 'open';

  return updateLobby(lobbyId, {
    candidates: nextCandidates,
    currentPlayers: nextPlayers,
    status: nextStatus,
  });
}

export async function markUserEndorsedInLobby(lobbyId: string, targetUserId: string): Promise<Lobby> {
  const lobby = await getLobbyById(lobbyId);
  if (!lobby) throw new Error('Lobby não encontrado.');
  const nextEndorsed = Array.from(new Set([...(lobby.endorsedUserIds || []), targetUserId]));
  return updateLobby(lobbyId, { endorsedUserIds: nextEndorsed });
}

export async function sendLobbyMessage(
  lobbyId: string,
  senderId: string,
  senderName: string,
  text: string
): Promise<Lobby> {
  const lobby = await getLobbyById(lobbyId);
  if (!lobby) throw new Error('Lobby não encontrado.');

  const newMessage: ChatMessage = {
    id: `msg-${Date.now()}`,
    senderId,
    senderName,
    text: text.trim(),
    createdAt: new Date().toISOString(),
  };

  return updateLobby(lobbyId, {
    messages: [...(lobby.messages || []), newMessage],
  });
}