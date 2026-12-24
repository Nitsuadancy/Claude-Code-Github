import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Paper } from '@/components/material';
import { Page } from '@/components/page';
import { Body, GoldButton, Heading, Rays } from '@/components/ui';
import { FREE_FEATURES, PRO_FEATURES } from '@/data/pro';
import { confirmAction, notify } from '@/lib/alert';
import * as haptics from '@/lib/haptics';
import {
  foundingProUntil,
  PRO_PRICE_LABEL,
  PRO_YEARLY_SAVINGS_DOLLARS,
  proStatus,
  proStatusLine,
} from '@/lib/pro';
import { cardPaymentsOn } from '@/lib/payments';
import { proBillingLink } from '@/lib/remote/api';
import { supabase } from '@/lib/supabase';
import { useMyRestaurant, useServerRefresh, useStore } from '@/state/store';
import { colors, fonts, gutter, radius } from '@/theme';
import type { ProPlan } from '@/types';

const day = (d: Date) => d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' });

/**
 * Manna Pro for cooks: what it adds, the two plans, and starting or
 * canceling. Until card payments are switched on, starting Pro turns it on
 * without a charge. Once they are, Pro is paid through Stripe on the web
 * (checkout to start, Stripe's billing page to change or cancel), and Stripe
 * tells the server, which turns Pro on or off.
 */
