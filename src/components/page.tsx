import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentRef, ReactElement, ReactNode, Ref } from 'react';
import { useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  type RefreshControlProps,
  type ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, gutter, spacing } from '@/theme';

import { Ambient } from './material';
import { NATIVE_DRIVER } from './motion';
import { BackButton, Body, Eyebrow, Heading } from './ui';

/** Space the floating bar takes below the status bar. */
export const PAGE_BAR = 60;

/**
 * The frame most screens share: a floating back button, a large title that
 * shrinks into the bar as you scroll, and an optional pinned footer. Pass
 * `ambient` to light the page with a photo.
 */
export function Page({
  title,
  eyebrow,
  intro,
  children,
  footer,
  right,
  back = true,
  onBack,
  ambient,
  header,
  refreshControl,
  scrollRef,
  contentStyle,
}: {
  title: string;
  eyebrow?: string;
  /** A sentence or two under the title. */
  intro?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Buttons on the right of the bar. */
  right?: ReactNode;
  /** Tabs have no back button. */
  back?: boolean;
  onBack?: () => void;
  ambient?: string;
  /** Replaces the large title, for screens that open on something else. */
  header?: ReactNode;
  refreshControl?: ReactElement<RefreshControlProps>;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  const [scrollY] = useState(() => new Animated.Value(0));
  const barHeight = insets.top + PAGE_BAR;
  // The small title takes over once the large one has scrolled under the bar.
  const shown = scrollY.interpolate({ inputRange: [28, 64], outputRange: [0, 1], extrapolate: 'clamp' });
  return (
    <View style={styles.root}>
      <Ambient uri={ambient} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Animated.ScrollView
          ref={scrollRef as never}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
          scrollEventThrottle={16}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: NATIVE_DRIVER })}
          contentContainerStyle={[
            styles.content,
            { paddingTop: (back || right ? barHeight : insets.top) + spacing.md, paddingBottom: (footer ? 0 : insets.bottom) + spacing.xl },
            contentStyle,
          ]}>
          {header ?? (
            <View style={styles.titleBlock}>
              {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
              <Heading size={34}>{title}</Heading>
              {intro ? (
                <Body muted style={styles.intro}>
                  {intro}
                </Body>
              ) : null}
            </View>
          )}
          {children}
        </Animated.ScrollView>
        {footer ? (
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.md) }]}>
            <LinearGradient colors={['rgba(10,9,8,0)', colors.bg]} style={styles.footerFade} pointerEvents="none" />
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
      <Animated.View pointerEvents="none" style={[styles.barBg, { height: barHeight, opacity: shown }]}>
        <Text accessible={false} style={[styles.barTitle, { marginTop: insets.top }]} numberOfLines={1}>
          {title.replace('\n', ' ')}
        </Text>
      </Animated.View>
      <View pointerEvents="box-none" style={[styles.bar, { top: insets.top, height: PAGE_BAR }]}>
        {back ? <BackButton onPress={onBack} /> : <View />}
        {right ? <View style={styles.right}>{right}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: gutter, gap: spacing.md },
  titleBlock: { gap: 6, marginBottom: spacing.sm },
  intro: { fontSize: 16, lineHeight: 24 },
  bar: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  right: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  barBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 72,
    backgroundColor: colors.bg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  barTitle: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.ivory },
  footer: { paddingHorizontal: gutter, paddingTop: spacing.sm, backgroundColor: colors.bg },
  footerFade: { position: 'absolute', left: 0, right: 0, top: -32, height: 32 },
});
