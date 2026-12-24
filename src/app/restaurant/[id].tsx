import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useRef, useState } from 'react';
import { Animated, Linking, Pressable, type ScrollViewInstance, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddControl } from '@/components/add-control';
import { ChefAvatar, ChefCard, VerifiedSeal } from '@/components/chef';
import { Countdown } from '@/components/countdown';
import { DateBlock } from '@/components/date-block';
import { DishSheet } from '@/components/dish';
import { DropCard } from '@/components/drop-card';
import { EmptyState } from '@/components/empty-state';
import { Icon } from '@/components/icon';
import { IntroVideo } from '@/components/intro-video';
import { CartBar } from '@/components/live-bar';
import { Glass, Paper } from '@/components/material';
import { FactStrip, FeatureDish, GridDish, type KitchenFact, RowDish } from '@/components/menu-cards';
import { NATIVE_DRIVER, Pop } from '@/components/motion';
import { Photo } from '@/components/photo';
import { CoverGallery, isOpenNow } from '@/components/restaurant-card';
import { RatingSummary, ReviewCard } from '@/components/reviews';
import { BackButton, Body, Heading, IconCircleButton, type IconName, Screen } from '@/components/ui';
import { accentColor } from '@/data/accents';
import { onlineNotice } from '@/data/regions';
import { confirmAction } from '@/lib/alert';
import {
  describeBakeDays,
  describeBakeDaysLong,
  describeCutoff,
  formatBakeDay,
  formatCutoff,
  openBakeDays,
  upcomingBakeDays,
} from '@/lib/bake-days';
import { acceptsCustomOrders } from '@/lib/custom-orders';
import { everydayMenu, openDrops, upcomingDrops } from '@/lib/drops';
import * as haptics from '@/lib/haptics';
import { describeHours, nextOpening } from '@/lib/hours';
import { kitchenDisclosure, kitchenKindLabel } from '@/lib/kitchen-kind';
import { instagramUrl, visibleUpdate } from '@/lib/kitchen-style';
import { remainingToday } from '@/lib/limits';
import { driveBetween, kitchenPlace, userPlace } from '@/lib/location';
import { groupMenu } from '@/lib/menu';
import { isBakeDayKitchen } from '@/lib/ordering';
import { photoSource } from '@/lib/photo';
import { computeCartTotals } from '@/lib/pricing';
import { relativeDay } from '@/lib/reviews';
import { availableSlots, clockRange, dayLabel, formatSlot, midSentence } from '@/lib/schedule';
import { shareKitchen } from '@/lib/share';
import { alpha, kitchenTint } from '@/lib/tint';
import { useAccountGate } from '@/lib/use-account-gate';
import { useDietProfile, useRestaurant, useReviews, useStore, useViewer } from '@/state/store';
import { useAddToCart } from '@/state/use-add-to-cart';
import { colors, fonts, gutter, radius, spacing } from '@/theme';
import type { MenuItem, Restaurant } from '@/types';

/** The hero fills most of the first screen, so a kitchen opens on its food. */
const HERO_HEIGHT = 500;
/** The bar that slides in once the kitchen's name has scrolled away, without the phone's status bar. */
const BAR = 60;
const GRID_GAP = 14;

type Tab = 'menu' | 'about' | 'reviews';

