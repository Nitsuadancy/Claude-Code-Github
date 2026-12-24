import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import type { Collection } from '@/data/collections';
import { colors, fonts, radius } from '@/theme';

import { CraftIcon } from './craft-icon';
import { PressableScale } from './motion';
import { Photo } from './photo';

/** A collection: its food, full bleed, with the title and how many kitchens are in it. */
export function CollectionCard({
  collection,
  count,
  photoUri,
  onPress,
}: {
  collection: Collection;
  count: number;
  /** A dish from one of its kitchens. */
  photoUri?: string;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${collection.title}. ${collection.tagline} ${count} ${count === 1 ? 'kitchen' : 'kitchens'}`}
      onPress={onPress}
      style={styles.card}>
      {photoUri ? <Photo uri={photoUri} size="card" style={StyleSheet.absoluteFill} /> : null}
      <LinearGradient
        colors={['rgba(10,9,8,0.30)', 'rgba(10,9,8,0.12)', 'rgba(10,9,8,0.88)']}
        locations={[0, 0.35, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.icon}>
        <CraftIcon name={collection.icon} size={26} color={colors.ivory} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title} maxFontSizeMultiplier={1.2} numberOfLines={2}>
          {collection.title}
        </Text>
        <Text style={styles.count} maxFontSizeMultiplier={1.2}>
          {count} {count === 1 ? 'kitchen' : 'kitchens'}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { width: 248, height: 164, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.surface },
  icon: { position: 'absolute', top: 14, left: 15 },
  text: { position: 'absolute', left: 16, right: 16, bottom: 14, gap: 2 },
  title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 24, letterSpacing: -0.7, color: colors.ivory },
  count: { fontFamily: fonts.medium, fontSize: 13, color: 'rgba(247,244,238,0.78)' },
});
