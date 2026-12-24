import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius } from '@/theme';

import { Icon } from './icon';
import { Glass } from './material';
import { Photo } from './photo';

/**
 * "Look for this": the kitchen's photo of its door, gate or cooler, so a
 * customer arriving at a stranger's house knows they're in the right place.
 * Shown only once the kitchen accepts.
 */
export function PickupSpot({ photoUri, address }: { photoUri: string; address: string }) {
  return (
    <View style={styles.card}>
      <Photo uri={photoUri} size="full" style={styles.photo} accessibilityLabel={`Photo of the pickup spot at ${address}`} />
      <Glass style={styles.badge}>
        <Icon name="map-marker" size={16} color={colors.gold} />
        <Text style={styles.badgeText}>Look for this</Text>
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
  photo: { width: '100%', aspectRatio: 4 / 3 },
  badge: {
    position: 'absolute',
    left: 14,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    overflow: 'hidden',
  },
  badgeText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ivory },
});
