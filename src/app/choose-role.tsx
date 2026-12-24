import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { FadeIn, PressableScale } from '@/components/motion';
import { Page } from '@/components/page';
import { Photo } from '@/components/photo';
import * as haptics from '@/lib/haptics';
import { resetTo } from '@/lib/navigation';
import { useStore } from '@/state/store';
import { colors, fonts, radius } from '@/theme';
import type { Role } from '@/types';

type Choice = Role | 'grower';

const OPTIONS: { role: Choice; title: string; body: string; photo: string }[] = [
  {
    role: 'foodie',
    title: 'Foodie',
    body: 'Order from home cooks in your neighborhood and pick up nearby.',
    photo: 'demo:cinnamon-rolls',
  },
  {
    role: 'chef',
    title: 'Culinary Entrepreneur',
    body: 'Turn your kitchen into a storefront. Your menu, your hours, free to join.',
    photo: 'demo:country-loaf',
  },
  {
    role: 'grower',
    title: 'Farmer or Artisan',
    body: 'Sell farm-direct to neighbors and home cooks. Manna Mart opens soon.',
    photo: 'demo:apricot-jam',
  },
];

/** For anyone who arrives without picking a side yet, such as a cook opening an invite link. */
export default function ChooseRole() {
  const { state, dispatch } = useStore();

  const choose = (role: Choice) => {
    haptics.tap();
    if (role === 'grower') {
      router.push('/grow');
      return;
    }
    dispatch({ type: 'chooseRole', role });
    // Customers browse first and sign in when they order; cooks sign in to set up their kitchen.
    if (state.user) resetTo('/');
    else if (role === 'foodie') resetTo(state.guest?.zip ? '/foodie' : '/location');
    else resetTo('/login');
  };

  return (
    <Page title="How will you join the table?" back={false} contentStyle={{ gap: 14 }}>
      {OPTIONS.map((o, i) => (
        <FadeIn key={o.role} index={i}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={`${o.title}. ${o.body}`}
            onPress={() => choose(o.role)}
            scaleTo={0.98}
            style={styles.card}>
            <Photo uri={o.photo} size="full" style={StyleSheet.absoluteFill} />
            <LinearGradient
              colors={['rgba(10,9,8,0.05)', 'rgba(10,9,8,0.9)']}
              locations={[0.15, 0.95]}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.text}>
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={styles.title}>{o.title}</Text>
                <Text style={styles.body}>{o.body}</Text>
              </View>
              <View style={styles.go}>
                <Icon name="arrow-right" size={21} color={colors.ink} />
              </View>
            </View>
          </PressableScale>
        </FadeIn>
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  card: { height: 214, borderRadius: radius.xl, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: colors.surface },
  text: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, padding: 20 },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 31, letterSpacing: -1, color: colors.ivory },
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: 'rgba(247,244,238,0.86)' },
  go: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ivory, alignItems: 'center', justifyContent: 'center' },
});
