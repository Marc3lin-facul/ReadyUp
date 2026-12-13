import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import { FavoriteCharacter, GameType } from '../../src/types';
import { GAMES_CONFIG, REPUTATION_BADGES } from '../../src/constants/games';
import { getGameAssets, GameCharacter, GameRank } from '../../src/services/gameApi';
import { LoadingOrError } from '../../src/components/LoadingOrError';
import { RankEmblem } from '../../src/components/RankEmblem';

const GAMES: GameType[] = ['Valorant', 'League of Legends', 'Overwatch', 'Rainbow Six'];

export default function ProfileScreen() {
  const {
    user,
    saveGameProfile,
    removeGameProfile,
    updateSoloStatus,
    signOut,
  } = useAuth();

  const [selectedGame, setSelectedGame] = useState<GameType>('Valorant');
  const [gameTag, setGameTag] = useState('');
  const [gameRank, setGameRank] = useState('');
  const [gameRankIcon, setGameRankIcon] = useState<string | undefined>(undefined);
  const [favChars, setFavChars] = useState<FavoriteCharacter[]>([]);

  const [ranks, setRanks] = useState<GameRank[]>([]);
  const [characters, setCharacters] = useState<GameCharacter[]>([]);
  const [loadingGameData, setLoadingGameData] = useState(false);

  useEffect(() => {
    loadGameSetup(selectedGame);
  }, [selectedGame, user]);

  async function loadGameSetup(targetGame: GameType) {
    try {
      setLoadingGameData(true);
      const assets = await getGameAssets(targetGame);
      setRanks(assets.ranks);
      setCharacters(assets.characters.slice(0, 30));

      const existing = user?.gameProfiles?.[targetGame];
      if (existing) {
        setGameTag(existing.gamerTag);
        setGameRank(existing.rank);
        setGameRankIcon(existing.rankIcon);
        setFavChars(existing.favoriteCharacters || []);
      } else {
        setGameTag(user?.defaultTag || '');
        const firstRank = assets.ranks[Math.min(3, assets.ranks.length - 1)];
        setGameRank(firstRank?.name || GAMES_CONFIG[targetGame].defaultRanks[0]);
        setGameRankIcon(firstRank?.icon);
        setFavChars([]);
      }
    } catch {
      const fallback = GAMES_CONFIG[targetGame].defaultRanks.map((name) => ({ name }));
      setRanks(fallback);
      setCharacters([]);
    } finally {
      setLoadingGameData(false);
    }
  }

  function toggleFavoriteChar(char: GameCharacter) {
    setFavChars((prev) => {
      const exists = prev.some((c) => c.id === char.id);
      if (exists) return prev.filter((c) => c.id !== char.id);
      if (prev.length >= 3) {
        Alert.alert('Limite atingido', 'Escolha até 3 personagens favoritos por jogo.');
        return prev;
      }
      return [...prev, { id: char.id, name: char.name, icon: char.icon }];
    });
  }

  async function handleToggleSolo() {
    if (!user) return;
    const isActive = Boolean(user.soloStatus?.active);
    await updateSoloStatus({
      active: !isActive,
      game: selectedGame,
      role: user.soloStatus?.role || GAMES_CONFIG[selectedGame].roles[0],
      note: user.soloStatus?.note || 'Disponível para completar party (+1)',
      updatedAt: new Date().toISOString(),
    });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function handleSaveGameCard() {
    if (!gameTag.trim()) {
      Alert.alert('Tag obrigatória', `Informe sua Tag no ${GAMES_CONFIG[selectedGame].shortName}.`);
      return;
    }

    await saveGameProfile({
      game: selectedGame,
      gamerTag: gameTag.trim(),
      rank: gameRank,
      rankIcon: gameRankIcon,
      favoriteCharacters: favChars,
    });

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Salvo', `Perfil de ${GAMES_CONFIG[selectedGame].shortName} atualizado!`);
  }

  if (!user) return null;

  const totalRep = Object.values(user.reputation || {}).reduce((a, b) => a + b, 0);
  const steamLevel = Math.max(1, Math.floor(totalRep / 5) + 1);
  const isGameConfigured = Boolean(user.gameProfiles?.[selectedGame]);
  const gameConfig = GAMES_CONFIG[selectedGame];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Cabeçalho estilo Steam com Card nítido */}
      <View style={styles.steamCard}>
        {user.bannerUrl ? (
          <Image source={{ uri: user.bannerUrl }} style={styles.bannerImg} />
        ) : (
          <View style={styles.bannerFallback} />
        )}

        <View style={styles.profileBody}>
          <View style={styles.topRow}>
            <View style={styles.avatarFrame}>
              {user.avatarUri ? (
                <Image source={{ uri: user.avatarUri }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={38} color="#94A3B8" />
                </View>
              )}
            </View>

            <View style={styles.nameBlock}>
              <Text style={styles.name}>{user.name}</Text>
              <Text style={styles.statsText}>
                {user.followersCount} seguidores • {user.followingIds?.length || 0} seguindo
              </Text>
            </View>

            <View style={styles.levelBadge}>
              <Text style={styles.levelLabel}>Nível</Text>
              <View style={styles.levelCircle}>
                <Text style={styles.levelNum}>{steamLevel}</Text>
              </View>
            </View>
          </View>

          {user.bio ? <Text style={styles.bioText}>{user.bio}</Text> : null}

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.editProfileBtn}
              onPress={() => router.push('/profile/edit')}
            >
              <Ionicons name="create-outline" size={16} color="#FFF" />
              <Text style={styles.editProfileText}>Editar Perfil</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.publicViewBtn}
              onPress={() => router.push(`/player/${user.id}`)}
            >
              <Ionicons name="eye-outline" size={16} color="#66C0F4" />
              <Text style={styles.publicViewText}>Vitrine</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Card Modo Solo */}
      <TouchableOpacity
        style={[styles.soloCard, user.soloStatus?.active && styles.soloCardActive]}
        onPress={handleToggleSolo}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.soloTitle}>
            {user.soloStatus?.active ? 'Modo Solo Ativo' : 'Modo Solo Desativado'}
          </Text>
          <Text style={styles.soloSub}>
            {user.soloStatus?.active
              ? `Disponível em ${GAMES_CONFIG[user.soloStatus.game].shortName}`
              : 'Ative para receber convites de grupos 4/5'}
          </Text>
        </View>
        <Ionicons
          name={user.soloStatus?.active ? 'toggle' : 'toggle-outline'}
          size={34}
          color={user.soloStatus?.active ? '#3FB950' : '#8B949E'}
        />
      </TouchableOpacity>

      {/* Reputação */}
      <View style={styles.repCard}>
        <Text style={styles.sectionTitle}>Reputação ({totalRep})</Text>
        <View style={styles.repRow}>
          {REPUTATION_BADGES.map((b) => (
            <View key={b.id} style={styles.repPill}>
              <Ionicons name={b.icon} size={14} color={b.color} />
              <Text style={styles.repText}>{b.id}</Text>
              <Text style={[styles.repNum, { color: b.color }]}>
                {user.reputation?.[b.id] || 0}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Meus Jogos */}
      <Text style={styles.sectionTitle}>Meus Jogos</Text>
      <View style={styles.gameTabsRow}>
        {GAMES.map((g) => {
          const active = selectedGame === g;
          const configured = Boolean(user.gameProfiles?.[g]);
          return (
            <TouchableOpacity
              key={g}
              style={[
                styles.gameTab,
                active && { borderColor: GAMES_CONFIG[g].color, backgroundColor: '#1C2128' },
              ]}
              onPress={() => setSelectedGame(g)}
            >
              <Text style={[styles.gameTabText, active && { color: '#FFF' }]}>
                {GAMES_CONFIG[g].shortName}
              </Text>
              {configured && <View style={[styles.dot, { backgroundColor: GAMES_CONFIG[g].color }]} />}
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={[styles.gameEditorCard, { borderColor: gameConfig.color }]}>
        <View style={styles.editorHeader}>
          <Text style={[styles.editorTitle, { color: gameConfig.color }]}>
            {gameConfig.shortName}
          </Text>
          {isGameConfigured && (
            <TouchableOpacity onPress={() => removeGameProfile(selectedGame)}>
              <Text style={styles.removeLink}>Remover</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.label}>Tag / ID</Text>
        <TextInput
          style={styles.input}
          value={gameTag}
          onChangeText={setGameTag}
          placeholder="Ex: Marcelo#BR1"
          placeholderTextColor="#6E7681"
        />

        {loadingGameData ? (
          <LoadingOrError loading={true} loadingText="Carregando..." />
        ) : (
          <>
            <Text style={styles.label}>Elo</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.hScroll}
              contentContainerStyle={styles.hScrollContent}
            >
              {ranks.map((r) => {
                const active = gameRank === r.name;
                return (
                  <TouchableOpacity
                    key={r.name}
                    style={[styles.rankCard, active && styles.activeCard]}
                    onPress={() => {
                      setGameRank(r.name);
                      setGameRankIcon(r.icon);
                    }}
                  >
                    <RankEmblem rank={r.name} icon={r.icon} size={36} />
                    <Text style={[styles.cardText, active && { color: '#FFF' }]}>{r.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {characters.length > 0 && (
              <>
                <Text style={styles.label}>Favoritos ({favChars.length}/3)</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={styles.hScroll}
                  contentContainerStyle={styles.hScrollContent}
                >
                  {characters.map((char) => {
                    const selected = favChars.some((c) => c.id === char.id);
                    return (
                      <TouchableOpacity
                        key={char.id}
                        style={[styles.charCard, selected && styles.activeCard]}
                        onPress={() => toggleFavoriteChar(char)}
                      >
                        {char.icon ? (
                          <Image source={{ uri: char.icon }} style={styles.charAvatar} />
                        ) : (
                          <View style={styles.charFallbackBadge}>
                            <Ionicons name="shield-half" size={20} color="#3B82F6" />
                          </View>
                        )}
                        <Text style={styles.charName} numberOfLines={1}>
                          {char.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </>
            )}
          </>
        )}

        <TouchableOpacity
          style={[styles.saveBtn, { backgroundColor: gameConfig.color }]}
          onPress={handleSaveGameCard}
        >
          <Text style={styles.saveBtnText}>Salvar</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
        <Ionicons name="log-out-outline" size={20} color="#FF7B72" />
        <Text style={styles.logoutText}>Sair</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  content: { padding: 16, paddingBottom: 40 },
  steamCard: {
    backgroundColor: '#171A21',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A475E',
    marginBottom: 14,
    overflow: 'hidden',
  },
  bannerImg: {
    width: '100%',
    height: 145,
    resizeMode: 'cover',
  },
  bannerFallback: {
    width: '100%',
    height: 95,
    backgroundColor: '#1B2838',
  },
  profileBody: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarFrame: {
    marginTop: -34,
    padding: 3,
    borderRadius: 12,
    backgroundColor: '#171A21',
    borderWidth: 2,
    borderColor: '#66C0F4',
  },
  avatar: { width: 68, height: 68, borderRadius: 8 },
  avatarPlaceholder: {
    width: 68,
    height: 68,
    borderRadius: 8,
    backgroundColor: '#2A475E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameBlock: {
    flex: 1,
    paddingTop: 6,
  },
  name: { color: '#FFF', fontSize: 19, fontWeight: 'bold' },
  statsText: { color: '#8F98A0', fontSize: 12, marginTop: 2 },
  levelBadge: { alignItems: 'center', paddingTop: 4 },
  levelLabel: { color: '#8F98A0', fontSize: 10, marginBottom: 2 },
  levelCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#66C0F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelNum: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  bioText: { color: '#C6D4DF', fontSize: 13, marginTop: 10, lineHeight: 18 },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  editProfileBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2A475E',
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#66C0F4',
  },
  editProfileText: { color: '#FFF', fontSize: 13, fontWeight: 'bold' },
  publicViewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#21262D',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  publicViewText: { color: '#66C0F4', fontSize: 13, fontWeight: '600' },
  soloCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161B22',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#30363D',
    marginBottom: 14,
  },
  soloCardActive: {
    borderColor: '#3FB950',
    backgroundColor: 'rgba(63, 185, 80, 0.1)',
  },
  soloTitle: { color: '#F0F6FC', fontSize: 14, fontWeight: 'bold' },
  soloSub: { color: '#8B949E', fontSize: 12, marginTop: 2 },
  repCard: {
    backgroundColor: '#161B22',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#30363D',
    marginBottom: 16,
  },
  repRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  repPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0D1117',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },
  repText: { color: '#C9D1D9', fontSize: 12 },
  repNum: { fontSize: 12, fontWeight: 'bold' },
  sectionTitle: { color: '#F0F6FC', fontSize: 15, fontWeight: 'bold', marginBottom: 8 },
  gameTabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  gameTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
  },
  gameTabText: { color: '#8B949E', fontSize: 13, fontWeight: '600' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  gameEditorCard: {
    backgroundColor: '#161B22',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  editorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  editorTitle: { fontSize: 16, fontWeight: 'bold' },
  removeLink: { color: '#FF7B72', fontSize: 12, fontWeight: '600' },
  label: { color: '#C9D1D9', fontSize: 13, fontWeight: '600', marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: '#0D1117',
    borderWidth: 1,
    borderColor: '#30363D',
    borderRadius: 8,
    padding: 12,
    color: '#F0F6FC',
    fontSize: 14,
  },
  hScroll: { flexGrow: 0 },
  hScrollContent: { alignItems: 'center' },
  rankCard: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0D1117',
    borderWidth: 1,
    borderColor: '#30363D',
    borderRadius: 10,
    padding: 8,
    marginRight: 8,
    minWidth: 90,
    height: 84,
    gap: 6,
  },
  activeCard: { borderColor: '#FF4655', backgroundColor: 'rgba(255, 70, 85, 0.16)' },
  cardText: { color: '#C9D1D9', fontSize: 12, fontWeight: '600' },
  charCard: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0D1117',
    borderWidth: 1,
    borderColor: '#30363D',
    borderRadius: 10,
    padding: 8,
    marginRight: 8,
    width: 76,
    height: 80,
  },
  charAvatar: { width: 40, height: 40, borderRadius: 20, marginBottom: 4 },
  charFallbackBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(59, 130, 246, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  charName: { color: '#C9D1D9', fontSize: 11, textAlign: 'center' },
  saveBtn: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 18,
  },
  saveBtnText: { color: '#FFF', fontSize: 14, fontWeight: 'bold' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FF7B72',
  },
  logoutText: { color: '#FF7B72', fontSize: 14, fontWeight: 'bold' },
});