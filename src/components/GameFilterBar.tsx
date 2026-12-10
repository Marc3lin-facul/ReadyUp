import { ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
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
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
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
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#30363D',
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