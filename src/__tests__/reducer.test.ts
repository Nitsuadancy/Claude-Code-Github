import { describe, expect, it } from '@jest/globals';
import { homeRouteFor } from '@/lib/routing';
import { type AppState, INITIAL_STATE, reducer, toPersisted } from '@/state/reducer';
import type { Order, Restaurant } from '@/types';

const hydrated: AppState = { ...INITIAL_STATE, hydrated: true };

function signedIn(role: 'foodie' | 'chef'): AppState {
  let s = reducer(hydrated, { type: 'completeWelcome' });
  s = reducer(s, { type: 'chooseRole', role });
  s = reducer(s, { type: 'signIn', userId: 'u1', phone: '+15555550100' });
  return reducer(s, { type: 'updateProfile', changes: { name: 'Ada', email: 'ada@example.com' } });
}

describe('onboarding routing', () => {
  it('lets customers browse from their ZIP and sign in when they order', () => {
    expect(homeRouteFor(hydrated, undefined)).toBe('/welcome');
    let s = reducer(hydrated, { type: 'completeWelcome' });
    expect(homeRouteFor(s, undefined)).toBe('/choose-role');
    s = reducer(s, { type: 'chooseRole', role: 'foodie' });
    expect(homeRouteFor(s, undefined)).toBe('/location');
    s = reducer(s, { type: 'updateProfile', changes: { zip: '32804', neighborhood: '', dietary: ['vegan'], name: 'ignored' } });
    expect(s.user).toBeNull();
    expect(s.guest).toEqual({ zip: '32804', neighborhood: '', dietary: ['vegan'] });
    expect(homeRouteFor(s, undefined)).toBe('/foodie');
    // A guest's cart, area and diet come along when they sign in to order.
    s = { ...s, cart: { restaurantId: 'k1', lines: [{ itemId: 'm1', quantity: 2 }] } };
    s = reducer(s, { type: 'signIn', userId: 'u1', phone: '+15555550100' });
    expect(s.user).toMatchObject({ role: 'foodie', zip: '32804', dietary: ['vegan'] });
    expect(s.guest).toBeNull();
    expect(s.cart.lines).toHaveLength(1);
    expect(homeRouteFor(s, undefined)).toBe('/about-you');
    // Customers only need a name; email is optional.
    s = reducer(s, { type: 'updateProfile', changes: { name: 'Ada' } });
    expect(homeRouteFor(s, undefined)).toBe('/foodie');
    // Signing out keeps their area for browsing.
    s = reducer(s, { type: 'signOut' });
    expect(s.guest?.zip).toBe('32804');
  });

  it('sends cooks to sign in, and asks them for an email', () => {
    let s = reducer(hydrated, { type: 'completeWelcome' });
    s = reducer(s, { type: 'chooseRole', role: 'chef' });
    expect(homeRouteFor(s, undefined)).toBe('/login');
    s = reducer(s, { type: 'signIn', userId: 'c1', phone: '+15555550111' });
    s = reducer(s, { type: 'updateProfile', changes: { name: 'Susie' } });
    expect(homeRouteFor(s, undefined)).toBe('/about-you');
    s = reducer(s, { type: 'updateProfile', changes: { email: 'susie@example.com' } });
    expect(homeRouteFor(s, undefined)).toBe('/chef/setup');
  });

  it('sends chefs to setup until their restaurant is live', () => {
    const s = signedIn('chef');
    expect(homeRouteFor(s, undefined)).toBe('/chef/setup');
    const live = { status: 'live' } as Restaurant;
    expect(homeRouteFor(s, live)).toBe('/chef/dashboard');
  });

  it('keeps the profile when the same number signs in again', () => {
    let s = signedIn('foodie');
    s = reducer(s, { type: 'chooseRole', role: 'chef' });
    s = reducer(s, { type: 'signIn', userId: 'other', phone: '+15555550100' });
    expect(s.user?.id).toBe('u1');
    expect(s.user?.name).toBe('Ada');
    expect(s.user?.role).toBe('chef');
  });

  it('signs out without losing restaurants or orders', () => {
    const s = reducer(
      { ...signedIn('foodie'), restaurants: [{ id: 'r' } as Restaurant] },
      { type: 'signOut' },
    );
    expect(s.user).toBeNull();
    expect(s.restaurants).toHaveLength(1);
  });
});