export default function MannaPro() {
  const { dispatch } = useStore();
  const refreshFromServer = useServerRefresh();
  const [opening, setOpening] = useState(false);
  const restaurant = useMyRestaurant();
  const [plan, setPlan] = useState<ProPlan>('yearly');
  const [now] = useState(() => new Date());
  if (!restaurant) return null;

  const status = proStatus(restaurant, now);
  const sub = restaurant.pro;
  const subscribed = !!sub && !sub.canceledAt;
  const foundingUntil = foundingProUntil(restaurant);
  const inFoundingMonths = !!foundingUntil && now < foundingUntil;

  /** Billing on: Stripe's checkout (to start) or billing page (to change, cancel or keep Pro). */
  const openBilling = async () => {
    if (!supabase) return;
    setOpening(true);
    try {
      await WebBrowser.openBrowserAsync(await proBillingLink(supabase, plan));
      await refreshFromServer();
    } catch (e) {
      notify('Couldn’t open billing', e instanceof Error ? e.message : 'Check your connection and try again.');
    } finally {
      setOpening(false);
    }
  };

  const start = () => {
    if (cardPaymentsOn) return void openBilling();
    haptics.success();
    dispatch({ type: 'startPro', restaurantId: restaurant.id, plan, at: new Date().toISOString() });
  };
  const resume = () =>
    cardPaymentsOn ? void openBilling() : dispatch({ type: 'resumePro', restaurantId: restaurant.id });
  const cancel = () =>
    cardPaymentsOn
      ? void openBilling()
      : confirmAction(
          'Cancel Manna Pro?',
          status.until
            ? `Pro stays on until ${day(status.until)}, and you won’t be charged again. Your drops, codes and requests stay saved.`
            : 'You won’t be charged again.',
          'Cancel Pro',
          () => dispatch({ type: 'cancelPro', restaurantId: restaurant.id, at: new Date().toISOString() }),
          'Keep Pro',
        );

  return (
    <Page
      title="Manna Pro"
      ambient={restaurant.coverUris[0]}
      contentStyle={{ gap: 40, paddingTop: 0 }}
      header={
        <View style={styles.hero}>
          <Rays size={600} opacity={0.6} style={{ top: -352 }} />
          <Text style={styles.brand}>Manna Pro</Text>
          <Heading size={44} style={{ letterSpacing: -1.8, lineHeight: 46 }}>
            {'Sell more,\nwith less work'}
          </Heading>
          <Text style={styles.lede}>
            Tools that bring in more orders and bigger ones. Your storefront, orders and payouts come with every kitchen,
            with or without Pro.
          </Text>
        </View>
      }>
      {status.active || sub?.canceledAt ? (
        <Paper
          sections={[
            <View key="status" style={{ gap: 4 }}>
              {status.source === 'founding' ? (
                <View style={styles.founding}>
                  <Icon name="star-four-points-outline" size={15} color={colors.inkGold} />
                  <Text style={styles.foundingText}>Founding kitchen</Text>
                </View>
              ) : null}
              <Text style={styles.statusTitle}>{status.active ? 'You’re on Pro' : 'Your Pro plan ended'}</Text>
              <Text style={styles.statusBody}>
                {status.active
                  ? proStatusLine(restaurant, now)
                  : 'Start it again any time. Everything you set up is still saved.'}
              </Text>
              {status.active && status.ending && sub ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={opening}
                  onPress={resume}
                  style={({ pressed }) => [styles.keep, pressed && { opacity: 0.8 }]}>
                  <Text style={styles.keepText}>Keep Pro</Text>
                </Pressable>
              ) : null}
            </View>,
          ]}
        />
      ) : null}

      <View style={{ gap: 26 }}>
        {PRO_FEATURES.map((f) => {
          const open = status.active && f.route;
          return (
            <Pressable
              key={f.key}
              disabled={!open}
              accessibilityRole={open ? 'button' : undefined}
              onPress={() => (f.route ? router.push(f.route) : undefined)}
              style={({ pressed }) => [styles.feature, pressed && { opacity: 0.7 }]}>
              <View style={styles.featureIcon}>
                <Icon name={f.icon} size={25} color={colors.gold} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <View style={styles.featureTop}>
                  <Text style={styles.featureTitle}>{f.title}</Text>
                  {open ? <Icon name="chevron-right" size={18} color={colors.gold} /> : null}
                  {status.active && f.key === 'featured' ? <Text style={styles.onTag}>On</Text> : null}
                </View>
                <Text style={styles.featureBody}>{f.body}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {subscribed ? null : (
        <View style={{ gap: 18 }}>
          <View style={{ gap: 6 }}>
            <Heading size={28}>
              {inFoundingMonths && foundingUntil ? `Keep Pro after ${day(foundingUntil)}` : 'Choose your plan'}
            </Heading>
            {inFoundingMonths && foundingUntil ? (
              <Body muted>
                Pro is free for your first 3 months as a founding kitchen. Choose a plan now and nothing is charged before{' '}
                {day(foundingUntil)}.
              </Body>
            ) : null}
          </View>
          <View style={styles.plans} accessibilityRole="radiogroup">
            <PlanOption
              selected={plan === 'yearly'}
              onPress={() => setPlan('yearly')}
              title="Yearly"
              price="$199"
              per="a year"
              tag={`Save $${PRO_YEARLY_SAVINGS_DOLLARS}`}
            />
            <PlanOption selected={plan === 'monthly'} onPress={() => setPlan('monthly')} title="Monthly" price="$19.99" per="a month" />
          </View>
          <GoldButton
            title={inFoundingMonths ? `Keep Pro · ${PRO_PRICE_LABEL[plan]}` : `Start Pro · ${PRO_PRICE_LABEL[plan]}`}
            loading={opening}
            onPress={start}
          />
          <Body muted style={styles.note}>
            {cardPaymentsOn
              ? 'You’ll finish on Stripe’s secure checkout. Cancel any time: Pro stays on until the end of the period you paid for.'
              : 'Billing isn’t connected yet, so this turns Pro on without a charge. Cancel any time: Pro stays on until the end of the period you paid for.'}
          </Body>
        </View>
      )}

      <View style={{ gap: 14 }}>
        <Heading size={24}>Every kitchen gets</Heading>
        {FREE_FEATURES.map((line) => (
          <View key={line} style={styles.freeRow}>
            <Icon name="check" size={19} color={colors.gold} />
            <Text style={styles.freeText}>{line}</Text>
          </View>
        ))}
      </View>

      {subscribed ? (
        <GoldButton title={cardPaymentsOn ? 'Manage or cancel Pro' : 'Cancel Pro'} variant="ghost" onPress={cancel} />
      ) : null}
    </Page>
  );
}

function PlanOption({
  selected,
  onPress,
  title,
  price,
  per,
  tag,
}: {
  selected: boolean;
  onPress: () => void;
  title: string;
  price: string;
  per: string;
  tag?: string;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}, ${price} ${per}${tag ? `, ${tag}` : ''}`}
      onPress={onPress}
      style={[styles.plan, selected && styles.planOn]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.planTitle, selected && { color: colors.ink }]}>{title}</Text>
        {tag ? <Text style={[styles.planTag, selected && { color: colors.inkGold }]}>{tag}</Text> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.planPrice, selected && { color: colors.ink }]}>{price}</Text>
        <Text style={[styles.planPer, selected && { color: colors.inkMuted }]}>{per}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Runs to the edges of the screen, behind the back button.
  hero: {
    marginHorizontal: -gutter,
    paddingHorizontal: gutter,
    paddingTop: 236,
    gap: 12,
    overflow: 'hidden',
  },
  brand: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.goldBright },
  lede: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 25, color: 'rgba(247,244,238,0.8)' },
  founding: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  foundingText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.inkGold },
  statusTitle: { fontFamily: fonts.display, fontSize: 28, letterSpacing: -1, color: colors.ink },
  statusBody: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 23, color: colors.inkMuted },
  keep: { minHeight: 52, marginTop: 14, borderRadius: radius.pill, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  keepText: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.paper },
  feature: { flexDirection: 'row', gap: 17 },
  featureIcon: { width: 54, height: 54, borderRadius: 18, backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' },
  featureTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  featureTitle: { flexShrink: 1, fontFamily: fonts.display, fontSize: 20, lineHeight: 25, letterSpacing: -0.6, color: colors.ivory },
  featureBody: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, color: colors.textMuted },
  onTag: { fontFamily: fonts.semibold, fontSize: 14, color: colors.success, marginLeft: 4 },
  plans: { gap: 10 },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 92,
    borderRadius: radius.lg,
    paddingHorizontal: 22,
    paddingVertical: 16,
    backgroundColor: colors.veil,
  },
  planOn: { backgroundColor: colors.paper },
  planTitle: { fontFamily: fonts.display, fontSize: 22, letterSpacing: -0.7, color: colors.ivory },
  planTag: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold },
  planPrice: { fontFamily: fonts.display, fontSize: 28, lineHeight: 32, letterSpacing: -1, color: colors.ivory, fontVariant: ['tabular-nums'] },
  planPer: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  freeRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 13 },
  freeText: { flex: 1, fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.text },
  note: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
