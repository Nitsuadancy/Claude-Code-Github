import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode, useState } from 'react';
import { type LayoutChangeEvent, Platform, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Line, Path } from 'react-native-svg';

import { photoSource } from '@/lib/photo';
import { colors, radius, shadow, spacing } from '@/theme';

/**
 * Manna's three materials: light, glass and paper.
 *
 * - Light (`Ambient`): a photo blurred until only its color is left, glowing
 *   behind the page, so every kitchen's page is lit by its own food.
 * - Glass (`Glass`): controls and bars that float over photos.
 * - Paper (`Paper`): things you'd hold, like an order ticket or a receipt.
 */

/* ---------- Light ---------- */

/** The color of a photo, glowing from the top of the page and fading into the background. */
export function Ambient({
  uri,
  height = 520,
  strength = 0.55,
  style,
}: {
  uri: string | undefined;
  height?: number;
  /** 0 to 1: how brightly the photo lights the page. */
  strength?: number;
  style?: StyleProp<ViewStyle>;
}) {
  if (!uri) return null;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.ambient, { height }, style]}>
      {/* Drawn larger than its box so the blur never shows an edge. */}
      <Image
        source={photoSource(uri, 'thumb')}
        style={[styles.ambientPhoto, { opacity: strength }]}
        contentFit="cover"
        blurRadius={Platform.OS === 'web' ? 60 : 40}
        transition={0}
      />
      {/* Warms yellow food, which would otherwise light the page olive green. */}
      <View style={styles.ambientWarmth} />
      <LinearGradient
        colors={['rgba(10,9,8,0.25)', 'rgba(10,9,8,0.55)', colors.bg]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

/* ---------- Glass ---------- */

/** iPhones on iOS 26 and later draw real Liquid Glass; checked once, since it never changes while running. */
const LIQUID = Platform.OS === 'ios' && isLiquidGlassAvailable();

/**
 * A frosted panel: Liquid Glass on new iPhones, a blur on older iPhones and
 * the web, and a near-solid warm black on Android, where blurs are slow.
 */
export function Glass({
  children,
  style,
  round = radius.pill,
  intensity = 36,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  round?: number;
  intensity?: number;
}) {
  if (LIQUID) {
    return (
      <GlassView glassEffectStyle="regular" colorScheme="dark" style={[{ borderRadius: round }, style]}>
        {children}
      </GlassView>
    );
  }
  return (
    <View style={[styles.glass, { borderRadius: round }, Platform.OS === 'android' && styles.glassSolid, style]}>
      {Platform.OS === 'android' ? null : (
        // Behind its siblings: on the web, icons and inputs would otherwise paint underneath the blur.
        <BlurView intensity={intensity} tint="dark" style={[StyleSheet.absoluteFill, styles.blur, { borderRadius: round }]} />
      )}
      {children}
    </View>
  );
}

/* ---------- Paper ---------- */

const NOTCH = 9;

/** Outline of a ticket: rounded corners, with a half-circle bite on each side at every tear line. */
function ticketPath(w: number, h: number, r: number, tears: number[]): string {
  const right = tears.map((y) => `L${w} ${y - NOTCH}A${NOTCH} ${NOTCH} 0 0 0 ${w} ${y + NOTCH}`).join('');
  const left = [...tears]
    .reverse()
    .map((y) => `L0 ${y + NOTCH}A${NOTCH} ${NOTCH} 0 0 0 0 ${y - NOTCH}`)
    .join('');
  return `M${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}${right}L${w} ${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}${left}L0 ${r}A${r} ${r} 0 0 1 ${r} 0Z`;
}

/**
 * An ivory ticket. Each child is a section, separated by a dashed tear line
 * with a bite cut out of both edges, so the page's light shows through.
 */
export function Paper({
  sections,
  style,
  padding = spacing.md + 4,
  color = colors.paper,
}: {
  sections: ReactNode[];
  style?: StyleProp<ViewStyle>;
  padding?: number;
  color?: string;
}) {
  const shown = sections.filter((s) => s !== null && s !== undefined && s !== false);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [heights, setHeights] = useState<number[]>([]);
  const onSection = (i: number) => (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    setHeights((prev) => {
      if (prev[i] === h) return prev;
      const next = [...prev];
      next[i] = h;
      return next;
    });
  };
  const tears: number[] = [];
  let y = 0;
  for (let i = 0; i < shown.length - 1; i += 1) {
    y += heights[i] ?? 0;
    tears.push(y);
  }
  const measured = size.w > 0 && heights.filter((h) => h > 0).length >= shown.length;
  return (
    <View
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }}
      style={[styles.paper, !measured && { backgroundColor: color, borderRadius: radius.md }, style]}>
      {measured ? (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Path d={ticketPath(size.w, size.h, radius.md, tears)} fill={color} />
          {tears.map((t) => (
            <Line
              key={t}
              x1={NOTCH + 8}
              x2={size.w - NOTCH - 8}
              y1={t}
              y2={t}
              stroke="rgba(28,23,18,0.28)"
              strokeWidth={1.5}
              strokeDasharray="1.5 5.5"
              strokeLinecap="round"
            />
          ))}
        </Svg>
      ) : null}
      {shown.map((section, i) => (
        <View key={i} onLayout={onSection(i)} style={{ padding }}>
          {section}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  ambient: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  ambientPhoto: { position: 'absolute', top: -80, left: -80, right: -80, bottom: -80 },
  ambientWarmth: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(92,34,14,0.3)' },
  glass: {
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  blur: { zIndex: -1, overflow: 'hidden' },
  glassSolid: { backgroundColor: colors.glassSolid },
  paper: { ...shadow },
});
