import { StyleSheet, Text, View } from 'react-native';

import { type Bar, Bars } from '@/components/bars';
import { FormSection } from '@/components/form-bits';
import { FormScreen } from '@/components/form-screen';
import { Group, ListRow } from '@/components/list';
import { Photo } from '@/components/photo';
import { ProLocked, useProKitchen } from '@/components/pro-gate';
import { Body } from '@/components/ui';
import { hourLabel, kitchenInsights } from '@/lib/insights';
import { formatCents } from '@/lib/money';
import { relativeDay } from '@/lib/reviews';
import { useStore } from '@/state/store';
import { colors, fonts } from '@/theme';
import type { Restaurant } from '@/types';

const PITCH = 'See your regulars, best sellers, best days and busiest pickup times, so you know what to bake and when.';

export default function Insights() {
  const { restaurant, pro } = useProKitchen();
  if (!restaurant || !pro) return <ProLocked title="Insights" icon="chart-bar" pitch={PITCH} />;
  return <InsightsScreen restaurant={restaurant} />;
}

function InsightsScreen({ restaurant }: { restaurant: Restaurant }) {
  const { state } = useStore();
  const now = new Date();
  const ins = kitchenInsights(state.orders, restaurant.id, now);
  const monthName = now.toLocaleDateString(undefined, { month: 'long' });
  const change = ins.lastMonth.payoutCents
    ? Math.round(((ins.month.payoutCents - ins.lastMonth.payoutCents) / ins.lastMonth.payoutCents) * 100)
    : null;
  const empty = ins.month.orders === 0 && ins.lastMonth.orders === 0 && ins.bestSellers.length === 0;

  const days: Bar[] = ins.weekdays.map((d) => ({ label: d.label, value: d.cents, text: formatCents(d.cents) }));
  const hours: Bar[] = ins.pickupHours.map((h) => ({ label: hourLabel(h.hour), value: h.count, text: pickups(h.count) }));

  return (
    <FormScreen title="Insights">
      {empty ? <Body muted>Your numbers show up here after your first completed orders.</Body> : null}

      <View style={{ gap: 22 }}>
        <View
          style={{ gap: 2 }}
          accessible
          accessibilityLabel={`${monthName} take-home: ${formatCents(ins.month.payoutCents)}${change === null ? '' : `, ${change >= 0 ? 'up' : 'down'} ${Math.abs(change)}% on last month`}`}>
          <Text style={styles.heroLabel}>{monthName} take-home</Text>
          <Text style={styles.hero} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15}>
            {formatCents(ins.month.payoutCents)}
          </Text>
          {change === null ? null : (
            <Text style={styles.heroNote}>
              {change >= 0 ? 'Up' : 'Down'} {Math.abs(change)}% on last month
            </Text>
          )}
        </View>
        <View style={styles.stats}>
          <Stat label="Orders" value={String(ins.month.orders)} note={`${ins.lastMonth.orders} last month`} />
          <Stat label="Average" value={formatCents(ins.month.avgOrderCents)} note="per order" />
          <Stat label="Come back" value={`${Math.round(ins.repeatRate * 100)}%`} note="last 90 days" />
        </View>
      </View>

      <FormSection title="Best days" note="What you took home by the day orders came in, last 90 days.">
        <Bars
          data={days}
          summary={peakLine(days)}
          describe="Take-home by the day orders came in, last 90 days."
        />
      </FormSection>

      {hours.length > 1 ? (
        <FormSection title="Busiest pickup times" note="Have your best batch ready before the peak.">
          <Bars data={hours} summary={peakLine(hours)} describe="Pickups by hour, last 90 days." />
        </FormSection>
      ) : null}

      {ins.bestSellers.length ? (
        <FormSection title="Best sellers" note="Last 30 days.">
          <View style={styles.list}>
            {ins.bestSellers.map((b, i) => {
              const photo = restaurant.menu.find((m) => m.name === b.name)?.photoUri;
              return (
                <View key={b.name} style={styles.row}>
                  <Text style={styles.rank}>{i + 1}</Text>
                  {photo ? <Photo uri={photo} size="thumb" style={styles.photo} /> : <View style={styles.photo} />}
                  <Text style={styles.name} numberOfLines={2}>
                    {b.name}
                  </Text>
                  <Text style={styles.value}>{b.quantity} sold</Text>
                </View>
              );
            })}
          </View>
        </FormSection>
      ) : null}

      <FormSection
        title="Your regulars"
        note={
          ins.regulars.length
            ? undefined
            : 'Customers who order twice or more show up here. A discount code for a second order can help.'
        }>
        {ins.regulars.length ? (
          <Group>
            {ins.regulars.map((r, i) => (
              <ListRow
                key={`${r.name}-${i}`}
                label={r.name}
                detail={`Last ordered ${relativeDay(r.lastAt, now).toLowerCase()}`}
                value={`${r.orders} orders`}
              />
            ))}
          </Group>
        ) : null}
      </FormSection>
    </FormScreen>
  );
}

const pickups = (n: number) => `${n} ${n === 1 ? 'pickup' : 'pickups'}`;

function peakLine(data: Bar[]): string {
  const best = data.reduce((a, b) => (b.value > a.value ? b : a), data[0]);
  return best && best.value > 0 ? `Peak: ${best.label}, ${best.text}` : 'Nothing yet';
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <View style={{ flex: 1, gap: 1 }} accessible accessibilityLabel={`${label}: ${value}, ${note}`}>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.15}>
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statNote}>{note}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heroLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.textMuted },
  hero: { fontFamily: fonts.display, fontSize: 56, lineHeight: 60, letterSpacing: -2.6, color: colors.ivory, fontVariant: ['tabular-nums'] },
  heroNote: { fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright },
  stats: { flexDirection: 'row', gap: 14 },
  statValue: { fontFamily: fonts.display, fontSize: 25, letterSpacing: -0.9, color: colors.ivory, fontVariant: ['tabular-nums'] },
  statLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  statNote: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted },
  list: { gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rank: { fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.8, color: colors.gold, width: 22, fontVariant: ['tabular-nums'] },
  photo: { width: 56, height: 56, borderRadius: 17, backgroundColor: colors.veil },
  name: { flex: 1, fontFamily: fonts.semibold, fontSize: 17, lineHeight: 21, letterSpacing: -0.3, color: colors.ivory },
  value: { fontFamily: fonts.semibold, fontSize: 15, color: colors.textMuted, fontVariant: ['tabular-nums'] },
});
