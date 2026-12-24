import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CodeInput } from '@/components/code-input';
import { FoodFan } from '@/components/food-fan';
import { FadeIn } from '@/components/motion';
import { Page } from '@/components/page';
import { Body, Chip, GoldButton, Heading } from '@/components/ui';
import { ALL_NEIGHBORHOODS } from '@/data/regions';
import { centerOf } from '@/lib/geo';
import * as haptics from '@/lib/haptics';
import { distanceMiles, nearbyKitchens } from '@/lib/location';
import { resetTo } from '@/lib/navigation';
import { isBackendConfigured } from '@/lib/supabase';
import { temptingPhotos } from '@/lib/taste';
import { lookupZip, placeLabel } from '@/lib/zips';
import { useAllRestaurants, useKitchenLoad, useStore, useViewer } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

/** Neighborhoods Manna has mapped within this many miles of a ZIP are offered as a finer choice. */
const NEIGHBORHOOD_MILES = 12;

/** Where the customer picks up: a ZIP anywhere in the US, and a neighborhood in cities Manna has mapped. */
export default function Location() {
  const { state, dispatch } = useStore();
  const viewer = useViewer();
  const restaurants = useAllRestaurants();
  // A new customer's first stop: their ZIP, then straight to the food.
  const [firstVisit] = useState(() => !state.user && !state.guest?.zip);
  const [zip, setZip] = useState(viewer?.zip ?? '');
  const [hood, setHood] = useState(viewer?.zip ? viewer.neighborhood : '');
  const place = lookupZip(zip);
  const nearby = place
    ? ALL_NEIGHBORHOODS.filter((n) => {
        const c = centerOf(n);
        return c && distanceMiles(c, place) <= NEIGHBORHOOD_MILES;
      })
    : [];

  const save = () => {
    if (!place) return;
    haptics.success();
    dispatch({
      type: 'updateProfile',
      changes: {
        zip: place.zip,
        neighborhood: nearby.includes(hood) ? hood : '',
      },
    });
    if (firstVisit) resetTo('/foodie');
    else router.back();
  };

  // With the backend on, a new area's kitchens load once it's chosen, so don't guess here.
  const unknown = useKitchenLoad() !== 'ready' || (isBackendConfigured && place?.zip !== viewer?.zip);
  const found = place ? nearbyKitchens(restaurants.filter((r) => r.status === 'live'), place) : [];

  return (
    <Page
      title={firstVisit ? 'Where are you hungry?' : 'Your area'}
      intro={
        firstVisit
          ? 'Your ZIP code is all we need to show you home kitchens nearby.'
          : 'Pickup is local, so we show kitchens within about 25 miles of your ZIP code.'
      }
      ambient={found[0]?.r.coverUris[0] ?? 'demo:cinnamon-rolls'}
      contentStyle={{ gap: 26 }}
      onBack={firstVisit ? () => (router.canGoBack() ? router.back() : resetTo('/welcome')) : undefined}
      footer={<GoldButton title="Show kitchens near me" disabled={!place} onPress={save} />}>
      <CodeInput
        length={5}
        label="ZIP code"
        value={zip}
        onChange={(digits) => {
          setZip(digits);
          setHood('');
          if (lookupZip(digits)) haptics.tap();
        }}
        textContentType="postalCode"
        autoComplete="postal-code"
        autoFocus
        error={zip.length === 5 && !place ? 'We couldn’t find that ZIP code.' : null}
      />
      {place ? (
        <FadeIn key={place.zip} style={styles.found}>
          {found.length >= 3 ? <FoodFan photos={temptingPhotos(found.map((k) => k.r))} size={92} /> : null}
          <View style={{ gap: 4 }}>
            <Heading size={30} style={{ textAlign: 'center' }}>
              {placeLabel(place)}
            </Heading>
            <Body muted style={{ textAlign: 'center' }}>
              {found.length
                ? `${found.length} home ${found.length === 1 ? 'kitchen' : 'kitchens'} near you`
                : unknown
                  ? 'Let’s see who’s cooking.'
                  : 'No kitchens here yet. You can still look around and bring one in.'}
            </Body>
          </View>
        </FadeIn>
      ) : null}
      {nearby.length ? (
        <View style={{ gap: 12 }}>
          <Text style={styles.label}>Your neighborhood (optional)</Text>
          <View style={styles.chips}>
            {nearby.map((n) => (
              <Chip key={n} label={n} selected={hood === n} onPress={() => setHood(hood === n ? '' : n)} />
            ))}
          </View>
        </View>
      ) : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  found: { gap: 18 },
  label: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
