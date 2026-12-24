import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Ambient, Glass } from '@/components/material';
import { OptionSheet } from '@/components/option-sheet';
import { Page } from '@/components/page';
import { Photo } from '@/components/photo';
import { BackButton, Body, GoldButton, IconCircleButton, webNoOutline } from '@/components/ui';
import { confirmAction } from '@/lib/alert';
import * as haptics from '@/lib/haptics';
import {
  CHAT_CLOSES_HOURS,
  chatState,
  kitchenParticipantId,
  MESSAGE_MAX,
  mentionsOffAppPayment,
  messageDayLabel,
  quickReplies,
  sideFor,
  visibleMessages,
} from '@/lib/order-chat';
import { formatClock, orderNumber, ORDER_STATUS_LABEL } from '@/lib/orders';
import { isBackendConfigured } from '@/lib/supabase';
import { newId } from '@/lib/validation';
import { useRestaurant, useStore } from '@/state/store';
import { colors, fonts, gutter, radius, spacing } from '@/theme';
import type { OrderMessage } from '@/types';

type Row = { kind: 'day'; key: string; label: string } | { kind: 'message'; key: string; message: OrderMessage; last: boolean };

/**
 * The chat for one order, between the customer and the kitchen: changes,
 * timing and pickup. Opens when the kitchen accepts and closes a day after
 * pickup. Phone numbers stay private.
 */
