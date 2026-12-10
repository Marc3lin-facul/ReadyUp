import { useState, useCallback } from 'react';
import { View, Text, FlatList, RefreshControl, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Lobby } from '../../src/types';
import { getLobbies } from '../../src/services/lobbyStorage';
import { LobbyCard } from '../../src/components/LobbyCard';
import { GameFilterBar, FilterOption } from '../../src/components/GameFilterBar';
import { LoadingOrError } from '../../src/components/LoadingOrError';

export default function ExploreScreen() {
  const [lobbies, setLobbies] = useState<Lobby[]>([]);
  const [selectedGame, setSelectedGame] = useState<FilterOption>('Todos');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLobbies = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const data = await getLobbies();
      setLobbies(data);
    } catch (err) {
      setError('Não foi possível carregar os lobbies.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLobbies();
    }, [loadLobbies])
  );

  const filteredLobbies =
    selectedGame === 'Todos'
      ? lobbies
      : lobbies.filter((item) => item.game === selectedGame);

  return (
    <View style={styles.container}>
      <GameFilterBar selected={selectedGame} onSelect={setSelectedGame} />

      {loading && lobbies.length === 0 ? (
        <LoadingOrError loading={true} loadingText="Buscando parties precisando de +1..." />
      ) : error ? (
        <LoadingOrError loading={false} error={error} onRetry={() => loadLobbies()} />
      ) : (
        <FlatList
          data={filteredLobbies}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <LobbyCard
              lobby={item}
              onPress={() => router.push(`/lobby/${item.id}`)}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadLobbies(true)}
              tintColor="#FF4655"
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>Nenhum lobby encontrado</Text>
              <Text style={styles.emptySub}>
                Seja o primeiro a criar uma vaga +1 para {selectedGame}!
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D1117',
  },
  listContent: {
    paddingBottom: 24,
  },
  emptyBox: {
    padding: 40,
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#F0F6FC',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  emptySub: {
    color: '#8B949E',
    fontSize: 14,
    textAlign: 'center',
  },
});