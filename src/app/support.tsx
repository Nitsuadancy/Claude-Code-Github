import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Group } from '@/components/list';
import { Page } from '@/components/page';
import { GoldButton } from '@/components/ui';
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
    a: 'Download Manna, choose “Sell what I cook” and set up your kitchen: your menu, photos, a food handler card and an ID. Our team checks it, usually within a day.',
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
  // One answer open at a time, starting with the most common question.
  const [open, setOpen] = useState(0);
  return (
    <Page
      title="How can we help?"
      intro="Write to us and a real person answers, usually within a day."
      ambient="demo:country-loaf"
      contentStyle={{ gap: 26 }}>
      <GoldButton
        title={`Email ${LEGAL_CONTACT}`}
        icon="email-outline"
        onPress={() => void Linking.openURL(`mailto:${LEGAL_CONTACT}`)}
      />
      <Group title="Common questions">
        {FAQ.map((item, i) => (
          <Pressable
            key={item.q}
            accessibilityRole="button"
            accessibilityState={{ expanded: open === i }}
            onPress={() => setOpen(open === i ? -1 : i)}
            style={styles.item}>
            <View style={styles.question}>
              <Text style={styles.q}>{item.q}</Text>
              <Icon name={open === i ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
            </View>
            {open === i ? <Text style={styles.a}>{item.a}</Text> : null}
          </Pressable>
        ))}
      </Group>
    </Page>
  );
}

const styles = StyleSheet.create({
  item: { paddingHorizontal: spacing.md, paddingVertical: 17, gap: 10 },
  question: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  q: { flex: 1, fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.3, color: colors.ivory },
  a: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.text, paddingRight: 24 },
});
