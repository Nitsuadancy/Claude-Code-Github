import { type ReactNode, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { FormScreen } from '@/components/form-screen';
import { Group, ListRow } from '@/components/list';
import { Paper } from '@/components/material';
import { ProLocked, useProKitchen } from '@/components/pro-gate';
import { Sheet } from '@/components/sheet';
import { Body, Chip, FieldLabel, GoldButton, TextField, Toggle } from '@/components/ui';
import { confirmAction } from '@/lib/alert';
import { checkCodeDraft, codeUses, describeCode, isCodeLive, MAX_ACTIVE_CODES, normalizeCode } from '@/lib/discounts';
import * as haptics from '@/lib/haptics';
import { temptingPhotos } from '@/lib/taste';
import { newId } from '@/lib/validation';
import { useStore } from '@/state/store';
import { colors, fonts, radius } from '@/theme';
import type { DiscountCode, Restaurant } from '@/types';

const PITCH = 'Thank your regulars or run a launch special. You choose the amount, the end date and how many orders can use it.';

const PERCENTS = [10, 15, 20, 25];
const AMOUNTS = [300, 500, 1000];
const ENDS = [
  { label: 'No end date', days: null },
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
] as const;
const LIMITS = [null, 10, 25, 50] as const;

export default function DiscountCodes() {
  const { restaurant, pro } = useProKitchen();
  if (!restaurant || !pro) return <ProLocked title="Discount codes" icon="ticket-percent" pitch={PITCH} />;
  return <CodesScreen restaurant={restaurant} />;
}

function CodesScreen({ restaurant }: { restaurant: Restaurant }) {
  const { state, dispatch } = useStore();
  const [code, setCode] = useState('');
  const [kind, setKind] = useState<DiscountCode['kind']>('percent');
  const [value, setValue] = useState(15);
  const [newOnly, setNewOnly] = useState(false);
  const [ends, setEnds] = useState<number | null>(14);
  const [limit, setLimit] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const now = new Date();
  const codes = [...(restaurant.discountCodes ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const live = codes.filter((c) => isCodeLive(c, state.orders, restaurant.id, now));

  const save = () => {
    const at = new Date();
    const draft: DiscountCode = {
      id: newId('code'),
      code: normalizeCode(code),
      kind,
      value,
      newCustomersOnly: newOnly,
      maxUses: limit,
      endsAt: ends ? new Date(at.getTime() + ends * 86_400_000).toISOString() : null,
      createdAt: at.toISOString(),
    };
    const problem = checkCodeDraft(draft, codes, null);
    if (problem) return setError(problem);
    if (live.length >= MAX_ACTIVE_CODES) return setError(`You can have ${MAX_ACTIVE_CODES} codes running at once.`);
    haptics.success();
    dispatch({ type: 'saveDiscountCode', restaurantId: restaurant.id, code: draft });
    setCode('');
    setError(null);
    setCreating(false);
  };

  const manage = (c: DiscountCode) => {
    const used = codeUses(state.orders, restaurant.id, c.code);
    if (c.paused) {
      dispatch({ type: 'saveDiscountCode', restaurantId: restaurant.id, code: { ...c, paused: false } });
      return;
    }
    confirmAction(
      used ? `Stop ${c.code}?` : `Delete ${c.code}?`,
      used ? 'Customers can’t use it anymore. Orders that used it keep their discount.' : 'It stops working right away.',
      used ? 'Stop code' : 'Delete',
      () => dispatch({ type: 'removeDiscountCode', restaurantId: restaurant.id, codeId: c.id }),
    );
  };

  return (
    <FormScreen
      title="Discount codes"
      intro={codes.length ? 'Share one in your Instagram story, or send it to your regulars.' : undefined}
      footer={
        <GoldButton
          title="New code"
          icon="plus"
          onPress={() => {
            setError(null);
            setCreating(true);
          }}
        />
      }>
      {codes.length === 0 ? (
        <EmptyState
          photos={temptingPhotos([restaurant])}
          title="Thank your regulars"
          body="Make a code for a launch special or a second order. You choose the amount, the end date and how many orders can use it."
        />
      ) : null}
      {codes.length ? (
        <View style={{ gap: 14 }}>
          {codes.map((c) => {
            const used = codeUses(state.orders, restaurant.id, c.code);
            const on = isCodeLive(c, state.orders, restaurant.id, now);
            const status = c.paused
              ? 'Stopped'
              : c.endsAt && new Date(c.endsAt) <= now
                ? 'Ended'
                : !on
                  ? 'Used up'
                  : c.endsAt
                    ? `Live until ${new Date(c.endsAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`
                    : 'Live';
            return (
              <Paper
                key={c.id}
                style={!on && { opacity: 0.55 }}
                sections={[
                  <View key="code" style={{ gap: 3 }}>
                    <Text style={styles.codeText} numberOfLines={1} adjustsFontSizeToFit>
                      {c.code}
                    </Text>
                    <Text style={styles.codeMeta}>{describeCode(c)}</Text>
                  </View>,
                  <View key="use" style={styles.codeFoot}>
                    <View style={{ flex: 1, gap: 1 }}>
                      <Text style={styles.codeStatus}>{status}</Text>
                      <Text style={styles.codeUse}>
                        Used {used}
                        {c.maxUses !== null ? ` of ${c.maxUses}` : ''} {used === 1 && c.maxUses === null ? 'time' : 'times'}
                      </Text>
                    </View>
                    {c.paused || on ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={c.paused ? `Restart ${c.code}` : `Stop ${c.code}`}
                        onPress={() => manage(c)}
                        hitSlop={8}
                        style={({ pressed }) => [styles.manage, pressed && { opacity: 0.6 }]}>
                        <Text style={styles.manageText}>{c.paused ? 'Restart' : 'Stop'}</Text>
                      </Pressable>
                    ) : null}
                  </View>,
                ]}
              />
            );
          })}
        </View>
      ) : null}
      <Body muted style={{ fontSize: 15, lineHeight: 21 }}>
        Customers type the code at checkout. The discount comes off your food price, and Manna’s fees are worked out on
        what they actually pay.
      </Body>

      <Sheet
        visible={creating}
        title="New code"
        onClose={() => setCreating(false)}
        contentStyle={{ gap: 24 }}
        footer={
          <View style={{ gap: 12 }}>
            {error ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {error}
              </Text>
            ) : null}
            <GoldButton title="Create code" onPress={save} />
          </View>
        }>
        <TextField
          label="Code"
          value={code}
          onChangeText={(t) => {
            setCode(normalizeCode(t));
            setError(null);
          }}
          placeholder="WELCOME15"
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <Options label="Discount">
          <Chip
            label="Percent off"
            selected={kind === 'percent'}
            onPress={() => {
              setKind('percent');
              setValue(15);
            }}
          />
          <Chip
            label="Dollars off"
            selected={kind === 'amount'}
            onPress={() => {
              setKind('amount');
              setValue(500);
            }}
          />
        </Options>
        <Options label="How much">
          {(kind === 'percent' ? PERCENTS : AMOUNTS).map((v) => (
            <Chip
              key={v}
              label={kind === 'percent' ? `${v}%` : `$${v / 100}`}
              selected={value === v}
              onPress={() => setValue(v)}
            />
          ))}
        </Options>
        <Options label="Ends">
          {ENDS.map((e) => (
            <Chip key={e.label} label={e.label} selected={ends === e.days} onPress={() => setEnds(e.days)} />
          ))}
        </Options>
        <Options label="How many orders">
          {LIMITS.map((l) => (
            <Chip key={String(l)} label={l === null ? 'No limit' : `First ${l}`} selected={limit === l} onPress={() => setLimit(l)} />
          ))}
        </Options>
        <Group>
          <ListRow
            label="First orders only"
            detail="For people who haven’t ordered from you yet."
            trailing={<Toggle accessibilityLabel="First orders only" value={newOnly} onValueChange={setNewOnly} />}
          />
        </Group>
      </Sheet>
    </FormScreen>
  );
}

function Options({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: 9 }}>
      <FieldLabel>{label}</FieldLabel>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  error: { fontFamily: fonts.medium, fontSize: 15, color: colors.danger, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  codeText: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: 0.5, color: colors.ink },
  codeMeta: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.inkGold },
  codeFoot: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  codeStatus: { fontFamily: fonts.semibold, fontSize: 16, color: colors.ink },
  codeUse: { fontFamily: fonts.medium, fontSize: 15, color: colors.inkMuted, fontVariant: ['tabular-nums'] },
  manage: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: 'rgba(28,23,18,0.25)',
    justifyContent: 'center',
  },
  manageText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
});
