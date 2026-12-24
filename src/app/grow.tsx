import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Page } from '@/components/page';
import { Photo } from '@/components/photo';
import { GoldButton, TextField } from '@/components/ui';
import { LAUNCH_CITY } from '@/data/neighborhoods';
import * as haptics from '@/lib/haptics';
import { isValidContact, newId } from '@/lib/validation';
import { useFieldErrors } from '@/lib/use-field-errors';
import { useStore } from '@/state/store';
import { colors, fonts, radius } from '@/theme';

const PROMISES = [
  'Sell farm-direct to neighbors and to Manna’s home cooks',
  'Weekly payouts straight to your bank',
  'Set your own quantities, prices and pickup spots',
];

/**
 * Manna Mart isn't open yet. Farmers and artisans join a waitlist so the team
 * can line up growers before home cooks start buying ingredients in the app.
 */
export default function GrowWaitlist() {
  const { state, dispatch } = useStore();
  const [businessName, setBusinessName] = useState('');
  const [offering, setOffering] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [contact, setContact] = useState('');
  const { errors, setErrors, clear } = useFieldErrors<'businessName' | 'offering' | 'contact'>();
  const joined = state.growerApplication;

  const submit = () => {
    const next: Partial<Record<'businessName' | 'offering' | 'contact', string>> = {};
    if (!businessName.trim()) next.businessName = 'Add your farm or business name.';
    if (!offering.trim()) next.offering = 'Tell us what you grow or make.';
    if (!isValidContact(contact)) next.contact = 'Enter a mobile number or email.';
    setErrors(next);
    if (Object.keys(next).length) return;
    haptics.success();
    // Kept on the device until the backend is connected; see grower_waitlist in Supabase.
    dispatch({
      type: 'joinGrowerWaitlist',
      application: {
        id: newId('grower'),
        businessName: businessName.trim(),
        offering: offering.trim().slice(0, 280),
        neighborhood: neighborhood.trim(),
        contact: contact.trim(),
        createdAt: new Date().toISOString(),
      },
    });
  };

  if (joined) {
    return (
      <Page
        title="You’re on the list"
        intro={`Thank you, ${joined.businessName}. We’ll reach out at ${joined.contact} before Manna Mart opens in ${LAUNCH_CITY}.`}
        ambient="demo:apricot-jam"
        footer={<GoldButton title="Explore Manna as a Foodie" onPress={() => router.replace('/choose-role')} />}>
        <Photo uri="demo:apricot-jam" size="full" style={styles.photo} />
      </Page>
    );
  }

  return (
    <Page
      title="Manna Mart is coming"
      intro="Farmers and artisans will sell straight to neighbors and to the home cooks who need their eggs, honey, fruit and flour."
      ambient="demo:apricot-jam"
      contentStyle={{ gap: 26 }}
      footer={<GoldButton title="Join the waitlist" onPress={submit} />}>
      <Photo uri="demo:apricot-jam" size="full" style={styles.photo} />
      <View style={{ gap: 14 }}>
        {PROMISES.map((p) => (
          <View key={p} style={styles.promise}>
            <Icon name="check" size={20} color={colors.gold} />
            <Text style={styles.promiseText}>{p}</Text>
          </View>
        ))}
      </View>
          <View style={{ gap: 12 }}>
            <TextField
              label="Farm or business name"
              placeholder="Lake Ivanhoe Honey"
              icon="storefront-outline"
              value={businessName}
              onChangeText={(t) => {
                setBusinessName(t);
                clear('businessName');
              }}
              error={errors.businessName}
            />
            <TextField
              label="What you grow or make"
              placeholder="Raw wildflower honey, beeswax candles, seasonal citrus…"
              multiline
              maxLength={280}
              value={offering}
              onChangeText={(t) => {
                setOffering(t);
                clear('offering');
              }}
              error={errors.offering}
            />
            <TextField
              label="Neighborhood or town (optional)"
              placeholder="Apopka, Winter Garden, College Park…"
              icon="map-marker-outline"
              value={neighborhood}
              onChangeText={setNeighborhood}
            />
            <TextField
              label="Mobile number or email"
              placeholder="So we can reach you"
              icon="email-outline"
              autoCapitalize="none"
              keyboardType="email-address"
              value={contact}
              onChangeText={(t) => {
                setContact(t);
                clear('contact');
              }}
              error={errors.contact}
            />
          </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 230, borderRadius: radius.xl },
  promise: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  promiseText: { flex: 1, fontFamily: fonts.medium, fontSize: 17, lineHeight: 23, letterSpacing: -0.2, color: colors.ivory },
});
