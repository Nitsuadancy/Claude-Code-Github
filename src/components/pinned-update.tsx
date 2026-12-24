import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { UPDATE_DAYS, UPDATE_MAX, visibleUpdate } from '@/lib/kitchen-style';
import { relativeDay } from '@/lib/reviews';
import { colors, fonts, radius } from '@/theme';
import type { KitchenUpdate } from '@/types';

import { Group, ListRow } from './list';
import { Photo } from './photo';
import { Sheet } from './sheet';
import { UpdateComposer } from './update-composer';

/**
 * The cook's pinned update on their dashboard: post a short note to the top
 * of their menu ("Pumpkin bread is back"), or take it down. Notes expire
 * after a week so a kitchen never shows stale news.
 */
export function PinnedUpdate({
  update,
  accent,
  onPost,
  onRemove,
}: {
  update: KitchenUpdate | undefined;
  accent: string;
  onPost: (update: { text: string; photoUri?: string }) => void;
  onRemove: () => void;
}) {
  const now = new Date();
  const live = visibleUpdate(update, now);
  const [editing, setEditing] = useState(false);

  const composer = (
    <Sheet
      visible={editing}
      title="Post an update"
      intro={`Shows at the top of your menu for ${UPDATE_DAYS} days. A photo of today’s bake makes it stand out.`}
      onClose={() => setEditing(false)}>
      <UpdateComposer
        label="Your update"
        placeholder="Pumpkin bread is back this week."
        maxLength={UPDATE_MAX}
        initialText={live?.text}
        initialPhotoUri={live?.photoUri}
        onPost={(next) => {
          onPost(next);
          setEditing(false);
        }}
        onCancel={() => setEditing(false)}
      />
    </Sheet>
  );

  if (live) {
    return (
      <View style={styles.card}>
        {live.photoUri ? <Photo uri={live.photoUri} size="card" style={styles.photo} /> : null}
        <View style={styles.liveText}>
          <Text style={[styles.label, { color: accent }]}>Pinned to your menu · {relativeDay(live.postedAt, now)}</Text>
          {live.text ? <Text style={styles.text}>{live.text}</Text> : null}
          <View style={styles.links}>
            <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setEditing(true)}>
              <Text style={styles.link}>Edit</Text>
            </Pressable>
            <Pressable accessibilityRole="button" hitSlop={8} onPress={onRemove}>
              <Text style={styles.link}>Remove</Text>
            </Pressable>
          </View>
        </View>
        {composer}
      </View>
    );
  }

  return (
    <>
      <Group>
        <ListRow
          icon="pin-outline"
          label="Post an update"
          detail="A new bake, a sell-out, a holiday order deadline."
          accessibilityLabel="Post an update to the top of your menu"
          onPress={() => setEditing(true)}
        />
      </Group>
      {composer}
    </>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.veil, borderRadius: radius.lg, overflow: 'hidden' },
  photo: { width: '100%', aspectRatio: 3 / 2 },
  liveText: { padding: 18, gap: 7 },
  label: { fontFamily: fonts.semibold, fontSize: 14 },
  text: { fontFamily: fonts.medium, fontSize: 18, lineHeight: 25, letterSpacing: -0.3, color: colors.ivory },
  links: { flexDirection: 'row', gap: 24, marginTop: 6 },
  link: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
});
