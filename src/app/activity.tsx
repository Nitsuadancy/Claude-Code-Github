import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { Icon } from '@/components/icon';
import { FadeIn, PressableScale } from '@/components/motion';
import { Page } from '@/components/page';
import { Photo } from '@/components/photo';
import type { IconName } from '@/components/ui';
import { type ActivityItem, buildActivity } from '@/lib/activity';
import { formatClock } from '@/lib/orders';
import { relativeDay } from '@/lib/reviews';
import { temptingPhotos } from '@/lib/taste';
import { useAllRestaurants, useFollowedAlerts, useStore, useVisibleMessages } from '@/state/store';
import { colors, fonts } from '@/theme';

const ICONS: Record<ActivityItem['kind'], IconName> = {
  placed: 'receipt-text-outline',
  accepted: 'check-circle-outline',
  preparing: 'pot-steam-outline',
  ready: 'shopping-outline',
  completed: 'star-outline',
  declined: 'close-circle-outline',
  cancelled: 'close-circle-outline',
  note: 'message-text-outline',
  message: 'message-text-outline',
  alert: 'megaphone',
  quote: 'cake',
};

function openItem(item: ActivityItem) {
  if (item.requestId) router.push({ pathname: '/custom/[id]', params: { id: item.requestId } });
  else if (item.restaurantId) router.push({ pathname: '/restaurant/[id]', params: { id: item.restaurantId } });
  else if (!item.orderId) return;
  else if (item.kind === 'message') router.push({ pathname: '/chat/[orderId]', params: { orderId: item.orderId } });
  else router.push({ pathname: '/order/[id]', params: { id: item.orderId } });
}

/** Order updates, kitchen notes and messages, alerts and custom-order replies, opened from the bell on the home screen. */
export default function Activity() {
  const { state, dispatch } = useStore();
  const restaurants = useAllRestaurants();
  const visible = useVisibleMessages();
  const alerts = useFollowedAlerts();
  const items = useMemo(
    () => buildActivity(state.orders, state.user?.id ?? '', visible, { alerts, requests: state.customRequests }),
    [state.orders, state.user?.id, visible, alerts, state.customRequests],
  );
  // Remember what was unseen when the screen opened, so new items stay highlighted.
  const [seenBefore] = useState(state.activitySeenAt);

  useEffect(() => {
    dispatch({ type: 'markActivitySeen', at: new Date().toISOString() });
  }, [dispatch]);

  const now = new Date();
  // Order news shows the food; the rest shows its icon.
  const photoFor = (item: ActivityItem): string | undefined => {
    if (item.photoUri) return item.photoUri;
    const order = state.orders.find((o) => o.id === item.orderId);
    const kitchen = restaurants.find((r) => r.id === (order?.restaurantId ?? item.restaurantId));
    const dish = order?.lines.map((l) => kitchen?.menu.find((m) => m.id === l.itemId || m.name === l.name)?.photoUri).find(Boolean);
    return dish ?? kitchen?.coverUris[0];
  };
  const days: { label: string; items: ActivityItem[] }[] = [];
  for (const item of items) {
    const label = relativeDay(item.at, now);
    if (days[days.length - 1]?.label === label) days[days.length - 1].items.push(item);
    else days.push({ label, items: [item] });
  }

  return (
    <Page title="Activity" contentStyle={{ gap: 28 }}>
      {days.map((day, d) => (
        <FadeIn key={`${day.label}:${d}`} index={d} style={{ gap: 4 }}>
          <Text style={styles.day} accessibilityRole="header">
            {day.label}
          </Text>
          {day.items.map((item) => {
            const fresh = !seenBefore || item.at > seenBefore;
            const photo = photoFor(item);
            const bad = item.kind === 'declined' || item.kind === 'cancelled';
            return (
              <PressableScale
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`${fresh ? 'New. ' : ''}${item.title}. ${item.body}`}
                onPress={() => openItem(item)}
                style={styles.item}>
                <View style={styles.thumb}>
                  {photo ? <Photo uri={photo} size="thumb" style={[styles.photo, bad && { opacity: 0.45 }]} /> : null}
                  <View style={[styles.mark, bad && { backgroundColor: colors.danger }]}>
                    <Icon name={ICONS[item.kind]} size={13} color={colors.ink} />
                  </View>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={[styles.body, item.kind === 'note' && { color: colors.text }]} numberOfLines={2}>
                    {item.body}
                  </Text>
                </View>
                <View style={styles.side}>
                  <Text style={styles.when}>{formatClock(item.at)}</Text>
                  {fresh ? <View style={styles.dot} /> : null}
                </View>
              </PressableScale>
            );
          })}
        </FadeIn>
      ))}
      {items.length ? null : (
        <EmptyState
          art="bell"
          photos={temptingPhotos(restaurants)}
          title="All quiet for now"
          body="Updates from kitchens about your orders will appear here."
          action={{ title: 'Find something delicious', onPress: () => router.navigate('/foodie') }}
        />
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  day: { fontFamily: fonts.semibold, fontSize: 15, color: colors.textMuted, marginBottom: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
  thumb: { width: 60, height: 60, borderRadius: 18, backgroundColor: colors.veil },
  photo: { width: 60, height: 60, borderRadius: 18 },
  mark: {
    position: 'absolute',
    right: -5,
    bottom: -5,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 3,
    borderColor: colors.bg,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21, letterSpacing: -0.3, color: colors.ivory },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, color: colors.textMuted },
  side: { alignItems: 'flex-end', alignSelf: 'flex-start', gap: 8, paddingTop: 3 },
  when: { fontFamily: fonts.medium, fontSize: 13, color: colors.textFaint, fontVariant: ['tabular-nums'] },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.gold },
});
