import { router, usePathname } from 'expo-router';

import { useStore } from '@/state/store';

/**
 * For things that need an account (ordering, saving a kitchen, a custom
 * request). Customers browse as guests; when they try one of these, they sign
 * in and come straight back here.
 *
 *   const needAccount = useAccountGate();
 *   if (needAccount('Sign in to place your order')) return;
 */
export function useAccountGate(): (why: string) => boolean {
  const { state } = useStore();
  const here = usePathname();
  return (why) => {
    if (state.user) return false;
    router.push({ pathname: '/login', params: { then: here, why } });
    return true;
  };
}
