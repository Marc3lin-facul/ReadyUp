import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import { GameType } from '../../src/types';

const GAMES: GameType[] = ['Valorant', 'League of Legends', 'Overwatch', 'Rainbow Six'];

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [gamerTag, setGamerTag] = useState('');
  const [password, setPassword] = useState('');
  const [favoriteGame, setFavoriteGame] = useState<GameType>('Valorant');
  const [error, setError] = useState('');

  async function handleRegister() {
    setError('');
    if (!name.trim() || !email.trim() || !gamerTag.trim() || !password.trim()) {
      setError('Preencha todos os campos obrigatórios.');
      return;
    }
    if (password.length < 4) {
      setError('A senha deve ter pelo menos 4 caracteres.');
      return;
    }

    try {
      await signUp({ name, email, gamerTag, password, favoriteGame });
    } catch (err: any) {
      setError(err.message || 'Erro ao criar conta.');
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.inner}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#F0F6FC" />
          </TouchableOpacity>

          <Text style={styles.title}>Criar Conta</Text>
          <Text style={styles.subtitle}>Configure seu perfil gamer para entrar em parties.</Text>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Text style={styles.label}>Nome ou Nickname</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Cauê"
            placeholderTextColor="#6E7681"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>GamerTag / Riot ID / Discord</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Nick#BR1 ou Discord"
            placeholderTextColor="#6E7681"
            value={gamerTag}
            onChangeText={setGamerTag}
          />

          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={styles.input}
            placeholder="seu@email.com"
            placeholderTextColor="#6E7681"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />

          <Text style={styles.label}>Senha</Text>
          <TextInput
            style={styles.input}
            placeholder="Mínimo 4 caracteres"
            placeholderTextColor="#6E7681"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Text style={styles.label}>Jogo Principal</Text>
          <View style={styles.gameRow}>
            {GAMES.map((game) => (
              <TouchableOpacity
                key={game}
                style={[styles.gameChip, favoriteGame === game && styles.gameChipActive]}
                onPress={() => setFavoriteGame(game)}
              >
                <Text style={[styles.gameChipText, favoriteGame === game && { color: '#FFF' }]}>
                  {game}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.button} onPress={handleRegister}>
            <Text style={styles.buttonText}>Finalizar Cadastro</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D1117' },
  inner: { padding: 24 },
  backBtn: { marginBottom: 16 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#F0F6FC' },
  subtitle: { fontSize: 14, color: '#8B949E', marginBottom: 24, marginTop: 4 },
  errorText: { color: '#FF7B72', marginBottom: 12, fontSize: 13 },
  label: { color: '#C9D1D9', fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: {
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
    borderRadius: 8,
    padding: 14,
    color: '#F0F6FC',
    fontSize: 15,
    marginBottom: 16,
  },
  gameRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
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
  button: {
    backgroundColor: '#FF4655',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
});