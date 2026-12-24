import { type ReactNode, useRef } from 'react';
import {
  type LayoutChangeEvent,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';

import { capitalize, WEEKDAYS } from '@/lib/hours';
import { dayOf } from '@/lib/schedule';
import { colors, fonts, gutter, radius } from '@/theme';
import type { Weekday } from '@/types';

import { DateBlock } from './date-block';

import { Icon, type IconName } from './icon';
import { Glass } from './material';
import { Body, Heading } from './ui';

/** A titled part of a long form, with room around it. */
export function FormSection({
  title,
  note,
  right,
  children,
  onLayout,
}: {
  title: string;
  note?: string;
  /** Beside the title, e.g. "Select all". */
  right?: ReactNode;
  children?: ReactNode;
  onLayout?: (e: LayoutChangeEvent) => void;
}) {
  return (
    <View style={{ gap: 16 }} onLayout={onLayout}>
      <View style={styles.sectionTop}>
        <View style={{ flex: 1, gap: 4 }}>
          <Heading size={24}>{title}</Heading>
          {note ? (
            <Body muted style={styles.note}>
              {note}
            </Body>
          ) : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

/** A quiet panel that asks for a photo, video or file. */
export function UploadTile({
  label,
  hint,
  icon = 'image-plus',
  onPress,
  style,
}: {
  label: string;
  hint?: string;
  icon?: IconName;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.upload, style, pressed && { opacity: 0.7 }]}>
      <Icon name={icon} size={26} color={colors.gold} />
      <View style={{ flexShrink: 1, gap: 2 }}>
        <Text style={styles.uploadText}>{label}</Text>
        {hint ? <Text style={styles.uploadHint}>{hint}</Text> : null}
      </View>
    </Pressable>
  );
}

/** Round glass button over the corner of a photo. */
export function PhotoButton({
  icon,
  label,
  onPress,
  size = 38,
  style,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.corner, style, pressed && { opacity: 0.7 }]}>
      <Glass round={size / 2} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        <Icon name={icon} size={size * 0.48} color={colors.ivory} />
      </Glass>
    </Pressable>
  );
}

/** The week as seven round keys. `multiple` reads as checkboxes, otherwise as one choice. */
export function DayPicker({
  selected,
  onPress,
  multiple,
}: {
  selected: Weekday[];
  onPress: (day: Weekday) => void;
  multiple?: boolean;
}) {
  return (
    <View style={styles.days} accessibilityRole={multiple ? undefined : 'radiogroup'}>
      {WEEKDAYS.map((day) => {
        const on = selected.includes(day);
        return (
          <Pressable
            key={day}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityLabel={capitalize(day)}
            accessibilityState={{ checked: on }}
            onPress={() => onPress(day)}
            style={({ pressed }) => [styles.day, on && styles.dayOn, pressed && { opacity: 0.7 }]}>
            <Text style={[styles.dayText, on && { color: colors.ink }]} maxFontSizeMultiplier={1.1}>
              {capitalize(day).slice(0, 2)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A calendar page plus the gap after it. */
const DATE_STEP = 58 + 9;

/** A strip of calendar pages to pick one day from; the chosen one is paper. */
export function DateStrip({
  dates,
  value,
  onChange,
  now,
}: {
  /** "2026-11-26" */
  dates: string[];
  value: string;
  onChange: (date: string) => void;
  now: Date;
}) {
  const row = useRef<ScrollViewInstance>(null);
  return (
    <ScrollView
      ref={row}
      horizontal
      // Opens on the chosen day, with a peek at the one before.
      onLayout={() => row.current?.scrollTo({ x: Math.max(dates.indexOf(value) - 1, 0) * DATE_STEP, animated: false })}
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -gutter }}
      contentContainerStyle={styles.dates}>
      {dates.map((d) => {
        const on = value === d;
        return (
          <Pressable
            key={d}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(d)}
            style={({ pressed }) => pressed && { opacity: 0.7 }}>
            <DateBlock date={dayOf(d)} now={now} tone={on ? 'paper' : 'veil'} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  dates: { gap: 9, paddingHorizontal: gutter },
  sectionTop: { flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
  note: { fontSize: 15, lineHeight: 21 },
  upload: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 78,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.veil,
  },
  uploadText: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.ivory },
  uploadHint: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: colors.textMuted },
  corner: { position: 'absolute', top: 10, right: 10 },
  days: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, height: 52, borderRadius: 17, backgroundColor: colors.veil, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: colors.ivory },
  dayText: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.2, color: colors.text },
});
