import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Lobby } from '../../../src/types';
import { GAMES_CONFIG } from '../../../src/constants/games';
import { getLobbyById, updateLobby } from '../../../src/services/lobbyStorage';
import { LoadingOrError } from '../../../src/components/LoadingOrError';

export default function EditLobbyScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [title, setTitle] = useState('');
  const [rankRequired, setRankRequired] = useState('');
  const [roleNeeded, setRoleNeeded] = useState('');
  const [status, setStatus] = useState<'open' | 'full'>('open');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getLobbyById(id).then((data) => {
      if (data) {
        setLobby(data);
        setTitle(data.title);
        setRankRequired(data.rankRequired);
        setRoleNeeded(data.roleNeeded);
        setStatus(data.status);
      }
      setLoading(false);
    });
  }, [id]);

  if (loading || !lobby) {
    return (
      <View style={styles.center}>
        <LoadingOrError loading={loading} error={!lobby ? 'Lobby não encontrado' : null} />
      </View>
    );
  }

  const gameConfig = GAMES_CONFIG[lobby.game];

  async function handleSave() {
    if (!lobby) return;
    if (!title.trim()) {
      Alert.alert('Aviso', 'O título não pode ficar vazio.');
      return;
    }

    await updateLobby(lobby.id, {
      title: title.trim(),
      rankRequired,
      roleNeeded,
      status,
      currentPlayers: status === 'full' ? 5 : 4,
    });

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Título da Party</Text>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        placeholderTextColor="#6E7681"
      />

      <Text style={styles.label}>Status da Vaga</Text>
      <View style={styles.rowWrap}>
        <TouchableOpacity
          style={[styles.chip, status === 'open' && styles.activeGreen]}
          onPress={() => setStatus('open')}
        >
          <Text style={[styles.chipText, status === 'open' && { color: '#FFF' }]}>
            Procurando +1 (4/5)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.chip, status === 'full' && styles.activeChip]}
          onPress={() => setStatus('full')}
        >
          <Text style={[styles.chipText, status === 'full' && { color: '#FFF' }]}>
            Lobby Completo (5/5)
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Elo / Patente Exigida</Text>
      <View style={styles.rowWrap}>
        {gameConfig.defaultRanks.map((rank) => (
          <TouchableOpacity
            key={rank}
            style={[styles.chip, rankRequired === rank && styles.activeChip]}
            onPress={() => setRankRequired(rank)}
          >
            <Text style={[styles.chipText, rankRequired === rank && { color: '#FFF' }]}>{rank}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Função Necessária</Text>
      <View style={styles.rowWrap}>
        {gameConfig.roles.map((role) => (
          <TouchableOpacity
            key={role}
            style={[styles.chip, roleNeeded === role && styles.activeChip]}
            onPress={() => setRoleNeeded(role)}
          >
            <Text style={[styles.chipText, roleNeeded === role && { color: '#FFF' }]}>{role}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>Salvar Alterações</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  center: { flex: 1, backgroundColor: '#0D1117', justifyContent: 'center' },
  content: { padding: 20, paddingBottom: 40 },
  label: { color: '#F0F6FC', fontSize: 14, fontWeight: 'bold', marginTop: 16, marginBottom: 8 },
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
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
  },
  activeChip: { backgroundColor: '#FF4655', borderColor: '#FF4655' },
  activeGreen: { backgroundColor: '#238636', borderColor: '#238636' },
  chipText: { color: '#8B949E', fontSize: 13, fontWeight: '600' },
  saveBtn: {
    backgroundColor: '#FF4655',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 28,
  },
  saveBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
});