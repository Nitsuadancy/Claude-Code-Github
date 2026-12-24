import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { canSendHelp, type HelpTopic, HELP_NOTE_MAX } from '@/lib/order-extras';
import { isBackendConfigured } from '@/lib/supabase';
import type { OrderIssueKind } from '@/types';
import { colors, fonts } from '@/theme';

import { Group, ListRow } from './list';
import { CheckMark } from './option-sheet';
import { Sheet } from './sheet';
import { GoldButton, TextField } from './ui';

/**
 * "Need help with this order?": pick what went wrong, add a few words, and
 * it goes to Manna's support team (not the cook), who reply within a day.
 */
export function OrderHelpSheet({
  visible,
  topics,
  onClose,
  onSend,
  onMessageKitchen,
  kitchenName,
}: {
  visible: boolean;
  topics: HelpTopic[];
  /** When the order chat is open, changes and timing are quicker to sort out with the cook. */
  onMessageKitchen?: () => void;
  kitchenName?: string;
  onClose: () => void;
  onSend: (kind: OrderIssueKind, note: string) => void;
}) {
  const [kind, setKind] = useState<OrderIssueKind | null>(null);
  const [note, setNote] = useState('');
  const ready = canSendHelp(kind, note);

  return (
    <Sheet
      visible={visible}
      title="Need help with this order?"
      intro="This goes to Manna’s support team, not the kitchen. We reply within 24 hours."
      onClose={onClose}
      footer={
        <GoldButton
          title="Send to Manna"
          disabled={!ready}
          onPress={() => {
            if (!kind) return;
            onSend(kind, note);
            setKind(null);
            setNote('');
          }}
        />
      }>
      {onMessageKitchen ? (
        <Group>
          <ListRow
            icon="message-text-outline"
            tone="gold"
            label={`Message ${kitchenName ?? 'the kitchen'}`}
            detail="The quickest way to change your order or pickup time."
            onPress={onMessageKitchen}
          />
        </Group>
      ) : null}
      <Group>
        {topics.map((t) => (
          <ListRow
            key={t.kind}
            label={t.label}
            accessibilityRole="radio"
            checked={kind === t.kind}
            onPress={() => setKind(t.kind)}
            trailing={<CheckMark on={kind === t.kind} />}
          />
        ))}
      </Group>
      <TextField
        label={kind === 'other' ? 'What happened?' : 'Anything else we should know? (optional)'}
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={HELP_NOTE_MAX}
      />
      {!isBackendConfigured ? (
        <Text style={styles.demo}>Demo: your message is saved on this phone until Manna’s support inbox is connected.</Text>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  demo: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textFaint, textAlign: 'center' },
});