export default function OrderChat() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { state, dispatch } = useStore();
  const order = state.orders.find((o) => o.id === orderId);
  const restaurant = useRestaurant(order?.restaurantId);
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState('');
  const [menu, setMenu] = useState(false);
  const now = new Date();

  const me = state.user?.id ?? '';
  const kitchenId = restaurant ? kitchenParticipantId(restaurant) : `kitchen:${order?.restaurantId ?? ''}`;
  const side = order ? sideFor(order, me, kitchenId) : null;
  const otherId = side === 'customer' ? kitchenId : (order?.customerId ?? '');
  const openOrderId = order?.id;
  // The React Compiler memoizes these; no useMemo needed.
  const messages = openOrderId
    ? visibleMessages(state.messages, openOrderId, me, state.reportedMessageIds, state.blocks)
    : [];
  const latest = messages[messages.length - 1]?.at;

  // Opening the chat, or a new message arriving while it's open, counts as reading it.
  useEffect(() => {
    if (openOrderId && side) dispatch({ type: 'markChatRead', orderId: openOrderId, userId: me, at: latest });
  }, [openOrderId, side, me, latest, dispatch]);

  const rows = (() => {
    const out: Row[] = [];
    let day = '';
    messages.forEach((m, i) => {
      const label = messageDayLabel(m.at, new Date());
      if (label !== day) {
        out.push({ kind: 'day', key: `day:${m.at}`, label });
        day = label;
      }
      const next = messages[i + 1];
      const last = !next || next.senderId !== m.senderId || Date.parse(next.at) - Date.parse(m.at) > 5 * 60_000;
      out.push({ kind: 'message', key: m.id, message: m, last });
    });
    // The list is inverted so it starts at the newest message.
    return out.reverse();
  })();

  if (!order || !side) {
    return (
      <Page title="This chat isn’t available" intro="The order may have been removed, or it belongs to another account.">
        {null}
      </Page>
    );
  }

  const chefName = restaurant?.chefName ?? order.restaurantName;
  const otherName = side === 'customer' ? chefName : order.customerName || 'the customer';
  // Cooks often go by a title ("Mrs. Susie"), so only the customer's name is shortened.
  const otherFirst = side === 'customer' ? chefName : otherName.split(' ')[0];
  const title = side === 'customer' ? order.restaurantName : order.customerName || 'Customer';
  const status = chatState(order, now);
  const iBlocked = state.blocks.some((b) => b.blockerId === me && b.blockedId === otherId);
  const theyBlocked = state.blocks.some((b) => b.blockerId === otherId && b.blockedId === me);
  const canType = status === 'open' && !iBlocked && !theyBlocked;
  const offApp = mentionsOffAppPayment(draft);

  const send = (text: string) => {
    if (!text.trim()) return;
    haptics.tap();
    dispatch({ type: 'sendMessage', orderId: order.id, senderId: me, kitchenId, text, id: newId('msg') });
    setDraft('');
  };

  const report = (m: OrderMessage) =>
    confirmAction(
      'Report this message?',
      'It will be hidden for you and sent to Manna’s team, who check every report within 24 hours.',
      'Report',
      () => {
        haptics.warning();
        dispatch({ type: 'reportMessage', messageId: m.id });
      },
    );

  const block = () =>
    confirmAction(
      `Block ${otherName}?`,
      `${otherFirst} won’t be able to message you, and you won’t see their messages. Your order isn’t affected. You can unblock them from this chat.`,
      'Block',
      () => {
        haptics.warning();
        dispatch({ type: 'blockUser', blockerId: me, blockedId: otherId });
      },
    );

  const photo =
    order.lines.map((l) => restaurant?.menu.find((m) => m.id === l.itemId || m.name === l.name)?.photoUri).find(Boolean) ??
    restaurant?.coverUris[0];
  const openOrder = () =>
    side === 'customer'
      ? router.navigate({ pathname: '/order/[id]', params: { id: order.id } })
      : router.navigate('/chef/dashboard');

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingBottom: insets.bottom }}>
      <Ambient uri={photo} strength={0.5} height={620} />
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <BackButton />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${title}, order ${orderNumber(order.id)}, ${ORDER_STATUS_LABEL[order.status]}. View order`}
          onPress={openOrder}
          style={({ pressed }) => [styles.who, pressed && { opacity: 0.7 }]}>
          {photo ? <Photo uri={photo} size="thumb" style={styles.whoPhoto} /> : null}
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.title} numberOfLines={1} maxFontSizeMultiplier={1.3}>
              {title}
            </Text>
            <Text style={styles.subtitle} numberOfLines={1} maxFontSizeMultiplier={1.3}>
              No. {orderNumber(order.id)} · {ORDER_STATUS_LABEL[order.status]}
            </Text>
          </View>
        </Pressable>
        <IconCircleButton icon="dots-horizontal" label="Chat options" onPress={() => setMenu(true)} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}>
        <FlatList
          inverted
          data={rows}
          keyExtractor={(r) => r.key}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          // Inverted: the footer sits at the top, above the first message.
          ListFooterComponent={
            <View style={styles.intro}>
              <Text style={styles.introText}>
                Message {otherFirst} about this order: changes, timing or pickup. Your phone number stays private, and
                the chat closes {CHAT_CLOSES_HOURS} hours after pickup.
              </Text>
              {!isBackendConfigured ? (
                <Text style={styles.demo}>Demo: messages stay on this phone until Manna’s servers are connected.</Text>
              ) : null}
            </View>
          }
          renderItem={({ item }) =>
            item.kind === 'day' ? (
              <Text style={styles.day}>{item.label}</Text>
            ) : (
              <Bubble message={item.message} mine={item.message.senderId === me} last={item.last} onReport={report} />
            )
          }
        />

        {canType ? (
          <View style={styles.composerWrap}>
            {draft.length === 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.replies}>
                {quickReplies(side, order.status).map((r) => (
                  <Pressable
                    key={r}
                    accessibilityRole="button"
                    accessibilityLabel={`Send: ${r}`}
                    onPress={() => send(r)}
                    style={({ pressed }) => [styles.reply, pressed && { opacity: 0.6 }]}>
                    <Text style={styles.replyText}>{r}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
            {offApp ? (
              <Text style={styles.hint}>
                Keep payments in Manna. Payments made outside the app aren’t covered if something goes wrong.
              </Text>
            ) : null}
            <Glass style={styles.composer} round={28}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={`Message ${otherFirst}`}
                placeholderTextColor={colors.textFaint}
                selectionColor={colors.gold}
                cursorColor={colors.gold}
                keyboardAppearance="dark"
                multiline
                // The web's text area starts two rows tall; native grows with the text on its own.
                numberOfLines={Platform.OS === 'web' ? 1 : undefined}
                maxLength={MESSAGE_MAX}
                accessibilityLabel={`Message ${otherFirst}`}
                style={[styles.input, webNoOutline]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Send"
                disabled={!draft.trim()}
                onPress={() => send(draft)}
                style={({ pressed }) => [
                  styles.send,
                  !draft.trim() && { backgroundColor: colors.veilStrong },
                  pressed && { opacity: 0.8 },
                ]}>
                <Icon name="arrow-up" size={21} color={draft.trim() ? colors.ink : colors.textFaint} />
              </Pressable>
            </Glass>
          </View>
        ) : (
          <View style={styles.closed}>
            <Body muted style={styles.closedText}>
              {iBlocked
                ? `You blocked ${otherName}.`
                : theyBlocked
                  ? 'Messages are off for this order.'
                  : status === 'not-yet'
                    ? side === 'customer'
                      ? `You can message ${otherFirst} once they accept your order.`
                      : `Accept the order to message ${otherFirst}.`
                    : order.status === 'completed'
                      ? `This chat closed ${CHAT_CLOSES_HOURS} hours after pickup.`
                      : 'This order didn’t go ahead, so the chat is closed.'}
            </Body>
            {iBlocked ? (
              <GoldButton
                title={`Unblock ${otherFirst}`}
                variant="ghost"
                onPress={() => dispatch({ type: 'unblockUser', blockerId: me, blockedId: otherId })}
              />
            ) : side === 'customer' && status === 'closed' ? (
              <GoldButton
                title="Get help from Manna"
                variant="ghost"
                onPress={() => router.navigate({ pathname: '/order/[id]', params: { id: order.id } })}
              />
            ) : null}
          </View>
        )}
      </KeyboardAvoidingView>

      <OptionSheet
        visible={menu}
        title="Chat options"
        options={[
          iBlocked
            ? { value: 'unblock' as const, label: `Unblock ${otherName}` }
            : { value: 'block' as const, label: `Block ${otherName}` },
          ...(side === 'customer'
            ? [{ value: 'help' as const, label: 'Get help from Manna' }]
            : [{ value: 'order' as const, label: 'View order' }]),
        ]}
        selected={[]}
        onSelect={([choice]) => {
          if (choice === 'block') block();
          if (choice === 'unblock') dispatch({ type: 'unblockUser', blockerId: me, blockedId: otherId });
          if (choice === 'help') router.navigate({ pathname: '/order/[id]', params: { id: order.id } });
          if (choice === 'order') openOrder();
        }}
        onClose={() => setMenu(false)}
      />
    </View>
  );
}

function Bubble({
  message,
  mine,
  last,
  onReport,
}: {
  message: OrderMessage;
  mine: boolean;
  last: boolean;
  onReport: (m: OrderMessage) => void;
}) {
  return (
    <View style={[styles.bubbleRow, mine ? styles.mineRow : styles.theirsRow, last && { marginBottom: spacing.sm }]}>
      <Pressable
        accessibilityRole="text"
        accessibilityLabel={`${mine ? 'You' : 'They'} said: ${message.text}. ${formatClock(message.at)}`}
        accessibilityHint={mine ? undefined : 'Long press to report'}
        onLongPress={mine ? undefined : () => onReport(message)}
        delayLongPress={350}
        style={[
          styles.bubble,
          mine ? styles.mine : styles.theirs,
          last && (mine ? { borderBottomRightRadius: 6 } : { borderBottomLeftRadius: 6 }),
        ]}>
        <Text style={[styles.bubbleText, mine && { color: colors.ink }]}>{message.text}</Text>
      </Pressable>
      {last ? <Text style={[styles.time, mine && { textAlign: 'right' }]}>{formatClock(message.at)}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: spacing.md, paddingBottom: 10 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 },
  whoPhoto: { width: 44, height: 44, borderRadius: 22 },
  title: { fontFamily: fonts.display, fontSize: 18, letterSpacing: -0.4, color: colors.ivory },
  subtitle: { fontFamily: fonts.medium, fontSize: 14, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  list: { paddingHorizontal: gutter, paddingVertical: spacing.md, flexGrow: 1, justifyContent: 'flex-end' },
  intro: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg, paddingHorizontal: spacing.md },
  introText: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
  demo: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: colors.textFaint, textAlign: 'center' },
  day: { alignSelf: 'center', fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted, marginVertical: spacing.md },
  bubbleRow: { marginBottom: 4, maxWidth: '82%' },
  mineRow: { alignSelf: 'flex-end' },
  theirsRow: { alignSelf: 'flex-start' },
  bubble: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: 24 },
  mine: { backgroundColor: colors.ivory },
  theirs: { backgroundColor: colors.veilStrong },
  bubbleText: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 23, letterSpacing: -0.2, color: colors.ivory },
  time: { fontFamily: fonts.medium, fontSize: 13, color: colors.textFaint, marginTop: 5, marginHorizontal: 8, fontVariant: ['tabular-nums'] },
  composerWrap: { paddingTop: spacing.sm, paddingBottom: spacing.md, gap: 12 },
  replies: { gap: spacing.sm, paddingHorizontal: gutter },
  reply: { paddingHorizontal: 16, paddingVertical: 11, borderRadius: radius.pill, backgroundColor: colors.veil },
  replyText: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.1, color: colors.ivory },
  hint: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 19, color: colors.gold, paddingHorizontal: gutter },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginHorizontal: spacing.md, padding: 6, overflow: 'hidden' },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 132,
    paddingLeft: 14,
    paddingTop: 11,
    paddingBottom: 11,
    fontFamily: fonts.medium,
    fontSize: 17,
    color: colors.ivory,
  },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ivory, alignItems: 'center', justifyContent: 'center' },
  closed: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg },
  closedText: { textAlign: 'center', fontSize: 15 },
});
