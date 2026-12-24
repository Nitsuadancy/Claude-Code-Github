import { StyleSheet, Text, View } from 'react-native';

import type { DayEarnings, PrepItem } from '@/lib/insights';
import { formatCents } from '@/lib/money';
import { colors, fonts, radius, spacing } from '@/theme';

import { Bars } from './bars';

/** The week's money: one large number over a bar for each day, today lit. */
export function WeeklyChart({ days, note }: { days: DayEarnings[]; note?: string }) {
  const total = days.reduce((sum, d) => sum + d.cents, 0);
  const best = days.reduce((a, b) => (b.cents > a.cents ? b : a), days[0]);
  const today = days.findIndex((d) => d.isToday);
  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 2 }}>
        <Text style={styles.label}>You made this week</Text>
        <Text style={styles.total} maxFontSizeMultiplier={1.15} adjustsFontSizeToFit numberOfLines={1}>
          {formatCents(total)}
        </Text>
      </View>
      <Bars
        data={days.map((d) => ({ label: d.label, value: d.cents, text: formatCents(d.cents) }))}
        highlight={today === -1 ? undefined : today}
        summary={total > 0 ? `Best day: ${best.label}, ${formatCents(best.cents)}` : 'Completed orders show up here'}
        describe={`This week: ${formatCents(total)} you received from completed orders.`}
      />
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </View>
  );
}

/** "What to cook now": portions summed across open orders, counts first. */
export function PrepList({ items }: { items: PrepItem[] }) {
  return (
    <View style={styles.prep}>
      {items.map((item, i) => (
        <View key={item.itemId} style={[styles.prepRow, i > 0 && styles.prepBorder]}>
          <Text style={styles.count} maxFontSizeMultiplier={1.2}>
            {item.toCook || item.pending}
          </Text>
          <View style={{ flex: 1, gap: 1 }}>
            <Text style={styles.prepName}>{item.name}</Text>
            <Text style={styles.prepMeta}>
              {item.toCook ? `${item.toCook} to cook` : ''}
              {item.toCook && item.pending ? ' · ' : ''}
              {item.pending ? `${item.pending} awaiting your OK` : ''}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.semibold, fontSize: 16, color: colors.textMuted },
  total: { fontFamily: fonts.display, fontSize: 56, lineHeight: 60, letterSpacing: -2.6, color: colors.ivory, fontVariant: ['tabular-nums'] },
  note: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  prep: { borderRadius: radius.lg, backgroundColor: colors.veil, paddingHorizontal: 18 },
  prepRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 14 },
  prepBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,246,232,0.13)' },
  count: {
    minWidth: 46,
    fontFamily: fonts.display,
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -1.6,
    color: colors.gold,
    fontVariant: ['tabular-nums'],
  },
  prepName: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.3, color: colors.ivory },
  prepMeta: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
});
