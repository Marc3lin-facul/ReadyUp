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

export interface ProfileBannerOption {
  id: string;
  label: string;
  url: string;
}

const CACHE_PREFIX = '@ReadyUp:assets_v3_';
const BANNERS_CACHE_KEY = '@ReadyUp:profile_banners_v1';

async function fetchWithTimeout(url: string, timeoutMs = 8000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function normalizeGeneralRankName(rawName: string): string {
  const cleaned = rawName.replace(/\s+(1|2|3|4|I|II|III|IV)$/i, '').trim();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

async function fetchValorantAssets(): Promise<GameAssets> {
  const [agentsRes, tiersRes] = await Promise.all([
    fetchWithTimeout('https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=pt-BR'),
    fetchWithTimeout('https://valorant-api.com/v1/competitivetiers?language=pt-BR'),
  ]);

  if (!agentsRes.ok || !tiersRes.ok) {
    throw new Error('Falha ao buscar dados do Valorant.');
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

  const episodes = tiersJson.data || [];
  const latestEpisode = episodes[episodes.length - 1];
  const rankMap = new Map<string, GameRank>();

  for (const t of latestEpisode?.tiers || []) {
    if (t.tier >= 3 && t.largeIcon && t.tierName) {
      const generalName = normalizeGeneralRankName(t.tierName);
      rankMap.set(generalName, {
        name: generalName,
        icon: t.largeIcon,
      });
    }
  }

  const ranks = Array.from(rankMap.values());

  return {
    characters,
    ranks: ranks.length > 0 ? ranks : GAMES_CONFIG.Valorant.defaultRanks.map((name) => ({ name })),
  };
}

async function fetchLoLAssets(): Promise<GameAssets> {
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

  // Brasões compactos (sem borda transparente excessiva)
  const miniCrestBase =
    'https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-mini-crests';

  const ranks: GameRank[] = [
    { name: 'Ferro', icon: `${miniCrestBase}/iron.png` },
    { name: 'Bronze', icon: `${miniCrestBase}/bronze.png` },
    { name: 'Prata', icon: `${miniCrestBase}/silver.png` },
    { name: 'Ouro', icon: `${miniCrestBase}/gold.png` },
    { name: 'Platina', icon: `${miniCrestBase}/platinum.png` },
    { name: 'Esmeralda', icon: `${miniCrestBase}/emerald.png` },
    { name: 'Diamante', icon: `${miniCrestBase}/diamond.png` },
    { name: 'Mestre', icon: `${miniCrestBase}/master.png` },
    { name: 'Grão-Mestre', icon: `${miniCrestBase}/grandmaster.png` },
    { name: 'Desafiante', icon: `${miniCrestBase}/challenger.png` },
  ];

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

  const owRankBase = 'https://d1u1mce87gyfbn.cloudfront.net/game/rank-icons';
  const ranks: GameRank[] = [
    { name: 'Bronze', icon: `${owRankBase}/rank-BronzeTier.png` },
    { name: 'Prata', icon: `${owRankBase}/rank-SilverTier.png` },
    { name: 'Ouro', icon: `${owRankBase}/rank-GoldTier.png` },
    { name: 'Platina', icon: `${owRankBase}/rank-PlatinumTier.png` },
    { name: 'Diamante', icon: `${owRankBase}/rank-DiamondTier.png` },
    { name: 'Mestre', icon: `${owRankBase}/rank-MasterTier.png` },
    { name: 'Grão-Mestre', icon: `${owRankBase}/rank-GrandmasterTier.png` },
    { name: 'Campeão' },
  ];

  return { characters, ranks };
}

function getRainbowSixAssets(): GameAssets {
  const operators = [
    'Ash',
    'Thermite',
    'Sledge',
    'Thatcher',
    'Ace',
    'Hibana',
    'Buck',
    'Iana',
    'Zero',
    'Jäger',
    'Bandit',
    'Mute',
    'Valkyrie',
    'Smoke',
    'Doc',
    'Mira',
    'Azami',
    'Fenrir',
  ];

  return {
    characters: operators.map((name) => ({
      id: `r6-${name.toLowerCase()}`,
      name,
      icon: '',
    })),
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
    const staleCache = await AsyncStorage.getItem(cacheKey);
    if (staleCache) {
      return JSON.parse(staleCache);
    }
    throw error;
  }
}

export async function getProfileBanners(): Promise<ProfileBannerOption[]> {
  const cached = await AsyncStorage.getItem(BANNERS_CACHE_KEY);
  if (cached) {
    return JSON.parse(cached);
  }

  const lolSplashes: ProfileBannerOption[] = [
    {
      id: 'lol-ahri',
      label: 'LoL • Ahri',
      url: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Ahri_0.jpg',
    },
    {
      id: 'lol-yasuo',
      label: 'LoL • Yasuo',
      url: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Yasuo_0.jpg',
    },
    {
      id: 'lol-jinx',
      label: 'LoL • Jinx',
      url: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Jinx_0.jpg',
    },
    {
      id: 'lol-thresh',
      label: 'LoL • Thresh',
      url: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Thresh_0.jpg',
    },
  ];

  try {
    const res = await fetchWithTimeout('https://valorant-api.com/v1/playercards?language=pt-BR');
    if (!res.ok) return lolSplashes;

    const json = await res.json();
    const valCards: ProfileBannerOption[] = (json.data || [])
      .filter((c: any) => c.wideArt)
      .slice(0, 12)
      .map((c: any) => ({
        id: c.uuid,
        label: `Valorant • ${c.displayName}`,
        url: c.wideArt,
      }));

    const combined = [...valCards, ...lolSplashes];
    await AsyncStorage.setItem(BANNERS_CACHE_KEY, JSON.stringify(combined));
    return combined;
  } catch {
    return lolSplashes;
  }
}