import { router, useScrollToTop } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMemo, useRef, useState } from 'react';
import { Animated, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { CoachMarks } from '@/components/coach-marks';
import { CollectionCard } from '@/components/collection-card';
import { DishResult, DishTile, ForYouCard, MiniKitchenCard, OrderAgainCard } from '@/components/home-rows';
import { FadeIn, PressableScale } from '@/components/motion';
import { OptionSheet } from '@/components/option-sheet';
import { deckSize, HeroDeck, HeroGlow } from '@/components/hero-carousel';
import { Glass } from '@/components/material';
import { CouldNotLoad } from '@/components/could-not-load';
import { NoKitchensNearby } from '@/components/no-kitchens-nearby';
import { HomeSkeleton } from '@/components/skeleton';
import { distanceMiles, NEARBY_MILES, nearbyKitchens, userPlace } from '@/lib/location';
import { lookupZip } from '@/lib/zips';
import { DropCard } from '@/components/drop-card';
import { openDrops } from '@/lib/drops';
import { featuredKitchens, hasPro } from '@/lib/pro';
import { isOpenNow, RestaurantCard, sidePhotos } from '@/components/restaurant-card';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { Chip, Eyebrow, Heading, IconCircleButton, Screen, SectionHeader, webNoOutline, Wordmark } from '@/components/ui';
import { CraftIcon } from '@/components/craft-icon';
import { CATEGORIES } from '@/data/categories';
import { DEFAULT_NEIGHBORHOOD } from '@/data/neighborhoods';
import { collectionKitchens, COLLECTIONS } from '@/data/collections';
import { buildActivity, unseenCount } from '@/lib/activity';
import { pickForYou, showKitchenRows } from '@/lib/for-you';
import { hasDietProfile, kitchenFits } from '@/lib/diet';
import { confirmAction, notify } from '@/lib/alert';
import { allCuisineTags, type BrowseFilters, browseRestaurants, DEFAULT_FILTERS, type SortOption } from '@/lib/browse';
import * as haptics from '@/lib/haptics';
import { orderingLine } from '@/lib/ordering';
import { buildReorder, recentKitchenOrders, searchDishes } from '@/lib/insights';
import { tasteFeed } from '@/lib/taste';
import { useAllRestaurants, useDietProfile, useFollowedAlerts, useKitchenLoad, useStore, useViewer, useVisibleMessages } from '@/state/store';
import { useAccountGate } from '@/lib/use-account-gate';
import { colors, fonts, gutter, radius, spacing } from '@/theme';
import type { Order, Restaurant } from '@/types';
import { Icon } from '@/components/icon';
import { EmptyState } from '@/components/empty-state';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'newest', label: 'Newest' },
  { value: 'name', label: 'Name (A–Z)' },
];

/** One short welcome, not a tour: the home screen explains itself. */
const COACH_STEPS = [
  {
    title: 'Welcome to the table',
    body: 'Everything here is made in a home kitchen near you. Tap any kitchen to see what’s cooking.',
  },
];

/** The front-page headline changes with the time of day. */
function headline(now: Date, neighborhood: string): string {
  const h = now.getHours();
  // The neighborhood gets its own line, so the headline never breaks mid-name.
  if (h < 11) return `What’s baking in\n${neighborhood}`;
  if (h < 17) return `Fresh this afternoon in\n${neighborhood}`;
  return `Tonight in\n${neighborhood}`;
}

