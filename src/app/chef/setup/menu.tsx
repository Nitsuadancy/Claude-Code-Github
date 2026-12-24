import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { PressableScale } from '@/components/motion';
import { Page } from '@/components/page';
import { Photo } from '@/components/photo';
import { Body, GoldButton, Toggle } from '@/components/ui';
import * as haptics from '@/lib/haptics';
import { moveItem } from '@/lib/menu';
import { formatCents } from '@/lib/money';
import { isMenuComplete } from '@/lib/setup';
import { storedKitchen } from '@/state/reducer';
import { useStore } from '@/state/store';
import { colors, fonts, radius } from '@/theme';
import type { MenuItem } from '@/types';

/** The cook's menu as customers read it: photos first, signature dish on top, each one switchable. */
export default function MenuSetup() {
  const { state, dispatch } = useStore();
  const kitchen = storedKitchen(state);
  const menu = kitchen?.menu ?? [];
  const signatureId = kitchen?.signatureItemId;
  const [arranging, setArranging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const change = (next: MenuItem[], signatureItemId = signatureId) => {
    if (!kitchen) return;
    haptics.tap();
    dispatch({ type: 'saveRestaurant', restaurant: { ...kitchen, menu: next, signatureItemId } });
  };

  const openDish = (id?: string) => {
    setError(null);
    router.push(id ? { pathname: '/chef/setup/dish', params: { id } } : '/chef/setup/dish');
  };

  const done = () => {
    if (!isMenuComplete(kitchen)) {
      setError(menu.length ? 'Switch on at least one dish to continue.' : 'Add at least one dish to continue.');
      return;
    }
    router.back();
  };

  return (
    <Page
      title="Your menu"
      intro={
        menu.length === 0
          ? 'Start with the dish everyone asks you for. Three to six is plenty to open with.'
          : arranging
            ? 'Use the arrows to set the order, and the star to pick your signature dish, shown first.'
            : undefined
      }
      ambient={menu.find((m) => m.id === signatureId)?.photoUri ?? kitchen?.coverUris[0]}
      right={
        menu.length > 1 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setArranging((a) => !a)}
            hitSlop={10}
            style={({ pressed }) => [styles.arrange, pressed && { opacity: 0.6 }]}>
            <Text style={styles.arrangeText} maxFontSizeMultiplier={1.2}>
              {arranging ? 'Finish' : 'Arrange'}
            </Text>
          </Pressable>
        ) : undefined
      }
      footer={
        <View style={{ gap: 12 }}>
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
          <GoldButton title="Done" onPress={done} />
        </View>
      }>
      <PressableScale accessibilityRole="button" accessibilityLabel="Add a dish" onPress={() => openDish()} style={styles.add}>
        <View style={styles.plus}>
          <Icon name="plus" size={24} color={colors.onGold} />
        </View>
        <Text style={styles.addText}>Add a dish</Text>
      </PressableScale>

      {menu.map((item, i) => {
        const signature = item.id === signatureId;
        const first = i === 0;
        const last = i === menu.length - 1;
        return (
          <View key={item.id} style={[styles.item, i > 0 && styles.rule]}>
            <Pressable
              style={({ pressed }) => [styles.open, pressed && { opacity: 0.7 }]}
              onPress={() => openDish(item.id)}
              accessibilityRole="button"
              accessibilityLabel={`Edit ${item.name}`}>
              {item.photoUri ? (
                <Photo uri={item.photoUri} size="thumb" style={[styles.thumb, !item.available && { opacity: 0.4 }]} />
              ) : (
                <View style={[styles.thumb, styles.thumbEmpty]}>
                  <Icon name="camera-plus-outline" size={24} color={colors.gold} />
                </View>
              )}
              <View style={{ flex: 1, gap: 2 }}>
                {signature ? <Text style={styles.signature}>Signature dish</Text> : null}
                <Text style={[styles.name, !item.available && { color: colors.textMuted }]} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.meta} numberOfLines={2}>
                  <Text style={styles.price}>{formatCents(item.priceCents)}</Text>
                  {item.dropOnly ? ' · Drops only' : item.section ? ` · ${item.section}` : ''}
                  {item.dailyLimit !== null ? ` · ${item.dailyLimit} a day` : ''}
                </Text>
              </View>
            </Pressable>
            {arranging ? (
              <View style={styles.tools}>
                <Tool
                  icon={signature ? 'star' : 'star-outline'}
                  label={signature ? `${item.name} is your signature dish` : `Make ${item.name} your signature dish`}
                  on={signature}
                  onPress={() => change(menu, item.id)}
                />
                <Tool
                  icon="chevron-up"
                  label={`Move ${item.name} up`}
                  disabled={first}
                  onPress={() => change(moveItem(menu, i, -1))}
                />
                <Tool
                  icon="chevron-down"
                  label={`Move ${item.name} down`}
                  disabled={last}
                  onPress={() => change(moveItem(menu, i, 1))}
                />
              </View>
            ) : (
              <Toggle
                accessibilityLabel={`${item.name} available`}
                value={item.available}
                onValueChange={(available) => change(menu.map((m) => (m.id === item.id ? { ...m, available } : m)))}
              />
            )}
          </View>
        );
      })}
      {menu.length ? (
        <Body muted style={styles.tip}>
          Tap a dish to edit it. Switch one off when it’s sold out or you’re not making it.
        </Body>
      ) : null}
    </Page>
  );
}

function Tool({
  icon,
  label,
  on,
  disabled,
  onPress,
}: {
  icon: 'star' | 'star-outline' | 'chevron-up' | 'chevron-down';
  label: string;
  on?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [styles.tool, disabled && { opacity: 0.3 }, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} size={21} color={on ? colors.goldBright : colors.ivory} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  arrange: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  arrangeText: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.goldBright },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 14,
    marginBottom: 8,
    borderRadius: radius.lg,
    backgroundColor: colors.veil,
  },
  plus: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  addText: { fontFamily: fonts.display, fontSize: 19, letterSpacing: -0.5, color: colors.ivory },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 14 },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,246,232,0.13)' },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 15 },
  thumb: { width: 80, height: 80, borderRadius: 22 },
  thumbEmpty: { backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' },
  signature: { fontFamily: fonts.semibold, fontSize: 13, color: colors.gold },
  name: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 22, letterSpacing: -0.4, color: colors.ivory },
  meta: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.textMuted },
  price: { fontFamily: fonts.semibold, color: colors.text },
  tools: { flexDirection: 'row', gap: 4 },
  tool: { width: 38, height: 44, borderRadius: 14, backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' },
  tip: { fontSize: 15, lineHeight: 21, marginTop: 8 },
  error: { fontFamily: fonts.medium, color: colors.danger, fontSize: 15, textAlign: 'center' },
});
