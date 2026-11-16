import { Linking, StyleSheet, Text, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { Body, GoldButton, SectionTitle } from '@/components/ui';
import { LEGAL_CONTACT } from '@/data/legal';
import { colors, fonts, spacing } from '@/theme';

const FAQ: { q: string; a: string }[] = [
  {
    q: 'Something’s wrong with my order',
    a: 'Open the order in Orders and tap “Need help with this order?”. Our team answers within a day, and we sort it out with the kitchen.',
  },
  {
    q: 'When am I charged?',
    a: 'When you place the order. If the kitchen can’t take it, or you cancel before they accept, you get every cent back.',
  },
  {
    q: 'How do I start selling my food?',
    a: 'Download Manna, choose “Culinary Entrepreneur” and set up your kitchen: your menu, photos, a food handler card and an ID. Our team checks it, usually within a day.',
  },
  {
    q: 'How do cooks get paid?',
    a: 'Through Stripe, straight to your bank. You keep your food price and every tip, less a 5% kitchen fee.',
  },
  {
    q: 'How do I delete my account?',
    a: 'Profile, then Delete account. Your details are removed; past orders stay with the kitchen for their records, without your name.',
  },
];

/** Help and contact, in the app and at eatmanna.app/support (the App Store's support link). */
export default function Support() {
  return (
    <FormScreen title="Help & support">
      <Body muted>Questions, problems or ideas: write to us and a real person answers, usually within a day.</Body>
      <GoldButton title={`Email ${LEGAL_CONTACT}`} onPress={() => void Linking.openURL(`mailto:${LEGAL_CONTACT}`)} />
      <SectionTitle>Common questions</SectionTitle>
      {FAQ.map((item) => (
        <View key={item.q} style={styles.item}>
          <Text style={styles.q}>{item.q}</Text>
          <Text style={styles.a}>{item.a}</Text>
        </View>
      ))}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  item: { gap: 4, paddingBottom: spacing.sm },
  q: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ivory },
  a: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
