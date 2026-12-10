import { View, Text, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  loading: boolean;
  error?: string | null;
  onRetry?: () => void;
  loadingText?: string;
}

export function LoadingOrError({
  loading,
  error,
  onRetry,
  loadingText = 'Carregando dados...',
}: Props) {
  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#FF4655" />
        <Text style={styles.text}>{loadingText}</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.container}>
        <Ionicons name="cloud-offline-outline" size={36} color="#FF7B72" />
        <Text style={styles.errorText}>{error}</Text>
        {onRetry && (
          <TouchableOpacity style={styles.retryBtn} onPress={onRetry}>
            <Text style={styles.retryText}>Tentar novamente</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  text: {
    color: '#8B949E',
    fontSize: 14,
  },
  errorText: {
    color: '#FF7B72',
    fontSize: 14,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 6,
    backgroundColor: '#21262D',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  retryText: {
    color: '#F0F6FC',
    fontWeight: '600',
    fontSize: 13,
  },
});