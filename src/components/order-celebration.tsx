import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Reanimated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { colors, fonts, spacing } from '@/theme';

import { DateBlock } from './date-block';
import { Icon } from './icon';
import { Ambient, Paper } from './material';
import { FadeIn, SpringIn } from './motion';
import { Photo } from './photo';
import { Heading } from './ui';

const RAY_COUNT = 48;
const SHOWN_MS = 3200;

/** An even sunburst in the logo's gold: long and short rays, turn about. */
function Sunburst({ size }: { size: number }) {
  const c = size / 2;
  return (
    <Svg width={size} height={size}>
      {Array.from({ length: RAY_COUNT }, (_, i) => {
        const a = (i / RAY_COUNT) * Math.PI * 2;
        const from = c * (i % 2 ? 0.7 : 0.66);
        const to = c * (i % 2 ? 0.82 : 0.99);
        return (
          <Line
            key={i}
            x1={c + Math.cos(a) * from}
            y1={c + Math.sin(a) * from}
            x2={c + Math.cos(a) * to}
            y2={c + Math.sin(a) * to}
            stroke={colors.gold}
            strokeWidth={2}
            strokeLinecap="round"
          />
        );
      })}
    </Svg>
  );
}

/**
 * The "order placed" moment: the dish they ordered inside a gold sunburst,
 * and the pickup ticket sliding up beneath it. Fades into live tracking on
 * its own; tap to skip.
 */
export function OrderCelebration({
  chefName,
  number,
  photoUri,
  pickupDate,
  now,
  onDone,
}: {
  chefName: string;
  /** What they say at pickup, e.g. "8501". */
  number: string;
  photoUri?: string;
  /** ISO time of a scheduled pickup, if there is one. */
  pickupDate?: string;
  now: Date;
  onDone: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const reduce = useReducedMotion();
  const bloom = useSharedValue(reduce ? 1 : 0);
  const turn = useSharedValue(0);
  const [leaving, setLeaving] = useState(false);
  const fade = useSharedValue(1);

  useEffect(() => {
    if (!reduce) {
      bloom.set(withTiming(1, { duration: 1100, easing: Easing.out(Easing.back(1.3)) }));
      turn.set(withRepeat(withTiming(360, { duration: 60_000, easing: Easing.linear }), -1));
    }
    const timer = setTimeout(() => setLeaving(true), SHOWN_MS);
    return () => {
      clearTimeout(timer);
      cancelAnimation(turn);
    };
  }, [bloom, turn, reduce]);

  useEffect(() => {
    if (!leaving) return;
    fade.set(withTiming(0, { duration: 420 }));
    const timer = setTimeout(onDone, 440);
    return () => clearTimeout(timer);
  }, [leaving, fade, onDone]);

  const stage = Math.min(width - 32, height * (height < 640 ? 0.36 : 0.44), 360);
  const plate = stage * 0.56;
  const overlay = useAnimatedStyle(() => ({ opacity: fade.get() }));
  const rays = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, bloom.get())),
    transform: [{ scale: 0.55 + 0.45 * bloom.get() }, { rotate: `${turn.get()}deg` }],
  }));

  return (
    <Reanimated.View style={[StyleSheet.absoluteFill, styles.overlay, overlay]}>
      <Ambient uri={photoUri} height={height} strength={0.8} />
      <Pressable style={styles.page} onPress={() => setLeaving(true)} accessibilityLabel="Continue to order tracking">
        <View style={{ width: stage, height: stage, alignItems: 'center', justifyContent: 'center' }}>
          <Reanimated.View style={[StyleSheet.absoluteFill, rays]}>
            <Sunburst size={stage} />
          </Reanimated.View>
          <SpringIn from={0.7}>
            {photoUri ? (
              <Photo uri={photoUri} size="card" priority="high" style={[styles.plate, { width: plate, height: plate, borderRadius: plate / 2 }]} />
            ) : (
              <View style={[styles.plate, { width: plate, height: plate, borderRadius: plate / 2 }]} />
            )}
          </SpringIn>
          <SpringIn delay={420} style={[styles.check, { bottom: (stage - plate) / 2 - 16 }]}>
            <Icon name="check" size={28} color={colors.onGold} />
          </SpringIn>
        </View>
        <FadeIn delay={350} style={{ gap: 6, alignItems: 'center' }}>
          <Heading size={34} style={{ textAlign: 'center' }}>
            {`${chefName}\nhas your order`}
          </Heading>
          <Text style={styles.sub}>We’ll keep you posted every step of the way.</Text>
        </FadeIn>
        <FadeIn delay={650} style={{ alignSelf: 'stretch' }}>
          <Paper
            sections={[
              <View key="stub" style={styles.stub}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stubLabel}>Say this at pickup</Text>
                  <Text style={styles.number} maxFontSizeMultiplier={1.2}>
                    {number}
                  </Text>
                </View>
                {pickupDate ? <DateBlock date={pickupDate} now={now} tone="ink" size="lg" /> : null}
              </View>,
            ]}
          />
        </FadeIn>
      </Pressable>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: colors.bg, zIndex: 10 },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg, gap: 28 },
  plate: { backgroundColor: colors.surfaceRaised, borderWidth: 3, borderColor: colors.paper },
  check: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.gold,
    borderWidth: 3,
    borderColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sub: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 23, color: colors.text, textAlign: 'center' },
  stub: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stubLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.inkGold },
  number: { fontFamily: fonts.display, fontSize: 48, lineHeight: 54, letterSpacing: -1.6, color: colors.ink, fontVariant: ['tabular-nums'] },
});
