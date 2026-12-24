import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import * as haptics from '@/lib/haptics';
import { REVIEW_TAGS, relativeDay, STAR_LABELS } from '@/lib/reviews';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Restaurant, Review } from '@/types';

import { Icon } from './icon';
import { Pop } from './motion';
import { Sheet } from './sheet';
import { Chip, GoldButton, TextField } from './ui';

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <View style={styles.stars} accessibilityLabel={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon
          key={i}
          name={value >= i ? 'star' : value >= i - 0.5 ? 'star-half-full' : 'star-outline'}
          size={size}
          color={colors.gold}
        />
      ))}
    </View>
  );
}

/** Big rating number with stars and count, for the top of the reviews section. */
export function RatingSummary({ restaurant }: { restaurant: Restaurant }) {
  if (restaurant.ratingCount === 0) return null;
  return (
    <View style={styles.summary}>
      <Text style={styles.big}>{restaurant.rating.toFixed(1)}</Text>
      <View style={{ gap: 5 }}>
        <Stars value={restaurant.rating} size={20} />
        <Text style={styles.count}>
          {restaurant.ratingCount} {restaurant.ratingCount === 1 ? 'rating' : 'ratings'}
        </Text>
      </View>
    </View>
  );
}

/**
 * A review. `wide` fills its column; otherwise it is sized for a horizontal row.
 * With `onReport`, a quiet Report link lets people flag reviews that break the rules.
 */
export function ReviewCard({
  review,
  now,
  wide,
  onReport,
}: {
  review: Review;
  now: Date;
  wide?: boolean;
  onReport?: () => void;
}) {
  return (
    <View style={[styles.card, wide && styles.wide]}>
      <View style={styles.cardHeader}>
        <Stars value={review.stars} />
        <Text style={styles.when}>{relativeDay(review.createdAt, now)}</Text>
      </View>
      {review.text ? <Text style={styles.text}>{review.text}</Text> : null}
      {review.tags.length ? (
        <View style={styles.tags}>
          {review.tags.map((t) => (
            <Text key={t} style={styles.tag}>
              {t}
            </Text>
          ))}
        </View>
      ) : null}
      <View style={styles.cardFoot}>
        <Text style={styles.author}>{review.customerName}</Text>
        {onReport ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Report review by ${review.customerName}`}
            hitSlop={10}
            onPress={onReport}>
            <Text style={styles.report}>Report</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Rating a picked-up order: stars, quick compliments, a note. */
export function RateOrderSheet({
  visible,
  restaurantName,
  chefName,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  restaurantName: string;
  chefName: string;
  onSubmit: (stars: number, tags: string[], text: string) => void;
  onClose: () => void;
}) {
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState('');

  return (
    <Sheet
      visible={visible}
      title={`How was ${restaurantName}?`}
      intro={`Your review helps ${chefName} and your neighbors.`}
      onClose={onClose}
      footer={
        <GoldButton
          title="Post review"
          disabled={stars === 0}
          onPress={() => {
            haptics.success();
            onSubmit(stars, stars >= 3 ? tags : [], text);
          }}
        />
      }>
      <View style={styles.pickRow} accessibilityRole="adjustable" accessibilityLabel={`Rating: ${stars} of 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Pressable
            key={i}
            accessibilityRole="button"
            accessibilityLabel={`${i} star${i > 1 ? 's' : ''}`}
            hitSlop={4}
            onPress={() => {
              haptics.tap();
              setStars(i);
            }}>
            <Pop trigger={stars >= i} to={1.2}>
              <Icon name={stars >= i ? 'star' : 'star-outline'} size={48} color={stars >= i ? colors.gold : colors.borderStrong} />
            </Pop>
          </Pressable>
        ))}
      </View>
      <Text style={styles.starLabel}>{STAR_LABELS[stars] || 'Tap to rate'}</Text>

      {stars >= 3 ? (
        <View style={styles.tagPick}>
          {REVIEW_TAGS.map((t) => (
            <Chip
              key={t}
              label={t}
              selected={tags.includes(t)}
              onPress={() => setTags((list) => (list.includes(t) ? list.filter((x) => x !== t) : [...list, t]))}
            />
          ))}
        </View>
      ) : null}

      <TextField
        label={stars && stars < 3 ? 'What could have been better?' : 'Tell others what you loved (optional)'}
        multiline
        maxLength={500}
        value={text}
        onChangeText={setText}
      />
      <Text style={styles.privacy}>Shown with your first name and last initial.</Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  stars: { flexDirection: 'row', gap: 1 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  big: { fontFamily: fonts.display, fontSize: 60, color: colors.ivory, lineHeight: 64, letterSpacing: -3, fontVariant: ['tabular-nums'] },
  count: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted },
  card: { width: 300, backgroundColor: colors.veil, borderRadius: radius.lg, padding: spacing.md + 2, gap: 11 },
  wide: { width: 'auto' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  when: { fontFamily: fonts.medium, fontSize: 13, color: colors.textFaint },
  text: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, letterSpacing: -0.1, color: colors.ivory },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.text,
    backgroundColor: colors.veil,
    borderRadius: 13,
    paddingHorizontal: 11,
    paddingVertical: 5,
    overflow: 'hidden',
  },
  author: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textMuted },
  cardFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  report: { fontFamily: fonts.medium, fontSize: 13, color: colors.textFaint },
  pickRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginTop: spacing.sm },
  starLabel: { fontFamily: fonts.display, fontSize: 20, letterSpacing: -0.4, color: colors.ivory, textAlign: 'center' },
  tagPick: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  privacy: { fontFamily: fonts.body, fontSize: 13, color: colors.textFaint, textAlign: 'center' },
});
