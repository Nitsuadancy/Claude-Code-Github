import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { DateBlock } from '@/components/date-block';
import { EmptyState } from '@/components/empty-state';
import { FormSection } from '@/components/form-bits';
import { FormScreen } from '@/components/form-screen';
import { PressableScale } from '@/components/motion';
import { Photo } from '@/components/photo';
import { ProLocked, useProKitchen } from '@/components/pro-gate';
import { GoldButton } from '@/components/ui';
import { formatDropDeadline, formatDropPickup } from '@/lib/drops';
import { temptingPhotos } from '@/lib/taste';
import { useStore } from '@/state/store';
import { colors, fonts, radius } from '@/theme';
import type { Drop, Restaurant } from '@/types';

const PITCH =
  'Open a one-off menu with its own pickup day and deadline, like “Thanksgiving pies, order by Tuesday.” Drops show on your kitchen page and on the home screen.';

export default function Drops() {
  const { restaurant, pro } = useProKitchen();
  if (!restaurant || !pro) return <ProLocked title="Drops" icon="calendar-clock" pitch={PITCH} />;
  return <DropsScreen restaurant={restaurant} />;
}

function DropsScreen({ restaurant }: { restaurant: Restaurant }) {
  const { state } = useStore();
  const now = new Date();
  const drops = [...(restaurant.drops ?? [])].sort((a, b) => b.pickupStart.localeCompare(a.pickupStart));
  const live = drops.filter((d) => new Date(d.pickupEnd) > now);
  const past = drops.filter((d) => new Date(d.pickupEnd) <= now);
  const ordersFor = (d: Drop) =>
    state.orders.filter((o) => o.dropId === d.id && o.status !== 'declined' && o.status !== 'cancelled').length;

  return (
    <FormScreen
      title="Drops"
      intro={drops.length ? 'One-off menus with their own pickup day and deadline. Send an alert when one opens.' : undefined}
      footer={
        <GoldButton
          title="New drop"
          icon="plus"
          onPress={() => router.push({ pathname: '/chef/drop/[id]', params: { id: 'new' } })}
        />
      }>
      {drops.length === 0 ? (
        <EmptyState
          photos={temptingPhotos([restaurant])}
          title="Give people a reason to order now"
          body="Holiday pies, a summer jam batch, a once-a-month bread. Name it, pick the day, and it shows on your kitchen page and the home screen."
        />
      ) : null}
      {live.length ? (
        <FormSection title="Coming up">
          {live.map((d) => (
            <DropRow key={d.id} drop={d} restaurant={restaurant} orders={ordersFor(d)} now={now} />
          ))}
        </FormSection>
      ) : null}
      {past.length ? (
        <FormSection title="Past drops">
          {past.map((d) => (
            <DropRow key={d.id} drop={d} restaurant={restaurant} orders={ordersFor(d)} now={now} />
          ))}
        </FormSection>
      ) : null}
    </FormScreen>
  );
}

function DropRow({ drop, restaurant, orders, now }: { drop: Drop; restaurant: Restaurant; orders: number; now: Date }) {
  const open = new Date(drop.closesAt) > now;
  const done = new Date(drop.pickupEnd) <= now;
  const photo = restaurant.menu.find((m) => drop.itemIds.includes(m.id) && m.photoUri)?.photoUri;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${drop.title}. ${open ? 'Taking orders' : done ? 'Done' : 'Orders closed'}, ${orders} ${orders === 1 ? 'order' : 'orders'}`}
      onPress={() => router.push({ pathname: '/chef/drop/[id]', params: { id: drop.id } })}
      style={styles.card}>
      {done || !photo ? null : <Photo uri={photo} size="card" style={styles.photo} />}
      <View style={styles.body}>
        <DateBlock date={drop.pickupStart} now={now} tone={done ? 'veil' : 'paper'} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.title}>{drop.title}</Text>
          <Text style={styles.meta}>{formatDropPickup(drop, now)}</Text>
          {open ? <Text style={styles.meta}>{formatDropDeadline(drop, now)}</Text> : null}
          <Text style={[styles.status, open && { color: colors.goldBright }]}>
            {orders} {orders === 1 ? 'order' : 'orders'}
            {open ? ' so far' : done ? '' : ' · orders closed'}
          </Text>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.veil },
  photo: { width: '100%', aspectRatio: 2.1 },
  body: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16 },
  title: { fontFamily: fonts.display, fontSize: 21, lineHeight: 25, letterSpacing: -0.6, color: colors.ivory },
  meta: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.textMuted },
  status: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.textMuted, marginTop: 2 },
});
