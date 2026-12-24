import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Page } from '@/components/page';
import { Ticket } from '@/components/ticket';
import { Body, GoldButton, Heading } from '@/components/ui';
import { confirmAction, notify } from '@/lib/alert';
import {
  canAcceptQuote,
  canQuote,
  formatNeededBy,
  quoteTotals,
  REQUEST_STATUS_LABEL,
} from '@/lib/custom-orders';
import * as haptics from '@/lib/haptics';
import { formatCents } from '@/lib/money';
import { MOVEMENT_FEE_TERMS } from '@/lib/pricing';
import { formatPickup } from '@/lib/schedule';
import { newId } from '@/lib/validation';
import { cardPaymentsOn } from '@/lib/payments';
import { acceptQuote as acceptRemoteQuote } from '@/lib/remote/api';
import { registerForPush } from '@/lib/push';
import { payForOrder } from '@/lib/remote/pay';
import { supabase } from '@/lib/supabase';
import { useRestaurant, useServerRefresh, useStore } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

/** A customer's custom order request: what they asked for, and the kitchen's price once it's in. */
export default function CustomRequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useStore();
  const refreshFromServer = useServerRefresh();
  const request = state.customRequests.find((r) => r.id === id);
  const restaurant = useRestaurant(request?.restaurantId);
  const me = state.user?.id;

  if (!request || request.customerId !== me) {
    return (
      <Page title="Request not found" intro="It may have been removed, or it belongs to another account.">
        {null}
      </Page>
    );
  }

  const now = new Date();
  const quote = request.quote;
  const totals = quote ? quoteTotals(quote) : null;

  const accept = async () => {
    if (!quote || !totals) return;
    if (supabase) {
      // Backend on: the server checks the price is still open and creates the order.
      try {
        const serverId = await acceptRemoteQuote(supabase, request.id);
        const paid = await payForOrder(supabase, serverId);
        await refreshFromServer();
        if (!paid) return;
        void registerForPush(supabase, { ask: true });
        haptics.success();
        router.replace({ pathname: '/order/[id]', params: { id: serverId, celebrate: '1' } });
      } catch (e) {
        notify('That didn’t go through', e instanceof Error ? e.message : 'Check your connection and try again.');
      }
      return;
    }
    const orderId = newId('order');
    haptics.success();
    dispatch({ type: 'acceptQuote', requestId: request.id, customerId: request.customerId, orderId, at: new Date().toISOString() });
    router.replace({ pathname: '/order/[id]', params: { id: orderId, celebrate: '1' } });
  };
  const withdraw = () =>
    confirmAction(
      request.status === 'quoted' ? 'Turn down this price?' : 'Withdraw your request?',
      `${request.restaurantName} will see that you’ve changed your mind.`,
      request.status === 'quoted' ? 'Turn down' : 'Withdraw',
      () => dispatch({ type: 'withdrawCustom', requestId: request.id, customerId: request.customerId }),
      'Keep it',
    );

  const dead = request.status === 'declined' || request.status === 'withdrawn';

  return (
    <Page
      title={request.occasion}
      ambient={restaurant?.coverUris[0]}
      contentStyle={{ gap: 24 }}
      header={
        <View style={{ gap: 8 }}>
          <Text style={styles.kitchen}>{request.restaurantName}</Text>
          <Heading size={40} style={{ letterSpacing: -1.6 }}>
            {request.occasion}
          </Heading>
          <Text style={[styles.status, { color: dead ? colors.danger : request.status === 'open' ? colors.text : colors.goldBright }]}>
            {REQUEST_STATUS_LABEL[request.status]}
          </Text>
        </View>
      }
      footer={
        canAcceptQuote(request, now) && totals ? (
          <View style={{ gap: spacing.sm }}>
            <GoldButton title={`Accept and order · ${formatCents(totals.totalCents)}`} onPress={() => void accept()} />
            <Text style={styles.fine}>
              {cardPaymentsOn
                ? 'You pay when you accept. The kitchen already said yes, so the pickup address comes right after.'
                : 'Payments aren’t connected yet. Accepting places the order without charging a card.'}
            </Text>
          </View>
        ) : request.status === 'accepted' && request.orderId ? (
          <GoldButton
            title="View your order"
            chevron
            onPress={() => router.push({ pathname: '/order/[id]', params: { id: request.orderId! } })}
          />
        ) : undefined
      }>
      <Text style={styles.details}>{request.details}</Text>
      <View style={styles.facts}>
        <Fact label="Needed" value={formatNeededBy(request.neededBy)} />
        <Fact label="Serves" value={`${request.servings}`} />
        {request.budgetCents ? <Fact label="Budget" value={formatCents(request.budgetCents)} /> : null}
      </View>

      {request.status === 'open' ? (
        <Body muted>{request.restaurantName} will send a price and a pickup time. You’ll see it in Activity.</Body>
      ) : null}
      {request.status === 'declined' ? (
        <Body>{request.declineNote ? `“${request.declineNote}”` : `${request.restaurantName} can’t take this one.`}</Body>
      ) : null}

      {quote && totals && (request.status === 'quoted' || request.status === 'accepted') ? (
        <Ticket
          heading={formatPickup(quote.pickupStart, quote.pickupEnd, now)}
          items={[{ label: `Custom: ${request.occasion}`, cents: quote.priceCents }]}
          charges={[
            { label: 'Subtotal', cents: quote.priceCents },
            { label: 'Movement fee', cents: totals.movementFeeCents },
          ]}
          totalCents={totals.totalCents}
          footer={
            <View style={{ gap: spacing.sm }}>
              {quote.note ? <Text style={styles.quoteNote}>“{quote.note}”</Text> : null}
              <Text style={styles.paperFine}>Movement fee: {MOVEMENT_FEE_TERMS}. The pickup address is shared once you order.</Text>
            </View>
          }
        />
      ) : null}

      {request.status === 'quoted' && quote && new Date(quote.pickupStart) <= now ? (
        <Body muted>This price’s pickup time has passed. Send a new request if you still need it.</Body>
      ) : null}

      {canQuote(request) ? (
        <GoldButton
          title={request.status === 'quoted' ? 'No thanks' : 'Withdraw request'}
          variant="ghost"
          onPress={withdraw}
        />
      ) : null}
    </Page>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 3, flexShrink: 1 }} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  kitchen: { fontFamily: fonts.semibold, fontSize: 16, color: 'rgba(247,244,238,0.8)' },
  status: { fontFamily: fonts.semibold, fontSize: 19, letterSpacing: -0.4 },
  details: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 27, letterSpacing: -0.2, color: colors.ivory },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 32, rowGap: spacing.md },
  factLabel: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  factValue: { fontFamily: fonts.display, fontSize: 20, letterSpacing: -0.5, color: colors.ivory },
  // These two sit on the paper quote.
  quoteNote: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.ink },
  paperFine: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.inkMuted },
  fine: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, color: colors.textMuted, textAlign: 'center' },
});
