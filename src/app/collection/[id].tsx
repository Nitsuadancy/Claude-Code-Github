import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { FoodFan } from '@/components/food-fan';
import { FadeIn } from '@/components/motion';
import { Page } from '@/components/page';
import { RestaurantCard } from '@/components/restaurant-card';
import { GoldButton, Heading } from '@/components/ui';
import { collectionKitchens, COLLECTIONS } from '@/data/collections';
import * as haptics from '@/lib/haptics';
import { temptingPhotos } from '@/lib/taste';
import { useAccountGate } from '@/lib/use-account-gate';
import { useAllRestaurants, useStore } from '@/state/store';
import { colors, fonts } from '@/theme';

/** One editorial collection: its dishes fanned out, a short intro and its kitchens. */
export default function CollectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useStore();
  const needAccount = useAccountGate();
  const restaurants = useAllRestaurants();
  const collection = COLLECTIONS.find((c) => c.id === id);
  const kitchens = useMemo(
    () => (collection ? collectionKitchens(collection, restaurants) : []),
    [collection, restaurants],
  );
  const now = new Date();

  if (!collection) {
    return (
      <Page title="Collection not found">
        <GoldButton title="Back to Discover" variant="outline" onPress={() => router.navigate('/foodie')} />
      </Page>
    );
  }

  const photos = temptingPhotos(kitchens);
  return (
    <Page
      title={collection.title}
      ambient={photos[0]}
      contentStyle={{ gap: 30 }}
      header={
        <View style={styles.header}>
          {photos.length ? <FoodFan photos={photos} size={124} /> : null}
          <Heading size={42} style={styles.title}>
            {collection.title}
          </Heading>
          <Text style={styles.tagline}>{collection.tagline}</Text>
        </View>
      }>
      {kitchens.map((r, i) => (
        <FadeIn key={r.id} index={i}>
          <RestaurantCard
            restaurant={r}
            now={now}
            favorite={state.favoriteRestaurantIds.includes(r.id)}
            onToggleFavorite={() => {
              if (needAccount('Sign in to save kitchens you love')) return;
              haptics.tap();
              dispatch({ type: 'toggleFavorite', restaurantId: r.id });
            }}
            onPress={() => router.push({ pathname: '/restaurant/[id]', params: { id: r.id } })}
          />
        </FadeIn>
      ))}
      {kitchens.length ? null : (
        <EmptyState art="plate" compact title="No kitchens here yet" body="Check back soon. New kitchens open every week." />
      )}
    </Page>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: 10, marginBottom: 6 },
  title: { textAlign: 'center', letterSpacing: -1.6, marginTop: 14 },
  tagline: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 26, letterSpacing: -0.2, color: colors.text, textAlign: 'center' },
});
