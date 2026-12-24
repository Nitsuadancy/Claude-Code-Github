import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { Body } from '@/components/ui';
import { colors, fonts, radius } from '@/theme';

/** Shared pieces for the Manna team screens. */
export function AdminState({ loading, error, empty, emptyText }: { loading: boolean; error: string | null; empty: boolean; emptyText: string }) {
  if (loading) return <ActivityIndicator color={colors.gold} style={{ marginTop: 72 }} />;
  if (error) return <Body style={{ color: colors.danger }}>{error}</Body>;
  if (empty)
    return (
      <View style={styles.empty}>
        <View style={styles.emptyMark}>
          <Icon name="check" size={30} color={colors.success} />
        </View>
        <Body muted style={{ textAlign: 'center', fontSize: 17 }}>
          {emptyText}
        </Body>
      </View>
    );
  return null;
}

export function AdminCard({ children, urgent }: { children: ReactNode; urgent?: boolean }) {
  return (
    <View style={styles.card}>
      {urgent ? <View style={styles.urgent} /> : null}
      {children}
    </View>
  );
}

/** A big number that opens its list: "3 help requests". */
export function AdminTile({
  icon,
  title,
  detail,
  count,
  onPress,
}: {
  icon: IconName;
  title: string;
  detail: string;
  count: number;
  onPress: () => void;
}) {
  const waiting = count > 0;
  return (
    <View style={{ flex: 1 }}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${count}. ${detail}`}
        onPress={onPress}
        style={[styles.tile, waiting && styles.tileOn]}>
        <View style={styles.tileTop}>
          <Text style={[styles.tileCount, waiting && { color: colors.ink }]} maxFontSizeMultiplier={1.2}>
            {count}
          </Text>
          <Icon name={icon} size={22} color={waiting ? colors.inkGold : colors.textMuted} />
        </View>
        <View style={{ gap: 3 }}>
          <Text style={[styles.tileTitle, waiting && { color: colors.ink }]}>{title}</Text>
          <Text style={[styles.tileDetail, waiting && { color: colors.inkMuted }]}>{detail}</Text>
        </View>
      </PressableScale>
    </View>
  );
}

/** One thing waiting, with where it's from and how long it has waited. */
export function AdminRow({ title, detail, onPress }: { title: string; detail?: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={adminStyles.title}>{title}</Text>
        {detail ? <Text style={adminStyles.meta}>{detail}</Text> : null}
      </View>
      <Icon name="chevron-right" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

/** Label on the left, how many on the right, and a slim bar for how it compares. */
export function AdminBarRow({ label, value, share }: { label: string; value: string; share: number }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={{ gap: 8 }}>
      <View style={styles.barTop}>
        <Text style={styles.barLabel} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.barValue}>{value}</Text>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.bar, { width: `${Math.max(4, Math.min(1, share) * 100)}%` }]} />
      </View>
    </View>
  );
}

export const adminStyles = StyleSheet.create({
  title: { fontFamily: fonts.semibold, fontSize: 18, letterSpacing: -0.4, color: colors.ivory },
  meta: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.textMuted },
  quote: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 26, letterSpacing: -0.2, color: colors.ivory },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textMuted },
  actions: { flexDirection: 'row', gap: 10, flexWrap: 'wrap', marginTop: 8 },
});

const styles = StyleSheet.create({
  empty: { alignItems: 'center', gap: 14, paddingVertical: 72 },
  emptyMark: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veil },
  card: { backgroundColor: colors.veil, borderRadius: radius.lg, padding: 20, gap: 8, overflow: 'hidden' },
  urgent: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, backgroundColor: colors.danger },
  tile: { minHeight: 188, borderRadius: radius.lg, padding: 18, justifyContent: 'space-between', gap: 18, backgroundColor: colors.veil },
  tileOn: { backgroundColor: colors.paper },
  tileTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  tileCount: { fontFamily: fonts.display, fontSize: 52, lineHeight: 54, letterSpacing: -2.4, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  tileTitle: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.4, color: colors.ivory },
  tileDetail: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: colors.textMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  barTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 14 },
  barLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.3, color: colors.ivory },
  barValue: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  barTrack: { height: 5, borderRadius: 3, backgroundColor: colors.veil },
  bar: { height: 5, borderRadius: 3, backgroundColor: colors.gold },
});
