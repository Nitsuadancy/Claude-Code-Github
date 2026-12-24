import { Pressable, StyleSheet, Text, View } from 'react-native';

import * as haptics from '@/lib/haptics';
import { remainingToday } from '@/lib/limits';
import { formatCents } from '@/lib/money';
import { colors, fonts, spacing } from '@/theme';
import type { Order, Restaurant } from '@/types';

import { Photo } from './photo';
import { Heading, Toggle } from './ui';

/**
 * The chef's daily controls: what's left of each dish today, and a switch to
 * take a dish off the menu (sold out, or not baking today) without editing it.
 */
export function TodayMenu({
  restaurant,
  orders,
  onMenuChange,
  onEdit,
  day,
}: {
  restaurant: Restaurant;
  orders: Order[];
  /** The day limits count toward, e.g. the next bake day. Today when unset. */
  day?: { date: Date; label: string };
  /** Receives the whole menu with one dish switched on or off. */
  onMenuChange: (menu: Restaurant['menu']) => void;
  onEdit: () => void;
}) {
  const cookDay = day?.date ?? new Date();
  // "Today" / "Tomorrow" read as plain words mid-sentence: "6 left for today".
  const when = /^(Today|Tomorrow)$/.test(day?.label ?? '') ? day!.label.toLowerCase() : (day?.label ?? 'today');
  const setAvailable = (id: string, available: boolean) => {
    haptics.tap();
    onMenuChange(restaurant.menu.map((m) => (m.id === id ? { ...m, available } : m)));
  };
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Heading size={24}>{day ? `Menu for ${when}` : 'Today’s menu'}</Heading>
        <Pressable accessibilityRole="button" onPress={onEdit} hitSlop={10}>
          <Text style={styles.edit}>Edit menu</Text>
        </Pressable>
      </View>
      {restaurant.menu.map((item, i) => {
        const left = remainingToday(item, orders, restaurant.id, cookDay);
        const status = !item.available
          ? `Off for ${when}`
          : left === null
            ? 'No daily limit'
            : left === 0
              ? `Sold out for ${when}`
              : `${left} left for ${when}`;
        return (
          <View key={item.id} style={[styles.row, i > 0 && styles.rowRule]}>
            {item.photoUri ? (
              <Photo uri={item.photoUri} size="thumb" style={[styles.photo, !item.available && { opacity: 0.4 }]} />
            ) : (
              <View style={[styles.photo, styles.noPhoto]}>
                <Text style={styles.initial}>{item.name.charAt(0)}</Text>
              </View>
            )}
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.name, !item.available && { color: colors.textMuted }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.status, left === 0 && item.available && { color: colors.gold }]}>
                {formatCents(item.priceCents)} · {status}
              </Text>
            </View>
            <Toggle
              accessibilityLabel={`${item.name}: ${item.available ? 'on the menu today' : 'off today'}`}
              value={item.available}
              onValueChange={(on) => setAvailable(item.id, on)}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 2 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing.sm },
  edit: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 11 },
  rowRule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  photo: { width: 58, height: 58, borderRadius: 17 },
  noPhoto: { backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.display, fontSize: 22, color: colors.gold },
  name: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.ivory },
  status: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
});
