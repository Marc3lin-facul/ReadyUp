import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
} from 'react-native';
import { useLocalSearchParams, Stack, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useAuth } from '../../src/contexts/AuthContext';
import { GAMES_CONFIG, REPUTATION_BADGES } from '../../src/constants/games';
import { GameType, ReputationBadgeType } from '../../src/types';
import { RankEmblem } from '../../src/components/RankEmblem';

export default function PlayerSteamProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, getUserById, toggleFollow, endorseUser } = useAuth();
  const [selectedBadges, setSelectedBadges] = useState<ReputationBadgeType[]>([]);
  const [endorsedNow, setEndorsedNow] = useState(false);

  const player = id ? getUserById(id) : undefined;

  if (!player) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: 'Perfil' }} />
        <Text style={styles.emptyText}>Jogador não encontrado.</Text>
      </View>
    );
  }

  const isMe = user?.id === player.id;
  const isFollowing = user?.followingIds?.includes(player.id) ?? false;

  const totalEndorsements = Object.values(player.reputation || {}).reduce((acc, v) => acc + v, 0);
  const steamLevel = Math.max(1, Math.floor(totalEndorsements / 5) + 1);
  const configuredGames = Object.keys(player.gameProfiles || {}) as GameType[];

  async function handleToggleFollow() {
    if (!player) return;
    await toggleFollow(player.id);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }

  async function handleCopyTag(tag: string) {
    await Clipboard.setStringAsync(tag);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Tag Copiada', `${tag} pronta para colar no jogo.`);
  }

  function toggleBadgeSelection(badge: ReputationBadgeType) {
    setSelectedBadges((prev) =>
      prev.includes(badge) ? prev.filter((b) => b !== badge) : [...prev, badge]
    );
  }

  async function handleSendEndorsement() {
    if (!player || selectedBadges.length === 0) return;
    await endorseUser(player.id, selectedBadges);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setEndorsedNow(true);
    setSelectedBadges([]);
    Alert.alert('Reputação Enviada', `Você recomendou ${player.name}!`);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: player.name }} />

      {/* Cabeçalho estilo Steam com Card visível */}
      <View style={styles.steamHeader}>
        {player.bannerUrl ? (
          <Image source={{ uri: player.bannerUrl }} style={styles.bannerImg} />
        ) : (
          <View style={styles.bannerFallback} />
        )}

        <View style={styles.headerBody}>
          <View style={styles.profileTopRow}>
            <View
              style={[
                styles.avatarFrame,
                player.soloStatus?.active && styles.avatarFrameOnline,
              ]}
            >
              {player.avatarUri ? (
                <Image source={{ uri: player.avatarUri }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={40} color="#94A3B8" />
                </View>
              )}
            </View>

            <View style={styles.identityBox}>
              <Text style={styles.playerName}>{player.name}</Text>
              <Text style={styles.statusLine}>
                {player.soloStatus?.active
                  ? `Disponível • ${GAMES_CONFIG[player.soloStatus.game].shortName} (${player.soloStatus.role})`
                  : 'Online no ReadyUp'}
              </Text>

              <View style={styles.statsRow}>
                <Text style={styles.statText}>
                  <Text style={styles.statBold}>{player.followersCount}</Text> seguidores
                </Text>
                <Text style={styles.statDot}>•</Text>
                <Text style={styles.statText}>
                  <Text style={styles.statBold}>{player.followingIds?.length || 0}</Text> seguindo
                </Text>
              </View>
            </View>

            <View style={styles.levelBadge}>
              <Text style={styles.levelLabel}>Nível</Text>
              <View style={styles.levelCircle}>
                <Text style={styles.levelNum}>{steamLevel}</Text>
              </View>
            </View>
          </View>

          {player.bio ? <Text style={styles.bioText}>{player.bio}</Text> : null}

          {isMe ? (
            <TouchableOpacity
              style={styles.followBtn}
              onPress={() => router.push('/profile/edit')}
            >
              <Ionicons name="create-outline" size={16} color="#FFF" />
              <Text style={styles.followBtnText}>Editar Perfil</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.followBtn, isFollowing && styles.followingBtn]}
              onPress={handleToggleFollow}
            >
              <Ionicons
                name={isFollowing ? 'checkmark' : 'person-add'}
                size={16}
                color={isFollowing ? '#66C0F4' : '#FFF'}
              />
              <Text style={[styles.followBtnText, isFollowing && { color: '#66C0F4' }]}>
                {isFollowing ? 'Seguindo' : 'Seguir'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Reputação & Selos */}
      <View style={styles.showcaseCard}>
        <View style={styles.showcaseHeader}>
          <Text style={styles.showcaseTitle}>Reputação</Text>
          <Text style={styles.showcaseCount}>{totalEndorsements} recomendações</Text>
        </View>

        <View style={styles.repGrid}>
          {REPUTATION_BADGES.map((badge) => {
            const count = player.reputation?.[badge.id] || 0;
            return (
              <View key={badge.id} style={styles.repItem}>
                <Ionicons name={badge.icon} size={16} color={badge.color} />
                <Text style={styles.repLabel}>{badge.id}</Text>
                <View style={[styles.repCountPill, { backgroundColor: `${badge.color}22` }]}>
                  <Text style={[styles.repCountText, { color: badge.color }]}>{count}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {!isMe && !endorsedNow && (
          <View style={styles.endorseBox}>
            <Text style={styles.endorsePrompt}>Recomendar {player.name}:</Text>
            <View style={styles.endorseChips}>
              {REPUTATION_BADGES.map((badge) => {
                const active = selectedBadges.includes(badge.id);
                return (
                  <TouchableOpacity
                    key={badge.id}
                    style={[
                      styles.endorseChip,
                      active && { borderColor: badge.color, backgroundColor: `${badge.color}22` },
                    ]}
                    onPress={() => toggleBadgeSelection(badge.id)}
                  >
                    <Text style={[styles.endorseChipText, active && { color: '#FFF' }]}>
                      + {badge.id}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {selectedBadges.length > 0 && (
              <TouchableOpacity style={styles.sendRepBtn} onPress={handleSendEndorsement}>
                <Text style={styles.sendRepText}>Enviar Recomendação</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* Vitrine de Jogos */}
      <View style={styles.showcaseCard}>
        <View style={styles.showcaseHeader}>
          <Text style={styles.showcaseTitle}>Vitrine de Jogos</Text>
          <Text style={styles.showcaseCount}>{configuredGames.length} jogos</Text>
        </View>

        {configuredGames.length === 0 ? (
          <Text style={styles.emptyText}>Nenhum jogo exibido no perfil ainda.</Text>
        ) : (
          configuredGames.map((g) => {
            const gp = player.gameProfiles[g]!;
            const gConfig = GAMES_CONFIG[g];
            return (
              <View
                key={g}
                style={[styles.gameShowcaseRow, { borderLeftColor: gConfig.color }]}
              >
                <View style={styles.gameShowcaseTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.gameName, { color: gConfig.color }]}>
                      {gConfig.shortName}
                    </Text>
                    <TouchableOpacity
                      style={styles.tagRow}
                      onPress={() => handleCopyTag(gp.gamerTag)}
                    >
                      <Text style={styles.gameTag}>{gp.gamerTag}</Text>
                      <Ionicons name="copy-outline" size={13} color="#8B949E" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.rankBox}>
                    <RankEmblem rank={gp.rank} icon={gp.rankIcon} size={32} />
                    <Text style={styles.rankName}>{gp.rank}</Text>
                  </View>
                </View>

                {gp.favoriteCharacters && gp.favoriteCharacters.length > 0 && (
                  <View style={styles.mainsRow}>
                    {gp.favoriteCharacters.map((c) => (
                      <View key={c.id} style={styles.mainPill}>
                        {c.icon ? (
                          <Image source={{ uri: c.icon }} style={styles.mainIcon} />
                        ) : (
                          <Ionicons name="shield-half" size={14} color="#3B82F6" />
                        )}
                        <Text style={styles.mainName}>{c.name}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  center: { flex: 1, backgroundColor: '#0D1117', justifyContent: 'center', alignItems: 'center' },
  content: { paddingBottom: 40 },
  steamHeader: {
    backgroundColor: '#171A21',
    borderBottomWidth: 1,
    borderBottomColor: '#2A475E',
    overflow: 'hidden',
  },
  bannerImg: {
    width: '100%',
    height: 155,
    resizeMode: 'cover',
  },
  bannerFallback: {
    width: '100%',
    height: 100,
    backgroundColor: '#1B2838',
  },
  headerBody: {
    paddingHorizontal: 18,
    paddingBottom: 18,
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarFrame: {
    marginTop: -36,
    padding: 3,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#66C0F4',
    backgroundColor: '#171A21',
  },
  avatarFrameOnline: {
    borderColor: '#57CBDE',
  },
  avatar: { width: 72, height: 72, borderRadius: 8 },
  avatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 8,
    backgroundColor: '#2A475E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityBox: { flex: 1, paddingTop: 6 },
  playerName: { color: '#FFFFFF', fontSize: 21, fontWeight: 'bold' },
  statusLine: { color: '#57CBDE', fontSize: 12, fontWeight: '600', marginTop: 2 },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  statText: { color: '#8F98A0', fontSize: 12 },
  statBold: { color: '#FFFFFF', fontWeight: 'bold' },
  statDot: { color: '#8F98A0', fontSize: 12 },
  levelBadge: { alignItems: 'center', paddingTop: 4 },
  levelLabel: { color: '#8F98A0', fontSize: 10, marginBottom: 3 },
  levelCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: '#66C0F4',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1B2838',
  },
  levelNum: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  bioText: { color: '#C6D4DF', fontSize: 13, marginTop: 12, lineHeight: 19 },
  followBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2A475E',
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#66C0F4',
  },
  followingBtn: {
    backgroundColor: 'rgba(102, 192, 244, 0.12)',
  },
  followBtnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  showcaseCard: {
    backgroundColor: '#161B22',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: '#2A475E',
  },
  showcaseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  showcaseTitle: { color: '#F0F6FC', fontSize: 16, fontWeight: 'bold' },
  showcaseCount: { color: '#8F98A0', fontSize: 12 },
  repGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  repItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0D1117',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#21262D',
  },
  repLabel: { color: '#C9D1D9', fontSize: 12, fontWeight: '600' },
  repCountPill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  repCountText: { fontSize: 11, fontWeight: 'bold' },
  endorseBox: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#21262D',
  },
  endorsePrompt: { color: '#8B949E', fontSize: 12, marginBottom: 8 },
  endorseChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  endorseChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#0D1117',
    borderWidth: 1,
    borderColor: '#30363D',
  },
  endorseChipText: { color: '#8B949E', fontSize: 12, fontWeight: '600' },
  sendRepBtn: {
    backgroundColor: '#238636',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  sendRepText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  gameShowcaseRow: {
    backgroundColor: '#0D1117',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 4,
  },
  gameShowcaseTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  gameName: { fontSize: 15, fontWeight: 'bold' },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  gameTag: { color: '#C9D1D9', fontSize: 13 },
  rankBox: { alignItems: 'center', gap: 3 },
  rankName: { color: '#F0F6FC', fontSize: 11, fontWeight: 'bold' },
  mainsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  mainPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#161B22',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  mainIcon: { width: 20, height: 20, borderRadius: 10 },
  mainName: { color: '#C9D1D9', fontSize: 12 },
  emptyText: { color: '#8B949E', fontSize: 13 },
});