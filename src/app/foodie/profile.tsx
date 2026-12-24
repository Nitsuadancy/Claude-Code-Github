import { router, useScrollToTop } from 'expo-router';
import { type ComponentRef, useRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccountSettings, GuestSettings } from '@/components/account-settings';
import { DietPreferences } from '@/components/diet';
import { Ambient } from '@/components/material';
import { Passport } from '@/components/passport';
import { TAB_BAR_SPACE } from '@/components/tab-bar';
import { Body, GoldButton, Heading } from '@/components/ui';
import { endedWithoutSale } from '@/lib/orders';
import { marketFor } from '@/data/regions';
import { nearbyKitchens, userPlace } from '@/lib/location';
import { lookupZip } from '@/lib/zips';
import { passportStamps } from '@/lib/passport';
import { useAllRestaurants, useStore, useViewer } from '@/state/store';
import { colors, fonts, gutter, spacing } from '@/theme';

export default function Profile() {
  const { state } = useStore();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useScrollToTop(scroll);
  const userId = state.user?.id;
  const orders = state.orders.filter((o) => o.customerId === userId && !endedWithoutSale(o.status)).length;
  const kitchens = new Set(state.orders.filter((o) => o.customerId === userId).map((o) => o.restaurantId)).size;
  const reviews = state.reviews.filter((r) => r.customerId === userId).length;
  const restaurants = useAllRestaurants();
  const viewer = useViewer();
  const here = userPlace(viewer);
  const stamps = passportStamps(state.orders, userId ?? '');
  // Every open kitchen within reach is a spot in the passport, plus any you've stamped elsewhere.
  const near = new Set(nearbyKitchens(restaurants, here).map((k) => k.r.id));
  const passportKitchens = restaurants.filter(
    (r) => r.status === 'live' && (near.has(r.id) || stamps.some((s) => s.restaurantId === r.id)),
  );
  const city = viewer?.zip
    ? (lookupZip(viewer.zip)?.city ?? here.label)
    : (marketFor(here.label)?.city ?? here.label);
  const initials = (state.user?.name ?? '')
    .split(' ')
    .map((p) => p.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // The page is lit by the last kitchen you picked up from.
  const latest = restaurants.find((r) => r.id === stamps[stamps.length - 1]?.restaurantId);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Ambient uri={(latest ?? passportKitchens[0])?.coverUris[0]} strength={0.45} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{
            paddingHorizontal: gutter,
            paddingTop: insets.top + spacing.md,
            gap: 32,
            paddingBottom: TAB_BAR_SPACE + spacing.lg,
          }}
          keyboardShouldPersistTaps="handled">
          <View style={styles.identity}>
            {state.user ? (
              <View style={styles.avatar}>
                <Text style={styles.initials} maxFontSizeMultiplier={1.2}>
                  {initials || 'M'}
                </Text>
              </View>
            ) : null}
            <View style={{ flex: 1, gap: 3 }}>
              <Heading size={state.user ? 30 : 36} numberOfLines={2}>
                {state.user?.name || 'Your profile'}
              </Heading>
              <Text style={styles.since}>
                {state.user ? 'Foodie' : 'Browsing'} in {here.label}
              </Text>
            </View>
          </View>
          {!state.user ? (
            <View style={{ gap: spacing.md }}>
              <Body>Sign in with your phone number to order, save kitchens you love and collect passport stamps.</Body>
              <GoldButton
                title="Sign in or join"
                onPress={() => router.push({ pathname: '/login', params: { then: '/foodie/profile' } })}
              />
            </View>
          ) : null}
          <Passport city={city} stamps={stamps} kitchens={passportKitchens} />
          {state.user ? (
            <View style={styles.stats}>
              <Stat value={orders} label={orders === 1 ? 'Order' : 'Orders'} />
              <Stat value={kitchens} label={kitchens === 1 ? 'Kitchen' : 'Kitchens'} />
              <Stat value={state.favoriteRestaurantIds.length} label="Saved" />
              <Stat value={reviews} label={reviews === 1 ? 'Review' : 'Reviews'} />
            </View>
          ) : null}
          <DietPreferences />
          {state.user ? <AccountSettings showIdentity={false} /> : <GuestSettings />}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={styles.value} maxFontSizeMultiplier={1.2}>
        {value}
      </Text>
      <Text style={styles.label} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.ivory, alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: fonts.display, fontSize: 27, letterSpacing: -1, color: colors.ink },
  since: { fontFamily: fonts.medium, fontSize: 16, color: colors.textMuted },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, gap: 2 },
  value: { fontFamily: fonts.display, fontSize: 34, letterSpacing: -1.4, color: colors.ivory, fontVariant: ['tabular-nums'] },
  label: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted },
});
