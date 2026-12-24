import { StyleSheet, View } from 'react-native';

import { endedWithoutSale, ORDER_PROGRESS, ORDER_STATUS_LABEL } from '@/lib/orders';
import { colors } from '@/theme';
import type { Order } from '@/types';

/** Gold segments across placed, accepted, preparing, ready and picked up. */
export function OrderProgress({ order }: { order: Order }) {
  if (endedWithoutSale(order.status)) return null;
  const step = ORDER_PROGRESS.indexOf(order.status);
  return (
    <View
      style={styles.progress}
      accessibilityLabel={`Step ${step + 1} of ${ORDER_PROGRESS.length}: ${ORDER_STATUS_LABEL[order.status]}`}>
      {ORDER_PROGRESS.map((s, i) => (
        <View key={s} style={[styles.segment, i <= step && { backgroundColor: colors.goldBright }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(247,244,238,0.22)' },
});
