import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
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
import { getGameAssets, GameCharacter, GameRank } from '../../src/services/gameApi';
import { LoadingOrError } from '../../src/components/LoadingOrError';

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

  const [game, setGame] = useState<GameType>(user?.favoriteGame || 'Valorant');
  const [title, setTitle] = useState('');
  const [rankRequired, setRankRequired] = useState('');
  const [rankIcon, setRankIcon] = useState<string | undefined>(undefined);
  const [roleNeeded, setRoleNeeded] = useState('');
  const [selectedChar, setSelectedChar] = useState<GameCharacter | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Mic Obrigatório']);

  const [ranks, setRanks] = useState<GameRank[]>([]);
  const [characters, setCharacters] = useState<GameCharacter[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [assetsError, setAssetsError] = useState<string | null>(null);

  useEffect(() => {
    loadAssetsForGame(game);
  }, [game]);

  async function loadAssetsForGame(targetGame: GameType) {
    try {
      setLoadingAssets(true);
      setAssetsError(null);
      setSelectedChar(null);

      const assets = await getGameAssets(targetGame);
      setRanks(assets.ranks);
      setCharacters(assets.characters.slice(0, 24)); // Exibe os 24 primeiros para seleção rápida

      if (assets.ranks.length > 0) {
        const defaultRank = assets.ranks[Math.min(3, assets.ranks.length - 1)];
        setRankRequired(defaultRank.name);
        setRankIcon(defaultRank.icon);
      }

      const roles = GAMES_CONFIG[targetGame].roles;
      setRoleNeeded(roles[0]);
    } catch (err) {
      setAssetsError('Erro ao carregar dados da API. Usando valores padrão.');
      const fallbackRanks = GAMES_CONFIG[targetGame].defaultRanks.map((name) => ({ name }));
      setRanks(fallbackRanks);
      setRankRequired(fallbackRanks[0].name);
      setRankIcon(undefined);
      setCharacters([]);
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
            title: 'Lobby publicado no ReadyUp!',
            body: `Sua party "${lobbyTitle}" já está visível para jogadores +1.`,
          },
          trigger: null,
        });
      }
    } catch {
      // Ignora caso o aparelho bloqueie notificações em segundo plano
    }
  }

  async function handleCreate() {
    if (!user) return;
    if (!title.trim()) {
      Alert.alert('Campo obrigatório', 'Digite um título curto para o seu lobby.');
      return;
    }

    await createLobby({
      creatorId: user.id,
      creatorName: user.name,
      creatorTag: user.gamerTag,
      game,
      title: title.trim(),
      rankRequired,
      rankIcon,
      roleNeeded,
      characterName: selectedChar?.name,
      characterIcon: selectedChar?.icon,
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
        <Text style={styles.label}>1. Selecione o Jogo</Text>
        <View style={styles.rowWrap}>
          {GAMES.map((g) => {
            const active = game === g;
            return (
              <TouchableOpacity
                key={g}
                style={[
                  styles.chip,
                  active && { backgroundColor: GAMES_CONFIG[g].color, borderColor: GAMES_CONFIG[g].color },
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

        <Text style={styles.label}>2. Título da Party (4/5)</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Falta +1 Suporte para fechar time agora"
          placeholderTextColor="#6E7681"
          value={title}
          onChangeText={setTitle}
        />

        {loadingAssets ? (
          <LoadingOrError loading={true} loadingText={`Buscando elos e personagens de ${game}...`} />
        ) : (
          <>
            {assetsError ? <Text style={styles.warnText}>{assetsError}</Text> : null}

            <Text style={styles.label}>3. Elo / Patente Mínima (API)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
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
                    {r.icon ? <Image source={{ uri: r.icon }} style={styles.rankIcon} /> : null}
                    <Text style={[styles.cardText, active && { color: '#FFF' }]}>{r.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>4. Função / Rota Necessária</Text>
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

            {characters.length > 0 && (
              <>
                <Text style={styles.label}>5. Personagem Sugerido (Opcional • API)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
                  {characters.map((char) => {
                    const active = selectedChar?.id === char.id;
                    return (
                      <TouchableOpacity
                        key={char.id}
                        style={[styles.charCard, active && styles.activeCard]}
                        onPress={() => setSelectedChar(active ? null : char)}
                      >
                        <Image source={{ uri: char.icon }} style={styles.charAvatar} />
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

        <Text style={styles.label}>6. Estilo da Party</Text>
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
          <Text style={styles.submitBtnText}>Publicar Lobby (+1)</Text>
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
  hScroll: { flexDirection: 'row', marginBottom: 4 },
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
    minWidth: 84,
  },
  activeCard: { borderColor: '#FF4655', backgroundColor: 'rgba(255, 70, 85, 0.15)' },
  rankIcon: { width: 32, height: 32, marginBottom: 4, resizeMode: 'contain' },
  cardText: { color: '#C9D1D9', fontSize: 12, fontWeight: '600' },
  charCard: {
    alignItems: 'center',
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
    borderRadius: 10,
    padding: 8,
    marginRight: 8,
    width: 76,
  },
  charAvatar: { width: 42, height: 42, borderRadius: 21, marginBottom: 4 },
  charName: { color: '#C9D1D9', fontSize: 11, textAlign: 'center' },
  warnText: { color: '#E3B341', fontSize: 12, marginTop: 6 },
  submitBtn: {
    backgroundColor: '#FF4655',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 24,
  },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
});