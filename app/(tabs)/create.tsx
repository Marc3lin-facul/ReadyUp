import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { GameType } from '../../src/types';
import { GAMES_CONFIG, VIBE_TAGS } from '../../src/constants/games';
import { useAuth } from '../../src/contexts/AuthContext';
import { createLobby } from '../../src/services/lobbyStorage';
import { getGameAssets, GameRank } from '../../src/services/gameApi';
import { LoadingOrError } from '../../src/components/LoadingOrError';
import { RankEmblem } from '../../src/components/RankEmblem';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const GAMES: GameType[] = ['Valorant', 'League of Legends', 'Overwatch', 'Rainbow Six'];

export default function CreateLobbyScreen() {
  const { user } = useAuth();

  const configuredGames = user ? (Object.keys(user.gameProfiles) as GameType[]) : [];
  const initialGame: GameType = configuredGames[0] || 'Valorant';

  const [game, setGame] = useState<GameType>(initialGame);
  const [title, setTitle] = useState('');
  const [customTag, setCustomTag] = useState('');
  const [rankRequired, setRankRequired] = useState('');
  const [rankIcon, setRankIcon] = useState<string | undefined>(undefined);
  const [roleNeeded, setRoleNeeded] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>(['Mic Obrigatório']);

  const [ranks, setRanks] = useState<GameRank[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(false);

  useEffect(() => {
    const savedTag = user?.gameProfiles?.[game]?.gamerTag || user?.defaultTag || '';
    setCustomTag(savedTag);
    loadAssetsForGame(game);
  }, [game, user]);

  async function loadAssetsForGame(targetGame: GameType) {
    try {
      setLoadingAssets(true);
      const assets = await getGameAssets(targetGame);
      setRanks(assets.ranks);

      if (assets.ranks.length > 0) {
        const defaultRank = assets.ranks[Math.min(3, assets.ranks.length - 1)];
        setRankRequired(defaultRank.name);
        setRankIcon(defaultRank.icon);
      }

      setRoleNeeded(GAMES_CONFIG[targetGame].roles[0]);
    } catch {
      const fallbackRanks = GAMES_CONFIG[targetGame].defaultRanks.map((name) => ({ name }));
      setRanks(fallbackRanks);
      setRankRequired(fallbackRanks[0].name);
      setRankIcon(undefined);
    } finally {
      setLoadingAssets(false);
    }
  }

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function sendLocalNotification(lobbyTitle: string) {
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status === 'granted') {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Lobby publicado!',
            body: `"${lobbyTitle}" está ativo por 30 minutos.`,
          },
          trigger: null,
        });
      }
    } catch {
      // Ignora se notificações estiverem bloqueadas
    }
  }

  async function handleCreate() {
    if (!user) return;
    if (!title.trim()) {
      Alert.alert('Campo obrigatório', 'Digite um título curto para o lobby.');
      return;
    }
    if (!customTag.trim()) {
      Alert.alert('Tag obrigatória', 'Informe sua GamerTag / ID.');
      return;
    }

    await createLobby({
      creatorId: user.id,
      creatorName: user.name,
      creatorTag: customTag.trim(),
      game,
      title: title.trim(),
      rankRequired,
      rankIcon,
      roleNeeded,
      currentPlayers: 4,
      maxPlayers: 5,
      tags: selectedTags,
    });

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await sendLocalNotification(title.trim());

    setTitle('');
    router.replace('/(tabs)');
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Jogo</Text>
        <View style={styles.rowWrap}>
          {GAMES.map((g) => {
            const active = game === g;
            return (
              <TouchableOpacity
                key={g}
                style={[
                  styles.chip,
                  active && {
                    backgroundColor: GAMES_CONFIG[g].color,
                    borderColor: GAMES_CONFIG[g].color,
                  },
                ]}
                onPress={() => setGame(g)}
              >
                <Text style={[styles.chipText, active && { color: '#FFF' }]}>
                  {GAMES_CONFIG[g].shortName}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>Título</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Falta +1 Suporte para fechar time agora"
          placeholderTextColor="#6E7681"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Sua Tag no {GAMES_CONFIG[game].shortName}</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Nick#BR1 ou Discord"
          placeholderTextColor="#6E7681"
          value={customTag}
          onChangeText={setCustomTag}
        />

        {loadingAssets ? (
          <LoadingOrError loading={true} loadingText="Carregando elos..." />
        ) : (
          <>
            <Text style={styles.label}>Elo Mínimo</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.hScroll}
              contentContainerStyle={styles.hScrollContent}
            >
              {ranks.map((r) => {
                const active = rankRequired === r.name;
                return (
                  <TouchableOpacity
                    key={r.name}
                    style={[styles.rankCard, active && styles.activeCard]}
                    onPress={() => {
                      setRankRequired(r.name);
                      setRankIcon(r.icon);
                    }}
                  >
                    <RankEmblem rank={r.name} icon={r.icon} size={36} />
                    <Text style={[styles.cardText, active && { color: '#FFF' }]}>{r.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>Função</Text>
            <View style={styles.rowWrap}>
              {GAMES_CONFIG[game].roles.map((role) => {
                const active = roleNeeded === role;
                return (
                  <TouchableOpacity
                    key={role}
                    style={[styles.chip, active && styles.activeChip]}
                    onPress={() => setRoleNeeded(role)}
                  >
                    <Text style={[styles.chipText, active && { color: '#FFF' }]}>{role}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        <Text style={styles.label}>Preferências</Text>
        <View style={styles.rowWrap}>
          {VIBE_TAGS.map((tag) => {
            const active = selectedTags.includes(tag);
            return (
              <TouchableOpacity
                key={tag}
                style={[styles.chip, active && styles.activeChip]}
                onPress={() => toggleTag(tag)}
              >
                <Text style={[styles.chipText, active && { color: '#FFF' }]}>{tag}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleCreate}>
          <Text style={styles.submitBtnText}>Publicar</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  content: { padding: 16, paddingBottom: 40 },
  label: { color: '#F0F6FC', fontSize: 14, fontWeight: 'bold', marginTop: 14, marginBottom: 8 },
  input: {
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
    borderRadius: 8,
    padding: 14,
    color: '#F0F6FC',
    fontSize: 15,
  },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hScroll: { flexGrow: 0, marginBottom: 4 },
  hScrollContent: { alignItems: 'center', paddingVertical: 2 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
  },
  activeChip: { backgroundColor: '#FF4655', borderColor: '#FF4655' },
  chipText: { color: '#8B949E', fontSize: 13, fontWeight: '600' },
  rankCard: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
    borderRadius: 10,
    padding: 10,
    marginRight: 8,
    minWidth: 92,
    height: 86,
    gap: 6,
  },
  activeCard: { borderColor: '#FF4655', backgroundColor: 'rgba(255, 70, 85, 0.15)' },
  cardText: { color: '#C9D1D9', fontSize: 12, fontWeight: '600' },
  submitBtn: {
    backgroundColor: '#FF4655',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 24,
  },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
});