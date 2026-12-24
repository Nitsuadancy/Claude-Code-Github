import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { pageStrength, pageTouches } from '@/lib/setup';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Restaurant } from '@/types';

/**
 * How complete a cook's kitchen page is: a bar that fills as they add photos,
 * their story, a video and the rest. Setting up a kitchen is an investment;
 * this shows it paying off. With `list`, every touch with a link to add it.
 */
export function PageStrength({
  restaurant,
  list,
  here,
}: {
  restaurant: Restaurant;
  list?: boolean;
  /** The screen this is shown on; a suggestion for this same screen isn't a link. */
  here?: string;
}) {
  const s = pageStrength(restaurant);
  const touches = pageTouches(restaurant);
  return (
    <View style={styles.card} accessibilityLabel={`Page strength: ${s.label}, ${s.done} of ${s.total}`}>
      <View style={styles.top}>
        <Text style={styles.title}>Page strength</Text>
        <Text style={styles.label}>{s.label}</Text>
      </View>
      <View style={styles.bar}>
        {touches.map((t) => (
          <View key={t.key} style={[styles.segment, t.done && styles.segmentOn]} />
        ))}
      </View>
      {list ? (
        <View style={{ gap: 2 }}>
          {touches.map((t) => (
            <Pressable
              key={t.key}
              accessibilityRole="button"
              disabled={t.done}
              onPress={() => router.push(t.route)}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
              <Icon name={t.done ? 'check-circle' : 'star-four-points-outline'} size={20} color={t.done ? colors.gold : colors.textMuted} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowLabel, t.done && { color: colors.textMuted }]}>{t.label}</Text>
                {!t.done ? <Text style={styles.why}>{t.why}</Text> : null}
              </View>
              {!t.done ? <Icon name="chevron-right" size={18} color={colors.gold} /> : null}
            </Pressable>
          ))}
        </View>
      ) : s.next ? (
        <Pressable
          accessibilityRole={s.next.route === here ? 'text' : 'button'}
          disabled={s.next.route === here}
          onPress={() => router.push(s.next!.route)}
          style={({ pressed }) => [styles.next, pressed && { opacity: 0.7 }]}>
          <Text style={styles.nextText}>
            Next: <Text style={{ color: colors.ivory }}>{s.next.label}</Text>. {s.next.why}
          </Text>
          {s.next.route === here ? null : <Icon name="chevron-right" size={18} color={colors.gold} />}
        </Pressable>
      ) : (
        <Text style={styles.why}>Every touch is in. Your page is ready to impress.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14, padding: 18, borderRadius: radius.lg, backgroundColor: colors.veil },
  top: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 12, rowGap: 2 },
  title: { fontFamily: fonts.display, fontSize: 20, letterSpacing: -0.5, color: colors.ivory },
  label: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold },
  bar: { flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 8, borderRadius: 4, backgroundColor: 'rgba(247,244,238,0.14)' },
  segmentOn: { backgroundColor: colors.gold },
  next: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  nextText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 10 },
  rowLabel: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.ivory },
  why: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.textMuted },
});
