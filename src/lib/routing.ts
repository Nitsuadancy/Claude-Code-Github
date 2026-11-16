import type { AppState } from '@/state/reducer';
import type { Restaurant } from '@/types';

export type HomeRoute =
  | '/welcome'
  | '/choose-role'
  | '/login'
  | '/location'
  | '/about-you'
  | '/foodie'
  | '/chef/setup'
  | '/chef/dashboard';

/** Where someone should land when they open the app. */
export function homeRouteFor(
  state: Pick<AppState, 'hasSeenWelcome' | 'pendingRole' | 'user' | 'guest'>,
  myRestaurant: Restaurant | undefined,
): HomeRoute {
  const { user } = state;
  if (!user) {
    if (!state.hasSeenWelcome) return '/welcome';
    // Customers browse first, from their ZIP; they sign in when they order.
    if (state.pendingRole === 'foodie') return state.guest?.zip ? '/foodie' : '/location';
    return state.pendingRole ? '/login' : '/choose-role';
  }
  // Cooks need an email for payouts; for customers it's optional.
  if (!user.name.trim() || (user.role === 'chef' && !user.email.trim())) return '/about-you';
  if (!user.role) return '/choose-role';
  if (user.role === 'foodie') return '/foodie';
  return myRestaurant?.status === 'live' ? '/chef/dashboard' : '/chef/setup';
}
