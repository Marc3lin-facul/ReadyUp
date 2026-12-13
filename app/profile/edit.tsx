import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import { getProfileBanners, ProfileBannerOption } from '../../src/services/gameApi';
import { LoadingOrError } from '../../src/components/LoadingOrError';

export default function EditProfileScreen() {
  const { user, updateProfile } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUri, setAvatarUri] = useState<string | undefined>(user?.avatarUri);
  const [bannerUrl, setBannerUrl] = useState<string | undefined>(user?.bannerUrl);

  const [banners, setBanners] = useState<ProfileBannerOption[]>([]);
  const [loadingBanners, setLoadingBanners] = useState(true);

  useEffect(() => {
    loadBanners();
  }, []);

  async function loadBanners() {
    try {
      setLoadingBanners(true);
      const list = await getProfileBanners();
      setBanners(list);
    } finally {
      setLoadingBanners(false);
    }
  }

  async function pickFromGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Autorize o acesso à galeria.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }

  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Autorize o acesso à câmera.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }

  async function handleSave() {
    if (!name.trim()) {
      Alert.alert('Campo obrigatório', 'Seu nome não pode ficar vazio.');
      return;
    }

    await updateProfile({
      name: name.trim(),
      bio: bio.trim(),
      avatarUri,
      bannerUrl,
    });

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  }

  if (!user) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Prévia ao vivo do Card + Avatar */}
      <Text style={styles.sectionLabel}>Prévia</Text>
      <View style={styles.previewBox}>
        {bannerUrl ? (
          <Image source={{ uri: bannerUrl }} style={styles.previewBanner} />
        ) : (
          <View style={styles.previewBannerFallback} />
        )}

        <View style={styles.previewBottom}>
          <View style={styles.avatarFrame}>
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={32} color="#94A3B8" />
              </View>
            )}
          </View>
          <View style={{ flex: 1, paddingTop: 6 }}>
            <Text style={styles.previewName}>{name || 'Seu Nome'}</Text>
            <Text style={styles.previewBio} numberOfLines={1}>
              {bio || 'Sem bio definida'}
            </Text>
          </View>
        </View>
      </View>

      {/* Foto de Perfil */}
      <Text style={styles.sectionLabel}>Foto de Perfil</Text>
      <View style={styles.photoRow}>
        <TouchableOpacity style={styles.photoBtn} onPress={takePhoto}>
          <Ionicons name="camera" size={18} color="#F0F6FC" />
          <Text style={styles.photoBtnText}>Tirar Foto</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.photoBtn} onPress={pickFromGallery}>
          <Ionicons name="images" size={18} color="#F0F6FC" />
          <Text style={styles.photoBtnText}>Galeria</Text>
        </TouchableOpacity>

        {avatarUri && (
          <TouchableOpacity
            style={styles.removePhotoBtn}
            onPress={() => setAvatarUri(undefined)}
          >
            <Ionicons name="trash-outline" size={18} color="#FF7B72" />
          </TouchableOpacity>
        )}
      </View>

      {/* Nome e Bio */}
      <Text style={styles.sectionLabel}>Nome</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Seu nickname"
        placeholderTextColor="#6E7681"
      />

      <Text style={styles.sectionLabel}>Bio</Text>
      <TextInput
        style={[styles.input, styles.bioInput]}
        value={bio}
        onChangeText={setBio}
        placeholder="Conte um pouco sobre seu estilo de jogo..."
        placeholderTextColor="#6E7681"
        multiline
      />

      {/* Seletor de Card */}
      <View style={styles.cardHeaderRow}>
        <Text style={styles.sectionLabel}>Card do Perfil</Text>
        {bannerUrl && (
          <TouchableOpacity onPress={() => setBannerUrl(undefined)}>
            <Text style={styles.clearCardText}>Remover card</Text>
          </TouchableOpacity>
        )}
      </View>

      {loadingBanners ? (
        <LoadingOrError loading={true} loadingText="Carregando cards..." />
      ) : (
        <View style={styles.cardsGrid}>
          {banners.map((item) => {
            const selected = bannerUrl === item.url;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.cardOption, selected && styles.cardOptionSelected]}
                onPress={() => {
                  setBannerUrl(item.url);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }}
                activeOpacity={0.85}
              >
                <Image source={{ uri: item.url }} style={styles.cardOptionImg} />
                <View style={styles.cardOptionFooter}>
                  <Text style={styles.cardOptionLabel} numberOfLines={1}>
                    {item.label}
                  </Text>
                  {selected && <Ionicons name="checkmark-circle" size={16} color="#66C0F4" />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>Salvar Alterações</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  content: { padding: 16, paddingBottom: 40 },
  sectionLabel: {
    color: '#F0F6FC',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 14,
    marginBottom: 8,
  },
  previewBox: {
    backgroundColor: '#171A21',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#2A475E',
  },
  previewBanner: {
    width: '100%',
    height: 135,
    resizeMode: 'cover',
  },
  previewBannerFallback: {
    width: '100%',
    height: 110,
    backgroundColor: '#1B2838',
  },
  previewBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 14,
    gap: 12,
  },
  avatarFrame: {
    marginTop: -32,
    padding: 3,
    borderRadius: 12,
    backgroundColor: '#171A21',
    borderWidth: 2,
    borderColor: '#66C0F4',
  },
  avatar: { width: 64, height: 64, borderRadius: 8 },
  avatarPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: '#2A475E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewName: { color: '#FFF', fontSize: 17, fontWeight: 'bold' },
  previewBio: { color: '#8F98A0', fontSize: 12, marginTop: 2 },
  photoRow: { flexDirection: 'row', gap: 10 },
  photoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
    paddingVertical: 12,
    borderRadius: 8,
  },
  photoBtnText: { color: '#F0F6FC', fontSize: 13, fontWeight: '600' },
  removePhotoBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#FF7B72',
    paddingHorizontal: 14,
    borderRadius: 8,
  },
  input: {
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
    borderRadius: 8,
    padding: 12,
    color: '#F0F6FC',
    fontSize: 14,
  },
  bioInput: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clearCardText: { color: '#FF7B72', fontSize: 12, fontWeight: '600', marginTop: 6 },
  cardsGrid: { gap: 12 },
  cardOption: {
    backgroundColor: '#161B22',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#30363D',
  },
  cardOptionSelected: {
    borderColor: '#66C0F4',
  },
  cardOptionImg: {
    width: '100%',
    height: 115,
    resizeMode: 'cover',
  },
  cardOptionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#171A21',
  },
  cardOptionLabel: { color: '#C6D4DF', fontSize: 13, fontWeight: '600', flex: 1 },
  saveBtn: {
    backgroundColor: '#FF4655',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 24,
  },
  saveBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
});