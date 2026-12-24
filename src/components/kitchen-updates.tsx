import { StyleSheet, Text, View } from 'react-native';

import { formatClock } from '@/lib/orders';
import { colors, fonts, radius, spacing } from '@/theme';
import type { OrderUpdate } from '@/types';

import { ChefAvatar } from './chef';
import { FadeIn } from './motion';
import { Photo } from './photo';

/** The cook's updates on an order, newest first, as messages with their photos: a short story of the bake. */
export function KitchenUpdates({
  updates,
  chefName,
  chefPhotoUri,
}: {
  updates: OrderUpdate[];
  chefName: string;
  chefPhotoUri?: string;
}) {
  if (!updates.length) return null;
  const newestFirst = [...updates].reverse();
  return (
    <View style={styles.wrap}>
      {newestFirst.map((u, i) => (
        <FadeIn key={u.id} index={i} style={styles.row}>
          {/* The cook's face sits by the latest one, like a message thread. */}
          <View style={{ width: 38 }}>{i === 0 ? <ChefAvatar name={chefName} photoUri={chefPhotoUri} size={38} /> : null}</View>
          <View style={styles.bubble}>
            {u.photoUri ? (
              <Photo
                uri={u.photoUri}
                size="card"
                style={styles.photo}
                accessibilityLabel={u.text ? `Photo: ${u.text}` : `Photo from ${chefName}`}
              />
            ) : null}
            <View style={styles.caption}>
              {u.text ? <Text style={styles.text}>{u.text}</Text> : null}
              <Text style={styles.time}>
                {i === 0 ? `${chefName} · ` : ''}
                {formatClock(u.at)}
              </Text>
            </View>
          </View>
        </FadeIn>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  bubble: { flex: 1, borderRadius: radius.lg, borderTopLeftRadius: 8, backgroundColor: colors.veilStrong, overflow: 'hidden' },
  photo: { width: '100%', aspectRatio: 4 / 3 },
  caption: { paddingHorizontal: spacing.md, paddingVertical: 13, gap: 4 },
  text: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 24, letterSpacing: -0.2, color: colors.ivory },
  time: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted, fontVariant: ['tabular-nums'] },
});
