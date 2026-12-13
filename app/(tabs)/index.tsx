import { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  StyleSheet,
  Alert,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Lobby, User } from '../../src/types';
import { GAMES_CONFIG } from '../../src/constants/games';
import { getLobbies } from '../../src/services/lobbyStorage';
import { useAuth } from '../../src/contexts/AuthContext';
import { LobbyCard } from '../../src/components/LobbyCard';
import { GameFilterBar, FilterOption } from '../../src/components/GameFilterBar';
import { LoadingOrError } from '../../src/components/LoadingOrError';
import { RankEmblem } from '../../src/components/RankEmblem';

export default function ExploreScreen() {
  const { user, allUsers, updateSoloStatus } = useAuth();
  const [mode, setMode] = useState<'lobbies' | 'solo'>('lobbies');
  const [lobbies, setLobbies] = useState<Lobby[]>([]);
  const [selectedGame, setSelectedGame] = useState<FilterOption>('Todos');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLobbies = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const data = await getLobbies();
      setLobbies(data);
    } catch {
      setError('Não foi possível carregar os lobbies.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLobbies();
    }, [loadLobbies])
  );

  const filteredLobbies =
    selectedGame === 'Todos'
      ? lobbies
      : lobbies.filter((item) => item.game === selectedGame);

  const soloPlayers = allUsers.filter((u) => {
    if (!u.soloStatus?.active) return false;
    if (selectedGame === 'Todos') return true;
    return u.soloStatus.game === selectedGame;
  });

  async function handleToggleMySolo() {
    if (!user) return;
    const isCurrentlyActive = Boolean(user.soloStatus?.active);
    const defaultGame =
      selectedGame !== 'Todos'
        ? selectedGame
        : user.soloStatus?.game ||
          (Object.keys(user.gameProfiles)[0] as any) ||
          'Valorant';

    await updateSoloStatus({
      active: !isCurrentlyActive,
      game: defaultGame,
      role: user.soloStatus?.role || GAMES_CONFIG[defaultGame].roles[0],
      note: user.soloStatus?.note || 'Disponível para completar party (+1)',
      updatedAt: new Date().toISOString(),
    });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function handleInviteSolo(player: User) {
    const game = player.soloStatus?.game || 'Valorant';
    const tag = player.gameProfiles?.[game]?.gamerTag || player.defaultTag || player.name;
    await Clipboard.setStringAsync(tag);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Tag Copiada', `${tag} copiada! Convide ${player.name} para fechar o time.`);
  }

  return (
    <View style={styles.container}>
      {/* Alternador Lobbies vs Modo Solo */}
      <View style={styles.modeSwitchRow}>
        <TouchableOpacity
          style={[styles.modeBtn, mode === 'lobbies' && styles.modeBtnActive]}
          onPress={() => setMode('lobbies')}
        >
          <Ionicons
            name="people"
            size={16}
            color={mode === 'lobbies' ? '#FFF' : '#8B949E'}
          />
          <Text style={[styles.modeBtnText, mode === 'lobbies' && styles.modeBtnTextActive]}>
            Lobbies ({filteredLobbies.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeBtn, mode === 'solo' && styles.modeBtnActive]}
          onPress={() => setMode('solo')}
        >
          <Ionicons
            name="radio"
            size={16}
            color={mode === 'solo' ? '#FFF' : '#8B949E'}
          />
          <Text style={[styles.modeBtnText, mode === 'solo' && styles.modeBtnTextActive]}>
            Modo Solo ({soloPlayers.length})
          </Text>
        </TouchableOpacity>
      </View>

      <GameFilterBar selected={selectedGame} onSelect={setSelectedGame} />

      {mode === 'lobbies' ? (
        loading && lobbies.length === 0 ? (
          <LoadingOrError loading={true} loadingText="Carregando lobbies..." />
        ) : error ? (
          <LoadingOrError loading={false} error={error} onRetry={() => loadLobbies()} />
        ) : (
          <FlatList
            data={filteredLobbies}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <LobbyCard lobby={item} onPress={() => router.push(`/lobby/${item.id}`)} />
            )}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadLobbies(true)}
                tintColor="#FF4655"
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>Nenhum lobby ativo</Text>
                <Text style={styles.emptySub}>
                  Crie um lobby na aba abaixo ou veja quem está livre no Modo Solo.
                </Text>
              </View>
            }
          />
        )
      ) : (
        <FlatList
          data={soloPlayers}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <TouchableOpacity
              style={[
                styles.soloBanner,
                user?.soloStatus?.active && styles.soloBannerActive,
              ]}
              onPress={handleToggleMySolo}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.soloBannerTitle}>
                  {user?.soloStatus?.active
                    ? 'Você está visível no Modo Solo'
                    : 'Ativar meu Modo Solo'}
                </Text>
                <Text style={styles.soloBannerSub}>
                  {user?.soloStatus?.active
                    ? 'Toque para ficar indisponível'
                    : 'Avise grupos de 4 jogadores que você está livre para +1'}
                </Text>
              </View>
              <Ionicons
                name={user?.soloStatus?.active ? 'toggle' : 'toggle-outline'}
                size={34}
                color={user?.soloStatus?.active ? '#3FB950' : '#8B949E'}
              />
            </TouchableOpacity>
          }
          renderItem={({ item }) => {
            const solo = item.soloStatus!;
            const gConfig = GAMES_CONFIG[solo.game];
            const gp = item.gameProfiles?.[solo.game];
            const totalRep = Object.values(item.reputation || {}).reduce((a, b) => a + b, 0);

            return (
              <TouchableOpacity
                style={styles.soloCard}
                onPress={() => router.push(`/player/${item.id}`)}
              >
                <View style={styles.soloTop}>
                  {item.avatarUri ? (
                    <Image source={{ uri: item.avatarUri }} style={styles.soloAvatar} />
                  ) : (
                    <View style={styles.soloAvatarFallback}>
                      <Ionicons name="person" size={22} color="#8B949E" />
                    </View>
                  )}

                  <View style={{ flex: 1 }}>
                    <View style={styles.soloNameRow}>
                      <Text style={styles.soloName}>{item.name}</Text>
                      <View style={styles.onlineDot} />
                    </View>
                    <Text style={styles.soloSub}>
                      {gConfig.shortName} • {solo.role}
                    </Text>
                  </View>

                  {gp && (
                    <View style={styles.soloRankPill}>
                      <RankEmblem rank={gp.rank} icon={gp.rankIcon} size={20} />
                      <Text style={styles.soloRankText}>{gp.rank}</Text>
                    </View>
                  )}
                </View>

                {solo.note ? <Text style={styles.soloNote}>"{solo.note}"</Text> : null}

                <View style={styles.soloFooter}>
                  <Text style={styles.repSummary}>
                    {totalRep} recomendações • Ver perfil
                  </Text>

                  <TouchableOpacity
                    style={styles.inviteBtn}
                    onPress={() => handleInviteSolo(item)}
                  >
                    <Ionicons name="copy-outline" size={14} color="#FFF" />
                    <Text style={styles.inviteBtnText}>Copiar Tag</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Nenhum jogador solo livre</Text>
              <Text style={styles.emptySub}>
                Ative o botão acima para aparecer aqui quando estiver buscando time.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  modeSwitchRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 6,
    backgroundColor: '#161B22',
    borderRadius: 10,
    padding: 4,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 7,
  },
  modeBtnActive: {
    backgroundColor: '#FF4655',
  },
  modeBtnText: { color: '#8B949E', fontSize: 13, fontWeight: 'bold' },
  modeBtnTextActive: { color: '#FFF' },
  listContent: { paddingBottom: 24 },
  emptyBox: { padding: 40, alignItems: 'center' },
  emptyTitle: { color: '#F0F6FC', fontSize: 16, fontWeight: 'bold', marginBottom: 6 },
  emptySub: { color: '#8B949E', fontSize: 14, textAlign: 'center' },
  soloBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161B22',
    marginHorizontal: 16,
    marginBottom: 14,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#30363D',
    gap: 12,
  },
  soloBannerActive: {
    borderColor: '#3FB950',
    backgroundColor: 'rgba(63, 185, 80, 0.1)',
  },
  soloBannerTitle: { color: '#F0F6FC', fontSize: 14, fontWeight: 'bold' },
  soloBannerSub: { color: '#8B949E', fontSize: 12, marginTop: 2 },
  soloCard: {
    backgroundColor: '#161B22',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  soloTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  soloAvatar: { width: 44, height: 44, borderRadius: 22 },
  soloAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0D1117',
    alignItems: 'center',
    justifyContent: 'center',
  },
  soloNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  soloName: { color: '#F0F6FC', fontSize: 16, fontWeight: 'bold' },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#3FB950' },
  soloSub: { color: '#8B949E', fontSize: 12, marginTop: 2 },
  soloRankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0D1117',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  soloRankText: { color: '#F0F6FC', fontSize: 12, fontWeight: '600' },
  soloNote: { color: '#C9D1D9', fontSize: 13, fontStyle: 'italic', marginTop: 10 },
  soloFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#21262D',
  },
  repSummary: { color: '#58A6FF', fontSize: 12, fontWeight: '600' },
  inviteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#238636',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  inviteBtnText: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
});