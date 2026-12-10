import AsyncStorage from '@react-native-async-storage/async-storage';
import { Candidate, Lobby } from '../types';

const LOBBIES_KEY = '@ReadyUp:lobbies_v1';

// Dados iniciais para o feed já abrir populado na primeira execução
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
    characterName: 'Omen',
    characterIcon: 'https://media.valorant-api.com/agents/8e253930-4c05-31dd-1b6c-968525494517/displayicon.png',
    rankIcon: 'https://media.valorant-api.com/competitivetiers/03621f52-342b-cf4e-4f86-9350a49c6d04/15/largeicon.png',
    currentPlayers: 4,
    maxPlayers: 5,
    tags: ['Mic Obrigatório', 'Sem Tilt', 'Tryhard'],
    status: 'open',
    createdAt: new Date(Date.now() - 4 * 60 * 1000).toISOString(), // Há 4 min
    candidates: [],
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
    characterName: 'Lee Sin',
    characterIcon: 'https://ddragon.leagueoflegends.com/cdn/16.24.1/img/champion/LeeSin.png',
    currentPlayers: 4,
    maxPlayers: 5,
    tags: ['Comunicação Call', 'Sem Tilt'],
    status: 'open',
    createdAt: new Date(Date.now() - 11 * 60 * 1000).toISOString(), // Há 11 min
    candidates: [],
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
    tags: ['Mic Obrigatório', 'Comunicação Call'],
    status: 'open',
    createdAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(), // Há 18 min
    candidates: [],
  },
];

// READ ALL
export async function getLobbies(): Promise<Lobby[]> {
  const raw = await AsyncStorage.getItem(LOBBIES_KEY);
  if (!raw) {
    await AsyncStorage.setItem(LOBBIES_KEY, JSON.stringify(SEED_LOBBIES));
    return SEED_LOBBIES;
  }
  const lobbies: Lobby[] = JSON.parse(raw);
  return lobbies.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

// READ ONE
export async function getLobbyById(id: string): Promise<Lobby | undefined> {
  const lobbies = await getLobbies();
  return lobbies.find((item) => item.id === id);
}

// CREATE
export async function createLobby(
  data: Omit<Lobby, 'id' | 'createdAt' | 'status' | 'candidates'>
): Promise<Lobby> {
  const lobbies = await getLobbies();
  const newLobby: Lobby = {
    ...data,
    id: `lobby-${Date.now()}`,
    status: data.currentPlayers >= data.maxPlayers ? 'full' : 'open',
    createdAt: new Date().toISOString(),
    candidates: [],
  };

  const updated = [newLobby, ...lobbies];
  await AsyncStorage.setItem(LOBBIES_KEY, JSON.stringify(updated));
  return newLobby;
}

// UPDATE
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

// DELETE
export async function deleteLobby(id: string): Promise<void> {
  const lobbies = await getLobbies();
  const filtered = lobbies.filter((item) => item.id !== id);
  await AsyncStorage.setItem(LOBBIES_KEY, JSON.stringify(filtered));
}

// PEDIR VAGA (+1)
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

  const nextCandidates: Candidate[] = [
    ...lobby.candidates,
    { ...candidate, status: 'pending' },
  ];

  return updateLobby(lobbyId, { candidates: nextCandidates });
}

// ACEITAR CANDIDATO NO LOBBY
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