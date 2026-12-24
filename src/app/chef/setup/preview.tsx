import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { Group, ListRow } from '@/components/list';
import { Paper } from '@/components/material';
import { RestaurantCard } from '@/components/restaurant-card';
import { PageStrength } from '@/components/page-strength';
import { Body, GoldButton, Heading, TextLink } from '@/components/ui';
import { isComingSoon, isOpenState, stateName } from '@/data/regions';
import { resetTo } from '@/lib/navigation';
import { LAW_ATTESTATION } from '@/lib/kitchen-kind';
import { KITCHEN_FEE_TERMS } from '@/lib/pricing';
import { completedSteps, isReadyToOpen, SETUP_STEPS } from '@/lib/setup';
import { useMyRestaurant, useStore } from '@/state/store';
import { colors, fonts, radius, spacing } from '@/theme';
import { Icon } from '@/components/icon';

/** What opening costs, said before the cook opens (the terms promise this). */
const OPENING_TERMS = `Free to open. Manna keeps ${KITCHEN_FEE_TERMS}, and tips are always yours.`;

const STEPS_TO_CHECK = SETUP_STEPS.filter((s) => s.key !== 'preview');
const STEP_ROUTE = {
  information: '/chef/setup/information',
  documents: '/chef/setup/documents',
  menu: '/chef/setup/menu',
  preview: '/chef/setup/preview',
} as const;

export default function Preview() {
  const { dispatch } = useStore();
  const restaurant = useMyRestaurant();
  const done = completedSteps(restaurant);
  const ready = isReadyToOpen(restaurant);

  if (!restaurant) {
    return (
      <FormScreen title="Preview">
        <Body>Start with your kitchen details first.</Body>
      </FormScreen>
    );
  }

  // What still stands between this cook and opening, in plain words.
  const unfinished = STEPS_TO_CHECK.filter((s) => !done[s.key]).map((s) => s.title);
  const remaining = unfinished.length
    ? `Finish ${unfinished.join(' and ')} to open your kitchen.`
    : 'Tick the box about food laws to open your kitchen.';

  const publish = () => {
    dispatch({ type: 'publishRestaurant', restaurantId: restaurant.id });
    resetTo('/chef/dashboard');
  };

  const openPage = () => router.push({ pathname: '/restaurant/[id]', params: { id: restaurant.id, preview: '1' } });

  return (
    <FormScreen
      title={restaurant.status === 'live' ? 'Your kitchen' : 'Here’s your kitchen'}
      intro="This is how neighbors will see you."
      ambient={restaurant.coverUris[0]}
      footer={
        restaurant.status === 'live' ? (
          <GoldButton title="Go to dashboard" chevron onPress={() => resetTo('/chef/dashboard')} />
        ) : (
          <View style={{ gap: spacing.sm }}>
            {restaurant.reviewNote && !restaurant.underReview ? (
              <View style={styles.sentBack}>
                <Text style={styles.sentBackTitle}>The Manna team needs a change</Text>
                <Text style={styles.sentBackNote}>{restaurant.reviewNote}</Text>
                <Text style={styles.sentBackNote}>Fix it, then send your kitchen again.</Text>
              </View>
            ) : null}
            {restaurant.underReview ? (
              <Text style={styles.remaining}>
                Sent to the Manna team. We check your documents, usually within a day, and your kitchen opens once
                they’re approved.
              </Text>
            ) : null}
            {ready ? null : <Text style={styles.remaining}>{remaining}</Text>}
            <Text style={styles.remaining}>{OPENING_TERMS}</Text>
            <GoldButton
              title={restaurant.underReview ? 'Waiting for review' : restaurant.reviewNote ? 'Send again' : 'Open my kitchen'}
              chevron={!restaurant.underReview}
              disabled={!!restaurant.underReview || !ready}
              onPress={publish}
            />
          </View>
        )
      }>
      <View style={{ gap: 4 }}>
        <RestaurantCard
          restaurant={{ ...restaurant, status: 'live' }}
          favorite={false}
          now={new Date()}
          onToggleFavorite={() => {}}
          onPress={openPage}
        />
        <TextLink title="Open my full kitchen page" onPress={openPage} />
      </View>

      <View style={{ gap: 14 }}>
        <Heading size={24}>Before you open</Heading>
        <Group>
          {STEPS_TO_CHECK.map((s) => (
            <ListRow
              key={s.key}
              icon={done[s.key] ? 'check' : 'alert-circle-outline'}
              label={s.title}
              value={done[s.key] ? 'Done' : 'Finish'}
              tone={done[s.key] ? 'gold' : 'plain'}
              accessibilityLabel={done[s.key] ? `${s.title}, done` : `${s.title}, not finished. Tap to finish`}
              onPress={() => router.push(STEP_ROUTE[s.key])}
            />
          ))}
        </Group>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: !!restaurant.lawAttestedAt }}
          accessibilityLabel={LAW_ATTESTATION}
          onPress={() =>
            dispatch({
              type: 'saveRestaurant',
              restaurant: { ...restaurant, lawAttestedAt: restaurant.lawAttestedAt ? undefined : new Date().toISOString() },
            })
          }
          style={({ pressed }) => pressed && { opacity: 0.85 }}>
          <Paper
            sections={[
              <View key="promise" style={styles.attest}>
                <View style={[styles.box, !!restaurant.lawAttestedAt && styles.boxOn]}>
                  {restaurant.lawAttestedAt ? <Icon name="check" size={20} color={colors.paper} /> : null}
                </View>
                <Text style={styles.attestText}>{LAW_ATTESTATION}</Text>
              </View>,
            ]}
          />
        </Pressable>
      </View>

      <View style={{ gap: 14 }}>
        <Heading size={24}>Make it shine</Heading>
        <PageStrength restaurant={restaurant} list />
      </View>

      {isOpenState(restaurant.state) ? null : (
        <Body style={{ fontSize: 15 }}>
          {isComingSoon(restaurant.state)
            ? `Manna is opening in ${stateName(restaurant.state)} soon. Your kitchen is saved, and you can open it the day ${stateName(restaurant.state)} launches. Use the time to add photos and share your page.`
            : `Manna isn’t open in ${stateName(restaurant.state)} yet. Your kitchen is saved, and you can open it as soon as Manna launches there.`}
        </Body>
      )}
      <Body muted style={{ fontSize: 15 }}>
        Opening your kitchen lists it on Manna. Our team checks your documents, usually within a
        day, and then adds the Verified badge. With an approved permit or license, your kitchen also
        shows as Licensed and ranks higher.
      </Body>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  sentBack: { gap: 5, padding: 18, borderRadius: radius.lg, backgroundColor: colors.paper },
  sentBackTitle: { fontFamily: fonts.display, fontSize: 19, letterSpacing: -0.5, color: colors.ink },
  sentBackNote: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.inkMuted },
  attest: { flexDirection: 'row', alignItems: 'flex-start', gap: 15 },
  box: {
    width: 34,
    height: 34,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'rgba(28,23,18,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  attestText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, lineHeight: 23, letterSpacing: -0.2, color: colors.ink },
  remaining: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
});
