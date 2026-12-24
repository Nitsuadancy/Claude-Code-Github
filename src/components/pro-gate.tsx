import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { FormScreen } from '@/components/form-screen';
import { Icon, type IconName } from '@/components/icon';
import { GoldButton, Heading, Rays } from '@/components/ui';
import { hasPro } from '@/lib/pro';
import { useMyRestaurant } from '@/state/store';
import { colors, fonts, radius } from '@/theme';
import type { Restaurant } from '@/types';

/** The signed-in cook's kitchen, if it's on Pro right now. */
export function useProKitchen(): { restaurant: Restaurant | undefined; pro: boolean } {
  const restaurant = useMyRestaurant();
  return { restaurant, pro: hasPro(restaurant, new Date()) };
}

/**
 * Shown instead of a Pro tool to cooks without Pro: what the tool does and a
 * way to start Pro. Anything they set up earlier stays saved.
 */
export function ProLocked({ title, icon, pitch }: { title: string; icon: IconName; pitch: string }) {
  return (
    <FormScreen title={title} footer={<GoldButton title="See Manna Pro" chevron onPress={() => router.push('/chef/pro')} />}>
      <View style={styles.locked}>
        {/* The rays burst from behind the icon and stop short of the words. */}
        <Rays size={340} opacity={0.6} style={{ top: -96 }} />
        <View style={styles.icon}>
          <Icon name={icon} size={34} color={colors.onGold} />
        </View>
        <View style={{ gap: 10 }}>
          <Heading size={30}>Part of Manna Pro</Heading>
          <Text style={styles.pitch}>{pitch}</Text>
        </View>
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  locked: { borderRadius: radius.xl, overflow: 'hidden', backgroundColor: '#2A1D0E', padding: 26, paddingTop: 36, gap: 82 },
  icon: { alignSelf: 'center', width: 76, height: 76, borderRadius: 24, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  pitch: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 25, color: 'rgba(247,244,238,0.82)' },
});
