import { StyleSheet, View } from 'react-native';

import { colors, shadow } from '@/theme';

import { SpringIn } from './motion';
import { Photo } from './photo';

const TILT = [-11, 0, 11];

/** Three dishes fanned out like photos on a table. Used where a screen would otherwise be empty. */
export function FoodFan({ photos, size = 116 }: { photos: string[]; size?: number }) {
  const shown = photos.slice(0, 3);
  return (
    <View
      style={[styles.fan, { height: size * 1.5 }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {shown.map((uri, i) => {
        const at = shown.length === 1 ? 1 : i;
        return (
          <View
            key={uri}
            style={[
              styles.card,
              {
                width: size,
                height: size * 1.26,
                zIndex: at === 1 ? 2 : 1,
                transform: [{ translateX: (at - 1) * size * 0.72 }, { translateY: at === 1 ? -8 : 8 }, { rotate: `${TILT[at]}deg` }],
              },
            ]}>
            <SpringIn from={0.8} style={{ flex: 1 }}>
              <Photo uri={uri} size="card" style={styles.photo} />
            </SpringIn>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  fan: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  card: { ...shadow, position: 'absolute', borderRadius: 22, backgroundColor: colors.surface },
  photo: { flex: 1, borderRadius: 22, borderWidth: 3, borderColor: colors.paper },
});
