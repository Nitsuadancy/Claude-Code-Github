import { StyleSheet, Text, View } from 'react-native';

import { useUnreadMessages } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

/** A quiet "2 new messages" line for order cards. Renders nothing when there's nothing new. */
export function UnreadMessagesLine({ orderId }: { orderId: string }) {
  const unread = useUnreadMessages(orderId);
  if (!unread) return null;
  return (
    <View style={styles.line}>
      <View style={styles.dot} />
      <Text style={styles.lineText}>
        {unread} new {unread === 1 ? 'message' : 'messages'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.gold },
  lineText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.gold },
});
