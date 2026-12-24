import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Reanimated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import * as haptics from '@/lib/haptics';
import { colors, fonts, radius, shadow, spacing } from '@/theme';

import type { IconName } from './ui';
import { Icon } from './icon';
import { Glass } from './material';
import { Pop } from './motion';

const TAB_META: Record<string, { label: string; icon: IconName; activeIcon: IconName }> = {
  index: { label: 'Discover', icon: 'compass-outline', activeIcon: 'compass' },
  orders: { label: 'Orders', icon: 'receipt-text-outline', activeIcon: 'receipt-text' },
  cart: { label: 'Cart', icon: 'shopping-outline', activeIcon: 'shopping' },
  profile: { label: 'Profile', icon: 'account-outline', activeIcon: 'account' },
};

const BAR_HEIGHT = 64;
const INSET = 5;

/** Height the floating bar and its margin take, so screens can pad their scroll content. */
export const TAB_BAR_SPACE = 120;

/**
 * A glass capsule floating over the page. A soft highlight slides to the
 * current tab. `above` sits on top of the bar: the order on its way, or the cart.
 */
export function MannaTabBar({
  state,
  emitter,
  navigateToTab,
  badges = {},
  above,
}: BottomTabBarProps & { badges?: Record<string, number>; above?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const tabs = state.routes.filter((r) => TAB_META[r.name]);
  const current = Math.max(0, tabs.findIndex((r) => r.key === state.routes[state.index]?.key));
  const slot = width ? (width - INSET * 2) / tabs.length : 0;
  const position = useSharedValue(current);
  useEffect(() => {
    position.set(reduce ? current : withSpring(current, { damping: 22, stiffness: 260 }));
  }, [current, position, reduce]);
  const highlight = useAnimatedStyle(() => ({ transform: [{ translateX: position.get() * slot }] }));

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom - 6, spacing.md) }]}>
      {/* Content dims as it slides under the bar, so the labels always read. */}
      <LinearGradient colors={['rgba(10,9,8,0)', 'rgba(10,9,8,0.92)']} style={StyleSheet.absoluteFill} pointerEvents="none" />
      {above ? <View style={styles.above}>{above}</View> : null}
      <View style={styles.lift} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Glass style={styles.bar} round={BAR_HEIGHT / 2} intensity={50}>
          {slot ? <Reanimated.View style={[styles.highlight, { width: slot }, highlight]} /> : null}
          {tabs.map((route, index) => {
            const meta = TAB_META[route.name];
            const focused = current === index;
            const badge = badges[route.name] ?? 0;
            const color = focused ? colors.ivory : colors.textMuted;
            const onPress = () => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                haptics.tap();
                navigateToTab(route.key);
              }
            };
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={badge ? `${meta.label}, ${badge} items` : meta.label}
                onPress={onPress}
                style={styles.item}>
                <Pop trigger={badge} to={1.2}>
                  <Icon name={focused ? meta.activeIcon : meta.icon} size={21} color={color} />
                  {badge > 0 ? (
                    <View style={styles.badge}>
                      <Text maxFontSizeMultiplier={1} style={styles.badgeText}>
                        {badge > 9 ? '9+' : badge}
                      </Text>
                    </View>
                  ) : null}
                </Pop>
                <Text maxFontSizeMultiplier={1.15} style={[styles.label, { color }]}>
                  {meta.label}
                </Text>
              </Pressable>
            );
          })}
        </Glass>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: spacing.lg, paddingHorizontal: spacing.md },
  above: { marginBottom: spacing.sm },
  lift: { ...shadow, borderRadius: BAR_HEIGHT / 2 },
  bar: { flexDirection: 'row', alignItems: 'center', height: BAR_HEIGHT, padding: INSET - 1 },
  highlight: {
    position: 'absolute',
    left: INSET - 1,
    top: INSET - 1,
    bottom: INSET - 1,
    borderRadius: BAR_HEIGHT / 2,
    backgroundColor: colors.veilStrong,
  },
  item: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: -0.1 },
  badge: {
    position: 'absolute',
    top: -5,
    right: -11,
    minWidth: 17,
    height: 17,
    borderRadius: radius.pill,
    paddingHorizontal: 4,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.onGold, fontSize: 10, lineHeight: 13, fontFamily: fonts.bold },
});
