import { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { Lobby, ReputationBadgeType } from '../../src/types';
import { GAMES_CONFIG, REPUTATION_BADGES } from '../../src/constants/games';
import { useAuth } from '../../src/contexts/AuthContext';
import {
  getLobbyById,
  requestToJoinLobby,
  acceptCandidate,
  deleteLobby,
  sendLobbyMessage,
  renewLobby,
  isLobbyExpired,
  getRemainingMinutes,
  markUserEndorsedInLobby,
} from '../../src/services/lobbyStorage';
import { LoadingOrError } from '../../src/components/LoadingOrError';
import { RankEmblem } from '../../src/components/RankEmblem';

const QUICK_REPLIES = [
  'Tenho mic e tô pronto!',
  'Manda invite lá!',
  'Jogo nessa função',
  'Bora puxar!',
];

export default function LobbyDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, endorseUser } = useAuth();

  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [messageText, setMessageText] = useState('');

  const loadDetails = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await getLobbyById(id);
      if (!data) setError('Lobby não encontrado.');
      else setLobby(data);
    } catch {
      setError('Erro ao carregar lobby.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadDetails();
    }, [loadDetails])
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <LoadingOrError loading={true} loadingText="Carregando..." />
      </View>
    );
  }

  if (error || !lobby) {
    return (
      <View style={styles.center}>
        <LoadingOrError loading={false} error={error || 'Lobby indisponível'} onRetry={loadDetails} />
      </View>
    );
  }

  const gameConfig = GAMES_CONFIG[lobby.game];
  const isOwner = user?.id === lobby.creatorId;
  const expired = isLobbyExpired(lobby);
  const remainingMin = getRemainingMinutes(lobby);
  const isFull = lobby.status === 'full' || lobby.currentPlayers >= lobby.maxPlayers;
  const myRequest = lobby.candidates.find((c) => c.userId === user?.id);

  async function handleCopyTag() {
    if (!lobby) return;
    await Clipboard.setStringAsync(lobby.creatorTag);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Tag Copiada', `${lobby.creatorTag} pronta para colar no jogo.`);
  }

  async function handleRenew() {
    if (!lobby) return;
    const updated = await renewLobby(lobby.id);
    setLobby(updated);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function handleRequestSpot() {
    if (!user || !lobby) return;
    const gameProfile = user.gameProfiles?.[lobby.game];
    const tagToSend = gameProfile?.gamerTag || user.defaultTag || user.name;

    try {
      const updated = await requestToJoinLobby(lobby.id, {
        userId: user.id,
        userName: user.name,
        gamerTag: tagToSend,
        rank: gameProfile?.rank,
        favoriteCharacters: gameProfile?.favoriteCharacters?.map((c) => c.name),
      });
      setLobby(updated);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Solicitação enviada!',
          body: `Você pediu vaga +1 para ${lobby.creatorName}.`,
        },
        trigger: null,
      });
    } catch (err: any) {
      Alert.alert('Aviso', err.message || 'Não foi possível solicitar entrada.');
    }
  }

  async function handleAccept(candidateId: string, candidateName: string) {
    if (!lobby) return;
    const updated = await acceptCandidate(lobby.id, candidateId);
    setLobby(updated);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Time Completo (5/5)!',
        body: `${candidateName} entrou como +1.`,
      },
      trigger: null,
    });
  }

  async function handleQuickEndorse(targetUserId: string, targetName: string, badge: ReputationBadgeType) {
    if (!lobby) return;
    await endorseUser(targetUserId, [badge]);
    const updated = await markUserEndorsedInLobby(lobby.id, targetUserId);
    setLobby(updated);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Reputação Enviada', `Você recomendou ${targetName} (${badge})!`);
  }

  async function handleSendMessage(customText?: string) {
    if (!user || !lobby) return;
    const textToSend = (customText ?? messageText).trim();
    if (!textToSend) return;

    const updated = await sendLobbyMessage(lobby.id, user.id, user.name, textToSend);
    setLobby(updated);
    if (!customText) setMessageText('');
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function handleDelete() {
    if (!lobby) return;
    Alert.alert('Excluir Lobby', 'Remover este lobby?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          await deleteLobby(lobby.id);
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.replace('/(tabs)');
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.headerRow}>
          <View
            style={[
              styles.badge,
              { backgroundColor: `${gameConfig.color}22`, borderColor: gameConfig.color },
            ]}
          >
            <Text style={[styles.badgeText, { color: gameConfig.color }]}>
              {gameConfig.shortName}
            </Text>
          </View>

          <View style={styles.headerRight}>
            <Text style={[styles.timerLabel, expired && { color: '#FF7B72' }]}>
              {expired ? 'Expirado' : `${remainingMin}m restantes`}
            </Text>
            <Text style={[styles.spotsText, isFull && { color: '#8B949E' }]}>
              {isFull ? '5/5 Completo' : `${lobby.currentPlayers}/${lobby.maxPlayers} • +1`}
            </Text>
          </View>
        </View>

        <Text style={styles.title}>{lobby.title}</Text>

        {expired && isOwner && (
          <TouchableOpacity style={styles.renewBanner} onPress={handleRenew}>
            <Ionicons name="refresh" size={18} color="#FFF" />
            <Text style={styles.renewText}>Lobby expirado • Tocar para renovar (+30 min)</Text>
          </TouchableOpacity>
        )}

        {/* Requisitos */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Requisitos</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Elo:</Text>
            <View style={styles.infoValueRow}>
              <RankEmblem rank={lobby.rankRequired} icon={lobby.rankIcon} size={22} />
              <Text style={styles.infoValue}>{lobby.rankRequired}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Função:</Text>
            <Text style={styles.infoValue}>{lobby.roleNeeded}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Líder:</Text>
            <View style={styles.leaderActions}>
              <TouchableOpacity onPress={() => router.push(`/player/${lobby.creatorId}`)}>
                <Text style={styles.leaderLink}>{lobby.creatorName}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.copyTagPill} onPress={handleCopyTag}>
                <Text style={styles.copyTagText}>{lobby.creatorTag}</Text>
                <Ionicons name="copy-outline" size={14} color="#FF4655" />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Gestão do Dono vs Visitante */}
        {isOwner ? (
          <View style={styles.ownerSection}>
            <Text style={styles.sectionTitle}>
              Solicitações ({lobby.candidates.length})
            </Text>

            {lobby.candidates.length === 0 ? (
              <Text style={styles.emptyCandidates}>Nenhuma solicitação ainda.</Text>
            ) : (
              lobby.candidates.map((cand) => {
                const alreadyEndorsed = lobby.endorsedUserIds?.includes(cand.userId);
                return (
                  <View key={cand.userId} style={styles.candidateCard}>
                    <TouchableOpacity
                      style={{ flex: 1 }}
                      onPress={() => router.push(`/player/${cand.userId}`)}
                    >
                      <Text style={styles.candName}>{cand.userName}</Text>
                      <Text style={styles.candTag}>
                        {cand.gamerTag} {cand.rank ? `• ${cand.rank}` : ''}
                      </Text>
                      {cand.favoriteCharacters && cand.favoriteCharacters.length > 0 && (
                        <Text style={styles.candMains}>
                          Favoritos: {cand.favoriteCharacters.join(', ')}
                        </Text>
                      )}
                    </TouchableOpacity>

                    {cand.status === 'accepted' ? (
                      <View style={{ alignItems: 'flex-end', gap: 6 }}>
                        <Text style={styles.acceptedBadge}>Aceito</Text>
                        {!alreadyEndorsed && (
                          <TouchableOpacity
                            style={styles.repMiniBtn}
                            onPress={() =>
                              handleQuickEndorse(cand.userId, cand.userName, 'Boa Call')
                            }
                          >
                            <Ionicons name="thumbs-up" size={12} color="#3FB950" />
                            <Text style={styles.repMiniText}>Recomendar</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    ) : (
                      <TouchableOpacity
                        style={styles.acceptBtn}
                        onPress={() => handleAccept(cand.userId, cand.userName)}
                      >
                        <Text style={styles.acceptBtnText}>Aceitar</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })
            )}

            <View style={styles.crudActions}>
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() => router.push(`/lobby/edit/${lobby.id}`)}
              >
                <Ionicons name="create-outline" size={18} color="#F0F6FC" />
                <Text style={styles.editBtnText}>Editar</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
                <Ionicons name="trash-outline" size={18} color="#FF7B72" />
                <Text style={styles.deleteBtnText}>Excluir</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.visitorSection}>
            {myRequest ? (
              <View style={styles.requestedBox}>
                <Ionicons name="checkmark-circle" size={22} color="#3FB950" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.requestedText}>
                    {myRequest.status === 'accepted'
                      ? 'Você foi aceito! Copie a tag acima e entre no jogo.'
                      : 'Solicitação enviada! Combine no chat abaixo.'}
                  </Text>
                  {myRequest.status === 'accepted' &&
                    !lobby.endorsedUserIds?.includes(lobby.creatorId) && (
                      <View style={styles.visitorEndorseRow}>
                        {REPUTATION_BADGES.slice(0, 2).map((b) => (
                          <TouchableOpacity
                            key={b.id}
                            style={styles.repMiniBtn}
                            onPress={() =>
                              handleQuickEndorse(lobby.creatorId, lobby.creatorName, b.id)
                            }
                          >
                            <Text style={styles.repMiniText}>+ {b.id}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.joinBtn, (isFull || expired) && styles.joinBtnDisabled]}
                disabled={isFull || expired}
                onPress={handleRequestSpot}
              >
                <Ionicons name="flash" size={20} color="#FFF" />
                <Text style={styles.joinBtnText}>
                  {expired
                    ? 'Lobby expirado'
                    : isFull
                    ? 'Lobby completo'
                    : 'Entrar (+1)'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Chat */}
        <View style={styles.chatSection}>
          <View style={styles.chatHeader}>
            <Ionicons name="chatbubbles-outline" size={18} color="#FF4655" />
            <Text style={styles.sectionTitle}>Chat</Text>
          </View>

          <View style={styles.messagesBox}>
            {lobby.messages.length === 0 ? (
              <Text style={styles.emptyChat}>Nenhuma mensagem ainda.</Text>
            ) : (
              lobby.messages.map((msg) => {
                const isMe = msg.senderId === user?.id;
                const time = new Date(msg.createdAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <View
                    key={msg.id}
                    style={[styles.msgBubble, isMe ? styles.msgBubbleMe : styles.msgBubbleOther]}
                  >
                    <Text style={styles.msgSender}>
                      {isMe ? 'Você' : msg.senderName} • {time}
                    </Text>
                    <Text style={styles.msgText}>{msg.text}</Text>
                  </View>
                );
              })
            )}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.quickScroll}
            contentContainerStyle={styles.quickContent}
          >
            {QUICK_REPLIES.map((qr) => (
              <TouchableOpacity
                key={qr}
                style={styles.quickChip}
                onPress={() => handleSendMessage(qr)}
              >
                <Text style={styles.quickChipText}>{qr}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.chatInputRow}>
            <TextInput
              style={styles.chatInput}
              placeholder="Mensagem..."
              placeholderTextColor="#6E7681"
              value={messageText}
              onChangeText={setMessageText}
            />
            <TouchableOpacity style={styles.sendBtn} onPress={() => handleSendMessage()}>
              <Ionicons name="send" size={18} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  center: { flex: 1, backgroundColor: '#0D1117', justifyContent: 'center' },
  content: { padding: 20, paddingBottom: 40 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  timerLabel: { color: '#E3B341', fontSize: 12, fontWeight: 'bold' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  badgeText: { fontSize: 12, fontWeight: 'bold' },
  spotsText: { color: '#3FB950', fontSize: 13, fontWeight: 'bold' },
  title: { color: '#F0F6FC', fontSize: 22, fontWeight: 'bold', marginBottom: 16 },
  renewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#238636',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  renewText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  sectionCard: {
    backgroundColor: '#161B22',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#30363D',
    gap: 14,
  },
  sectionTitle: { color: '#F0F6FC', fontSize: 16, fontWeight: 'bold' },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoLabel: { color: '#8B949E', fontSize: 14 },
  infoValueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoValue: { color: '#F0F6FC', fontSize: 14, fontWeight: '600' },
  leaderActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  leaderLink: { color: '#58A6FF', fontSize: 14, fontWeight: 'bold' },
  copyTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#21262D',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    gap: 6,
  },
  copyTagText: { color: '#F0F6FC', fontSize: 13, fontWeight: 'bold' },
  ownerSection: { marginTop: 22 },
  emptyCandidates: { color: '#8B949E', fontSize: 13, fontStyle: 'italic', marginTop: 6 },
  candidateCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#161B22',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#30363D',
    marginTop: 10,
    gap: 10,
  },
  candName: { color: '#58A6FF', fontSize: 15, fontWeight: 'bold' },
  candTag: { color: '#8B949E', fontSize: 12, marginTop: 2 },
  candMains: { color: '#C9D1D9', fontSize: 12, marginTop: 2 },
  acceptBtn: { backgroundColor: '#238636', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  acceptBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  acceptedBadge: { color: '#3FB950', fontWeight: 'bold', fontSize: 13 },
  repMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(63, 185, 80, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  repMiniText: { color: '#3FB950', fontSize: 11, fontWeight: 'bold' },
  crudActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#21262D',
    padding: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  editBtnText: { color: '#F0F6FC', fontWeight: 'bold', fontSize: 14 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FF7B72',
  },
  deleteBtnText: { color: '#FF7B72', fontWeight: 'bold', fontSize: 14 },
  visitorSection: { marginTop: 22 },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FF4655',
    padding: 15,
    borderRadius: 10,
  },
  joinBtnDisabled: { backgroundColor: '#30363D' },
  joinBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  requestedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(63, 185, 80, 0.15)',
    borderWidth: 1,
    borderColor: '#3FB950',
    padding: 14,
    borderRadius: 10,
  },
  requestedText: { color: '#F0F6FC', fontSize: 13 },
  visitorEndorseRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  chatSection: {
    marginTop: 24,
    backgroundColor: '#161B22',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  chatHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  messagesBox: { gap: 8, marginBottom: 12 },
  emptyChat: { color: '#8B949E', fontSize: 13, fontStyle: 'italic' },
  msgBubble: { padding: 10, borderRadius: 10, maxWidth: '85%' },
  msgBubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(255, 70, 85, 0.2)',
    borderWidth: 1,
    borderColor: '#FF4655',
  },
  msgBubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: '#0D1117',
    borderWidth: 1,
    borderColor: '#30363D',
  },
  msgSender: { color: '#8B949E', fontSize: 11, marginBottom: 3 },
  msgText: { color: '#F0F6FC', fontSize: 14 },
  quickScroll: { flexGrow: 0, marginBottom: 10 },
  quickContent: { gap: 6, alignItems: 'center' },
  quickChip: {
    backgroundColor: '#21262D',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  quickChipText: { color: '#C9D1D9', fontSize: 12 },
  chatInputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  chatInput: {
    flex: 1,
    backgroundColor: '#0D1117',
    borderWidth: 1,
    borderColor: '#30363D',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#F0F6FC',
    fontSize: 14,
  },
  sendBtn: {
    backgroundColor: '#FF4655',
    width: 42,
    height: 42,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});