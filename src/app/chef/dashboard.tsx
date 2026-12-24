import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BakeDayCard } from '@/components/bake-day-card';
import { VerifiedSeal } from '@/components/chef';
import { PrepList, WeeklyChart } from '@/components/chef-insights';
import { FirstOrders } from '@/components/first-orders';
import { Icon } from '@/components/icon';
import { KitchenTicket } from '@/components/kitchen-ticket';
import { Group, ListRow } from '@/components/list';
import { Glass } from '@/components/material';
import { PressableScale } from '@/components/motion';
import { PageStrength } from '@/components/page-strength';
import { PayoutsCard } from '@/components/payouts-card';
import { Photo } from '@/components/photo';
import { PinnedUpdate } from '@/components/pinned-update';
import { usePullToRefresh } from '@/components/pull-to-refresh';
import { RatingSummary, ReviewCard } from '@/components/reviews';
import { TodayMenu } from '@/components/today-menu';
import { Body, Heading, IconCircleButton, type IconName, Rays, Toggle, Wordmark } from '@/components/ui';
import { accentColor } from '@/data/accents';
import { PRO_FEATURES } from '@/data/pro';
import { confirmAction, notify } from '@/lib/alert';
import { bakeDayDate, nextBakeDayStatus, upcomingBakeDays } from '@/lib/bake-days';
import { newRequests } from '@/lib/custom-orders';
import { formatTime, hoursOn, isOpenAt, nextOpening, WEEKDAYS } from '@/lib/hours';
import { prepList, weeklyEarnings } from '@/lib/insights';
import { firstOrderSteps, type FirstOrderStep } from '@/lib/launch';
import { formatCents } from '@/lib/money';
import { chatState } from '@/lib/order-chat';
import { isBakeDayKitchen } from '@/lib/ordering';
import { endedWithoutSale, formatMonthDay, isActive, ORDER_STATUS_LABEL } from '@/lib/orders';
import { kitchenFeeNote, kitchenPayout } from '@/lib/pricing';
import { hasPro } from '@/lib/pro';
import { registerForPush } from '@/lib/push';
import { creditLine } from '@/lib/referrals';
import { pageStrength } from '@/lib/setup';
import { shareKitchen } from '@/lib/share';
import { supabase } from '@/lib/supabase';
import { newId } from '@/lib/validation';
import { midSentence } from '@/lib/schedule';
import { storedKitchen } from '@/state/reducer';
import { useMyRestaurant, useReviews, useStore } from '@/state/store';
import { colors, fonts, gutter, radius } from '@/theme';
import type { Order, Restaurant } from '@/types';

