import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { Group, ListRow } from '@/components/list';
import { notify } from '@/lib/alert';
import { cardPaymentsOn } from '@/lib/payments';
import { loadPayoutsReady, payoutsLink } from '@/lib/remote/api';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme';

/**
 * Where a cook connects their bank account. Stripe handles the setup (bank,
 * identity, tax details) on its own pages; until it's done, customers can't
 * order from the kitchen. Shown only when card payments are switched on.
 */
export function PayoutsCard({ userId }: { userId: string }) {
  const [ready, setReady] = useState<boolean | null>(null);
  const [opening, setOpening] = useState(false);

  // Leave the card as it was if the check fails; the next visit checks again.
  const check = () => (supabase ? loadPayoutsReady(supabase, userId).then(setReady, () => undefined) : Promise.resolve());

  useEffect(() => {
    if (!supabase || !cardPaymentsOn) return;
    loadPayoutsReady(supabase, userId).then(setReady, () => undefined);
  }, [userId]);

  if (!cardPaymentsOn || !supabase || ready === null) return null;
  const db = supabase;

  const open = async () => {
    setOpening(true);
    try {
      const { url } = await payoutsLink(db);
      await WebBrowser.openBrowserAsync(url);
      await check();
    } catch (e) {
      notify('Couldn’t open Stripe', e instanceof Error ? e.message : 'Check your connection and try again.');
    } finally {
      setOpening(false);
    }
  };

  return (
    <Group>
      <ListRow
        icon="currency-usd"
        tone={ready ? 'plain' : 'gold'}
        label={ready ? 'Payouts' : 'Set up payouts'}
        detail={
          ready
            ? 'Paid out to your bank by Stripe. See payouts and tax forms.'
            : 'Add your bank with Stripe so customers can order. It takes about 5 minutes.'
        }
        accessibilityLabel={ready ? 'Payouts. Open your Stripe dashboard' : 'Set up payouts so customers can order'}
        onPress={() => {
          if (!opening) void open();
        }}
        trailing={opening ? <ActivityIndicator color={colors.gold} /> : undefined}
      />
    </Group>
  );
}
