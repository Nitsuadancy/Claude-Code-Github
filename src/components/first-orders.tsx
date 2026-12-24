import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { FirstOrderStep } from '@/lib/launch';
import { colors, fonts } from '@/theme';

import { Icon } from './icon';
import { Paper } from './material';

/**
 * "Get your first order": a short checklist that replaces the empty sales
 * charts until a new kitchen's first order arrives.
 */
export function FirstOrders({ steps, onStep }: { steps: FirstOrderStep[]; onStep: (step: FirstOrderStep) => void }) {
  const done = steps.filter((s) => s.done).length;
  const allDone = done === steps.length;
  return (
    <Paper
      sections={[
        <View key="title" style={styles.header}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.title} accessibilityRole="header">
              Get your first order
            </Text>
            <Text style={styles.count}>
              {done} of {steps.length} done
            </Text>
          </View>
        </View>,
        <View key="steps" style={{ gap: 18 }}>
          {allDone ? (
            <Text style={styles.stepBody}>
              You’re all set. Keep sharing your link, and post again the day you bake. New orders show up here.
            </Text>
          ) : null}
          {steps.map((step) => (
            <Pressable
              key={step.id}
              accessibilityRole="button"
              accessibilityState={{ checked: step.done }}
              accessibilityLabel={`${step.title}${step.done ? ', done' : ''}`}
              onPress={() => onStep(step)}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
              <View style={[styles.box, step.done && styles.boxDone]}>
                {step.done ? <Icon name="check" size={17} color={colors.paper} /> : null}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.stepTitle, step.done && styles.stepTitleDone]}>{step.title}</Text>
                {!step.done ? <Text style={styles.stepBody}>{step.body}</Text> : null}
              </View>
              {!step.done ? <Icon name="chevron-right" size={18} color={colors.inkMuted} /> : null}
            </Pressable>
          ))}
        </View>,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { fontFamily: fonts.display, fontSize: 28, letterSpacing: -1, color: colors.ink },
  count: { fontFamily: fonts.semibold, fontSize: 15, color: colors.inkGold },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  box: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: 'rgba(28,23,18,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxDone: { backgroundColor: colors.ink, borderColor: colors.ink },
  stepTitle: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.3, color: colors.ink },
  stepTitleDone: { color: colors.inkMuted, textDecorationLine: 'line-through' },
  stepBody: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.inkMuted },
});
