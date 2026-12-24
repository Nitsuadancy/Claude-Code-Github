import { useState } from 'react';
import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { digitsOnly } from '@/lib/validation';
import { colors, fonts, radius } from '@/theme';

import { webNoOutline } from './ui';

/**
 * Digits in their own large boxes, for a ZIP or a texted code. One real text
 * field covers the boxes, so autofill, paste and screen readers work as usual.
 */
export function CodeInput({
  length,
  value,
  onChange,
  label,
  error,
  ...input
}: Omit<TextInputProps, 'value' | 'onChange' | 'onChangeText' | 'maxLength' | 'style'> & {
  length: number;
  value: string;
  onChange: (digits: string) => void;
  /** Read by screen readers; the screen's own title says it for everyone else. */
  label: string;
  error?: string | null;
}) {
  const [focused, setFocused] = useState(false);
  const cells = Array.from({ length }, (_, i) => i);
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.row}>
        {cells.map((i) => {
          const next = focused && i === Math.min(value.length, length - 1);
          return (
            <View
              key={i}
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              style={[styles.cell, !!value[i] && styles.filled, next && styles.next, !!error && { borderColor: colors.danger }]}>
              <Text style={styles.digit} maxFontSizeMultiplier={1.1}>
                {value[i] ?? ''}
              </Text>
            </View>
          );
        })}
        <TextInput
          {...input}
          accessibilityLabel={label}
          keyboardType="number-pad"
          keyboardAppearance="dark"
          value={value}
          onChangeText={(t) => onChange(digitsOnly(t).slice(0, length))}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          caretHidden
          selectionColor="transparent"
          style={[StyleSheet.absoluteFill, styles.field, webNoOutline]}
        />
      </View>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  cell: {
    flex: 1,
    maxWidth: 72,
    aspectRatio: 0.82,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.veil,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: { backgroundColor: colors.veilStrong },
  next: { borderColor: colors.gold },
  digit: { fontFamily: fonts.display, fontSize: 32, letterSpacing: -1, color: colors.ivory, fontVariant: ['tabular-nums'] },
  // Invisible, on top: taps land on the real field while the boxes show its digits.
  field: { color: 'transparent', fontSize: 16, opacity: 0.02 },
  error: { fontFamily: fonts.medium, fontSize: 15, color: colors.danger },
});
