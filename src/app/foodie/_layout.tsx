import { Redirect, router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';

import { CartBar, LiveOrderBar } from '@/components/live-bar';
import { MannaTabBar } from '@/components/tab-bar';
import { isActive } from '@/lib/orders';
import { computeCartTotals } from '@/lib/pricing';
import { useAllRestaurants, useStore } from '@/state/store';
import { colors } from '@/theme';

export default function FoodieTabs() {
  const { state } = useStore();
  const restaurants = useAllRestaurants();
  // Signed in, or a customer browsing from their ZIP.
  if (!state.user && !(state.pendingRole === 'foodie' && state.guest?.zip)) return <Redirect href="/" />;

  const cartCount = state.cart.lines.reduce((n, l) => n + l.quantity, 0);
  const active = state.orders.filter((o) => o.customerId === state.user?.id && isActive(o.status));
  // While browsing, one bar floats over the tabs: the cart if there's food in it, or else the order on its way.
  const live = active.find((o) => o.status === 'ready') ?? active[0];
  const cartKitchen = restaurants.find((r) => r.id === state.cart.restaurantId);
  const above = cartCount && cartKitchen ? (
    <CartBar
      count={cartCount}
      totalCents={computeCartTotals(state.cart, cartKitchen.menu).subtotalCents}
      kitchen={cartKitchen.name}
      onPress={() => router.navigate('/foodie/cart')}
    />
  ) : live ? (
    <LiveOrderBar order={live} restaurant={restaurants.find((r) => r.id === live.restaurantId)} />
  ) : null;

  return (
    <Tabs
      screenOptions={{ headerShown: false, animation: 'fade', sceneStyle: { backgroundColor: colors.bg } }}
      tabBar={(props) => (
        <MannaTabBar
          {...props}
          badges={{ cart: cartCount, orders: active.length }}
          above={props.state.routes[props.state.index]?.name === 'index' ? above : null}
        />
      )}>
      <Tabs.Screen name="index" options={{ title: 'Delivery' }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders' }} />
      <Tabs.Screen name="cart" options={{ title: 'Cart' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
