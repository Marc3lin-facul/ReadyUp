import { useState } from 'react';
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
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import { GameType } from '../../src/types';

const GAMES: GameType[] = ['Valorant', 'League of Legends', 'Overwatch', 'Rainbow Six'];

export default function ProfileScreen() {
  const { user, updateProfile, signOut } = useAuth();
  const [gamerTag, setGamerTag] = useState(user?.gamerTag || '');
  const [favoriteGame, setFavoriteGame] = useState<GameType>(user?.favoriteGame || 'Valorant');

  if (!user) return null;

  async function pickFromGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Autorize o acesso à galeria para trocar a foto.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      await updateProfile({ avatarUri: result.assets[0].uri });
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }

  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Autorize o acesso à câmera para tirar uma foto.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      await updateProfile({ avatarUri: result.assets[0].uri });
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }

  async function handleSave() {
    if (!gamerTag.trim()) {
      Alert.alert('Aviso', 'A GamerTag não pode ficar vazia.');
      return;
    }
    await updateProfile({ gamerTag: gamerTag.trim(), favoriteGame });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Perfil Atualizado', 'Suas informações foram salvas.');
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Avatar + Botões Nativos de Câmera e Galeria */}
      <View style={styles.avatarSection}>
        {user.avatarUri ? (
          <Image source={{ uri: user.avatarUri }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Ionicons name="person" size={48} color="#8B949E" />
          </View>
        )}

        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.email}>{user.email}</Text>

        <View style={styles.photoActions}>
          <TouchableOpacity style={styles.photoBtn} onPress={takePhoto}>
            <Ionicons name="camera" size={16} color="#F0F6FC" />
            <Text style={styles.photoBtnText}>Tirar Foto</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.photoBtn} onPress={pickFromGallery}>
            <Ionicons name="images" size={16} color="#F0F6FC" />
            <Text style={styles.photoBtnText}>Galeria</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.label}>Minha GamerTag / Riot ID / Discord</Text>
      <TextInput
        style={styles.input}
        value={gamerTag}
        onChangeText={setGamerTag}
        placeholder="Ex: Nick#BR1"
        placeholderTextColor="#6E7681"
      />

      <Text style={styles.label}>Jogo Favorito</Text>
      <View style={styles.gameRow}>
        {GAMES.map((g) => (
          <TouchableOpacity
            key={g}
            style={[styles.gameChip, favoriteGame === g && styles.gameChipActive]}
            onPress={() => setFavoriteGame(g)}
          >
            <Text style={[styles.gameChipText, favoriteGame === g && { color: '#FFF' }]}>{g}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>Salvar Alterações</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
        <Ionicons name="log-out-outline" size={20} color="#FF7B72" />
        <Text style={styles.logoutText}>Encerrar Sessão (Logout)</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  content: { padding: 20, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', marginBottom: 24 },
  avatar: { width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderColor: '#FF4655' },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#161B22',
    borderWidth: 2,
    borderColor: '#30363D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { color: '#F0F6FC', fontSize: 22, fontWeight: 'bold', marginTop: 12 },
  email: { color: '#8B949E', fontSize: 13, marginTop: 2 },
  photoActions: { flexDirection: 'row', gap: 12, marginTop: 14 },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#21262D',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    gap: 6,
  },
  photoBtnText: { color: '#F0F6FC', fontSize: 13, fontWeight: '600' },
  label: { color: '#C9D1D9', fontSize: 14, fontWeight: '600', marginBottom: 8, marginTop: 12 },
  input: {
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
    borderRadius: 8,
    padding: 14,
    color: '#F0F6FC',
    fontSize: 15,
  },
  gameRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  gameChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
  },
  gameChipActive: { backgroundColor: '#FF4655', borderColor: '#FF4655' },
  gameChipText: { color: '#8B949E', fontSize: 13, fontWeight: '600' },
  saveBtn: {
    backgroundColor: '#FF4655',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  saveBtnText: { color: '#FFF', fontSize: 15, fontWeight: 'bold' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FF7B72',
  },
  logoutText: { color: '#FF7B72', fontSize: 15, fontWeight: 'bold' },
});