import * as Sharing from 'expo-sharing';
import { type ComponentRef, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { FormSection } from '@/components/form-bits';
import { Page } from '@/components/page';
import { StoryCard } from '@/components/story-card';
import { GoldButton } from '@/components/ui';
import { notify } from '@/lib/alert';
import * as haptics from '@/lib/haptics';
import { kitchenShareMessage } from '@/lib/menu';
import { shareKitchen } from '@/lib/share';
import { useMyRestaurant, useStore } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

const TIPS = [
  'Post it to your Story and add a link sticker with your kitchen link.',
  'Pin it as a Story highlight called “Order”.',
  'Print the QR code for your market table or front door.',
];

/** Turns a chef's kitchen into a ready-to-post Instagram Story, so their followers order on Manna. */
export default function ShareKitchen() {
  const restaurant = useMyRestaurant();
  const { dispatch } = useStore();
  const { width } = useWindowDimensions();
  const card = useRef<ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);
  if (!restaurant) return null;

  const { url } = kitchenShareMessage(restaurant.name, restaurant.chefName, restaurant.id);
  const cardWidth = Math.min(width - spacing.lg * 2 - 40, 300);

  const shareImage = async () => {
    setBusy(true);
    try {
      // view-shot's types predate React Native's new element type.
      const uri = await captureRef(card as Parameters<typeof captureRef>[0], { format: 'png', quality: 1, width: 1080, height: 1920 });
      if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing unavailable');
      haptics.success();
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: `${restaurant.name} on Manna`, UTI: 'public.png' });
      dispatch({ type: 'markShared', step: 'story' });
    } catch {
      notify('Open Manna on your phone', 'Saving the Story image works in the Manna app on your phone. You can still share your link.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page
      title="Bring your followers"
      intro="They’re your first customers. Share this Story and they can order from you, paid upfront, with a pickup time and no back-and-forth in your DMs."
      ambient={restaurant.coverUris[0]}
      contentStyle={{ gap: 40 }}
      footer={<GoldButton title="Share Story image" icon="export-variant" loading={busy} onPress={shareImage} />}>
      <View style={styles.preview}>
        <View style={styles.card}>
          <StoryCard ref={card} restaurant={restaurant} url={url} width={cardWidth} />
        </View>
      </View>

      <GoldButton
        title="Share my kitchen link"
        variant="outline"
        onPress={() => {
          dispatch({ type: 'markShared', step: 'link' });
          void shareKitchen(restaurant);
        }}
      />

      <FormSection title="Make it work harder">
        <View style={{ gap: 18 }}>
          {TIPS.map((t, i) => (
            <View key={t} style={styles.tip}>
              <Text style={styles.tipNo}>{i + 1}</Text>
              <Text style={styles.tipText}>{t}</Text>
            </View>
          ))}
        </View>
      </FormSection>
    </Page>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center' },
  card: { boxShadow: '0 24px 60px rgba(0,0,0,0.55)', borderRadius: 24 },
  tip: { flexDirection: 'row', gap: 16, alignItems: 'baseline' },
  tipNo: { fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.8, color: colors.gold, width: 18 },
  tipText: { flex: 1, fontFamily: fonts.medium, fontSize: 17, lineHeight: 24, letterSpacing: -0.2, color: colors.text },
});
