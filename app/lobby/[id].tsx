import { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as Notifications from 'expo-notifications';
import { Lobby } from '../../src/types';
import { GAMES_CONFIG } from '../../src/constants/games';
import { useAuth } from '../../src/contexts/AuthContext';
import {
  getLobbyById,
  requestToJoinLobby,
  acceptCandidate,
  deleteLobby,
} from '../../src/services/lobbyStorage';
import { LoadingOrError } from '../../src/components/LoadingOrError';

export default function LobbyDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();

  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);
      const data = await getLobbyById(id);
      if (!data) {
        setError('Lobby não encontrado.');
      } else {
        setLobby(data);
      }
    } catch {
      setError('Erro ao carregar detalhes do lobby.');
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
        <LoadingOrError loading={true} loadingText="Carregando lobby..." />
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
  const isFull = lobby.status === 'full' || lobby.currentPlayers >= lobby.maxPlayers;
  const myRequest = lobby.candidates.find((c) => c.userId === user?.id);

  async function handleCopyTag() {
    if (!lobby) return;
    await Clipboard.setStringAsync(lobby.creatorTag);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Tag Copiada', `${lobby.creatorTag} pronta para colar no jogo!`);
  }

  async function handleRequestSpot() {
    if (!user || !lobby) return;
    try {
      const updated = await requestToJoinLobby(lobby.id, {
        userId: user.id,
        userName: user.name,
        gamerTag: user.gamerTag,
      });
      setLobby(updated);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Solicitação de +1 enviada!',
          body: `Você pediu para completar a party de ${lobby.creatorName} (${lobby.game}).`,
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
        title: 'Party Completa (5/5)!',
        body: `${candidateName} entrou como +1. Bora puxar a ranqueada!`,
      },
      trigger: null,
    });
  }

  function handleDelete() {
    if (!lobby) return;
    Alert.alert(
      'Excluir Lobby',
      'Tem certeza que deseja encerrar e remover este lobby?',
      [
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
      ]
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Cabeçalho */}
      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: `${gameConfig.color}22`, borderColor: gameConfig.color }]}>
          <Text style={[styles.badgeText, { color: gameConfig.color }]}>{gameConfig.shortName}</Text>
        </View>
        <Text style={[styles.spotsText, isFull && { color: '#8B949E' }]}>
          {isFull ? 'Lobby Completo (5/5)' : `${lobby.currentPlayers}/${lobby.maxPlayers} Jogadores • Falta +1`}
        </Text>
      </View>

      <Text style={styles.title}>{lobby.title}</Text>

      {/* Card de Requisitos */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Requisitos da Vaga</Text>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Elo / Patente:</Text>
          <View style={styles.infoValueRow}>
            {lobby.rankIcon ? <Image source={{ uri: lobby.rankIcon }} style={styles.icon} /> : null}
            <Text style={styles.infoValue}>{lobby.rankRequired}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Função / Rota:</Text>
          <Text style={styles.infoValue}>{lobby.roleNeeded}</Text>
        </View>

        {lobby.characterName ? (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Personagem Sugerido:</Text>
            <View style={styles.infoValueRow}>
              {lobby.characterIcon ? (
                <Image source={{ uri: lobby.characterIcon }} style={styles.avatar} />
              ) : null}
              <Text style={styles.infoValue}>{lobby.characterName}</Text>
            </View>
          </View>
        ) : null}

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Líder da Party:</Text>
          <TouchableOpacity style={styles.copyTagPill} onPress={handleCopyTag}>
            <Text style={styles.copyTagText}>{lobby.creatorTag}</Text>
            <Ionicons name="copy-outline" size={14} color="#FF4655" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tags */}
      {lobby.tags.length > 0 && (
        <View style={styles.tagsWrap}>
          {lobby.tags.map((tag) => (
            <View key={tag} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Ações do Dono vs Visitante */}
      {isOwner ? (
        <View style={styles.ownerSection}>
          <Text style={styles.sectionTitle}>
            Candidatos para +1 ({lobby.candidates.length})
          </Text>

          {lobby.candidates.length === 0 ? (
            <Text style={styles.emptyCandidates}>
              Nenhum jogador pediu vaga ainda. Aguarde ou edite os requisitos do lobby.
            </Text>
          ) : (
            lobby.candidates.map((cand) => (
              <View key={cand.userId} style={styles.candidateCard}>
                <View>
                  <Text style={styles.candName}>{cand.userName}</Text>
                  <Text style={styles.candTag}>{cand.gamerTag}</Text>
                </View>

                {cand.status === 'accepted' ? (
                  <Text style={styles.acceptedBadge}>Aceito na Party</Text>
                ) : (
                  <TouchableOpacity
                    style={styles.acceptBtn}
                    onPress={() => handleAccept(cand.userId, cand.userName)}
                  >
                    <Text style={styles.acceptBtnText}>Aceitar +1</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))
          )}

          <View style={styles.crudActions}>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => router.push(`/lobby/edit/${lobby.id}`)}
            >
              <Ionicons name="create-outline" size={18} color="#F0F6FC" />
              <Text style={styles.editBtnText}>Editar Lobby</Text>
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
              <Text style={styles.requestedText}>
                {myRequest.status === 'accepted'
                  ? 'Você foi aceito! Copie a tag acima e entre no jogo.'
                  : 'Solicitação enviada! Aguardando o líder aceitar.'}
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.joinBtn, isFull && styles.joinBtnDisabled]}
              disabled={isFull}
              onPress={handleRequestSpot}
            >
              <Ionicons name="flash" size={20} color="#FFF" />
              <Text style={styles.joinBtnText}>
                {isFull ? 'Lobby já está completo' : 'Quero completar (+1)'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  center: { flex: 1, backgroundColor: '#0D1117', justifyContent: 'center' },
  content: { padding: 20, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, borderWidth: 1 },
  badgeText: { fontSize: 12, fontWeight: 'bold' },
  spotsText: { color: '#3FB950', fontSize: 13, fontWeight: 'bold' },
  title: { color: '#F0F6FC', fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
  sectionCard: {
    backgroundColor: '#161B22',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#30363D',
    gap: 14,
  },
  sectionTitle: { color: '#F0F6FC', fontSize: 16, fontWeight: 'bold', marginBottom: 4 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoLabel: { color: '#8B949E', fontSize: 14 },
  infoValueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoValue: { color: '#F0F6FC', fontSize: 14, fontWeight: '600' },
  icon: { width: 20, height: 20, resizeMode: 'contain' },
  avatar: { width: 22, height: 22, borderRadius: 11 },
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
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  tag: { backgroundColor: '#21262D', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6 },
  tagText: { color: '#C9D1D9', fontSize: 12 },
  ownerSection: { marginTop: 24 },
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
  },
  candName: { color: '#F0F6FC', fontSize: 15, fontWeight: 'bold' },
  candTag: { color: '#8B949E', fontSize: 12, marginTop: 2 },
  acceptBtn: { backgroundColor: '#238636', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  acceptBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  acceptedBadge: { color: '#3FB950', fontWeight: 'bold', fontSize: 13 },
  crudActions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#21262D',
    padding: 14,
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
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FF7B72',
  },
  deleteBtnText: { color: '#FF7B72', fontWeight: 'bold', fontSize: 14 },
  visitorSection: { marginTop: 28 },
  joinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FF4655',
    padding: 16,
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
  requestedText: { color: '#F0F6FC', fontSize: 14, flex: 1 },
});