export default function RestaurantDetail() {
  const { id, preview } = useLocalSearchParams<{ id: string; preview?: string }>();
  const restaurant = useRestaurant(id);
  const { state, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('menu');
  const [scrollY] = useState(() => new Animated.Value(0));
  const scroller = useRef<ScrollViewInstance>(null);
  // Where the tabs sit on the page, so a copy can stick under the bar once they scroll away.
  const [tabsAt, setTabsAt] = useState(9999);
  const [stuck, setStuck] = useState(false);
  const reviews = useReviews(id);
  const diet = useDietProfile();
  const cart = useAddToCart();
  const kitchenAt = restaurant ? kitchenPlace(restaurant) : undefined;
  const viewer = useViewer();
  const needAccount = useAccountGate();
  const youAt = userPlace(viewer);
  const drive = restaurant && viewer?.role === 'foodie' && kitchenAt ? driveBetween(youAt, kitchenAt) : null;
  const isPreview = preview === '1';

  if (!restaurant) {
    return (
      <Screen style={{ padding: spacing.lg, gap: spacing.lg }}>
        <BackButton />
        <Body>That kitchen couldn’t be found.</Body>
      </Screen>
    );
  }

  const now = new Date();
  const open = isOpenNow(restaurant, now);
  const bakeDayKitchen = isBakeDayKitchen(restaurant);
  const bakeDays = bakeDayKitchen && restaurant.acceptingOrders ? openBakeDays(restaurant, now) : [];
  const slots = open || bakeDayKitchen ? [] : availableSlots(restaurant, now);
  // Closed kitchens still take pre-orders for their next opening.
  const canOrder = (open || slots.length > 0) && !isPreview && viewer?.role === 'foodie';
  // Drop carts are their own order, picked up on the drop's day.
  const inThisCart = state.cart.restaurantId === restaurant.id && !state.cart.dropId;
  const drops = isPreview ? upcomingDrops(restaurant, now) : openDrops(restaurant, now);
  const totals = computeCartTotals(inThisCart ? state.cart : { restaurantId: null, lines: [] }, restaurant.menu);
  const qty = (itemId: string) =>
    inThisCart ? (state.cart.lines.find((l) => l.itemId === itemId)?.quantity ?? 0) : 0;
  const remaining = (item: MenuItem) => remainingToday(item, state.orders, restaurant.id, now);
  const favorite = state.favoriteRestaurantIds.includes(restaurant.id);

  const openItem = restaurant.menu.find((m) => m.id === openItemId) ?? null;

  // The cook's own touches: an accent color, a tagline, a pinned update and their Instagram.
  const accent = accentColor(restaurant.accent);
  const update = visibleUpdate(restaurant.update, now);
  // Used mid-sentence, so initials keep their period ("Denise R. bakes…").
  const chefFirst = restaurant.chefName;
  const tint = kitchenTint(restaurant);
  const barHeight = insets.top + BAR;
  const stickAt = Math.max(1, tabsAt - barHeight);
  const column = (width - gutter * 2 - GRID_GAP) / 2;

  const switchTab = (next: Tab) => {
    haptics.tap();
    setTab(next);
    // From the stuck tabs, start the new tab at its top.
    if (stuck) scroller.current?.scrollTo({ y: stickAt + 1, animated: false });
  };

  const nextBake = bakeDays[0];
  const facts: KitchenFact[] = [
    restaurant.ratingCount
      ? { value: restaurant.rating.toFixed(1), label: `${restaurant.ratingCount} ${restaurant.ratingCount === 1 ? 'rating' : 'ratings'}`, star: true }
      : { value: 'New', label: 'No ratings yet', star: true },
    bakeDayKitchen
      ? nextBake
        ? { value: dayLabel(nextBake.pickupStart, now), label: 'Next bake day' }
        : { value: 'Closed', label: 'Between bake days' }
      : open
        ? { value: `~${restaurant.prepMinutes} min`, label: 'Ready in' }
        : { value: 'Closed', label: nextOpening(restaurant, now) ?? 'Right now' },
    { value: restaurant.neighborhood || restaurant.city || 'Nearby', label: drive ? drive.replace(/^About /, '~').replace('In your neighborhood', 'Close to you') : 'Pickup' },
  ];

  const dishView = (item: MenuItem) => {
    const q = qty(item.id);
    const left = remaining(item);
    const soldOut = !item.available || left === 0;
    return {
      item,
      left,
      soldOut,
      diet,
      onOpen: () => setOpenItemId(item.id),
      control:
        canOrder && !soldOut ? (
          <AddControl
            name={item.name}
            quantity={q}
            atLimit={left !== null && q >= left}
            onAdd={() => cart.add(restaurant, item, now)}
            onChange={(quantity) => dispatch({ type: 'setCartQuantity', itemId: item.id, quantity })}
          />
        ) : undefined,
    };
  };

  const tabs = (
    <View style={styles.tabs} accessibilityRole="tablist">
      {(
        [
          ['menu', 'Menu'],
          ['about', 'About'],
          ['reviews', reviews.length ? `Reviews (${reviews.length})` : 'Reviews'],
        ] as const
      ).map(([key, label]) => (
        <Pressable
          key={key}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === key }}
          onPress={() => switchTab(key)}
          style={[styles.tab, tab === key && styles.tabOn]}>
          <Text style={[styles.tabText, tab === key && styles.tabTextOn]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Animated.ScrollView
        ref={scroller}
        contentContainerStyle={{ paddingBottom: insets.bottom + 130 }}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
          useNativeDriver: NATIVE_DRIVER,
          listener: (e: { nativeEvent: { contentOffset: { y: number } } }) => {
            const now = e.nativeEvent.contentOffset.y >= stickAt;
            if (now !== stuck) setStuck(now);
          },
        })}>
        {/* The page takes a deep color from the kitchen's own food, and settles to black further down. */}
        <LinearGradient
          pointerEvents="none"
          colors={[tint, tint, colors.bg]}
          locations={[0, 0.42, 1]}
          style={styles.light}
        />
        <Animated.View
          style={{
            transform: [
              // Gentle parallax: the photo drifts at half speed, and stretches when pulled down.
              { translateY: scrollY.interpolate({ inputRange: [-200, 0, HERO_HEIGHT], outputRange: [-100, 0, HERO_HEIGHT / 2] }) },
              { scale: scrollY.interpolate({ inputRange: [-200, 0], outputRange: [1.5, 1], extrapolateRight: 'clamp' }) },
            ],
          }}>
          <CoverGallery restaurant={restaurant} width={width} height={HERO_HEIGHT} dotsTop={insets.top + 30} tint={tint} />
        </Animated.View>

        {/* Below the photo the page is solid, so the parallax photo slides underneath it. */}
        <View style={styles.sheet}>
          <LinearGradient
            pointerEvents="none"
            colors={[alpha(tint, 0), tint, tint, colors.bg]}
            locations={[0, 0.12, 0.45, 1]}
            style={styles.sheetLight}
          />
          <View style={styles.body}>
            <View style={{ gap: spacing.sm }}>
              {restaurant.logoUri ? <Image source={photoSource(restaurant.logoUri, 'thumb')} style={styles.logo} /> : null}
              <Heading size={44} style={styles.name}>
                {restaurant.name}
              </Heading>
              {restaurant.tagline ? <Text style={styles.tagline}>{restaurant.tagline}</Text> : null}
            </View>

            <View style={styles.cookRow}>
              <ChefAvatar name={restaurant.chefName} photoUri={restaurant.chefPhotoUri} size={46} />
              <View style={{ flex: 1, gap: 1 }}>
                <View style={styles.nameRow}>
                  <Text style={styles.cook} numberOfLines={1}>
                    {restaurant.chefName}
                  </Text>
                  {restaurant.verified ? <VerifiedSeal size={16} /> : null}
                </View>
                <Text style={styles.cookLine} numberOfLines={1}>
                  {[restaurant.cuisine.replace(/\s*•\s*/g, ', '), restaurant.founding ? 'Founding kitchen' : null]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
              {restaurant.introVideoUri ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Watch ${chefFirst}’s video`}
                  onPress={() => switchTab('about')}
                  hitSlop={6}
                  style={({ pressed }) => pressed && { opacity: 0.8 }}>
                  <Glass style={styles.watch}>
                    <Icon name="play" size={15} color={colors.ivory} />
                    <Text style={styles.watchText} maxFontSizeMultiplier={1.2}>
                      Say hi
                    </Text>
                  </Glass>
                </Pressable>
              ) : null}
            </View>

            <FactStrip facts={facts} />

            {isPreview ? (
              <Notice icon="eye-outline" text="This is how customers will see your kitchen." />
            ) : bakeDayKitchen ? (
              nextBake ? (
                <Paper
                  sections={[
                    <View key="day" style={styles.stub}>
                      <DateBlock date={nextBake.pickupStart} now={now} size="lg" tone="ink" />
                      <View style={{ flex: 1, gap: 3 }}>
                        <Text style={styles.stubTitle}>Next bake day</Text>
                        <Text style={styles.stubWhen}>
                          Pickup {clockRange(nextBake.pickupStart, nextBake.pickupEnd)}
                        </Text>
                        <Text style={styles.stubNote}>{chefFirst} bakes everything fresh for that day.</Text>
                      </View>
                    </View>,
                    <View key="cutoff" style={styles.stubFoot}>
                      <Text style={styles.stubCutoff}>{formatCutoff(nextBake, now)}</Text>
                      <Countdown to={nextBake.closesAt} prefix="" color={colors.inkMuted} style={styles.stubLeft} />
                    </View>,
                  ]}
                />
              ) : (
                <Notice
                  icon="moon-waning-crescent"
                  text={(() => {
                    const later = upcomingBakeDays(restaurant, now)[0];
                    return later
                      ? `Orders for ${midSentence(formatBakeDay(later, now))} have closed. Check back for the next bake day.`
                      : 'No bake days coming up right now. Check back soon.';
                  })()}
                />
              )
            ) : !open ? (
              <Notice
                icon={slots.length ? 'calendar-clock' : 'moon-waning-crescent'}
                text={
                  slots.length
                    ? `Closed right now. Pre-order for ${formatSlot(slots[0], now)} or later.`
                    : 'This kitchen isn’t taking orders right now. Come back during its hours.'
                }
              />
            ) : null}

            <View onLayout={(e) => setTabsAt(HERO_HEIGHT - LIFT + e.nativeEvent.layout.y)}>{tabs}</View>

            {tab === 'menu' ? (
              <View style={{ gap: 30 }}>
                {update ? <KitchenUpdate restaurant={restaurant} update={update} accent={accent} now={now} /> : null}
                {drops.length ? (
                  <View style={{ marginBottom: -spacing.md }}>
                    {drops.map((d) => (
                      <DropCard key={d.id} drop={d} restaurant={restaurant} accent={accent} now={now} />
                    ))}
                  </View>
                ) : null}
                {everydayMenu(restaurant.menu).length === 0 ? <Body muted>No dishes yet.</Body> : null}
                {groupMenu(everydayMenu(restaurant.menu), restaurant.signatureItemId).map((group) => {
                  const key = group.title ?? `group-${group.items[0].id}`;
                  const signature = group.items.length === 1 && group.items[0].id === restaurant.signatureItemId;
                  if (signature && group.items[0].photoUri) {
                    return <FeatureDish key={key} {...dishView(group.items[0])} accent={accent} />;
                  }
                  // Photos pair up two across; an odd one out, and dishes without a photo, take the full width.
                  const withPhoto = group.items.filter((m) => m.photoUri);
                  const pairs = withPhoto.slice(0, withPhoto.length - (withPhoto.length % 2));
                  const rows = group.items.filter((m) => !pairs.includes(m));
                  return (
                    <View key={key} style={{ gap: spacing.md }}>
                      {group.title ? <Heading size={22}>{group.title}</Heading> : null}
                      {pairs.length ? (
                        <View style={styles.grid}>
                          {pairs.map((item) => (
                            <GridDish key={item.id} {...dishView(item)} width={column} />
                          ))}
                        </View>
                      ) : null}
                      {rows.length ? (
                        <View style={{ gap: 10 }}>
                          {rows.map((item) => (
                            <RowDish key={item.id} {...dishView(item)} />
                          ))}
                        </View>
                      ) : null}
                    </View>
                  );
                })}
                {acceptsCustomOrders(restaurant, now) && !isPreview && viewer?.role === 'foodie' ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (needAccount('Sign in to ask for a custom order')) return;
                      router.push({ pathname: '/custom/new', params: { kitchen: restaurant.id } });
                    }}
                    style={({ pressed }) => [styles.custom, pressed && { opacity: 0.85 }]}>
                    <View style={[styles.customIcon, { backgroundColor: accent }]}>
                      <Icon name="cake" size={22} color={colors.ink} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={styles.customTitle}>Need something special?</Text>
                      <Text style={styles.customBody}>
                        Ask {chefFirst} for a custom cake, a party tray or catering. You’ll get a price before you order.
                      </Text>
                    </View>
                    <Icon name="chevron-right" size={18} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {tab === 'about' ? (
              <View style={{ gap: 30 }}>
                {restaurant.introVideoUri ? (
                  <IntroVideo uri={restaurant.introVideoUri} chefName={chefFirst} style={styles.introVideo} />
                ) : null}
                {restaurant.chefBio.trim() || restaurant.verified ? <ChefCard restaurant={restaurant} /> : null}

                <View style={styles.list}>
                  <AboutRow
                    first
                    icon={bakeDayKitchen ? 'calendar-clock' : 'clock-outline'}
                    label={bakeDayKitchen ? 'Bake days' : 'Hours'}
                    text={
                      bakeDayKitchen
                        ? `${describeBakeDaysLong(restaurant.bakeDays)}. Order by ${describeCutoff(restaurant.bakeDays?.[0]?.closeDaysBefore ?? 1)}.`
                        : describeHours(restaurant).replace(/ · /g, '\n')
                    }
                  />
                  <AboutRow
                    icon="map-marker-outline"
                    label={`Pickup in ${restaurant.neighborhood || restaurant.city}`}
                    text="The exact address is shared once your order is accepted."
                    link={drive ? `${drive} from ${youAt.label}` : undefined}
                    onPress={drive ? () => router.push('/map') : undefined}
                  />
                  {restaurant.inPerson?.map((spot) => (
                    <AboutRow
                      key={`${spot.place}-${spot.when}`}
                      icon="storefront-outline"
                      label="Find me in person"
                      text={`${spot.place}\n${spot.when}`}
                    />
                  ))}
                  {restaurant.instagram ? (
                    <AboutRow
                      icon="instagram"
                      label="Instagram"
                      link={`@${restaurant.instagram}`}
                      onPress={() => void Linking.openURL(instagramUrl(restaurant.instagram ?? ''))}
                    />
                  ) : null}
                  <AboutRow
                    icon={restaurant.licensed ? 'shield-lock-outline' : 'home-heart'}
                    label={kitchenKindLabel(restaurant)}
                    text={kitchenDisclosure(restaurant)}
                  />
                  {restaurant.founding ? (
                    <AboutRow icon="star-four-points" label="Founding kitchen" text="One of the first kitchens on Manna." />
                  ) : null}
                </View>
              </View>
            ) : null}

            {tab === 'reviews' ? (
              reviews.length ? (
                <View style={{ gap: spacing.md }}>
                  <RatingSummary restaurant={restaurant} />
                  {reviews.slice(0, 20).map((r) => (
                    <ReviewCard
                      key={r.id}
                      review={r}
                      now={now}
                      wide
                      onReport={() =>
                        confirmAction(
                          'Report this review?',
                          'Report reviews that are abusive, false or not about a real order. We hide it for you, and Manna’s team checks every report within 24 hours.',
                          'Report',
                          () => dispatch({ type: 'reportReview', reviewId: r.id }),
                        )
                      }
                    />
                  ))}
                </View>
              ) : (
                <EmptyState
                  art="review"
                  compact
                  title="No reviews yet"
                  body="Reviews appear here after customers pick up their orders."
                />
              )
            ) : null}
            <Text style={styles.finePrint}>
              {onlineNotice(restaurant.state) ? `${onlineNotice(restaurant.state)} ` : ''}
              {bakeDayKitchen ? `Bake days: ${describeBakeDays(restaurant.bakeDays)}. ` : ''}
              {kitchenDisclosure(restaurant)} Tell {chefFirst} about allergies in your order note.
            </Text>
          </View>
        </View>
      </Animated.ScrollView>

      {/* Slim header that fades in as the kitchen's name reaches the buttons; the tabs join it once they scroll away. */}
      <Animated.View
        pointerEvents={stuck ? 'box-none' : 'none'}
        style={[
          styles.bar,
          {
            backgroundColor: tint,
            paddingTop: insets.top,
            opacity: scrollY.interpolate({ inputRange: [HERO_HEIGHT - 250, HERO_HEIGHT - 180], outputRange: [0, 1], extrapolate: 'clamp' }),
          },
        ]}>
        <View style={styles.barRow}>
          <Text style={styles.barTitle} numberOfLines={1} maxFontSizeMultiplier={1.2}>
            {restaurant.name}
          </Text>
        </View>
        {stuck ? <View style={styles.barTabs}>{tabs}</View> : null}
      </Animated.View>
      <View style={[styles.buttons, { top: insets.top + (BAR - 44) / 2 }]} pointerEvents="box-none">
        <BackButton />
        <View style={{ flex: 1 }} />
        <IconCircleButton icon="export-variant" label={`Share ${restaurant.name}`} onPress={() => shareKitchen(restaurant)} />
        {!isPreview ? (
          <IconCircleButton
            icon="heart-outline"
            label={favorite ? 'Remove from favorites' : 'Add to favorites'}
            onPress={() => {
              if (needAccount('Sign in to save kitchens you love')) return;
              haptics.tap();
              dispatch({ type: 'toggleFavorite', restaurantId: restaurant.id });
            }}>
            <Pop trigger={favorite}>
              <Icon name={favorite ? 'heart' : 'heart-outline'} size={21} color={favorite ? colors.gold : colors.ivory} />
            </Pop>
          </IconCircleButton>
        ) : null}
      </View>

      {canOrder && totals.itemCount > 0 ? (
        <View pointerEvents="box-none" style={[styles.footer, { bottom: insets.bottom + spacing.md }]}>
          <CartBar
            count={totals.itemCount}
            totalCents={totals.subtotalCents}
            kitchen={bakeDayKitchen && nextBake ? `For ${midSentence(formatBakeDay(nextBake, now).split(' · ')[0]!)}` : `Ready in ~${restaurant.prepMinutes} min`}
            onPress={() => router.navigate('/foodie/cart')}
          />
        </View>
      ) : null}

      <DishSheet
        item={openItem}
        signature={openItem?.id === restaurant.signatureItemId}
        remaining={openItem ? remaining(openItem) : null}
        quantityInCart={openItem ? qty(openItem.id) : 0}
        canOrder={canOrder}
        diet={diet}
        onAdd={(count) => {
          if (openItem) cart.add(restaurant, openItem, now, undefined, count);
          setOpenItemId(null);
        }}
        onClose={() => setOpenItemId(null)}
      />
    </View>
  );
}

/** Something from the kitchen today: a photo with a caption, or a note in the cook's words. */
function KitchenUpdate({
  restaurant,
  update,
  accent,
  now,
}: {
  restaurant: Restaurant;
  update: { text: string; postedAt: string; photoUri?: string };
  accent: string;
  now: Date;
}) {
  const from = (
    <View style={styles.updateFrom}>
      <ChefAvatar name={restaurant.chefName} photoUri={restaurant.chefPhotoUri} size={28} />
      <Text style={styles.updateName} numberOfLines={1}>
        {restaurant.chefName}
        <Text style={styles.updateWhen}> · {relativeDay(update.postedAt, now)}</Text>
      </Text>
    </View>
  );
  if (!update.photoUri) {
    return (
      <View style={styles.noteCard} accessibilityRole="summary">
        {from}
        <Text style={styles.updateText}>{update.text}</Text>
      </View>
    );
  }
  return (
    <View style={styles.photoCard} accessibilityRole="summary">
      <Photo
        uri={update.photoUri}
        size="card"
        style={StyleSheet.absoluteFill}
        accessibilityLabel={update.text ? `Photo: ${update.text}` : `Photo from ${restaurant.chefName}’s kitchen`}
      />
      <LinearGradient colors={['rgba(10,9,8,0.1)', 'rgba(10,9,8,0.84)']} locations={[0.35, 1]} style={StyleSheet.absoluteFill} />
      <View style={[styles.updateTag, { backgroundColor: accent }]}>
        <Text style={styles.updateTagText} maxFontSizeMultiplier={1.2}>
          In the kitchen
        </Text>
      </View>
      <View style={styles.photoCaption}>
        {update.text ? <Text style={styles.updateText}>{update.text}</Text> : null}
        {from}
      </View>
    </View>
  );
}

function AboutRow({
  icon,
  label,
  text,
  link,
  onPress,
  first,
}: {
  icon: IconName;
  label: string;
  text?: string;
  link?: string;
  onPress?: () => void;
  first?: boolean;
}) {
  const body: ReactNode = (
    <>
      <View style={styles.rowIcon}>
        <Icon name={icon} size={19} color={colors.ivory} />
      </View>
      <View style={[styles.rowText, !first && styles.rowLine]}>
        <Text style={styles.rowLabel}>{label}</Text>
        {text ? <Text style={styles.rowBody}>{text}</Text> : null}
        {link ? <Text style={styles.rowLink}>{link}</Text> : null}
      </View>
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[label, text, link].filter(Boolean).join('. ')}
      onPress={onPress}
      style={({ pressed }) => [styles.aboutRow, pressed && { opacity: 0.7 }]}>
      {body}
    </Pressable>
  ) : (
    <View style={styles.aboutRow}>{body}</View>
  );
}

function Notice({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.notice}>
      <Icon name={icon} size={19} color={colors.gold} />
      <Text style={styles.noticeText}>{text}</Text>
    </View>
  );
}

/** How far the kitchen's name rises over its photo. */
const LIFT = 176;

const styles = StyleSheet.create({
  light: { position: 'absolute', top: 0, left: 0, right: 0, height: 1500 },
  sheet: { marginTop: -LIFT },
  sheetLight: { position: 'absolute', top: 0, left: 0, right: 0, height: 1200 },
  body: { paddingHorizontal: gutter, gap: 22 },
  name: { letterSpacing: -1.8 },
  tagline: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 24, letterSpacing: -0.2, color: 'rgba(247,244,238,0.86)' },
  logo: { width: 60, height: 60, borderRadius: 18, marginBottom: 4 },
  cookRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cook: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.ivory, flexShrink: 1 },
  cookLine: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  watch: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingLeft: 13, paddingRight: 16, overflow: 'hidden' },
  watchText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ivory },
  stub: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  stubTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.inkGold },
  stubWhen: { fontFamily: fonts.display, fontSize: 19, lineHeight: 23, letterSpacing: -0.5, color: colors.ink },
  stubNote: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.inkMuted },
  stubFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, marginVertical: -4 },
  stubCutoff: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, flexShrink: 1 },
  stubLeft: { fontFamily: fonts.semibold, fontSize: 15, color: colors.inkGold },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.veil },
  noticeText: { flex: 1, fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.text },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.veil },
  tab: { flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  tabOn: { backgroundColor: colors.ivory },
  tabText: { fontFamily: fonts.semibold, fontSize: 14, letterSpacing: -0.1, color: colors.textMuted },
  tabTextOn: { color: colors.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GRID_GAP, rowGap: 24 },
  custom: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: spacing.md, borderRadius: radius.lg, backgroundColor: colors.veil },
  customIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  customTitle: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.ivory },
  customBody: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  introVideo: { width: '100%', aspectRatio: 4 / 5, borderRadius: radius.xl },
  list: { borderRadius: radius.lg, backgroundColor: colors.veil, paddingHorizontal: spacing.md },
  aboutRow: { flexDirection: 'row', gap: 14 },
  rowIcon: { width: 24, alignItems: 'center', paddingTop: 17 },
  rowText: { flex: 1, gap: 3, paddingVertical: spacing.md },
  rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,246,232,0.14)' },
  rowLabel: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.ivory },
  rowBody: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.textMuted },
  rowLink: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold, marginTop: 1 },
  noteCard: { gap: 12, padding: spacing.md + 2, borderRadius: radius.lg, backgroundColor: colors.veil },
  photoCard: { height: 250, borderRadius: radius.lg, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: colors.surface },
  photoCaption: { padding: spacing.md, gap: 10 },
  updateTag: { position: 'absolute', top: 14, left: 14, height: 28, paddingHorizontal: 12, borderRadius: 14, justifyContent: 'center' },
  updateTagText: { fontFamily: fonts.bold, fontSize: 13, color: colors.onGold },
  updateFrom: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  updateName: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ivory, flexShrink: 1 },
  updateWhen: { fontFamily: fonts.medium, color: 'rgba(247,244,238,0.66)' },
  updateText: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 25, letterSpacing: -0.3, color: colors.ivory },
  finePrint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textFaint, marginTop: spacing.md },
  bar: { position: 'absolute', top: 0, left: 0, right: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.hairline },
  barRow: { height: BAR, alignItems: 'center', justifyContent: 'center', paddingLeft: 76, paddingRight: 128 },
  barTitle: { fontFamily: fonts.display, fontSize: 18, letterSpacing: -0.4, color: colors.ivory },
  barTabs: { paddingHorizontal: gutter, paddingBottom: 12 },
  buttons: { position: 'absolute', left: gutter, right: gutter, flexDirection: 'row', gap: 10 },
  footer: { position: 'absolute', left: spacing.md, right: spacing.md },
});
