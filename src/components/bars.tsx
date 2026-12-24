import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import * as haptics from '@/lib/haptics';
import { colors, fonts } from '@/theme';

export interface Bar {
  label: string;
  value: number;
  /** The value in words, e.g. "$88.00" or "4 pickups". */
  text: string;
}

const HEIGHT = 124;

/**
 * One series of slim bars standing on a baseline. One bar is bright (the peak,
 * or today); touch any other to read it. Screen readers get every value.
 */
export function Bars({
  data,
  highlight,
  summary,
  describe,
}: {
  data: Bar[];
  /** Index of the bar to light when nothing is touched. The largest, if not given. */
  highlight?: number;
  /** The line above the bars until one is touched. */
  summary: string;
  /** What the chart shows, read before the values. */
  describe: string;
}) {
  const [touched, setTouched] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.value), 1);
  const peak = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);
  const lit = touched ?? highlight ?? peak;
  const read = touched === null ? null : data[touched];
  return (
    <View style={{ gap: 14 }} accessible accessibilityLabel={`${describe} ${data.map((d) => `${d.label}: ${d.text}`).join(', ')}`}>
      <Text style={styles.read}>
        {read ? (
          <>
            {read.label} <Text style={styles.readValue}>{read.text}</Text>
          </>
        ) : (
          summary
        )}
      </Text>
      <View>
        <View style={styles.chart}>
          {data.map((d, i) => (
            <Pressable
              key={d.label}
              onPress={() => {
                haptics.tap();
                setTouched((t) => (t === i ? null : i));
              }}
              style={styles.col}>
              <View
                style={[
                  styles.bar,
                  { height: d.value === 0 ? 0 : Math.max(8, (d.value / max) * HEIGHT) },
                  i === lit && { backgroundColor: colors.goldBright },
                ]}
              />
            </Pressable>
          ))}
        </View>
        <View style={styles.baseline} />
        <View style={styles.labels}>
          {data.map((d, i) => (
            <Text key={d.label} style={[styles.label, i === lit && { color: colors.ivory }]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {d.label}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  read: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.textMuted },
  readValue: { fontFamily: fonts.semibold, color: colors.ivory, fontVariant: ['tabular-nums'] },
  chart: { flexDirection: 'row', height: HEIGHT },
  col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  bar: { width: '56%', maxWidth: 24, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: 'rgba(224,188,112,0.5)' },
  baseline: { height: StyleSheet.hairlineWidth, backgroundColor: colors.borderStrong },
  labels: { flexDirection: 'row', marginTop: 9 },
  label: { flex: 1, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
});
