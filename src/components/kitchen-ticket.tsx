import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import * as haptics from '@/lib/haptics';
import { formatCents } from '@/lib/money';
import { ORDER_UPDATE_MAX, canPostOrderUpdate, orderUpdates } from '@/lib/order-updates';
import { formatClock, KITCHEN_ACTION_LABEL, ORDER_STATUS_LABEL, orderNumber } from '@/lib/orders';
import { kitchenPayout } from '@/lib/pricing';
import { formatPickup } from '@/lib/schedule';
import { NEXT_STATUSES } from '@/state/reducer';
import { useUnreadMessages } from '@/state/store';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Order, OrderStatus } from '@/types';

import { Icon, type IconName } from './icon';
import { Paper } from './material';
import { Photo } from './photo';
import { Sheet } from './sheet';
import { UpdateComposer } from './update-composer';

/**
 * One order on the pass: a paper ticket with what to make in large type, the
 * customer's note where it can't be missed, and the next step as the button.
 */
export function KitchenTicket({
  order,
  now,
  onStatus,
  onMessage,
  onUpdate,
}: {
  order: Order;
  now: Date;
  onStatus: (status: OrderStatus) => void;
  /** Set while the order's chat is open. */
  onMessage?: () => void;
  onUpdate: (update: { text: string; photoUri?: string }) => void;
}) {
  const [composing, setComposing] = useState(false);
  const unread = useUnreadMessages(order.id);
  const customer = order.customerName || 'Customer';
  const sent = orderUpdates(order);
  const latest = sent[sent.length - 1];
  const isNew = order.status === 'placed';
  const next = NEXT_STATUSES[order.status];
  const canUpdate = !isNew && canPostOrderUpdate(order, { text: 'x' });

  return (
    <>
      <Paper
        sections={[
          <View key="who" style={{ gap: 14 }}>
            {order.arrivedAt ? (
              <View style={styles.arrived}>
                <Icon name="map-marker-outline" size={18} color={colors.paper} />
                <Text style={styles.arrivedText}>
                  {customer.split(' ')[0]} is here · {formatClock(order.arrivedAt)}
                </Text>
              </View>
            ) : null}
            <View style={styles.top}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={styles.status}>{isNew ? 'New order' : ORDER_STATUS_LABEL[order.status]}</Text>
                <Text style={styles.customer} numberOfLines={1}>
                  {customer}
                </Text>
                <Text style={styles.when}>
                  {order.dropTitle ? `${order.dropTitle} · ` : ''}
                  {order.scheduledFor
                    ? formatPickup(order.scheduledFor, order.pickupBy, now)
                    : `Pickup when ready, about ${formatClock(order.estimatedReadyAt)}`}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 1 }}>
                <Text style={styles.number}>{orderNumber(order.id)}</Text>
                <Text style={styles.payout} accessibilityLabel={`You receive ${formatCents(kitchenPayout(order))}`}>
                  {formatCents(kitchenPayout(order))}
                </Text>
              </View>
            </View>
          </View>,
          <View key="food" style={{ gap: 12 }}>
            {order.lines.map((l) => (
              <View key={l.itemId} style={styles.line} accessible accessibilityLabel={`${l.quantity} ${l.name}`}>
                <Text style={styles.count}>{l.quantity}</Text>
                <Text style={styles.dish}>{l.name}</Text>
              </View>
            ))}
            {order.customerNote ? (
              <View style={styles.note} accessible accessibilityLabel={`Customer note: ${order.customerNote}`}>
                <Text style={styles.noteText}>{order.customerNote}</Text>
              </View>
            ) : null}
          </View>,
          <View key="do" style={{ gap: 14 }}>
            {latest ? (
              <View style={styles.sent}>
                {latest.photoUri ? <Photo uri={latest.photoUri} size="thumb" style={styles.sentPhoto} /> : null}
                <Text style={styles.sentText} numberOfLines={2}>
                  {latest.text ? `You said: ${latest.text}` : 'You sent a photo'}
                  {sent.length > 1 ? ` (${sent.length} updates)` : ''}
                </Text>
              </View>
            ) : null}
            <View style={styles.actions}>
              {next.map((status) => {
                const decline = status === 'declined';
                return (
                  <Pressable
                    key={status}
                    accessibilityRole="button"
                    onPress={() => {
                      if (decline) haptics.warning();
                      else haptics.success();
                      onStatus(status);
                    }}
                    style={({ pressed }) => [styles.action, decline ? styles.decline : styles.primary, pressed && { opacity: 0.75 }]}>
                    <Text style={[styles.actionText, decline && { color: colors.ink }]} maxFontSizeMultiplier={1.2}>
                      {KITCHEN_ACTION_LABEL[status]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {onMessage || canUpdate ? (
              <View style={styles.links}>
                {onMessage ? (
                  <TicketLink
                    icon="message-text-outline"
                    label="Message"
                    hint={`Message ${customer.split(' ')[0]}`}
                    badge={unread}
                    onPress={onMessage}
                  />
                ) : null}
                {canUpdate ? (
                  <TicketLink
                    icon="camera-plus-outline"
                    label="Oven update"
                    hint={sent.length ? 'Send another oven update' : 'Send an oven update'}
                    onPress={() => setComposing(true)}
                  />
                ) : null}
              </View>
            ) : null}
          </View>,
        ]}
      />
      <Sheet
        visible={composing}
        title="Oven update"
        intro={`${customer.split(' ')[0]} sees it on their order, with the photo.`}
        onClose={() => setComposing(false)}>
        <UpdateComposer
          label="What’s happening?"
          placeholder="Pulling it out of the oven now!"
          maxLength={ORDER_UPDATE_MAX}
          postTitle="Send update"
          onPost={(update) => {
            onUpdate(update);
            setComposing(false);
          }}
          onCancel={() => setComposing(false)}
        />
      </Sheet>
    </>
  );
}

function TicketLink({
  icon,
  label,
  hint,
  badge,
  onPress,
}: {
  icon: IconName;
  label: string;
  hint: string;
  badge?: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge ? `${hint}, ${badge} new` : hint}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={19} color={colors.ink} />
      <Text style={styles.linkText} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  arrived: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: '#2C6B45',
  },
  arrivedText: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.paper },
  top: { flexDirection: 'row', gap: spacing.md },
  status: { fontFamily: fonts.semibold, fontSize: 14, color: colors.inkGold },
  customer: { fontFamily: fonts.display, fontSize: 27, lineHeight: 31, letterSpacing: -0.9, color: colors.ink },
  when: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.inkMuted },
  number: { fontFamily: fonts.display, fontSize: 21, lineHeight: 26, letterSpacing: -0.5, color: colors.ink, fontVariant: ['tabular-nums'] },
  payout: { fontFamily: fonts.semibold, fontSize: 15, color: colors.inkMuted, fontVariant: ['tabular-nums'] },
  line: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  // The count is what the cook reads first, so it stands in its own column.
  count: { minWidth: 24, fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.6, color: colors.inkGold, fontVariant: ['tabular-nums'] },
  dish: { flex: 1, fontFamily: fonts.semibold, fontSize: 19, lineHeight: 24, letterSpacing: -0.4, color: colors.ink },
  note: { backgroundColor: '#F3DDA4', borderRadius: 13, paddingHorizontal: 14, paddingVertical: 12 },
  noteText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.2, color: colors.ink },
  sent: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  sentPhoto: { width: 44, height: 44, borderRadius: 12 },
  sentText: { flex: 1, fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: colors.inkMuted },
  actions: { flexDirection: 'row', gap: 10 },
  action: { minHeight: 54, borderRadius: radius.pill, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  primary: { flex: 2, backgroundColor: colors.ink },
  decline: { flex: 1, borderWidth: 1.5, borderColor: 'rgba(28,23,18,0.25)' },
  actionText: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.paper },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 30 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  linkText: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.1, color: colors.ink },
  badge: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.bold, fontSize: 12, color: colors.paper },
});
