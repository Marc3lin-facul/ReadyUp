import AsyncStorage from '@react-native-async-storage/async-storage';
import { GameType } from '../types';
import { GAMES_CONFIG } from '../constants/games';

export interface GameCharacter {
  id: string;
  name: string;
  icon: string;
  role?: string;
}

export interface GameRank {
  name: string;
  icon?: string;
}

export interface GameAssets {
  characters: GameCharacter[];
  ranks: GameRank[];
}

const CACHE_PREFIX = '@ReadyUp:assets_v1_';

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchValorantAssets(): Promise<GameAssets> {
  const [agentsRes, tiersRes] = await Promise.all([
    fetchWithTimeout('https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=pt-BR'),
    fetchWithTimeout('https://valorant-api.com/v1/competitivetiers?language=pt-BR'),
  ]);

  if (!agentsRes.ok || !tiersRes.ok) {
    throw new Error('Falha ao buscar dados da API do Valorant.');
  }

  const agentsJson = await agentsRes.json();
  const tiersJson = await tiersRes.json();

  const characters: GameCharacter[] = (agentsJson.data || [])
    .filter((a: any) => a.displayIcon)
    .map((a: any) => ({
      id: a.uuid,
      name: a.displayName,
      icon: a.displayIcon,
      role: a.role?.displayName,
    }))
    .sort((a: GameCharacter, b: GameCharacter) => a.name.localeCompare(b.name));

  // Pega a tabela competitiva mais recente e filtra elos válidos (tier >= 3)
  const episodes = tiersJson.data || [];
  const latestEpisode = episodes[episodes.length - 1];
  const ranks: GameRank[] = (latestEpisode?.tiers || [])
    .filter((t: any) => t.tier >= 3 && t.largeIcon)
    .map((t: any) => ({
      name: t.tierName,
      icon: t.largeIcon,
    }));

  return {
    characters,
    ranks: ranks.length > 0 ? ranks : GAMES_CONFIG.Valorant.defaultRanks.map((name) => ({ name })),
  };
}

async function fetchLoLAssets(): Promise<GameAssets> {
  // Busca dinamicamente a versão mais recente do Data Dragon
  const versionsRes = await fetchWithTimeout('https://ddragon.leagueoflegends.com/api/versions.json');
  if (!versionsRes.ok) {
    throw new Error('Falha ao obter versão do League of Legends.');
  }
  const versions: string[] = await versionsRes.json();
  const latestVersion = versions[0] || '16.24.1';

  const champsRes = await fetchWithTimeout(
    `https://ddragon.leagueoflegends.com/cdn/${latestVersion}/data/pt_BR/champion.json`
  );
  if (!champsRes.ok) {
    throw new Error('Falha ao buscar campeões do League of Legends.');
  }

  const champsJson = await champsRes.json();
  const champValues = Object.values(champsJson.data || {}) as any[];

  const characters: GameCharacter[] = champValues
    .map((c) => ({
      id: c.id,
      name: c.name,
      icon: `https://ddragon.leagueoflegends.com/cdn/${latestVersion}/img/champion/${c.image.full}`,
      role: c.tags?.[0],
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const ranks: GameRank[] = GAMES_CONFIG['League of Legends'].defaultRanks.map((name) => ({ name }));

  return { characters, ranks };
}

async function fetchOverwatchAssets(): Promise<GameAssets> {
  const heroesRes = await fetchWithTimeout('https://overfast-api.tekrop.fr/heroes');
  if (!heroesRes.ok) {
    throw new Error('Falha ao buscar heróis do Overwatch.');
  }

  const heroesJson = await heroesRes.json();
  const roleMap: Record<string, string> = {
    tank: 'Tanque',
    damage: 'Dano (DPS)',
    support: 'Suporte',
  };

  const characters: GameCharacter[] = (heroesJson || [])
    .filter((h: any) => h.portrait)
    .map((h: any) => ({
      id: h.key,
      name: h.name,
      icon: h.portrait,
      role: roleMap[h.role] || h.role,
    }))
    .sort((a: GameCharacter, b: GameCharacter) => a.name.localeCompare(b.name));

  const ranks: GameRank[] = GAMES_CONFIG.Overwatch.defaultRanks.map((name) => ({ name }));

  return { characters, ranks };
}

function getRainbowSixAssets(): GameAssets {
  return {
    characters: [],
    ranks: GAMES_CONFIG['Rainbow Six'].defaultRanks.map((name) => ({ name })),
  };
}

export async function getGameAssets(game: GameType, forceRefresh = false): Promise<GameAssets> {
  const cacheKey = `${CACHE_PREFIX}${game}`;

  if (!forceRefresh) {
    const cached = await AsyncStorage.getItem(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }
  }

  try {
    let assets: GameAssets;

    switch (game) {
      case 'Valorant':
        assets = await fetchValorantAssets();
        break;
      case 'League of Legends':
        assets = await fetchLoLAssets();
        break;
      case 'Overwatch':
        assets = await fetchOverwatchAssets();
        break;
      case 'Rainbow Six':
      default:
        assets = getRainbowSixAssets();
        break;
    }

    await AsyncStorage.setItem(cacheKey, JSON.stringify(assets));
    return assets;
  } catch (error) {
    // Se falhar a rede e existir cache antigo, usa o cache como fallback
    const staleCache = await AsyncStorage.getItem(cacheKey);
    if (staleCache) {
      return JSON.parse(staleCache);
    }
    throw error;
  }
}