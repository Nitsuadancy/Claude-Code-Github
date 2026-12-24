import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatCents } from '@/lib/money';
import { endedWithoutSale, formatOrderTime, isActive, ORDER_PROGRESS, ORDER_STATUS_LABEL, orderNumber } from '@/lib/orders';
import { formatPickup } from '@/lib/schedule';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Order } from '@/types';
import { Icon } from './icon';

/** Gold progress bar across placed → accepted → preparing → ready → picked up. */
export function OrderProgress({ order }: { order: Order }) {
  if (endedWithoutSale(order.status)) return null;
  const step = ORDER_PROGRESS.indexOf(order.status);
  return (
    <View
      style={styles.progress}
      accessibilityLabel={`Step ${step + 1} of ${ORDER_PROGRESS.length}: ${ORDER_STATUS_LABEL[order.status]}`}>
      {ORDER_PROGRESS.map((s, i) => (
        <View key={s} style={[styles.segment, i <= step && { backgroundColor: colors.goldBright }]} />
      ))}
    </View>
  );
}

export function OrderCard({
  order,
  title,
  children,
  compact = false,
  amountCents,
}: {
  order: Order;
  title: string;
  children?: ReactNode;
  /** The amount shown on the card. Customers see what they paid; kitchens see their payout. */
  amountCents?: number;
  /**
   * The customer's own list: dishes on one line and no order note (they wrote
   * it). Kitchens get the full card, since the note and each line matter to them.
   */
  compact?: boolean;
}) {
  const active = isActive(order.status);
  const statusColor = endedWithoutSale(order.status) ? colors.danger : active ? colors.gold : colors.success;
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.status, { color: statusColor }]}>{ORDER_STATUS_LABEL[order.status]}</Text>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.meta}>
            No. {orderNumber(order.id)} · {formatOrderTime(order.createdAt)}
          </Text>
        </View>
        <Text style={styles.total}>{formatCents(amountCents ?? order.totalCents)}</Text>
      </View>
      {active ? <OrderProgress order={order} /> : null}
      {order.scheduledFor && active ? (
        <View style={styles.scheduled}>
          <Icon name="calendar-clock" size={18} color={colors.gold} />
          <Text style={styles.scheduledText}>
            {order.dropTitle ? `${order.dropTitle} · ` : ''}
            {formatPickup(order.scheduledFor, order.pickupBy, new Date())}
          </Text>
        </View>
      ) : null}
      {compact ? (
        <Text style={styles.line} numberOfLines={2}>
          {order.lines.map((l) => `${l.quantity} × ${l.name}`).join(', ')}
        </Text>
      ) : (
        <View style={{ gap: 6 }}>
          {order.lines.map((l) => (
            <View key={l.itemId} style={styles.item}>
              <Text style={styles.count}>{l.quantity}</Text>
              <Text style={styles.itemName}>{l.name}</Text>
            </View>
          ))}
        </View>
      )}
      {order.customerNote && !compact ? (
        <View style={styles.request} accessibilityLabel={`Customer note: ${order.customerNote}`}>
          <Icon name="message-alert-outline" size={19} color={colors.goldBright} />
          <Text style={styles.requestText}>{order.customerNote}</Text>
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: 18, gap: spacing.md, backgroundColor: colors.veil },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  title: { fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.7, color: colors.ivory },
  total: { fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.6, color: colors.ivory, fontVariant: ['tabular-nums'] },
  status: { fontFamily: fonts.semibold, fontSize: 14 },
  progress: { flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(247,244,238,0.18)' },
  scheduled: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  scheduledText: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.1, color: colors.goldBright },
  item: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  // The count is what the cook reads first, so it stands in its own column.
  count: { minWidth: 22, fontFamily: fonts.display, fontSize: 18, color: colors.gold, fontVariant: ['tabular-nums'] },
  itemName: { flex: 1, fontFamily: fonts.medium, fontSize: 17, lineHeight: 23, letterSpacing: -0.2, color: colors.ivory },
  request: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    padding: 14,
    borderRadius: radius.md,
    backgroundColor: colors.goldTint,
  },
  requestText: { flex: 1, fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.ivory },
  meta: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  line: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.text },
});
