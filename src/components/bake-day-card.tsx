import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  type BakeDay,
  type BakeDayStatus,
  bakeDayDate,
  formatBakeDay,
  formatCutoff,
} from '@/lib/bake-days';
import { midSentence } from '@/lib/schedule';
import { colors, fonts, radius } from '@/theme';

import { DateBlock } from './date-block';
import { Glass } from './material';
import { Toggle } from './ui';

/**
 * The cook's next bake day: how many orders are in, whether ordering is still
 * open, and a way to skip the week. Skipped days can be brought back.
 */
export function BakeDayCard({
  status,
  skipped,
  accepting,
  now,
  onToggleAccepting,
  onSkip,
  onUnskip,
}: {
  status: BakeDayStatus | null;
  skipped: BakeDay[];
  accepting: boolean;
  now: Date;
  onToggleAccepting: (accepting: boolean) => void;
  onSkip: (day: BakeDay, orderCount: number) => void;
  onUnskip: (day: BakeDay) => void;
}) {
  const live = accepting && (status?.phase === 'open' || status?.phase === 'pickup');
  const title = !accepting
    ? 'Paused'
    : !status
      ? 'No bake days coming up'
      : status.phase === 'open'
        ? `Taking orders for ${midSentence(bakeDayDate(status.day, now))}`
        : status.phase === 'baking'
          ? 'Orders closed. Time to bake!'
          : 'Pickup is on';
  const detail = !status
    ? 'Add a bake day in Kitchen details.'
    : status.phase === 'open'
      ? `${formatCutoff(status.day, now)} · ${formatBakeDay(status.day, now)}`
      : formatBakeDay(status.day, now);

  return (
    <Glass style={styles.card} round={radius.xl}>
      <View style={styles.top}>
        {status ? (
          <DateBlock date={status.day.pickupStart} now={now} tone={live ? 'paper' : 'veil'} />
        ) : (
          <View style={[styles.dot, { backgroundColor: colors.textFaint }]} />
        )}
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.detail}>{detail}</Text>
        </View>
        <Toggle
          accessibilityLabel="Accepting orders"
          value={accepting}
          onValueChange={onToggleAccepting}
        />
      </View>
      {status ? (
        <View style={styles.bottom}>
          <Text style={styles.count}>
            <Text style={styles.countNumber}>{status.orderCount}</Text>{' '}
            {status.orderCount === 1 ? 'order' : 'orders'} so far
          </Text>
          {status.phase === 'open' ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onSkip(status.day, status.orderCount)}>
              <Text style={styles.link}>Skip this bake day</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {skipped.map((day) => (
        <View key={day.date} style={styles.skipped}>
          <Text style={styles.skippedText}>Skipping {bakeDayDate(day, now)}</Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => onUnskip(day)}>
            <Text style={styles.link}>Undo</Text>
          </Pressable>
        </View>
      ))}
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 14, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  title: { fontFamily: fonts.display, fontSize: 19, lineHeight: 23, letterSpacing: -0.5, color: colors.ivory },
  detail: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: 'rgba(247,244,238,0.72)' },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingTop: 12,
    paddingHorizontal: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,246,232,0.16)',
  },
  count: { fontFamily: fonts.medium, fontSize: 15, color: 'rgba(247,244,238,0.72)' },
  countNumber: { fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.7, color: colors.ivory, fontVariant: ['tabular-nums'] },
  link: { fontFamily: fonts.semibold, fontSize: 15, color: colors.goldBright },
  skipped: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  skippedText: { fontFamily: fonts.medium, fontSize: 15, color: 'rgba(247,244,238,0.72)' },
});
