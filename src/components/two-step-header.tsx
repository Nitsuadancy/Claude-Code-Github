import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '@/theme';

/** Two bars that fill as you go, with the name of the step you're on. */
export function TwoStepHeader({ step, labels }: { step: 1 | 2; labels: [string, string] }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`Step ${step} of 2: ${labels[step - 1]}`}>
      {labels.map((label, i) => {
        const on = i < step;
        return (
          <View key={label} style={{ flex: 1, gap: 9 }}>
            <View style={[styles.bar, on && { backgroundColor: colors.gold }]} />
            <Text style={[styles.label, i === step - 1 && { color: colors.ivory }]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  bar: { height: 5, borderRadius: 3, backgroundColor: 'rgba(247,244,238,0.16)' },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textMuted },
});
