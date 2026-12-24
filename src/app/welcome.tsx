import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedLogo } from '@/components/animated-logo';
import { FadeIn } from '@/components/motion';
import { PhotoWall } from '@/components/photo-wall';
import { TextShade } from '@/components/text-shade';
import { Body, GoldButton, Heading } from '@/components/ui';
import { useStore } from '@/state/store';
import { colors, fonts, gutter } from '@/theme';
import type { Role } from '@/types';

const WALL = [
  'demo:blood-orange-cake',
  'demo:night-cookies',
  'demo:cherry-pie',
  'demo:country-loaf',
  'demo:ginger-cookies',
  'demo:berry-tart',
  'demo:apple-pie',
  'demo:currant-cakes',
  'demo:butter-loaf',
  'demo:lemon-loaf',
  'demo:coconut-cookies',
  'demo:apple-squares',
  'demo:orange-cookies',
  'demo:apricot-tart',
  'demo:cinnamon-rolls',
];

/** The front door: Manna's food drifting by, and the two ways in. */
export default function Welcome() {
  const { width, height } = useWindowDimensions();
  const logo = Math.min(230, height * 0.26);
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
        colors={['rgba(10,9,8,0.35)', 'rgba(10,9,8,0.3)', 'rgba(10,9,8,0.55)']}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.content}>
        <View style={styles.logo}>
          <AnimatedLogo size={logo} />
        </View>
        <View style={{ gap: 26, paddingBottom: Math.max(insets.bottom, 16) + 8 }}>
          {/* Reaches up behind the logo, so it reads over any photo. */}
          <TextShade bleed={gutter + 4} fade={logo * 1.35} middle={0.66} />
          <FadeIn style={{ gap: 12 }}>
            <Heading size={width < 380 ? 33 : 36} style={styles.title}>
              {'Homemade,\nfrom the kitchen\nnext door'}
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: gutter + 4, gap: 26 },
  // Above the shade that rises behind it.
  logo: { flex: 1, zIndex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  title: { textAlign: 'center', letterSpacing: -1.6 },
  body: { textAlign: 'center', fontSize: 17, lineHeight: 25, color: colors.text },
  grow: { alignItems: 'center', paddingVertical: 10 },
  growText: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted },
});
