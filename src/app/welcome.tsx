import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedLogo } from '@/components/animated-logo';
import { FadeIn } from '@/components/motion';
import { PhotoWall } from '@/components/photo-wall';
import { Body, GoldButton, Heading } from '@/components/ui';
import { useStore } from '@/state/store';
import { colors, fonts, gutter } from '@/theme';
import type { Role } from '@/types';

const WALL = [
  'demo:cinnamon-rolls',
  'demo:country-loaf',
  'demo:peach-cobbler',
  'demo:conchas',
  'demo:olive-oil-cake',
  'demo:apricot-jam',
  'demo:brownies',
  'demo:pound-cake',
  'demo:biscuits',
  'demo:cookies',
  'demo:granola',
  'demo:banana-bread',
];

/** The front door: Manna's food drifting by, and the two ways in. */
export default function Welcome() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { dispatch } = useStore();

  const start = (role: Role) => {
    dispatch({ type: 'completeWelcome' });
    dispatch({ type: 'chooseRole', role });
    // Customers look around first and sign in when they order; cooks sign in to set up their kitchen.
    router.push(role === 'foodie' ? '/location' : '/login');
  };

  return (
    <View style={styles.root}>
      <PhotoWall photos={WALL} />
      <LinearGradient
        colors={['rgba(10,9,8,0.35)', 'rgba(10,9,8,0.3)', 'rgba(10,9,8,0.93)', colors.bg]}
        locations={[0, 0.25, 0.6, 0.76]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
        <View style={styles.logo}>
          <AnimatedLogo size={Math.min(230, height * 0.26)} />
        </View>
        <FadeIn style={{ gap: 12 }}>
          <Heading size={height < 700 ? 34 : 39} style={styles.title}>
            Homemade, from the kitchen next door
          </Heading>
          <Body style={styles.body}>
            Breads, sweets and home-cooked plates from neighbors who love to cook. Order ahead, pick up nearby.
          </Body>
        </FadeIn>
        <View style={{ gap: 10 }}>
          <GoldButton title="Find food near me" onPress={() => start('foodie')} />
          <GoldButton title="Sell what I cook" variant="outline" onPress={() => start('chef')} />
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              dispatch({ type: 'completeWelcome' });
              router.push('/grow');
            }}
            hitSlop={6}
            style={({ pressed }) => [styles.grow, pressed && { opacity: 0.6 }]}>
            <Text style={styles.growText}>
              Farmer or artisan? <Text style={{ color: colors.gold }}>Join the waitlist</Text>
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: gutter + 4, gap: 26 },
  logo: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  title: { textAlign: 'center', letterSpacing: -1.6 },
  body: { textAlign: 'center', fontSize: 17, lineHeight: 25, color: colors.text },
  grow: { alignItems: 'center', paddingVertical: 10 },
  growText: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted },
});