/** The cook's day: orders to make as paper tickets, then money, menu and ways to grow. */
export default function ChefDashboard() {
  const { state, dispatch } = useStore();
  const restaurant = useMyRestaurant();
  const insets = useSafeAreaInsets();
  const reviews = useReviews(restaurant?.id);
  const refreshControl = usePullToRefresh();
  const isLive = restaurant?.status === 'live';

  // A live kitchen needs to hear about new orders: ask once for notifications.
  useEffect(() => {
    if (supabase && isLive) void registerForPush(supabase, { ask: true });
  }, [isLive]);

  if (!restaurant || restaurant.status !== 'live') return <Redirect href="/chef/setup" />;

  const orders = state.orders.filter((o) => o.restaurantId === restaurant.id);
  // Customers waiting at the door come first.
  const active = orders
    .filter((o) => isActive(o.status))
    .sort((a, b) => Number(!!b.arrivedAt) - Number(!!a.arrivedAt));
  const past = orders.filter((o) => !isActive(o.status));
  const today = new Date().toDateString();
  const todaysSales = orders
    .filter((o) => o.status === 'completed' && new Date(o.createdAt).toDateString() === today)
    .reduce((sum, o) => sum + kitchenPayout(o), 0);
  const inHours = isOpenAt(restaurant, new Date());
  const prep = prepList(state.orders, restaurant.id);
  const week = weeklyEarnings(state.orders, restaurant.id, new Date());
  const live = restaurant.acceptingOrders && inHours;
  const pro = hasPro(restaurant, new Date());
  const newCustom = newRequests(state.customRequests, restaurant.id).length;
  const now = new Date();
  const todaysHours = hoursOn(restaurant, WEEKDAYS.at((now.getDay() + 6) % 7)!);
  const bakeDayKitchen = isBakeDayKitchen(restaurant);
  const bakeStatus = bakeDayKitchen ? nextBakeDayStatus(restaurant, state.orders, now) : null;
  const skippedSet = new Set(restaurant.skippedBakeDays ?? []);
  const skippedDays = bakeDayKitchen
    ? upcomingBakeDays(restaurant, now, { includeSkipped: true }).filter((d) => skippedSet.has(d.date))
    : [];
  // Until the first order arrives, a checklist replaces the empty sales charts.
  const isNew = orders.length === 0;
  const steps = firstOrderSteps(restaurant, state.sharedSteps);
  const saveKitchen = (changes: Partial<Restaurant>) => {
    const stored = storedKitchen(state);
    if (stored) dispatch({ type: 'saveRestaurant', restaurant: { ...stored, ...changes } });
  };
  const onStep = (step: FirstOrderStep) => {
    if (step.id === 'photos') router.push('/chef/setup/menu');
    else if (step.id === 'bio') router.push('/chef/setup/information');
    else if (step.id === 'story') router.push('/chef/share');
    else {
      dispatch({ type: 'markShared', step: 'link' });
      void shareKitchen(restaurant);
    }
  };

  const cover = restaurant.coverUris[0];
  const viewPage = () => router.push({ pathname: '/restaurant/[id]', params: { id: restaurant.id, preview: '1' } });

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }} refreshControl={refreshControl}>
        <View style={{ minHeight: insets.top + 340 }}>
          {cover ? (
            <Photo uri={cover} size="full" style={StyleSheet.absoluteFill} />
          ) : (
            <Rays size={560} opacity={0.3} style={{ top: -170 }} />
          )}
          <LinearGradient
            colors={['rgba(10,9,8,0.5)', 'rgba(10,9,8,0.12)', 'rgba(10,9,8,0.72)', colors.bg]}
            locations={[0, 0.3, 0.72, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.bar, { paddingTop: insets.top + 10 }]}>
            <Wordmark width={98} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <IconCircleButton icon="eye-outline" label="View my kitchen page" onPress={viewPage} />
              <IconCircleButton icon="account-outline" label="Account" onPress={() => router.push('/chef/account')} />
            </View>
          </View>
          <View style={styles.hero}>
            <View style={{ gap: 6 }}>
              <Heading size={42} style={{ letterSpacing: -1.7 }}>
                {restaurant.name}
              </Heading>
              {restaurant.verified ? (
                <View style={styles.verify}>
                  <VerifiedSeal />
                  <Text style={styles.verifyText}>Verified kitchen</Text>
                </View>
              ) : (
                <Text style={styles.verifyText}>
                  Verification pending. The Manna team will review your documents.
                </Text>
              )}
            </View>
            {bakeDayKitchen ? (
              <BakeDayCard
                status={bakeStatus}
                skipped={skippedDays}
                accepting={restaurant.acceptingOrders}
                now={now}
                onToggleAccepting={(accepting) => dispatch({ type: 'setAcceptingOrders', restaurantId: restaurant.id, accepting })}
                onSkip={(day, count) => {
                  if (count > 0) {
                    notify(
                      'You have orders for that day',
                      `${count} ${count === 1 ? 'customer has' : 'customers have'} already ordered for ${midSentence(bakeDayDate(day, now))}. Bake for them, or decline their orders below before skipping.`,
                    );
                    return;
                  }
                  confirmAction(
                    `Skip ${bakeDayDate(day, now)}?`,
                    'Customers won’t be able to order for that day. Your other bake days stay open.',
                    'Skip it',
                    () => saveKitchen({ skippedBakeDays: [...(restaurant.skippedBakeDays ?? []), day.date] }),
                    'Keep it',
                  );
                }}
                onUnskip={(day) =>
                  saveKitchen({ skippedBakeDays: (restaurant.skippedBakeDays ?? []).filter((d) => d !== day.date) })
                }
              />
            ) : (
              <Glass style={styles.status} round={radius.xl}>
                <View style={[styles.statusDot, { backgroundColor: live ? colors.success : colors.textFaint }]} />
                <View style={{ flex: 1, gap: 2 }}>
                  {/* The switch is "taking orders"; whether you're open right now is the line under it. */}
                  <Text style={styles.statusTitle}>{restaurant.acceptingOrders ? 'Taking orders' : 'Paused'}</Text>
                  <Text style={styles.statusLine}>
                    {!restaurant.acceptingOrders
                      ? 'Turn on when you’re ready for orders again'
                      : inHours && todaysHours
                        ? `Open now · until ${formatTime(todaysHours.close)}`
                        : nextOpening(restaurant, now)
                          ? `Closed now · ${nextOpening(restaurant, now)}`
                          : 'Set your hours in Kitchen details'}
                  </Text>
                </View>
                <Toggle
                  accessibilityLabel="Taking orders"
                  value={restaurant.acceptingOrders}
                  onValueChange={(accepting) =>
                    dispatch({ type: 'setAcceptingOrders', restaurantId: restaurant.id, accepting })
                  }
                />
              </Glass>
            )}
          </View>
        </View>

        <View style={styles.content}>
          {state.user ? <PayoutsCard userId={state.user.id} /> : null}

          {/* Orders come first: it's what a cook opens the app for. */}
          <View style={{ gap: 14 }}>
            <View style={styles.titleRow}>
              <Heading size={28}>Orders</Heading>
              {active.length ? <Text style={styles.titleCount}>{active.length} open</Text> : null}
            </View>
            {active.map((order) => (
              <KitchenTicket
                key={order.id}
                order={order}
                now={now}
                onStatus={(status) => dispatch({ type: 'setOrderStatus', orderId: order.id, status })}
                onMessage={
                  chatState(order, now) === 'open'
                    ? () => router.push({ pathname: '/chat/[orderId]', params: { orderId: order.id } })
                    : undefined
                }
                onUpdate={(update) =>
                  dispatch({
                    type: 'postOrderUpdate',
                    orderId: order.id,
                    update: { id: newId('upd'), at: new Date().toISOString(), ...update },
                  })
                }
              />
            ))}
            {active.length === 0 ? (
              isNew ? (
                <FirstOrders steps={steps} onStep={onStep} />
              ) : (
                <Body muted>All caught up. New orders land here the moment they’re placed.</Body>
              )
            ) : null}
          </View>

          {prep.length ? (
            <View style={{ gap: 14 }}>
              <Heading size={24}>To make</Heading>
              <PrepList items={prep} />
            </View>
          ) : null}

          {isNew ? null : (
            <View style={{ gap: 26 }}>
              <WeeklyChart days={week} note={kitchenFeeNote(restaurant, now)} />
              <View style={styles.stats}>
                <Stat label="Today" value={formatCents(todaysSales)} />
                <Stat label={orders.length === 1 ? 'Order all time' : 'Orders all time'} value={String(orders.length)} />
              </View>
            </View>
          )}

          <TodayMenu
            restaurant={restaurant}
            orders={state.orders}
            onMenuChange={(menu) => saveKitchen({ menu })}
            onEdit={() => router.push('/chef/setup/menu')}
            day={
              bakeStatus
                ? { date: new Date(bakeStatus.day.pickupStart), label: bakeDayDate(bakeStatus.day, now) }
                : undefined
            }
          />

          <View style={{ gap: 12 }}>
            <Heading size={24} style={{ marginBottom: 2 }}>
              Bring in more neighbors
            </Heading>
            <PinnedUpdate
              update={restaurant.update}
              accent={accentColor(restaurant.accent)}
              onPost={({ text, photoUri }) => saveKitchen({ update: { text, photoUri, postedAt: new Date().toISOString() } })}
              onRemove={() => saveKitchen({ update: undefined })}
            />
            <Group>
              <ListRow
                icon="export-variant"
                label="Make an Instagram Story"
                detail="With your food and a QR code that opens your kitchen."
                onPress={() => router.push('/chef/share')}
              />
              {isNew ? null : (
                <ListRow
                  icon="chef-hat"
                  label="Invite a cook, get a month free"
                  detail={creditLine(restaurant.feeCreditUntil, now) ?? 'You both skip the Manna fee for a month when they open.'}
                  onPress={() => router.push('/chef/invite')}
                />
              )}
              <ListRow icon="printer" label="Printable labels" detail="With the wording your state asks for." onPress={() => router.push('/chef/labels')} />
            </Group>
            {pageStrength(restaurant).next ? <PageStrength restaurant={restaurant} /> : null}
          </View>

          <View style={{ gap: 14 }}>
            <View style={styles.titleRow}>
              <Heading size={24}>Manna Pro</Heading>
              {pro ? (
                <Pressable accessibilityRole="button" onPress={() => router.push('/chef/pro')} hitSlop={10}>
                  <Text style={styles.link}>Your plan</Text>
                </Pressable>
              ) : null}
            </View>
            {pro ? (
              <View style={styles.tiles}>
                {PRO_TILES.map((f) => (
                  <View key={f.key} style={f.key === 'custom' ? styles.tileWide : styles.tileHalf}>
                    <ProTile
                      icon={f.icon}
                      title={PRO_SHORT[f.key] ?? f.title}
                      badge={f.key === 'custom' ? newCustom : 0}
                      onPress={() => router.push(f.route!)}
                    />
                  </View>
                ))}
              </View>
            ) : (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel="Get featured and take custom orders with Manna Pro. $19.99 a month or $199 a year"
                onPress={() => router.push('/chef/pro')}
                style={styles.proCard}>
                <Rays size={420} opacity={0.5} style={{ top: -190 }} />
                <Text style={styles.proTitle}>Get featured. Take custom orders.</Text>
                <Text style={styles.proBody}>
                  Drops, alerts to your followers, discount codes and more. $19.99 a month or $199 a year.
                </Text>
              </PressableScale>
            )}
          </View>

          <View style={{ gap: 16 }}>
            <Heading size={24}>Reviews</Heading>
            {reviews.length ? (
              <>
                <RatingSummary restaurant={restaurant} />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 12, paddingHorizontal: gutter }}
                  style={{ marginHorizontal: -gutter }}>
                  {reviews.slice(0, 5).map((r) => (
                    <ReviewCard
                      key={r.id}
                      review={r}
                      now={now}
                      onReport={() =>
                        confirmAction(
                          'Report this review?',
                          'Report reviews that are abusive, false or not about a real order. Manna’s team checks every report within 24 hours and removes reviews that break the rules.',
                          'Report',
                          () => dispatch({ type: 'reportReview', reviewId: r.id }),
                        )
                      }
                    />
                  ))}
                </ScrollView>
              </>
            ) : (
              <Body muted>After each pickup, customers are invited to rate their meal. Reviews will appear here.</Body>
            )}
          </View>

          <View style={{ gap: 14 }}>
            <Heading size={24}>Your kitchen</Heading>
            <Group>
              <ListRow icon="book-open-variant" label="Menu" onPress={() => router.push('/chef/setup/menu')} />
              <ListRow icon="storefront-outline" label="Kitchen details" onPress={() => router.push('/chef/setup/information')} />
              <ListRow icon="file-document-outline" label="Documents" onPress={() => router.push('/chef/setup/documents')} />
              <ListRow icon="account-outline" label="Account" onPress={() => router.push('/chef/account')} />
            </Group>
          </View>

          {past.length ? (
            <View style={{ gap: 6 }}>
              <Heading size={24}>Past orders</Heading>
              {past.map((order, i) => (
                <PastOrder key={order.id} order={order} first={i === 0} />
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

/** The tools with a screen of their own. Custom orders lead: they're customers waiting on a price. */
const PRO_TILES = PRO_FEATURES.filter((f) => f.route).sort((a, b) => Number(b.key === 'custom') - Number(a.key === 'custom'));

/** Shorter names, so each fits its tile. */
const PRO_SHORT: Partial<Record<(typeof PRO_FEATURES)[number]['key'], string>> = { alerts: 'Alerts' };

function ProTile({ icon, title, badge, onPress }: { icon: IconName; title: string; badge: number; onPress: () => void }) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={badge ? `${title}, ${badge} new` : title}
      onPress={onPress}
      style={styles.tile}>
      <View style={styles.tileTop}>
        <Icon name={icon} size={26} color={colors.gold} />
        {badge ? (
          <View style={styles.tileBadge}>
            <Text style={styles.tileBadgeText}>{badge} new</Text>
          </View>
        ) : null}
      </View>
      <Text style={styles.tileText} numberOfLines={2} maxFontSizeMultiplier={1.25}>
        {title}
      </Text>
    </PressableScale>
  );
}

function PastOrder({ order, first }: { order: Order; first: boolean }) {
  return (
    <View style={[styles.past, !first && styles.pastRule]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.pastName} numberOfLines={1}>
          {order.customerName || 'Customer'}
        </Text>
        <Text style={styles.pastItems} numberOfLines={1}>
          {order.lines.map((l) => `${l.quantity} × ${l.name}`).join(', ')}
        </Text>
        <Text style={[styles.pastMeta, endedWithoutSale(order.status) && { color: colors.danger }]}>
          {ORDER_STATUS_LABEL[order.status]} · {formatMonthDay(order.createdAt)}
        </Text>
      </View>
      <Text style={styles.pastTotal}>{formatCents(kitchenPayout(order))}</Text>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={styles.statValue} maxFontSizeMultiplier={1.2}>
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: gutter },
  hero: { flex: 1, justifyContent: 'flex-end', gap: 20, paddingHorizontal: gutter, paddingTop: 70 },
  verify: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  verifyText: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, color: 'rgba(247,244,238,0.85)', flexShrink: 1 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 17, overflow: 'hidden' },
  statusDot: { width: 12, height: 12, borderRadius: 6 },
  statusTitle: { fontFamily: fonts.display, fontSize: 21, letterSpacing: -0.6, color: colors.ivory },
  statusLine: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: 'rgba(247,244,238,0.72)' },
  content: { paddingHorizontal: gutter, paddingTop: 34, gap: 44 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  titleCount: { fontFamily: fonts.semibold, fontSize: 16, color: colors.gold, fontVariant: ['tabular-nums'] },
  link: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold },
  stats: { flexDirection: 'row', gap: 16 },
  statValue: { fontFamily: fonts.display, fontSize: 28, letterSpacing: -1, color: colors.ivory, fontVariant: ['tabular-nums'] },
  statLabel: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tileWide: { width: '100%' },
  tileHalf: { flexGrow: 1, flexBasis: '45%' },
  tile: {
    minHeight: 112,
    justifyContent: 'space-between',
    gap: 18,
    padding: 18,
    borderRadius: radius.lg,
    backgroundColor: colors.veil,
  },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tileText: { fontFamily: fonts.display, fontSize: 18, lineHeight: 21, letterSpacing: -0.5, color: colors.ivory },
  tileBadge: { backgroundColor: colors.gold, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  tileBadgeText: { fontFamily: fonts.bold, fontSize: 13, color: colors.onGold },
  proCard: { borderRadius: radius.xl, overflow: 'hidden', backgroundColor: '#2A1D0E', padding: 24, paddingTop: 110, gap: 8 },
  proTitle: { fontFamily: fonts.display, fontSize: 28, lineHeight: 31, letterSpacing: -1, color: colors.ivory },
  proBody: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 23, color: 'rgba(247,244,238,0.8)' },
  past: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  pastRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  pastName: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.ivory },
  pastItems: { fontFamily: fonts.body, fontSize: 15, color: colors.textMuted },
  pastMeta: { fontFamily: fonts.medium, fontSize: 13, color: colors.textFaint },
  pastTotal: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text, fontVariant: ['tabular-nums'] },
});
