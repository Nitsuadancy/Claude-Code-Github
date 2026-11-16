import { router, useScrollToTop } from 'expo-router';
import { useRef } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { UnreadMessagesLine } from '@/components/message-button';
import { OrderCard } from '@/components/order-card';
import { usePullToRefresh } from '@/components/pull-to-refresh';
import { Stars } from '@/components/reviews';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { Heading, Screen } from '@/components/ui';
import { Icon } from '@/components/icon';
import { REQUEST_STATUS_LABEL } from '@/lib/custom-orders';
import { formatCents } from '@/lib/money';
import { useStore } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';
import type { Order } from '@/types';

export default function Orders() {
  const { state } = useStore();
  const list = useRef<FlatList<Order>>(null);
  useScrollToTop(list);
  const refreshControl = usePullToRefresh();
  const orders = state.orders.filter((o) => o.customerId === state.user?.id);
  const reviewed = new Set(state.reviews.map((r) => r.orderId));
  // Custom requests still being worked out; accepted ones show up as orders.
  const requests = state.customRequests
    .filter((r) => r.customerId === state.user?.id && (r.status === 'open' || r.status === 'quoted'))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <Screen edges={['top']}>
      <FlatList
        ref={list}
        refreshControl={refreshControl}
        data={orders}
        keyExtractor={(o) => o.id}
        contentContainerStyle={[styles.content, { paddingBottom: TAB_BAR_SPACE + spacing.lg }]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Heading>Orders</Heading>
            {requests.map((r) => (
              <Pressable
                key={r.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: '/custom/[id]', params: { id: r.id } })}
                style={({ pressed }) => [styles.request, pressed && { opacity: 0.85 }]}>
                <Icon name="cake" size={20} color={colors.gold} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.requestTitle}>
                    {r.occasion} · {r.restaurantName}
                  </Text>
                  <Text style={[styles.requestStatus, r.status === 'quoted' && { color: colors.gold }]}>
                    {r.status === 'quoted' && r.quote
                      ? `Price ready: ${formatCents(r.quote.priceCents)}. Tap to order`
                      : REQUEST_STATUS_LABEL[r.status]}
                  </Text>
                </View>
                <Icon name="chevron-right" size={18} color={colors.textMuted} />
              </Pressable>
            ))}
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Opens live tracking"
            onPress={() => router.push({ pathname: '/order/[id]', params: { id: item.id } })}
            style={({ pressed }) => pressed && { opacity: 0.85 }}>
            <OrderCard compact order={item} title={item.restaurantName}>
              <UnreadMessagesLine orderId={item.id} />
              {item.status === 'completed' && !reviewed.has(item.id) ? (
                <View style={styles.rate}>
                  <Stars value={0} size={16} />
                  <Text style={styles.rateText}>Rate your meal</Text>
                </View>
              ) : null}
            </OrderCard>
          </Pressable>
        )}
        ListEmptyComponent={
          state.user ? (
            <EmptyState
              art="ticket"
              title="No orders yet"
              body="When you place an order, you can follow it here from the oven to pickup."
              action={{ title: 'Find something delicious', onPress: () => router.navigate('/foodie') }}
            />
          ) : (
            <EmptyState
              art="ticket"
              title="Your orders live here"
              body="Find something you love and order it. You’ll sign in with your phone number at checkout, and can follow it here from the oven to pickup."
              action={{ title: 'Find something delicious', onPress: () => router.navigate('/foodie') }}
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg },
  header: { gap: spacing.xs, marginBottom: spacing.lg },
  rate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  request: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    marginTop: spacing.sm,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
  },
  requestTitle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ivory },
  requestStatus: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted },
  rateText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.gold },
  empty: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xxl },
});
