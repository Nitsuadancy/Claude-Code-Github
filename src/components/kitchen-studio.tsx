import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { accentColor } from '@/data/accents';
import { pickImages } from '@/lib/images';
import { colors, fonts, radius } from '@/theme';
import type { Restaurant } from '@/types';

import { PhotoButton } from './form-bits';
import { Icon } from './icon';
import { Photo } from './photo';
import { Rays } from './ui';

const MAX_COVERS = 3;

/**
 * The cook's page coming together: their cover, name, logo and color at full
 * size, changing as they type, with the three cover photos right below.
 */
export function KitchenStudio({ draft, onCovers }: { draft: Restaurant; onCovers: (uris: string[]) => void }) {
  const cover = draft.coverUris[0];
  const add = async () => {
    const uris = await pickImages(MAX_COVERS - draft.coverUris.length);
    if (uris.length) onCovers([...draft.coverUris, ...uris].slice(0, MAX_COVERS));
  };
  const accent = accentColor(draft.accent);
  const name = draft.name.trim();
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.stage}>
        {cover ? (
          <Photo uri={cover} size="full" style={StyleSheet.absoluteFill} />
        ) : (
          <>
            <Rays size={460} opacity={0.35} style={{ top: -268 }} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add your first cover photo"
              onPress={() => void add()}
              style={({ pressed }) => [styles.empty, pressed && { opacity: 0.7 }]}>
              <View style={styles.emptyIcon}>
                <Icon name="camera-plus-outline" size={30} color={colors.onGold} />
              </View>
              <Text style={styles.emptyText}>Add your best food photo</Text>
            </Pressable>
          </>
        )}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(10,9,8,0)', 'rgba(10,9,8,0.35)', 'rgba(10,9,8,0.88)']}
          locations={[0.35, 0.6, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View
          pointerEvents="none"
          style={styles.caption}
          accessible
          accessibilityLabel={`Live preview: ${name || 'Your kitchen'}. ${draft.tagline ?? ''}`}>
          {draft.logoUri ? <Photo uri={draft.logoUri} size="thumb" style={styles.logo} /> : null}
          <Text style={[styles.name, !name && { color: 'rgba(247,244,238,0.5)' }]} numberOfLines={2} maxFontSizeMultiplier={1.2}>
            {name || 'Your kitchen'}
          </Text>
          {draft.tagline ? (
            <Text style={[styles.tagline, { color: accent }]} numberOfLines={2} maxFontSizeMultiplier={1.2}>
              {draft.tagline}
            </Text>
          ) : null}
        </View>
      </View>
      {cover ? (
        <View style={styles.slots}>
          {Array.from({ length: MAX_COVERS }, (_, i) => {
            const uri = draft.coverUris[i];
            if (!uri) {
              return (
                <Pressable
                  key={`empty-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel="Add a cover photo"
                  onPress={() => void add()}
                  style={({ pressed }) => [styles.slot, styles.slotEmpty, pressed && { opacity: 0.7 }]}>
                  <Icon name="plus" size={24} color={colors.gold} />
                </Pressable>
              );
            }
            return (
              <View key={uri} style={styles.slot}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={i === 0 ? 'Cover photo, shown first' : 'Show this photo first'}
                  disabled={i === 0}
                  onPress={() => onCovers([uri, ...draft.coverUris.filter((u) => u !== uri)])}
                  style={StyleSheet.absoluteFill}>
                  <Photo uri={uri} size="thumb" style={StyleSheet.absoluteFill} />
                </Pressable>
                {i === 0 ? <View pointerEvents="none" style={[styles.first, { borderColor: accent }]} /> : null}
                <PhotoButton
                  icon="close"
                  label="Remove picture"
                  size={28}
                  style={{ top: 6, right: 6 }}
                  onPress={() => onCovers(draft.coverUris.filter((u) => u !== uri))}
                />
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { aspectRatio: 1, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: '#1E150B', justifyContent: 'flex-end' },
  empty: { position: 'absolute', left: 0, right: 0, top: '27%', alignItems: 'center', gap: 14 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  emptyText: { fontFamily: fonts.semibold, fontSize: 18, letterSpacing: -0.4, color: colors.ivory },
  caption: { padding: 22, gap: 6 },
  logo: { width: 56, height: 56, borderRadius: 18 },
  name: { fontFamily: fonts.display, fontSize: 38, lineHeight: 41, letterSpacing: -1.5, color: colors.ivory, marginTop: 6 },
  tagline: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 23, letterSpacing: -0.3 },
  slots: { flexDirection: 'row', gap: 10 },
  slot: { flex: 1, aspectRatio: 1.15, borderRadius: 20, overflow: 'hidden' },
  slotEmpty: { backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' },
  first: { ...StyleSheet.absoluteFill, borderWidth: 2.5, borderRadius: 20 },
});
