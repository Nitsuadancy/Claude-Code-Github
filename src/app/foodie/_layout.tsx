import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { MannaTabBar } from '@/components/tab-bar';
import { isActive } from '@/lib/orders';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

export default function FoodieTabs() {
  const { state } = useStore();
  // Signed in, or a customer browsing from their ZIP.
  if (!state.user && !(state.pendingRole === 'foodie' && state.guest?.zip)) return <Redirect href="/" />;

  const cartCount = state.cart.lines.reduce((n, l) => n + l.quantity, 0);
  const activeOrders = state.orders.filter(
    (o) => o.customerId === state.user?.id && isActive(o.status),
  ).length;

  return (
    <Tabs
      screenOptions={{ headerShown: false, animation: 'fade', sceneStyle: { backgroundColor: colors.bg } }}
      tabBar={(props) => (
        <MannaTabBar {...props} badges={{ cart: cartCount, orders: activeOrders }} />
      )}>
      <Tabs.Screen name="index" options={{ title: 'Delivery' }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders' }} />
      <Tabs.Screen name="cart" options={{ title: 'Cart' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