describe('cart', () => {
  it('adds, increments and removes items', () => {
    let s = signedIn('foodie');
    s = reducer(s, { type: 'addToCart', restaurantId: 'r1', itemId: 'a' });
    s = reducer(s, { type: 'addToCart', restaurantId: 'r1', itemId: 'a' });
    s = reducer(s, { type: 'addToCart', restaurantId: 'r1', itemId: 'b' });
    expect(s.cart).toEqual({
      restaurantId: 'r1',
      lines: [
        { itemId: 'a', quantity: 2 },
        { itemId: 'b', quantity: 1 },
      ],
    });
    s = reducer(s, { type: 'setCartQuantity', itemId: 'a', quantity: 0 });
    s = reducer(s, { type: 'setCartQuantity', itemId: 'b', quantity: 0 });
    expect(s.cart).toEqual({ restaurantId: null, lines: [] });
  });

  it('stops at the daily limit', () => {
    let s = signedIn('foodie');
    for (let i = 0; i < 4; i++) {
      s = reducer(s, { type: 'addToCart', restaurantId: 'r1', itemId: 'a', max: 2 });
    }
    expect(s.cart.lines).toEqual([{ itemId: 'a', quantity: 2 }]);
    const none = reducer(signedIn('foodie'), { type: 'addToCart', restaurantId: 'r1', itemId: 'a', max: 0 });
    expect(none.cart.lines).toEqual([]);
  });

  it('replaces the cart for one-tap reorder', () => {
    let s = reducer(signedIn('foodie'), { type: 'addToCart', restaurantId: 'r1', itemId: 'a' });
    s = reducer(s, { type: 'replaceCart', restaurantId: 'r2', lines: [{ itemId: 'x', quantity: 2 }, { itemId: 'y', quantity: 0 }] });
    expect(s.cart).toEqual({ restaurantId: 'r2', lines: [{ itemId: 'x', quantity: 2 }] });
    s = reducer(s, { type: 'replaceCart', restaurantId: 'r2', lines: [] });
    expect(s.cart).toEqual({ restaurantId: null, lines: [] });
  });

  it('starts a new cart when adding from a different kitchen', () => {
    let s = signedIn('foodie');
    s = reducer(s, { type: 'addToCart', restaurantId: 'r1', itemId: 'a' });
    s = reducer(s, { type: 'addToCart', restaurantId: 'r2', itemId: 'x' });
    expect(s.cart).toEqual({ restaurantId: 'r2', lines: [{ itemId: 'x', quantity: 1 }] });
  });
});

describe('orders', () => {
  const order: Order = {
    id: 'o1',
    customerId: 'u1',
    customerName: 'Ada',
    restaurantId: 'r1',
    restaurantName: 'Kitchen',
    lines: [],
    subtotalCents: 1000,
    movementFeeCents: 100,
    totalCents: 1399,
    pickupAddress: '',
    status: 'placed',
    statusHistory: [{ status: 'placed', at: '2026-11-05T12:00:00.000Z' }],
    chefNote: '',
    customerNote: '',
    createdAt: '2026-11-05T12:00:00.000Z',
    estimatedReadyAt: '2026-11-05T12:30:00.000Z',
    scheduledFor: null,
  };

  it('placing an order clears the cart', () => {
    let s = reducer(signedIn('foodie'), { type: 'addToCart', restaurantId: 'r1', itemId: 'a' });
    s = reducer(s, { type: 'placeOrder', order });
    expect(s.orders).toHaveLength(1);
    expect(s.cart.lines).toHaveLength(0);
  });

  it('only allows valid status changes', () => {
    let s = reducer(signedIn('chef'), { type: 'placeOrder', order });
    s = reducer(s, { type: 'setOrderStatus', orderId: 'o1', status: 'ready' });
    expect(s.orders[0].status).toBe('placed');
    for (const status of ['accepted', 'preparing', 'ready', 'completed'] as const) {
      s = reducer(s, { type: 'setOrderStatus', orderId: 'o1', status });
      expect(s.orders[0].status).toBe(status);
    }
    s = reducer(s, { type: 'setOrderStatus', orderId: 'o1', status: 'declined' });
    expect(s.orders[0].status).toBe('completed');
    expect(s.orders[0].statusHistory.map((h) => h.status)).toEqual([
      'placed',
      'accepted',
      'preparing',
      'ready',
      'completed',
    ]);
  });

  it('records when each status happened', () => {
    let s = reducer(signedIn('chef'), { type: 'placeOrder', order });
    s = reducer(s, { type: 'setOrderStatus', orderId: 'o1', status: 'accepted', at: '2026-11-05T12:05:00.000Z' });
    expect(s.orders[0].statusHistory[1]).toEqual({ status: 'accepted', at: '2026-11-05T12:05:00.000Z' });
  });

  it('saves a trimmed chef note of at most 280 characters', () => {
    let s = reducer(signedIn('chef'), { type: 'placeOrder', order });
    s = reducer(s, { type: 'setOrderNote', orderId: 'o1', note: '  Fresh out of the oven!  ' });
    expect(s.orders[0].chefNote).toBe('Fresh out of the oven!');
    s = reducer(s, { type: 'setOrderNote', orderId: 'o1', note: 'x'.repeat(400) });
    expect(s.orders[0].chefNote).toHaveLength(280);
  });
});

describe('persistence', () => {
  it('drops the hydrated flag and restores it on load', () => {
    const persisted = toPersisted(signedIn('foodie'));
    expect('hydrated' in persisted).toBe(false);
    const restored = reducer(INITIAL_STATE, { type: 'hydrate', state: persisted });
    expect(restored.hydrated).toBe(true);
    expect(restored.user?.name).toBe('Ada');
  });

  it('toggles favorites', () => {
    let s = reducer(hydrated, { type: 'toggleFavorite', restaurantId: 'r1' });
    expect(s.favoriteRestaurantIds).toEqual(['r1']);
    s = reducer(s, { type: 'toggleFavorite', restaurantId: 'r1' });
    expect(s.favoriteRestaurantIds).toEqual([]);
  });
});
