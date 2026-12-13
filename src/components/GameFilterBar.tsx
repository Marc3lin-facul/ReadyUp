import { View, ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { GameType } from '../types';
import { GAMES_CONFIG } from '../constants/games';

export type FilterOption = 'Todos' | GameType;

interface Props {
  selected: FilterOption;
  onSelect: (option: FilterOption) => void;
}

const OPTIONS: FilterOption[] = [
  'Todos',
  'Valorant',
  'League of Legends',
  'Overwatch',
  'Rainbow Six',
];

export function GameFilterBar({ selected, onSelect }: Props) {
  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.container}
      >
        {OPTIONS.map((option) => {
          const isActive = selected === option;
          const activeColor = option === 'Todos' ? '#FF4655' : GAMES_CONFIG[option].color;
          const label = option === 'Todos' ? 'Todos os Jogos' : GAMES_CONFIG[option].shortName;

          return (
            <TouchableOpacity
              key={option}
              style={[
                styles.chip,
                isActive && { backgroundColor: activeColor, borderColor: activeColor },
              ]}
              onPress={() => onSelect(option)}
            >
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    height: 58,
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
  },
  container: {
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
  },
  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipText: {
    color: '#8B949E',
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
});