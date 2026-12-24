import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { dayLabel } from '@/lib/schedule';
import { colors, fonts } from '@/theme';

/**
 * A page from a tear-off calendar: weekday, big day number, month. Used
 * wherever a pickup day matters.
 */
export function DateBlock({
  date,
  now,
  size = 'md',
  tone = 'paper',
  style,
}: {
  /** ISO time on that day. */
  date: string;
  now: Date;
  size?: 'md' | 'lg';
  /** `paper` sits on dark pages, `ink` on paper, `veil` for a quiet unselected day. */
  tone?: 'paper' | 'ink' | 'veil';
  style?: StyleProp<ViewStyle>;
}) {
  const d = new Date(date);
  const label = dayLabel(date, now);
  const top = label === 'Today' || label === 'Tomorrow' ? (label === 'Today' ? 'Today' : 'Tmrw') : d.toLocaleDateString(undefined, { weekday: 'short' });
  const month = d.toLocaleDateString(undefined, { month: 'short' });
  const lg = size === 'lg';
  const text = tone === 'paper' ? colors.ink : colors.ivory;
  const quiet = tone === 'paper' ? colors.inkMuted : 'rgba(247,244,238,0.66)';
  const accent = tone === 'paper' ? colors.inkGold : colors.goldBright;
  return (
    <View
      accessible
      accessibilityLabel={d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
      style={[
        styles.block,
        lg ? styles.lg : styles.md,
        { backgroundColor: tone === 'paper' ? colors.paper : tone === 'ink' ? colors.ink : colors.veil },
        style,
      ]}>
      <Text style={[styles.top, { color: accent }]} maxFontSizeMultiplier={1.1} numberOfLines={1}>
        {top}
      </Text>
      <Text style={[styles.day, lg && styles.dayLg, { color: text }]} maxFontSizeMultiplier={1.1}>
        {d.getDate()}
      </Text>
      <Text style={[styles.month, { color: quiet }]} maxFontSizeMultiplier={1.1} numberOfLines={1}>
        {month}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { alignItems: 'center', justifyContent: 'center' },
  md: { width: 58, height: 70, borderRadius: 16 },
  lg: { width: 76, height: 92, borderRadius: 20 },
  top: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: -0.1 },
  day: { fontFamily: fonts.display, fontSize: 25, lineHeight: 28, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  dayLg: { fontSize: 36, lineHeight: 39, letterSpacing: -1.6 },
  month: { fontFamily: fonts.medium, fontSize: 12 },
});
