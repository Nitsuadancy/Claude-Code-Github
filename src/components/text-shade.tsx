import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';
import { alpha } from '@/lib/tint';

/**
 * A shade for words over a photo. Put it first inside the block of text: it
 * fills the block and fades out above it, so the words stay readable whatever
 * the photo, the phone or the text size. `fade` is how far above the block it
 * reaches and `middle` how dark it is halfway up.
 */
export function TextShade({ bleed = 0, fade = 130, middle = 0.3 }: { bleed?: number; fade?: number; middle?: number }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { top: -fade, left: -bleed, right: -bleed }]}>
      <LinearGradient
        colors={[alpha(colors.bg, 0), alpha(colors.bg, middle), alpha(colors.bg, 0.72)]}
        locations={[0, 0.45, 1]}
        style={{ height: fade }}
      />
      <LinearGradient colors={[alpha(colors.bg, 0.72), alpha(colors.bg, 0.94), colors.bg]} locations={[0, 0.6, 1]} style={{ flex: 1 }} />
    </View>
  );
}
