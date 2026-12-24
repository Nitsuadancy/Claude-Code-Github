import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { DateStrip, FormSection } from '@/components/form-bits';
import { FormScreen } from '@/components/form-screen';
import { Paper } from '@/components/material';
import { RestaurantCover } from '@/components/restaurant-card';
import { Body, Chip, GoldButton, TextField, webNoOutline } from '@/components/ui';
import {
  acceptsCustomOrders,
  checkRequest,
  CUSTOM_DETAILS_MAX,
  MIN_LEAD_DAYS,
  OCCASIONS,
  type RequestDraft,
  requestDateOptions,
} from '@/lib/custom-orders';
import * as haptics from '@/lib/haptics';
import { parsePriceToCents } from '@/lib/money';
import { digitsOnly, newId } from '@/lib/validation';
import { useRestaurant, useStore } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

/** Ask a Pro kitchen for something off the menu: a birthday cake, a party tray, catering. */
export default function NewCustomRequest() {
  const { kitchen } = useLocalSearchParams<{ kitchen: string }>();
  const restaurant = useRestaurant(kitchen);
  const { state, dispatch } = useStore();
  const [now] = useState(() => new Date());
  const dates = requestDateOptions(now);
  const [draft, setDraft] = useState<RequestDraft>({
    occasion: '',
    details: '',
    servings: '',
    neededBy: dates[4] ?? dates[0],
    budget: '',
  });
  const [error, setError] = useState<string | null>(null);
  const set = (changes: Partial<RequestDraft>) => {
    setDraft((d) => ({ ...d, ...changes }));
    setError(null);
  };

  if (!restaurant || !acceptsCustomOrders(restaurant, now)) {
    return (
      <FormScreen title="Custom order">
        <Body muted>This kitchen isn’t taking custom orders right now.</Body>
      </FormScreen>
    );
  }

  const send = () => {
    const user = state.user;
    if (!user) return;
    const problem = checkRequest(draft, new Date());
    if (problem) {
      setError(problem);
      return;
    }
    const budget = draft.budget.trim() ? parsePriceToCents(draft.budget) : null;
    const id = newId('request');
    haptics.success();
    dispatch({
      type: 'requestCustom',
      request: {
        id,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        customerId: user.id,
        customerName: user.name,
        occasion: draft.occasion,
        details: draft.details,
        servings: Number(draft.servings),
        neededBy: draft.neededBy,
        ...(budget ? { budgetCents: budget } : {}),
        createdAt: new Date().toISOString(),
        status: 'open',
      },
    });
    router.replace({ pathname: '/custom/[id]', params: { id } });
  };

  const cook = restaurant.chefName.replace(/\.$/, '');
  return (
    <FormScreen
      title="Made just for you"
      intro={`Tell ${cook} what you have in mind. They’ll reply with a price and a pickup time, and nothing is charged until you accept.`}
      ambient={restaurant.coverUris[0]}
      footer={
        <View style={{ gap: spacing.sm }}>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <GoldButton title={`Send to ${cook}`} onPress={send} />
        </View>
      }>
      <FormSection title="What’s it for?">
        <View style={styles.chips}>
          {OCCASIONS.map((o) => (
            <Chip key={o} label={o} selected={draft.occasion === o} onPress={() => set({ occasion: o })} />
          ))}
        </View>
      </FormSection>

      <Paper
        sections={[
          <View key="to" style={styles.to}>
            <RestaurantCover restaurant={restaurant} style={styles.thumb} monogramSize={26} size="thumb" />
            <View style={{ flex: 1 }}>
              <Text style={styles.toLabel}>A note to</Text>
              <Text style={styles.toName} numberOfLines={1}>
                {restaurant.chefName}
              </Text>
            </View>
          </View>,
          <View key="note" style={{ gap: 6 }}>
            <TextInput
              accessibilityLabel="What would you like?"
              value={draft.details}
              onChangeText={(details) => set({ details: details.slice(0, CUSTOM_DETAILS_MAX) })}
              placeholder="A two-layer chocolate cake with strawberry filling, “Happy 7th, Maya” on top. One guest is allergic to nuts."
              placeholderTextColor="rgba(28,23,18,0.42)"
              selectionColor={colors.inkGold}
              cursorColor={colors.inkGold}
              multiline
              maxLength={CUSTOM_DETAILS_MAX}
              style={[styles.note, webNoOutline]}
            />
            <Text style={styles.count}>
              {draft.details.length}/{CUSTOM_DETAILS_MAX}
            </Text>
          </View>,
        ]}
      />

      <View style={styles.row}>
        <TextField
          containerStyle={{ flex: 1 }}
          label="How many people?"
          value={draft.servings}
          onChangeText={(t) => set({ servings: digitsOnly(t).slice(0, 3) })}
          keyboardType="number-pad"
          placeholder="20"
        />
        <TextField
          containerStyle={{ flex: 1 }}
          label="Budget (optional)"
          value={draft.budget}
          onChangeText={(budget) => set({ budget })}
          keyboardType="decimal-pad"
          placeholder="$80"
        />
      </View>

      <FormSection title="When do you need it?" note={`At least ${MIN_LEAD_DAYS} days ahead, so ${cook} can plan and shop.`}>
        <DateStrip dates={dates} value={draft.neededBy} onChange={(neededBy) => set({ neededBy })} now={now} />
      </FormSection>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  error: { fontFamily: fonts.medium, fontSize: 15, color: colors.danger, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  row: { flexDirection: 'row', gap: 12 },
  // The note is written on paper, so everything in it is ink.
  to: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: 50, height: 50, borderRadius: 15, overflow: 'hidden' },
  toLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.inkMuted },
  toName: { fontFamily: fonts.display, fontSize: 21, letterSpacing: -0.7, color: colors.ink },
  note: { minHeight: 136, padding: 0, fontFamily: fonts.medium, fontSize: 18, lineHeight: 27, letterSpacing: -0.2, color: colors.ink, textAlignVertical: 'top' },
  count: { fontFamily: fonts.medium, fontSize: 13, color: colors.inkMuted, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
