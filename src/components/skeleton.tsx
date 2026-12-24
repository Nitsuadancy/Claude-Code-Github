import { useEffect } from 'react';
import { type DimensionValue, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, radius } from '@/theme';

/**
 * A placeholder block that breathes softly while real content loads.
 * Shapes should match what's coming (same size and corners), so nothing
 * jumps when the content arrives.
 */
export function Skeleton({
  width = '100%',
  height,
  rounded = radius.sm,
  style,
}: {
  width?: DimensionValue;
  /** Leave out when `style` sets the size, e.g. with an aspect ratio. */
  height?: DimensionValue;
  rounded?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    t.set(withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [reduce, t]);
  const animated = useAnimatedStyle(() => ({ opacity: 0.55 + 0.45 * t.get() }));
  return (
    <Reanimated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height, borderRadius: rounded, backgroundColor: colors.veil }, animated, style]}
    />
  );
}

/** Stand-in for home while kitchens load: the date line, the photo deck and the first card under it. */
export function HomeSkeleton() {
  return (
    <View accessible accessibilityLabel="Finding kitchens near you" style={styles.home}>
      <View style={{ gap: 12 }}>
        <Skeleton width="38%" height={16} />
        <Skeleton width="82%" height={36} rounded={12} />
      </View>
      <Skeleton rounded={radius.xl} style={styles.deck} />
      <View style={{ gap: 12 }}>
        <Skeleton width="46%" height={24} rounded={10} />
        <Skeleton rounded={radius.lg} style={styles.card} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  home: { gap: 30, paddingTop: 8 },
  deck: { alignSelf: 'center', width: '84%', aspectRatio: 0.84 },
  card: { aspectRatio: 1.5 },
});
