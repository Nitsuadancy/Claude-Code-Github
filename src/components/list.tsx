import { Children, type ReactNode } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import * as haptics from '@/lib/haptics';
import { colors, fonts, radius, spacing } from '@/theme';

import { Icon, type IconName } from './icon';

/** Rows that belong together on one panel, with an optional small title above. */
export function Group({
  title,
  note,
  children,
  style,
}: {
  title?: string;
  /** A quiet line under the group. */
  note?: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const rows = Children.toArray(children);
  if (!rows.length) return null;
  return (
    <View style={[{ gap: 10 }, style]}>
      {title ? (
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      <View style={styles.group}>
        {rows.map((row, i) => (
          <View key={i}>
            {i > 0 ? <View style={styles.divider} /> : null}
            {row}
          </View>
        ))}
      </View>
      {note ? <Text style={styles.note}>{note}</Text> : null}
    </View>
  );
}

/** One row in a Group: an icon tile, a label with an optional line under it, and something on the right. */
export function ListRow({
  icon,
  label,
  detail,
  value,
  onPress,
  trailing,
  danger,
  tone = 'plain',
  accessibilityLabel,
  accessibilityRole = 'button',
  checked,
}: {
  icon?: IconName;
  label: string;
  detail?: string;
  /** Short text on the right, e.g. "On". */
  value?: string;
  onPress?: () => void;
  /** Replaces the chevron, e.g. a toggle. */
  trailing?: ReactNode;
  danger?: boolean;
  /** `gold` fills the icon tile, for the one row that matters most. */
  tone?: 'plain' | 'gold';
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'radio' | 'checkbox' | 'link';
  checked?: boolean;
}) {
  const gold = tone === 'gold';
  const content = (
    <>
      {icon ? (
        <View style={[styles.tile, gold && { backgroundColor: colors.gold }]}>
          <Icon name={icon} size={19} color={danger ? colors.danger : gold ? colors.onGold : colors.ivory} />
        </View>
      ) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[styles.label, danger && { color: colors.danger }]}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {value ? (
        <Text style={styles.value} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {trailing !== undefined ? trailing : onPress ? <Icon name="chevron-right" size={18} color={colors.textFaint} /> : null}
    </>
  );
  if (!onPress) return <View style={styles.row}>{content}</View>;
  return (
    <Pressable
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? [label, detail, value].filter(Boolean).join('. ')}
      accessibilityState={checked === undefined ? undefined : { checked }}
      onPress={() => {
        if (checked !== undefined) haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.veil }]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.1, color: colors.textMuted, paddingHorizontal: 4 },
  group: { borderRadius: radius.lg, backgroundColor: colors.veil, overflow: 'hidden' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,246,232,0.13)', marginLeft: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 60, paddingHorizontal: spacing.md, paddingVertical: 12 },
  tile: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veilStrong },
  label: { fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.ivory },
  detail: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, color: colors.textMuted },
  value: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted, maxWidth: '45%', fontVariant: ['tabular-nums'] },
  note: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textFaint, paddingHorizontal: 4 },
});
