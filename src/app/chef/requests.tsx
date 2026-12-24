import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DateBlock } from '@/components/date-block';
import { EmptyState } from '@/components/empty-state';
import { FormSection } from '@/components/form-bits';
import { FormScreen } from '@/components/form-screen';
import { Group, ListRow } from '@/components/list';
import { Paper } from '@/components/material';
import { ProLocked, useProKitchen } from '@/components/pro-gate';
import { formatNeededBy, KITCHEN_REQUEST_LABEL } from '@/lib/custom-orders';
import { formatCents } from '@/lib/money';
import { dayOf } from '@/lib/schedule';
import { temptingPhotos } from '@/lib/taste';
import { useStore } from '@/state/store';
import { colors, fonts, radius } from '@/theme';
import type { CustomRequest, Restaurant } from '@/types';

const PITCH =
  'Take requests for birthday cakes, party trays and catering. Customers describe what they need, you send a price and a pickup time, and they pay in the app.';

export default function CustomRequests() {
  const { restaurant, pro } = useProKitchen();
  if (!restaurant || !pro) return <ProLocked title="Custom orders" icon="cake" pitch={PITCH} />;
  return <RequestsScreen restaurant={restaurant} />;
}

function RequestsScreen({ restaurant }: { restaurant: Restaurant }) {
  const { state } = useStore();
  const mine = state.customRequests
    .filter((r) => r.restaurantId === restaurant.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const fresh = mine.filter((r) => r.status === 'open');
  const waiting = mine.filter((r) => r.status === 'quoted');
  const done = mine.filter((r) => r.status !== 'open' && r.status !== 'quoted');

  return (
    <FormScreen
      title="Custom orders"
      intro={mine.length ? 'Send a price and a pickup time. It becomes an order when they accept.' : undefined}>
      {mine.length === 0 ? (
        <EmptyState
          photos={temptingPhotos([restaurant])}
          title="Birthday cakes, party trays, catering"
          body="Customers can ask for something off your menu from the bottom of your kitchen page. Mention it in your next Instagram story, and requests land here."
        />
      ) : null}
      {fresh.map((r) => (
        <NewRequest key={r.id} request={r} now={new Date()} />
      ))}
      {waiting.length ? <RequestGroup title="Waiting on the customer" requests={waiting} /> : null}
      {done.length ? <RequestGroup title="Earlier" requests={done} /> : null}
    </FormScreen>
  );
}

const open = (request: CustomRequest) => router.push({ pathname: '/chef/request/[id]', params: { id: request.id } });

/** Someone waiting on a price: a paper ticket in their own words. */
function NewRequest({ request, now }: { request: CustomRequest; now: Date }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`New request: ${request.occasion} for ${request.servings}, from ${request.customerName || 'a customer'}. Send a price`}
      onPress={() => open(request)}
      style={({ pressed }) => pressed && { opacity: 0.85 }}>
      <Paper
        sections={[
          <View key="what" style={styles.top}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.from}>{request.customerName || 'Customer'}</Text>
              <Text style={styles.title}>{request.occasion}</Text>
              <Text style={styles.meta}>
                For {request.servings} {request.servings === 1 ? 'person' : 'people'}
                {request.budgetCents ? `, around ${formatCents(request.budgetCents)}` : ''}
              </Text>
            </View>
            <DateBlock date={dayOf(request.neededBy)} now={now} tone="ink" />
          </View>,
          <View key="words" style={{ gap: 16 }}>
            <Text style={styles.words} numberOfLines={4}>
              {request.details}
            </Text>
            <View style={styles.answer}>
              <Text style={styles.answerText}>Send a price</Text>
            </View>
          </View>,
        ]}
      />
    </Pressable>
  );
}

function RequestGroup({ title, requests }: { title: string; requests: CustomRequest[] }) {
  return (
    <FormSection title={title}>
      <Group>
        {requests.map((r) => (
          <ListRow
            key={r.id}
            label={`${r.occasion} for ${r.servings}`}
            detail={`${r.customerName || 'Customer'} · needed ${formatNeededBy(r.neededBy)}`}
            value={r.status === 'quoted' && r.quote ? formatCents(r.quote.priceCents) : KITCHEN_REQUEST_LABEL[r.status]}
            onPress={() => open(r)}
          />
        ))}
      </Group>
    </FormSection>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  from: { fontFamily: fonts.semibold, fontSize: 15, color: colors.inkGold },
  title: { fontFamily: fonts.display, fontSize: 27, lineHeight: 31, letterSpacing: -0.9, color: colors.ink },
  meta: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 21, color: colors.inkMuted },
  words: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 25, letterSpacing: -0.2, color: colors.ink },
  answer: { minHeight: 52, borderRadius: radius.pill, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  answerText: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.paper },
});
