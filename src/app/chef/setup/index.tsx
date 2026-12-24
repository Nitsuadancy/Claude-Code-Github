import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Paper } from '@/components/material';
import { Page, PAGE_BAR } from '@/components/page';
import { Photo } from '@/components/photo';
import { Body, Heading } from '@/components/ui';
import { completedSteps, currentStep, SETUP_STEPS, type SetupStep } from '@/lib/setup';
import { useMyRestaurant } from '@/state/store';
import { colors, fonts, gutter, radius, spacing } from '@/theme';

type SetupRoute =
  | '/chef/setup/information'
  | '/chef/setup/documents'
  | '/chef/setup/menu'
  | '/chef/setup/preview';

const STEP_INFO: Record<SetupStep, { route: SetupRoute; blurb: string }> = {
  information: { route: '/chef/setup/information', blurb: 'Name, photos, your story, pickup area and hours.' },
  documents: { route: '/chef/setup/documents', blurb: 'Your food handler certificate and ID.' },
  menu: { route: '/chef/setup/menu', blurb: 'Your signature dishes and prices.' },
  preview: { route: '/chef/setup/preview', blurb: 'See your kitchen as customers will, then open it.' },
};

/** "Let's set up your kitchen": the four steps to opening, as a checklist on the counter. */
export default function SetupOverview() {
  const restaurant = useMyRestaurant();
  const done = completedSteps(restaurant);
  const current = currentStep(restaurant);
  const completed = SETUP_STEPS.filter((s) => done[s.key]).length;

  const insets = useSafeAreaInsets();
  const title = restaurant?.name.trim() ? `Let’s open ${restaurant.name.trim()}` : 'Let’s set up\nyour kitchen';
  // Their own cover once they've added one; until then, shelves of someone's morning bake.
  const cover = restaurant?.coverUris[0] ?? 'demo:bread-shelves';

  return (
    <Page
      title={title}
      header={
        <View style={[styles.hero, { marginTop: -(insets.top + PAGE_BAR + spacing.md), paddingTop: insets.top + 210 }]}>
          <Photo uri={cover} size="full" style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={['rgba(10,9,8,0.4)', 'rgba(10,9,8,0)', 'rgba(10,9,8,0.72)', colors.bg]}
            locations={[0, 0.3, 0.72, 1]}
            style={StyleSheet.absoluteFill}
          />
          <Heading size={40} style={{ letterSpacing: -1.6 }}>
            {title}
          </Heading>
          <Body style={styles.intro}>Four steps. Your work saves as you go, so take your time and make it yours.</Body>
        </View>
      }
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/choose-role'))}
      contentStyle={{ gap: 26 }}>
      <Paper
        sections={[
          <View key="top" style={styles.top}>
            <Text style={styles.title} accessibilityRole="header">
              Opening checklist
            </Text>
            <Text style={styles.count}>
              {completed} of {SETUP_STEPS.length}
            </Text>
          </View>,
          ...SETUP_STEPS.map((step, i) => {
            const isCurrent = step.key === current;
            const isDone = done[step.key];
            const open = () => router.push(STEP_INFO[step.key].route);
            return (
              <View key={step.key} style={{ gap: 16 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    isDone ? `Edit ${step.title}` : isCurrent ? `${step.title}. ${STEP_INFO[step.key].blurb}` : `${step.title}, comes later`
                  }
                  accessibilityState={{ disabled: !isDone && !isCurrent }}
                  disabled={!isDone && !isCurrent}
                  onPress={open}
                  style={({ pressed }) => [styles.step, !isDone && !isCurrent && { opacity: 0.45 }, pressed && { opacity: 0.6 }]}>
                  <View style={[styles.box, isDone && styles.boxDone]}>
                    {isDone ? <Icon name="check" size={20} color={colors.paper} /> : <Text style={styles.number}>{i + 1}</Text>}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    {isDone ? null : <Text style={styles.blurb}>{STEP_INFO[step.key].blurb}</Text>}
                  </View>
                  {isDone ? <Text style={styles.edit}>Edit</Text> : null}
                </Pressable>
                {isCurrent ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={open}
                    style={({ pressed }) => [styles.go, pressed && { opacity: 0.8 }]}>
                    <Text style={styles.goText} maxFontSizeMultiplier={1.2}>
                      {step.key === 'preview' ? 'Review & publish' : completed ? 'Continue' : 'Start'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }),
        ]}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  hero: { marginHorizontal: -gutter, paddingHorizontal: gutter, gap: 8 },
  intro: { fontSize: 17, lineHeight: 25, color: colors.text },
  top: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  title: { fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.8, color: colors.ink },
  count: { fontFamily: fonts.semibold, fontSize: 16, color: colors.inkGold, fontVariant: ['tabular-nums'] },
  step: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  box: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: 'rgba(28,23,18,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxDone: { backgroundColor: colors.ink, borderColor: colors.ink },
  number: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  stepTitle: { fontFamily: fonts.display, fontSize: 20, lineHeight: 25, letterSpacing: -0.6, color: colors.ink },
  blurb: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.inkMuted },
  edit: { fontFamily: fonts.semibold, fontSize: 15, color: colors.inkGold },
  go: { minHeight: 54, borderRadius: radius.pill, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  goText: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.paper },
});
