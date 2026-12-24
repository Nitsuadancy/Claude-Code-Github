import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Reanimated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '@/theme';

import { Photo } from './photo';

const GAP = 10;

/** One column drifting up or down forever. The list is drawn twice, so the loop has no seam. */
function Column({ photos, width, up, seconds }: { photos: string[]; width: number; up: boolean; seconds: number }) {
  const reduce = useReducedMotion();
  const tile = width * 1.32;
  const run = photos.length * (tile + GAP);
  const drift = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    drift.set(0);
    drift.set(withRepeat(withTiming(1, { duration: seconds * 1000, easing: Easing.linear }), -1));
    return () => cancelAnimation(drift);
  }, [drift, reduce, seconds]);
  const moving = useAnimatedStyle(() => ({
    transform: [{ translateY: up ? -run * drift.get() : -run + run * drift.get() }],
  }));
  return (
    <Reanimated.View style={[{ gap: GAP, width }, moving]}>
      {[...photos, ...photos].map((uri, i) => (
        <Photo key={`${uri}:${i}`} uri={uri} size="card" style={{ width, height: tile, borderRadius: 22 }} />
      ))}
    </Reanimated.View>
  );
}

/** Three slow-moving, tilted columns of food, for the welcome screen. Holds still when Reduce Motion is on. */
export function PhotoWall({ photos }: { photos: string[] }) {
  const { width: screen } = useWindowDimensions();
  const width = Math.min(210, screen * 0.42);
  const columns = [0, 1, 2].map((c) => photos.filter((_, i) => i % 3 === c));
  return (
    <View
      style={[StyleSheet.absoluteFill, styles.wall]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <View style={styles.tilt}>
        {columns.map((list, c) => (
          <Column key={c} photos={list} width={width} up={c !== 1} seconds={64 + c * 12} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wall: { overflow: 'hidden', alignItems: 'center', backgroundColor: colors.bg },
  tilt: { flexDirection: 'row', gap: GAP, marginTop: -90, transform: [{ rotate: '-7deg' }, { scale: 1.06 }] },
});