/** "Thursday, November 6" */
function dateline(now: Date): string {
  return now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

/** Where Manna starts, offered as a look around to people elsewhere. */
const ORLANDO_ZIP = '32804';

export default function FoodieHome() {
  const { state, dispatch } = useStore();
  const needAccount = useAccountGate();
  const list = useRef<FlatList<Restaurant>>(null);
  useScrollToTop(list);
  const everywhere = useAllRestaurants();
  // Pickup is local: the home screen shows kitchens within reach of the customer's ZIP or neighborhood.
  const user = useViewer();
  const here = useMemo(() => userPlace(user), [user]);
  const restaurants = useMemo(() => {
    const near = new Set(nearbyKitchens(everywhere, here).map((k) => k.r.id));
    return everywhere.filter((r) => near.has(r.id));
  }, [everywhere, here]);
  const kitchenLoad = useKitchenLoad();
  const orlando = lookupZip(ORLANDO_ZIP);
  const inOrlando = !!orlando && distanceMiles(here, orlando) <= NEARBY_MILES;
  const noneNearby = !restaurants.some((r) => r.status === 'live');
  const { width, height: screenHeight } = useWindowDimensions();
  const [heroX] = useState(() => new Animated.Value(0));
  const insets = useSafeAreaInsets();
  const [filters, setFilters] = useState<BrowseFilters>(DEFAULT_FILTERS);
  const [sheet, setSheet] = useState<'sort' | 'cuisines' | null>(null);
  const now = new Date();

  const diet = useDietProfile();
  const [fitsDiet, setFitsDiet] = useState(false);
  const results = useMemo(() => {
    const list = browseRestaurants(restaurants, filters, new Date());
    return fitsDiet && hasDietProfile(diet) ? list.filter((r) => kitchenFits(r, diet)) : list;
  }, [restaurants, filters, fitsDiet, diet]);
  const heroKitchens = useMemo(() => {
    const ranked = browseRestaurants(restaurants, DEFAULT_FILTERS, new Date());
    return featuredKitchens(ranked, new Date(), {
      isOpen: (r) => isOpenNow(r, new Date()),
    });
  }, [restaurants]);
  const liveDrops = useMemo(() => {
    const at = new Date();
    return restaurants
      .filter((r) => r.status !== 'draft')
      .flatMap((r) => openDrops(r, at).map((drop) => ({ drop, restaurant: r })))
      .sort((a, b) => a.drop.closesAt.localeCompare(b.drop.closesAt))
      .slice(0, 4);
  }, [restaurants]);
  const cuisineOptions = useMemo(() => allCuisineTags(restaurants).map((c) => ({ value: c, label: c })), [restaurants]);
  const update = (changes: Partial<BrowseFilters>) => setFilters((f) => ({ ...f, ...changes }));
  const neighborhood = here.label;
  const searching = filters.query.trim().length > 0;
  const [searchFocused, setSearchFocused] = useState(false);
  const open = (r: Restaurant) => {
    if (filters.query.trim()) dispatch({ type: 'rememberSearch', query: filters.query });
    router.push({ pathname: '/restaurant/[id]', params: { id: r.id } });
  };
  const popular = useMemo(
    () =>
      browseRestaurants(restaurants, DEFAULT_FILTERS, new Date())
        .map((r) => r.menu.find((m) => m.id === r.signatureItemId)?.name.replace(/\s*\(.*\)$/, ''))
        .filter((n): n is string => !!n)
        .slice(0, 6),
    [restaurants],
  );
  const userId = state.user?.id ?? '';
  const visibleMessages = useVisibleMessages();
  const alerts = useFollowedAlerts();
  const unseen = useMemo(
    () =>
      unseenCount(
        buildActivity(state.orders, userId, visibleMessages, {
          alerts,
          requests: state.customRequests,
        }),
        state.activitySeenAt,
      ),
    [state.orders, userId, visibleMessages, alerts, state.customRequests, state.activitySeenAt],
  );
  const againOrders = useMemo(() => recentKitchenOrders(state.orders, userId), [state.orders, userId]);
  const favorites = useMemo(
    () => restaurants.filter((r) => r.status === 'live' && state.favoriteRestaurantIds.includes(r.id)),
    [restaurants, state.favoriteRestaurantIds],
  );
  const forYou = useMemo(
    () =>
      pickForYou(restaurants, {
        customerId: userId,
        orders: state.orders,
        favoriteIds: state.favoriteRestaurantIds,
        diet,
        neighborhood,
        now: new Date(),
      }),
    [restaurants, userId, state.orders, state.favoriteRestaurantIds, diet, neighborhood],
  );
  const founders = useMemo(() => restaurants.filter((r) => r.status === 'live' && r.founding), [restaurants]);
  // With only a few kitchens nearby, these rows would repeat "All kitchens".
  const kitchenRows = showKitchenRows(restaurants.filter((r) => r.status === 'live').length);
  const collections = useMemo(
    () =>
      COLLECTIONS.map((collection) => ({
        collection,
        count: collectionKitchens(collection, restaurants).length,
      })).filter((c) => c.count > 0),
    [restaurants],
  );
  // Each collection shows a dish from one of its own kitchens, and no photo appears twice in the row.
  const collectionPhotos = useMemo(() => {
    const used = new Set<string>();
    const photos: Record<string, string | undefined> = {};
    for (const { collection } of collections) {
      const options = collectionKitchens(collection, restaurants).flatMap((r) => [...sidePhotos(r), ...r.coverUris]);
      const pick = options.find((uri) => !used.has(uri)) ?? options[0];
      if (pick) used.add(pick);
      photos[collection.id] = pick;
    }
    return photos;
  }, [collections, restaurants]);
  const dishMatches = useMemo(() => searchDishes(restaurants, filters.query), [restaurants, filters.query]);
  // Recomputed each render with the current time, like the rest of home; it's a short list.
  const tasteDishes = tasteFeed(restaurants, now);
  const byId = (id: string) => restaurants.find((r) => r.id === id);
  // Past orders whose kitchen is still on Manna.
  const againCards = againOrders.flatMap((order) => {
    const kitchen = byId(order.restaurantId);
    return kitchen ? [{ order, kitchen }] : [];
  });

  const reorder = (order: Order) => {
    const kitchen = byId(order.restaurantId);
    if (!kitchen) return;
    if (!isOpenNow(kitchen, new Date())) {
      notify(
        'Not taking orders',
        `${kitchen.name} isn’t taking orders right now. ${orderingLine(kitchen, new Date(), { long: true })}.`,
      );
      return;
    }
    const { lines, missing } = buildReorder(order, kitchen, state.orders, new Date());
    if (!lines.length) {
      notify('Not available today', 'Those dishes are sold out or off the menu right now.');
      return;
    }
    const go = () => {
      haptics.success();
      dispatch({ type: 'replaceCart', restaurantId: kitchen.id, lines });
      if (missing.length) notify('Almost everything', `Couldn’t add all of: ${missing.join(', ')}.`);
      router.navigate('/foodie/cart');
    };
    if (state.cart.lines.length && state.cart.restaurantId !== kitchen.id) {
      confirmAction('Replace your cart?', 'Your cart has food from another kitchen.', 'Replace', go, 'Keep cart');
      return;
    }
    go();
  };

  const masthead = (
    <View style={[styles.topRow, { paddingTop: insets.top + spacing.sm }]}>
      <Wordmark width={98} />
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Your area: ${neighborhood}. Change`}
          onPress={() => router.push('/location')}
          style={({ pressed }) => pressed && { opacity: 0.7 }}>
          <Glass style={styles.place}>
            <Icon name="map-marker-outline" size={14} color={colors.gold} />
            <Text style={styles.placeText} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {neighborhood}
            </Text>
            <Icon name="chevron-down" size={14} color={colors.textMuted} />
          </Glass>
        </Pressable>
        <IconCircleButton
          icon="bell-outline"
          size={40}
          label={unseen ? `Activity, ${unseen} new` : 'Activity'}
          dot={unseen > 0}
          onPress={() => router.push('/activity')}
        />
      </View>
    </View>
  );
  // Tall enough to feel like a poster, short enough that the whole card clears the tab bar on the first screen.
  const deckHeight = Math.round(Math.max(320, Math.min(deckSize(width).card * 1.2, screenHeight - insets.top - 400)));
  const row = { gap: 12, paddingHorizontal: gutter };
  const bleed = { marginHorizontal: -gutter };

  const header = noneNearby ? (
    <View style={{ gap: spacing.lg }}>
      {masthead}
      {kitchenLoad === 'loading' ? (
        <HomeSkeleton />
      ) : kitchenLoad === 'failed' ? (
        <CouldNotLoad />
      ) : (
        <NoKitchensNearby
          area={here.label}
          zip={user?.zip}
          state={here.state}
          joined={!!user?.zip && state.areaWaitlist.some((w) => w.zip === user?.zip)}
          onJoin={() => {
            if (!user?.zip || needAccount('Sign in so we can tell you when kitchens open near you')) return;
            dispatch({ type: 'joinAreaWaitlist', zip: user.zip, at: new Date().toISOString() });
          }}
          onSeeOrlando={
            inOrlando
              ? undefined
              : () => dispatch({ type: 'updateProfile', changes: { zip: ORLANDO_ZIP, neighborhood: DEFAULT_NEIGHBORHOOD } })
          }
        />
      )}
    </View>
  ) : (
    <View style={{ gap: 36 }}>
      <View style={{ gap: spacing.lg }}>
        <View style={[styles.glow, bleed]}>
          <HeroGlow
            restaurants={heroKitchens}
            scrollX={heroX}
            step={deckSize(width).step}
            height={insets.top + deckHeight + 380}
          />
        </View>
        {masthead}

        <View style={{ gap: 8 }}>
          <Text style={styles.dateline}>{dateline(now)}</Text>
          <Heading size={36}>{headline(now, neighborhood)}</Heading>
        </View>

        <Glass style={styles.search} intensity={44}>
          <Icon name="magnify" size={20} color={colors.text} />
          <TextInput
            value={filters.query}
            onChangeText={(query) => update({ query })}
            onFocus={() => setSearchFocused(true)}
            // Delay so a tap on a suggestion lands before the panel hides.
            onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
            onSubmitEditing={() => dispatch({ type: 'rememberSearch', query: filters.query })}
            placeholder="Search dishes, kitchens or chefs"
            placeholderTextColor="rgba(247,244,238,0.6)"
            selectionColor={colors.gold}
            keyboardAppearance="dark"
            style={styles.searchInput}
            returnKeyType="search"
            accessibilityLabel="Search dishes, kitchens or chefs"
          />
          {filters.query ? (
            <Pressable accessibilityLabel="Clear search" onPress={() => update({ query: '' })} hitSlop={8}>
              <Icon name="close-circle" size={18} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </Glass>

        {heroKitchens.length && !searching && !searchFocused ? (
          <View style={bleed}>
            <HeroDeck
              restaurants={heroKitchens}
              scrollX={heroX}
              width={width}
              height={deckHeight}
              label={(r) => (hasPro(r, now) ? `Featured · ${orderingLine(r, now)}` : orderingLine(r, now))}
              isOpen={(r) => isOpenNow(r, now)}
              onOpen={open}
            />
          </View>
        ) : null}
      </View>

      {!searching && !searchFocused && !hasDietProfile(diet) && !state.dietNudgeDismissed ? (
        <FadeIn style={styles.nudge}>
          <Text style={styles.nudgeBody}>
            Avoiding gluten or nuts?{' '}
            <Text accessibilityRole="link" style={styles.nudgeLink} onPress={() => router.navigate('/foodie/profile')}>
              Set your diet and allergies
            </Text>
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss"
            hitSlop={10}
            onPress={() => dispatch({ type: 'dismissDietNudge' })}>
            <Icon name="close" size={16} color={colors.textFaint} />
          </Pressable>
        </FadeIn>
      ) : null}

      {searchFocused && !searching ? (
        <View style={styles.suggest}>
          {state.recentSearches.length ? (
            <View style={{ gap: spacing.sm }}>
              <View style={styles.suggestHeader}>
                <Eyebrow>Recent</Eyebrow>
                <Pressable accessibilityRole="button" onPress={() => dispatch({ type: 'clearSearches' })} hitSlop={8}>
                  <Text style={styles.clearText}>Clear</Text>
                </Pressable>
              </View>
              <View style={styles.suggestChips}>
                {state.recentSearches.map((q) => (
                  <Chip key={q} label={q} icon="history" onPress={() => update({ query: q })} />
                ))}
              </View>
            </View>
          ) : null}
          <View style={{ gap: spacing.sm }}>
            <Eyebrow>Popular right now</Eyebrow>
            <View style={styles.suggestChips}>
              {popular.map((q) => (
                <Chip key={q} label={q} onPress={() => update({ query: q })} />
              ))}
            </View>
          </View>
        </View>
      ) : null}

      {!searching ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[row, { gap: 10 }]} style={bleed}>
          {CATEGORIES.map((c) => {
            const selected = filters.category === c.id;
            return (
              <PressableScale
                key={c.id}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={c.label}
                scaleTo={0.94}
                onPress={() => update({ category: selected ? null : c.id })}
                style={[styles.category, selected && styles.categoryOn]}>
                <CraftIcon name={c.icon} size={30} color={selected ? colors.ink : colors.gold} />
                <Text
                  style={[styles.categoryLabel, selected && { color: colors.ink }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.15}>
                  {c.label}
                </Text>
              </PressableScale>
            );
          })}
        </ScrollView>
      ) : null}

      {!searching && tasteDishes.length ? (
        <FadeIn delay={60} style={{ gap: spacing.md }}>
          <SectionHeader
            title="Fresh today"
            eyebrow={`${tasteDishes.length} ${tasteDishes.length === 1 ? 'dish' : 'dishes'} you can order right now`}
            more="Swipe through"
            onMore={() => router.push('/taste')}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={row} style={bleed}>
            {tasteDishes.slice(0, 10).map(({ restaurant, item }) => (
              <DishTile
                key={`${restaurant.id}:${item.id}`}
                item={item}
                restaurant={restaurant}
                onPress={() => router.push({ pathname: '/taste', params: { dish: `${restaurant.id}:${item.id}` } })}
              />
            ))}
          </ScrollView>
        </FadeIn>
      ) : null}

      {!searching && liveDrops.length ? (
        <FadeIn delay={80} style={{ gap: spacing.md }}>
          <SectionHeader title="Drops" eyebrow="One-off menus, for a limited time" />
          <View>
            {liveDrops.map(({ drop, restaurant }) => (
              <DropCard key={drop.id} drop={drop} restaurant={restaurant} now={now} showKitchen />
            ))}
          </View>
        </FadeIn>
      ) : null}

      {searching && dishMatches.length ? (
        <FadeIn style={{ gap: spacing.xs }}>
          <SectionHeader
            eyebrow={`${dishMatches.length} ${dishMatches.length === 1 ? 'dish' : 'dishes'}`}
            title="Dishes"
          />
          {dishMatches.map(({ item, restaurant }) => (
            <DishResult
              key={`${restaurant.id}:${item.id}`}
              item={item}
              restaurant={restaurant}
              onPress={() => open(restaurant)}
            />
          ))}
        </FadeIn>
      ) : null}

      {!searching && againCards.length ? (
        <FadeIn style={{ gap: spacing.md }}>
          <SectionHeader title="Order again" />
          {againCards.length === 1 ? (
            <OrderAgainCard
              wide
              order={againCards[0].order}
              restaurant={againCards[0].kitchen}
              onOpen={() => open(againCards[0].kitchen)}
              onReorder={() => reorder(againCards[0].order)}
            />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={row}
              style={bleed}>
              {againCards.map(({ order: o, kitchen }) => (
                <OrderAgainCard
                  key={o.id}
                  order={o}
                  restaurant={kitchen}
                  onOpen={() => open(kitchen)}
                  onReorder={() => reorder(o)}
                />
              ))}
            </ScrollView>
          )}
        </FadeIn>
      ) : null}

      {!searching && kitchenRows && forYou.length ? (
        <FadeIn delay={90} style={{ gap: spacing.md }}>
          <SectionHeader title="For you" />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={row}
              style={bleed}>
            {forYou.map(({ restaurant, reason }) => (
              <ForYouCard
                key={restaurant.id}
                restaurant={restaurant}
                reason={reason}
                onPress={() => open(restaurant)}
              />
            ))}
          </ScrollView>
        </FadeIn>
      ) : null}

      {!searching ? (
        <FadeIn delay={100} style={{ gap: spacing.md }}>
          <SectionHeader title="Collections" />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={row}
              style={bleed}>
            {collections.map(({ collection, count }) => (
              <CollectionCard
                key={collection.id}
                collection={collection}
                count={count}
                photoUri={collectionPhotos[collection.id]}
                onPress={() =>
                  router.push({
                    pathname: '/collection/[id]',
                    params: { id: collection.id },
                  })
                }
              />
            ))}
          </ScrollView>
        </FadeIn>
      ) : null}

      {!searching && kitchenRows && founders.length ? (
        <FadeIn delay={110} style={{ gap: spacing.md }}>
          <SectionHeader title="Founding creators" eyebrow="The first kitchens on Manna" />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={row}
              style={bleed}>
            {founders.map((r) => (
              <MiniKitchenCard key={r.id} restaurant={r} onPress={() => open(r)} />
            ))}
          </ScrollView>
        </FadeIn>
      ) : null}

      {!searching && favorites.length ? (
        <FadeIn delay={120} style={{ gap: spacing.md }}>
          <SectionHeader title="Your favorites" />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={row}
              style={bleed}>
            {favorites.map((r) => (
              <MiniKitchenCard key={r.id} restaurant={r} onPress={() => open(r)} />
            ))}
          </ScrollView>
        </FadeIn>
      ) : null}

      <View style={{ gap: spacing.md }}>
        <SectionHeader
          eyebrow={`${results.length} ${results.length === 1 ? 'kitchen' : 'kitchens'}`}
          title={searching ? 'Results' : 'All kitchens'}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          style={bleed}>
          <Chip
            label={filters.sort === 'recommended' ? 'Sort' : SORT_OPTIONS.find((s) => s.value === filters.sort)!.label}
            icon="chevron-down"
            selected={filters.sort !== 'recommended'}
            onPress={() => setSheet('sort')}
          />
          <Chip label="Map" icon="map-marker-outline" onPress={() => router.push('/map')} />
          <Chip
            label={filters.cuisines.length ? `Cuisines · ${filters.cuisines.length}` : 'Cuisines'}
            icon="chevron-down"
            selected={filters.cuisines.length > 0}
            onPress={() => setSheet('cuisines')}
          />
          {hasDietProfile(diet) ? (
            <Chip label="Fits my diet" selected={fitsDiet} onPress={() => setFitsDiet((v) => !v)} />
          ) : null}
          <Chip label="Open now" selected={filters.openNow} onPress={() => update({ openNow: !filters.openNow })} />
          <Chip
            label="Rated 4.5+"
            selected={filters.minRating !== null}
            onPress={() => update({ minRating: filters.minRating === null ? 4.5 : null })}
          />
          <Chip label="New" selected={filters.newOnly} onPress={() => update({ newOnly: !filters.newOnly })} />
        </ScrollView>
      </View>
    </View>
  );

  return (
    <Screen edges={[]}>
      <FlatList
        ref={list}
        data={results}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={{ marginBottom: spacing.md }}
        contentContainerStyle={[styles.content, { paddingBottom: TAB_BAR_SPACE + 88 }]}
        ItemSeparatorComponent={() => <View style={{ height: 34 }} />}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => (
          <FadeIn index={index} delay={200}>
            <RestaurantCard
              restaurant={item}
              now={now}
              favorite={state.favoriteRestaurantIds.includes(item.id)}
              onToggleFavorite={() => {
                if (needAccount('Sign in to save kitchens you love')) return;
                haptics.tap();
                dispatch({ type: 'toggleFavorite', restaurantId: item.id });
              }}
              onPress={() => open(item)}
            />
          </FadeIn>
        )}
        ListEmptyComponent={
          noneNearby ? undefined : (
            <View style={styles.empty}>
              {searching ? (
                <EmptyState
                  art="plate"
                  compact
                  title={`No kitchens for “${filters.query.trim()}”`}
                  body="Check the spelling, or try a dish, a kitchen or a cook’s name."
                />
              ) : (
                <EmptyState
                  art="plate"
                  compact
                  title="Nothing matches yet"
                  body="No kitchens match those filters yet."
                />
              )}
              <Pressable accessibilityRole="button" onPress={() => setFilters(DEFAULT_FILTERS)} hitSlop={8}>
                <Text style={styles.reset}>{searching ? 'Clear search' : 'Reset filters'}</Text>
              </Pressable>
            </View>
          )
        }
      />

      <OptionSheet
        visible={sheet === 'sort'}
        title="Sort by"
        options={SORT_OPTIONS}
        selected={[filters.sort]}
        onSelect={([sort]) => update({ sort: sort ?? 'recommended' })}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'cuisines'}
        title="Cuisines"
        multiple
        options={cuisineOptions}
        selected={filters.cuisines}
        onSelect={(cuisines) => update({ cuisines })}
        onClose={() => setSheet(null)}
      />
      <CoachMarks
        steps={COACH_STEPS}
        visible={!state.hasSeenCoachMarks}
        onDone={() => dispatch({ type: 'completeCoachMarks' })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter },
  glow: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  place: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 13, height: 40, overflow: 'hidden' },
  placeText: { fontFamily: fonts.semibold, fontSize: 14, letterSpacing: -0.1, color: colors.ivory, maxWidth: 130 },
  dateline: { fontFamily: fonts.medium, fontSize: 14, color: 'rgba(247,244,238,0.72)' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, minHeight: 54, overflow: 'hidden' },
  searchInput: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.text,
    paddingVertical: 14,
    minWidth: 0,
    ...webNoOutline,
  },
  category: {
    width: 80,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 22,
    backgroundColor: colors.veil,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  categoryOn: { backgroundColor: colors.ivory, borderColor: colors.ivory },
  categoryLabel: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: -0.1, color: colors.text, textAlign: 'center' },
  chips: { gap: spacing.sm, paddingHorizontal: gutter },
  nudge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: -spacing.md,
  },
  nudgeBody: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 21,
    color: colors.textMuted,
  },
  nudgeLink: {
    fontFamily: fonts.semibold,
    color: colors.gold,
  },
  suggest: {
    gap: spacing.lg,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    marginTop: -spacing.md,
  },
  suggestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  suggestChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  clearText: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
  },
  empty: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  reset: { fontFamily: fonts.semibold, color: colors.gold, fontSize: 14 },
});
