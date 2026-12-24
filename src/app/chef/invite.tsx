import { Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { FormSection } from '@/components/form-bits';
import { FormScreen } from '@/components/form-screen';
import { Group, ListRow } from '@/components/list';
import { Paper } from '@/components/material';
import { Body, GoldButton } from '@/components/ui';
import { notify } from '@/lib/alert';
import * as haptics from '@/lib/haptics';
import { feeFreeUntil } from '@/lib/pricing';
import { formatMonthDay } from '@/lib/orders';
import {
  cookReferralMessage,
  kitchensInvitedBy,
  MAX_CREDIT_MONTHS,
  referralCodeOf,
} from '@/lib/referrals';
import { useAllRestaurants, useMyRestaurant } from '@/state/store';
import { colors, fonts } from '@/theme';

/** Invite other cooks: when a cook opens with your code, you both get a month with no Manna fee. */
export default function InviteCooks() {
  const restaurant = useMyRestaurant();
  const all = useAllRestaurants();
  const { width } = useWindowDimensions();
  if (!restaurant) {
    return (
      <FormScreen title="Invite a cook">
        <Body muted>Open your kitchen first.</Body>
      </FormScreen>
    );
  }
  const code = referralCodeOf(restaurant);
  const joined = kitchensInvitedBy(all, code);
  const now = new Date();
  const until = feeFreeUntil(restaurant);
  const live = restaurant.status === 'live';

  const share = async () => {
    const message = cookReferralMessage(restaurant.name, code);
    haptics.tap();
    try {
      await Share.share({ message, title: 'Open a kitchen on Manna' });
    } catch {
      notify('Your invite', message);
    }
  };

  return (
    <FormScreen
      title="Bring a cook, get a month free"
      intro={`When a cook opens their kitchen with your code, you both get a month with no Manna fee. Months stack, up to ${MAX_CREDIT_MONTHS} ahead.`}
      footer={<GoldButton title="Share your invite" icon="export-variant" onPress={share} />}>
      <Paper
        sections={[
          <View key="code" style={styles.code} accessible accessibilityLabel={`Your invite code: ${code.split('').join(' ')}`}>
            <Text style={styles.codeLabel}>Your invite code</Text>
            <Text style={[styles.codeText, width < 380 && { fontSize: 32 }]} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}>
              {code}
            </Text>
          </View>,
          <Text key="status" style={styles.status}>
            {!live
              ? 'It starts counting once your kitchen is open.'
              : until && until > now
                ? `No Manna fee until ${formatMonthDay(until.toISOString())}`
                : 'Your next invite earns a fee-free month.'}
          </Text>,
        ]}
      />

      {joined.length ? (
        <FormSection title="Opened with your code">
          <Group>
            {joined.map((k) => (
              <ListRow key={k.id} icon="check" tone="gold" label={k.name} detail={k.neighborhood || undefined} />
            ))}
          </Group>
        </FormSection>
      ) : null}

      <FormSection title="Who to invite">
        <View style={{ gap: 14 }}>
          {[
            'The baker you buy from at the farmers market',
            'A friend whose cookies always disappear first',
            'Cooks in your Facebook groups and church kitchen',
            'Anyone selling food through Instagram DMs and Venmo',
          ].map((line) => (
            <Text key={line} style={styles.idea}>
              {line}
            </Text>
          ))}
        </View>
      </FormSection>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  code: { alignItems: 'center', gap: 4, paddingVertical: 18 },
  codeLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.inkMuted },
  codeText: { fontFamily: fonts.display, fontSize: 40, lineHeight: 48, letterSpacing: 0.5, color: colors.ink },
  status: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.inkGold, textAlign: 'center' },
  idea: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 25, letterSpacing: -0.3, color: colors.text },
});
