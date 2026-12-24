import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { DateBlock } from '@/components/date-block';
import { FormSection } from '@/components/form-bits';
import { FormScreen } from '@/components/form-screen';
import { Paper } from '@/components/material';
import { OptionSheet } from '@/components/option-sheet';
import { ProLocked, useProKitchen } from '@/components/pro-gate';
import { Body, FieldLabel, GoldButton, PickerField, TextField } from '@/components/ui';
import { confirmAction } from '@/lib/alert';
import {
  canQuote,
  CUSTOM_NOTE_MAX,
  formatNeededBy,
  MIN_QUOTE_CENTS,
  quoteWindow,
  KITCHEN_REQUEST_LABEL,
} from '@/lib/custom-orders';
import * as haptics from '@/lib/haptics';
import { formatTime, TIME_SLOTS } from '@/lib/hours';
import { formatCents, parsePriceToCents } from '@/lib/money';
import { kitchenFee, kitchenFeeRate } from '@/lib/pricing';
import { dayOf, formatPickup } from '@/lib/schedule';
import { useStore } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';
import type { CustomRequest, Restaurant } from '@/types';

const TIME_OPTIONS = TIME_SLOTS.map((t) => ({ value: t, label: formatTime(t) }));

export default function CustomRequestDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { restaurant, pro } = useProKitchen();
  const { state } = useStore();
  const request = state.customRequests.find((r) => r.id === id);
  if (!restaurant || !pro) {
    return <ProLocked title="Custom orders" icon="cake" pitch="Answer custom order requests with a price and a pickup time." />;
  }
  if (!request || request.restaurantId !== restaurant.id) {
    return (
      <FormScreen title="Request">
        <Body muted>That request couldn’t be found.</Body>
      </FormScreen>
    );
  }
  return <RequestDetail key={request.id} request={request} restaurant={restaurant} />;
}

function RequestDetail({ request, restaurant }: { request: CustomRequest; restaurant: Restaurant }) {
  const { dispatch } = useStore();
  const [price, setPrice] = useState(request.quote ? (request.quote.priceCents / 100).toFixed(2) : '');
  const [note, setNote] = useState(request.quote?.note ?? '');
  const [start, setStart] = useState('10:00');
  const [end, setEnd] = useState('12:00');
  const [sheet, setSheet] = useState<'start' | 'end' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const now = new Date();
  const cents = parsePriceToCents(price);
  const open = canQuote(request);
  const fee = cents ? kitchenFee(cents, kitchenFeeRate(restaurant, now)) : 0;

  const send = () => {
    if (cents === null || cents < MIN_QUOTE_CENTS) {
      setError(`Enter a price of at least ${formatCents(MIN_QUOTE_CENTS)}.`);
      return;
    }
    const window = quoteWindow(request.neededBy, start, end, new Date());
    if (!window.ok) {
      setError(window.error);
      return;
    }
    haptics.success();
    dispatch({
      type: 'quoteCustom',
      requestId: request.id,
      quote: { priceCents: cents, note, pickupStart: window.pickupStart, pickupEnd: window.pickupEnd, at: new Date().toISOString() },
    });
    router.back();
  };

  const decline = () =>
    confirmAction(
      'Can’t take this one?',
      note.trim() ? 'Your note goes to the customer with the answer.' : 'You can add a short note first, like “I’m booked that weekend.”',
      'Decline',
      () => {
        dispatch({ type: 'declineCustom', requestId: request.id, note, at: new Date().toISOString() });
        router.back();
      },
    );

  return (
    <FormScreen
      title={request.occasion}
      intro={KITCHEN_REQUEST_LABEL[request.status]}
      footer={
        open ? (
          <View style={{ gap: spacing.sm }}>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <GoldButton title={request.status === 'quoted' ? 'Send new price' : 'Send price'} onPress={send} />
          </View>
        ) : undefined
      }>
      <Paper
        sections={[
          <View key="what" style={styles.top}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.from}>{request.customerName || 'A customer'}</Text>
              <Text style={styles.meta}>
                For {request.servings} {request.servings === 1 ? 'person' : 'people'}
                {request.budgetCents ? `, around ${formatCents(request.budgetCents)}` : ''}
              </Text>
              <Text style={styles.meta}>Needed {formatNeededBy(request.neededBy)}</Text>
            </View>
            <DateBlock date={dayOf(request.neededBy)} now={now} tone="ink" />
          </View>,
          <Text key="words" style={styles.details}>
            {request.details}
          </Text>,
        ]}
      />

      {request.quote && !open ? (
        <Body muted>
          You quoted {formatCents(request.quote.priceCents)} ·{' '}
          {formatPickup(request.quote.pickupStart, request.quote.pickupEnd, now)}
        </Body>
      ) : null}

      {open ? (
        <FormSection title="Your price">
          <TextField
            label="Price"
            value={price}
            onChangeText={(t) => {
              setPrice(t);
              setError(null);
            }}
            keyboardType="decimal-pad"
            placeholder="85.00"
            icon="currency-usd"
          />
          {cents ? (
            <Text style={styles.payout}>
              <Text style={{ color: colors.goldBright, fontFamily: fonts.semibold }}>You receive {formatCents(cents - fee)}</Text>
              {fee ? ' after Manna’s 5%' : ''}. The customer pays {formatCents(cents)} plus the movement fee.
            </Text>
          ) : null}
          <View style={{ gap: 9 }}>
            <FieldLabel>Pickup on {formatNeededBy(request.neededBy)}</FieldLabel>
            <View style={styles.times}>
              <PickerField
                containerStyle={{ flex: 1 }}
                label="From"
                placeholder="Start"
                value={formatTime(start)}
                icon="clock-outline"
                onPress={() => setSheet('start')}
              />
              <PickerField
                containerStyle={{ flex: 1 }}
                label="Until"
                placeholder="End"
                value={formatTime(end)}
                icon="clock-outline"
                onPress={() => setSheet('end')}
              />
            </View>
          </View>
          <TextField
            label="Note to the customer (optional)"
            value={note}
            onChangeText={(t) => setNote(t.slice(0, CUSTOM_NOTE_MAX))}
            placeholder="Two layers, strawberry filling, buttercream. I’ll pipe the name in pink."
            multiline
            maxLength={CUSTOM_NOTE_MAX}
          />
          <GoldButton title="Can’t take it" variant="ghost" onPress={decline} />
        </FormSection>
      ) : null}

      <OptionSheet
        visible={sheet !== null}
        title={sheet === 'end' ? 'Pickup until' : 'Pickup from'}
        options={TIME_OPTIONS}
        selected={[sheet === 'end' ? end : start]}
        onSelect={([t]) => {
          if (!t) return;
          if (sheet === 'end') setEnd(t);
          else setStart(t);
          setError(null);
        }}
        onClose={() => setSheet(null)}
      />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  error: { fontFamily: fonts.medium, fontSize: 15, color: colors.danger, textAlign: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  from: { fontFamily: fonts.display, fontSize: 24, lineHeight: 29, letterSpacing: -0.8, color: colors.ink },
  meta: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.inkMuted },
  details: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 27, letterSpacing: -0.2, color: colors.ink },
  payout: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.textMuted },
  times: { flexDirection: 'row', gap: 12 },
});
