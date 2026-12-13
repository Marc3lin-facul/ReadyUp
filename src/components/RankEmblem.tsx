import { useState, useEffect } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RANK_COLORS } from '../constants/games';

interface Props {
  rank: string;
  icon?: string;
  size?: number;
}

export function RankEmblem({ rank, icon, size = 32 }: Props) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [icon]);

  if (icon && !imgFailed) {
    return (
      <Image
        source={{ uri: icon }}
        onError={() => setImgFailed(true)}
        style={{ width: size, height: size, resizeMode: 'contain' }}
      />
    );
  }

  const color = RANK_COLORS[rank] || '#E3B341';

  return (
    <View
      style={[
        styles.shieldBox,
        {
          width: size,
          height: size,
          borderRadius: size * 0.28,
          backgroundColor: `${color}22`,
          borderColor: color,
        },
      ]}
    >
      <Ionicons name="shield" size={size * 0.62} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  shieldBox: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});