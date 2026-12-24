import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatCents } from '@/lib/money';
import { colors, fonts, spacing } from '@/theme';

import { Paper } from './material';

export interface TicketLine {
  label: string;
  cents: number;
}

/** The order summary as a paper receipt: items, charges and a large total, with tear lines between. */
export function Ticket({
  heading,
  items = [],
  charges,
  totalCents,
  footer,
}: {
  /** The line at the top, e.g. "No. 0472 · Cafe Parmesan". */
  heading?: string;
  items?: TicketLine[];
  charges: TicketLine[];
  totalCents: number;
  footer?: ReactNode;
}) {
  return (
    <Paper
      sections={[
        heading || items.length ? (
          <View key="items" style={{ gap: spacing.md }}>
            {heading ? <Text style={styles.heading}>{heading}</Text> : null}
            {items.length ? (
              <View style={styles.block}>
                {items.map((l) => (
                  <TicketRow key={l.label} label={l.label} cents={l.cents} strong />
                ))}
              </View>
            ) : null}
          </View>
        ) : null,
        <View key="charges" style={styles.block}>
          {charges.map((l) => (
            <TicketRow key={l.label} label={l.label} cents={l.cents} />
          ))}
        </View>,
        <View key="total" style={{ gap: 12 }}>
          <View style={styles.row} accessible accessibilityLabel={`Total, ${formatCents(totalCents)}`}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatCents(totalCents)}</Text>
          </View>
          {footer}
        </View>,
      ]}
    />
  );
}

function TicketRow({ label, cents, strong }: TicketLine & { strong?: boolean }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}, ${formatCents(cents)}`}>
      <Text style={[styles.label, strong && styles.strong]} numberOfLines={2}>
        {label}
      </Text>
      <Text style={[styles.amount, strong && styles.strong]}>{formatCents(cents)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: fonts.semibold, fontSize: 14, color: colors.inkGold },
  block: { gap: 9 },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: spacing.md },
  label: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.inkMuted, flexShrink: 1 },
  amount: { fontFamily: fonts.medium, fontSize: 15, color: colors.inkMuted, fontVariant: ['tabular-nums'] },
  strong: { fontFamily: fonts.semibold, color: colors.ink },
  totalLabel: { fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.6, color: colors.ink },
  totalValue: { fontFamily: fonts.display, fontSize: 26, letterSpacing: -1, color: colors.ink, fontVariant: ['tabular-nums'] },
});
