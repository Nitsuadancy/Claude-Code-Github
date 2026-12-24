import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FormSection } from '@/components/form-bits';
import { FormScreen } from '@/components/form-screen';
import { Group, ListRow } from '@/components/list';
import { Photo } from '@/components/photo';
import { ProLocked, useProKitchen } from '@/components/pro-gate';
import { GoldButton, TextField } from '@/components/ui';
import { notify } from '@/lib/alert';
import { ALERT_MAX, ALERTS_PER_WEEK, alertSuggestions, alertsLeft, canSendAlert, nextAlertAt, recentAlerts } from '@/lib/alerts';
import * as haptics from '@/lib/haptics';
import { formatClock } from '@/lib/orders';
import { relativeDay } from '@/lib/reviews';
import { newId } from '@/lib/validation';
import { useStore } from '@/state/store';
import { colors, fonts, radius, spacing } from '@/theme';
import type { Restaurant } from '@/types';

const PITCH =
  'Tell everyone who saved your kitchen when a bake day opens, a drop goes live or a favorite is back. Alerts land in their Activity.';

export default function KitchenAlerts() {
  const { restaurant, pro } = useProKitchen();
  if (!restaurant || !pro) return <ProLocked title="Alerts" icon="megaphone" pitch={PITCH} />;
  return <AlertsScreen restaurant={restaurant} />;
}

function AlertsScreen({ restaurant }: { restaurant: Restaurant }) {
  const { state, dispatch } = useStore();
  const [text, setText] = useState('');
  const now = new Date();
  const left = alertsLeft(state.alerts, restaurant.id, now);
  const sent = recentAlerts(state.alerts, restaurant.id, now);
  const next = nextAlertAt(state.alerts, restaurant.id, now);
  const ok = canSendAlert(state.alerts, restaurant.id, text, now);

  const send = () => {
    if (!ok) return;
    haptics.success();
    dispatch({
      type: 'sendAlert',
      alert: {
        id: newId('alert'),
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        text,
        at: new Date().toISOString(),
      },
    });
    setText('');
    notify('Alert sent', 'Everyone who saved your kitchen will see it in their Activity.');
  };

  return (
    <FormScreen
      title="Alerts"
      intro={`A short note to everyone who saved ${restaurant.name}. Up to ${ALERTS_PER_WEEK} a week, so each one gets noticed.`}
      footer={
        <View style={{ gap: spacing.sm }}>
          <Text style={styles.left}>
            {left > 0
              ? `${left} of ${ALERTS_PER_WEEK} alerts left this week`
              : `You’ve sent ${ALERTS_PER_WEEK} this week. Next one ${next ? `${relativeDay(next.toISOString(), now).toLowerCase()} at ${formatClock(next.toISOString())}` : 'soon'}.`}
          </Text>
          <GoldButton title="Send alert" icon="megaphone" disabled={!ok} onPress={send} />
        </View>
      }>
      <View style={{ gap: 16 }}>
        <TextField
          label={`Your alert (${text.length}/${ALERT_MAX})`}
          value={text}
          onChangeText={(t) => setText(t.slice(0, ALERT_MAX))}
          placeholder="Saturday’s bake day is open. Cinnamon rolls are back!"
          multiline
          maxLength={ALERT_MAX}
        />
        {/* What it looks like when it lands, updating as they write. */}
        <View
          style={styles.note}
          accessible
          accessibilityLabel={`Preview: ${restaurant.name}. ${text || 'Your alert shows up here'}`}>
          {restaurant.logoUri ?? restaurant.coverUris[0] ? (
            <Photo uri={(restaurant.logoUri ?? restaurant.coverUris[0])!} size="thumb" style={styles.notePhoto} />
          ) : (
            <View style={styles.notePhoto} />
          )}
          <View style={{ flex: 1, gap: 1 }}>
            <View style={styles.noteTop}>
              <Text style={styles.noteName} numberOfLines={1}>
                {restaurant.name}
              </Text>
              <Text style={styles.noteWhen}>now</Text>
            </View>
            <Text style={[styles.noteText, !text && { color: 'rgba(28,23,18,0.45)' }]}>{text || 'Your alert shows up here'}</Text>
          </View>
        </View>
      </View>

      <FormSection title="Start from one of these">
        <Group>
          {alertSuggestions(restaurant, now).map((idea) => (
            <ListRow key={idea} label={idea} onPress={() => setText(idea)} />
          ))}
        </Group>
      </FormSection>

      {sent.length ? (
        <FormSection title="Sent this week">
          <Group>
            {sent.map((a) => (
              <ListRow key={a.id} label={a.text} detail={`${relativeDay(a.at, now)} at ${formatClock(a.at)}`} />
            ))}
          </Group>
        </FormSection>
      ) : null}
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  left: { fontFamily: fonts.semibold, fontSize: 15, color: colors.textMuted, textAlign: 'center' },
  note: { flexDirection: 'row', gap: 14, padding: 16, borderRadius: radius.lg, backgroundColor: colors.paper },
  notePhoto: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.ink },
  noteTop: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 },
  noteName: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 16, letterSpacing: -0.2, color: colors.ink },
  noteWhen: { fontFamily: fonts.medium, fontSize: 14, color: colors.inkMuted },
  noteText: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, letterSpacing: -0.1, color: colors.ink },
});
