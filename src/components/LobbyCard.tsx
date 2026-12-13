import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Lobby } from '../types';
import { GAMES_CONFIG } from '../constants/games';
import { RankEmblem } from './RankEmblem';
import { getRemainingMinutes, isLobbyExpired } from '../services/lobbyStorage';

interface Props {
  lobby: Lobby;
  onPress: () => void;
}

export function LobbyCard({ lobby, onPress }: Props) {
  const gameConfig = GAMES_CONFIG[lobby.game];
  const expired = isLobbyExpired(lobby);
  const remainingMin = getRemainingMinutes(lobby);
  const isFull = lobby.status === 'full' || lobby.currentPlayers >= lobby.maxPlayers;
  const spotsLeft = Math.max(0, lobby.maxPlayers - lobby.currentPlayers);

  async function handleCopyTag() {
    await Clipboard.setStringAsync(lobby.creatorTag);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Tag Copiada', `${lobby.creatorTag} pronta para colar no jogo.`);
  }

  return (
    <TouchableOpacity
      style={[styles.card, expired && styles.cardExpired]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.gameBadge,
            { backgroundColor: `${gameConfig.color}22`, borderColor: gameConfig.color },
          ]}
        >
          <Text style={[styles.gameBadgeText, { color: gameConfig.color }]}>
            {gameConfig.shortName}
          </Text>
        </View>

        <View style={styles.rightTop}>
          <View style={[styles.timerPill, expired && styles.timerPillExpired]}>
            <Ionicons
              name="time-outline"
              size={12}
              color={expired ? '#FF7B72' : '#E3B341'}
            />
            <Text style={[styles.timerText, expired && styles.timerTextExpired]}>
              {expired ? 'Expirado' : `${remainingMin}m`}
            </Text>
          </View>

          <View style={[styles.statusBadge, isFull ? styles.statusFull : styles.statusOpen]}>
            <Text style={[styles.statusText, isFull ? styles.statusTextFull : styles.statusTextOpen]}>
              {isFull
                ? '5/5 Completo'
                : `${lobby.currentPlayers}/${lobby.maxPlayers} • +${spotsLeft}`}
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {lobby.title}
      </Text>

      <View style={styles.reqRow}>
        <View style={styles.reqPill}>
          <RankEmblem rank={lobby.rankRequired} icon={lobby.rankIcon} size={18} />
          <Text style={styles.reqText}>{lobby.rankRequired}</Text>
        </View>

        <View style={styles.reqPill}>
          <Ionicons name="shield-half-outline" size={14} color="#58A6FF" />
          <Text style={styles.reqText}>{lobby.roleNeeded}</Text>
        </View>

        {lobby.messages?.length > 0 && (
          <View style={styles.reqPill}>
            <Ionicons name="chatbubble-outline" size={13} color="#8B949E" />
            <Text style={styles.reqText}>{lobby.messages.length}</Text>
          </View>
        )}
      </View>

      {lobby.tags.length > 0 && (
        <View style={styles.tagsRow}>
          {lobby.tags.map((tag) => (
            <View key={tag} style={styles.vibeTag}>
              <Text style={styles.vibeTagText}>{tag}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.creatorInfo}
          onPress={() => router.push(`/player/${lobby.creatorId}`)}
        >
          <Ionicons name="person-circle-outline" size={20} color="#58A6FF" />
          <Text style={styles.creatorText} numberOfLines={1}>
            <Text style={styles.creatorLink}>{lobby.creatorName}</Text> •{' '}
            <Text style={styles.tagHighlight}>{lobby.creatorTag}</Text>
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.copyBtn} onPress={handleCopyTag}>
          <Ionicons name="copy-outline" size={14} color="#F0F6FC" />
          <Text style={styles.copyBtnText}>Copiar Tag</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#161B22',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  cardExpired: {
    opacity: 0.62,
    borderColor: '#21262D',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  gameBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
  },
  gameBadgeText: { fontSize: 12, fontWeight: 'bold' },
  rightTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(227, 179, 65, 0.14)',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
  },
  timerPillExpired: {
    backgroundColor: 'rgba(255, 123, 114, 0.14)',
  },
  timerText: { color: '#E3B341', fontSize: 11, fontWeight: 'bold' },
  timerTextExpired: { color: '#FF7B72' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusOpen: { backgroundColor: 'rgba(46, 160, 67, 0.18)' },
  statusFull: { backgroundColor: 'rgba(139, 148, 158, 0.2)' },
  statusText: { fontSize: 12, fontWeight: 'bold' },
  statusTextOpen: { color: '#3FB950' },
  statusTextFull: { color: '#8B949E' },
  title: { color: '#F0F6FC', fontSize: 16, fontWeight: 'bold', marginBottom: 10 },
  reqRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  reqPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D1117',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#21262D',
    gap: 6,
  },
  reqText: { color: '#C9D1D9', fontSize: 12, fontWeight: '600' },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  vibeTag: { backgroundColor: '#21262D', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  vibeTagText: { color: '#8B949E', fontSize: 11 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#21262D',
    paddingTop: 10,
    gap: 8,
  },
  creatorInfo: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 6 },
  creatorText: { color: '#8B949E', fontSize: 12, flex: 1 },
  creatorLink: { color: '#58A6FF', fontWeight: 'bold' },
  tagHighlight: { color: '#F0F6FC', fontWeight: '600' },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#21262D',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    gap: 4,
  },
  copyBtnText: { color: '#F0F6FC', fontSize: 12, fontWeight: '600' },
});