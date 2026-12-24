import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Group, ListRow } from '@/components/list';
import { Glass } from '@/components/material';
import { Page } from '@/components/page';
import { Body, Chip, GoldButton, Heading, TextField, Toggle } from '@/components/ui';
import { confirmAction } from '@/lib/alert';
import { ALLERGENS, DIETARY_TAGS } from '@/lib/dietary';
import { pickImages } from '@/lib/images';
import { MENU_SECTIONS, removeDish, saveDish } from '@/lib/menu';
import { parsePriceToCents } from '@/lib/money';
import { photoSource } from '@/lib/photo';
import { hasPro } from '@/lib/pro';
import { useFieldErrors } from '@/lib/use-field-errors';
import { digitsOnly, newId } from '@/lib/validation';
import { useRestaurantDraft } from '@/state/use-restaurant-draft';
import { colors, fonts, radius } from '@/theme';
import type { Allergen, DietaryTag, MenuItem } from '@/types';

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** One dish: add it, or edit the one named by `id`. The photo leads, the way it will for customers. */
export default function DishEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { draft, save } = useRestaurantDraft();
  const existing = draft.menu.find((m) => m.id === id);
  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [price, setPrice] = useState(existing ? (existing.priceCents / 100).toFixed(2) : '');
  const [photoUri, setPhotoUri] = useState(existing?.photoUri);
  const [dietary, setDietary] = useState<DietaryTag[]>(existing?.dietary ?? []);
  const [allergens, setAllergens] = useState<Allergen[]>(existing?.allergens ?? []);
  const [limit, setLimit] = useState(existing?.dailyLimit ? String(existing.dailyLimit) : '');
  const [section, setSection] = useState(existing?.section ?? '');
  const [dropOnly, setDropOnly] = useState(!!existing?.dropOnly);
  const { errors, setErrors, clear } = useFieldErrors<'name' | 'price' | 'limit'>();

  const choosePhoto = async () => {
    const [uri] = await pickImages(1);
    if (uri) setPhotoUri(uri);
  };

  const submit = () => {
    const cents = parsePriceToCents(price);
    const dailyLimit = limit.trim() ? Number(limit) : null;
    const e: typeof errors = {};
    if (!name.trim()) e.name = 'Name your dish.';
    if (cents === null || cents <= 0) e.price = 'Enter a price, like 12.50.';
    if (dailyLimit !== null && dailyLimit < 1) e.limit = 'Use at least 1, or leave blank for no limit.';
    setErrors(e);
    if (Object.keys(e).length || cents === null) return;
    const item: MenuItem = {
      id: existing?.id ?? newId('item'),
      name: name.trim(),
      description: description.trim(),
      priceCents: cents,
      available: existing?.available ?? true,
      photoUri,
      dietary,
      allergens,
      dailyLimit,
      section: section || undefined,
      ...(dropOnly ? { dropOnly: true } : {}),
    };
    save(saveDish(draft, item));
    router.back();
  };

  const remove = (dish: MenuItem) =>
    confirmAction(
      `Delete ${dish.name}?`,
      'It comes off your menu for good. To take it off for a day, switch it off instead.',
      'Delete',
      () => {
        save(removeDish(draft, dish.id));
        router.back();
      },
      'Keep it',
    );

  return (
    <Page
      title={existing ? 'Edit dish' : 'New dish'}
      ambient={photoUri}
      footer={<GoldButton title={existing ? 'Save dish' : 'Add to menu'} onPress={submit} />}
      contentStyle={{ gap: 30 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={photoUri ? 'Change dish photo' : 'Add dish photo'}
        onPress={() => void choosePhoto()}
        style={({ pressed }) => [styles.photo, pressed && { opacity: 0.85 }]}>
        {photoUri ? (
          <>
            <Image source={photoSource(photoUri, 'card')} style={StyleSheet.absoluteFill} contentFit="cover" />
            <Glass round={radius.pill} style={styles.change}>
              <Icon name="camera-plus-outline" size={18} color={colors.ivory} />
              <Text style={styles.changeText}>Change photo</Text>
            </Glass>
          </>
        ) : (
          <View style={styles.empty}>
            <Icon name="camera-plus-outline" size={38} color={colors.gold} />
            <Text style={styles.emptyTitle}>Add a mouth-watering photo</Text>
            <Text style={styles.emptyHint}>Natural light, close up, on a clean plate</Text>
          </View>
        )}
      </Pressable>

      <View style={styles.fields}>
        <TextField
          label="Dish name"
          placeholder="Grandma’s Peach Cobbler"
          value={name}
          onChangeText={(t) => {
            setName(t);
            clear('name');
          }}
          error={errors.name}
        />
        <TextField
          label="Description"
          placeholder="What makes it special?"
          value={description}
          onChangeText={setDescription}
          multiline
        />
        <View style={styles.pair}>
          <TextField
            containerStyle={{ flex: 1 }}
            label="Price"
            placeholder="12.50"
            icon="currency-usd"
            keyboardType="decimal-pad"
            value={price}
            onChangeText={(t) => {
              setPrice(t);
              clear('price');
            }}
            error={errors.price}
          />
          <TextField
            containerStyle={{ flex: 1 }}
            label="Daily limit"
            placeholder="No limit"
            keyboardType="number-pad"
            maxLength={3}
            value={limit}
            onChangeText={(t) => {
              setLimit(digitsOnly(t));
              clear('limit');
            }}
            error={errors.limit}
          />
        </View>
        <Body muted style={styles.hint}>
          The limit is the most you’ll make in a day. Customers see “Only 3 left today” as it runs low.
        </Body>
      </View>

      <Choices title="Contains" note="Customers with allergies rely on this. When in doubt, include it.">
        {ALLERGENS.map((a) => (
          <Chip
            key={a.value}
            label={a.label}
            selected={allergens.includes(a.value)}
            onPress={() => setAllergens((list) => toggle(list, a.value))}
          />
        ))}
      </Choices>

      <Choices title="Good for">
        {DIETARY_TAGS.map((t) => (
          <Chip
            key={t.value}
            label={t.label}
            selected={dietary.includes(t.value)}
            onPress={() => setDietary((d) => toggle(d, t.value))}
          />
        ))}
      </Choices>

      <Choices title="Menu section" note="Groups your menu once it grows. Leave it off if you only sell a few things.">
        {MENU_SECTIONS.map((label) => (
          <Chip key={label} label={label} selected={section === label} onPress={() => setSection(section === label ? '' : label)} />
        ))}
      </Choices>

      {hasPro(draft, new Date()) || dropOnly ? (
        <Group>
          <ListRow
            icon="calendar-clock"
            label="Only in drops"
            detail="Keep it off your everyday menu and sell it in a drop, like holiday pies."
            trailing={<Toggle accessibilityLabel="Only in drops" value={dropOnly} onValueChange={setDropOnly} />}
          />
        </Group>
      ) : null}

      {existing ? (
        <Group>
          <ListRow icon="trash-can-outline" label="Delete this dish" danger onPress={() => remove(existing)} />
        </Group>
      ) : null}
    </Page>
  );
}

function Choices({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 13 }}>
      <View style={{ gap: 3 }}>
        <Heading size={20}>{title}</Heading>
        {note ? (
          <Body muted style={styles.hint}>
            {note}
          </Body>
        ) : null}
      </View>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { aspectRatio: 4 / 3, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.veil },
  change: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    overflow: 'hidden',
  },
  changeText: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.2, color: colors.ivory },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 5, padding: 24 },
  emptyTitle: { fontFamily: fonts.display, fontSize: 21, letterSpacing: -0.6, color: colors.ivory, marginTop: 10, textAlign: 'center' },
  emptyHint: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted, textAlign: 'center' },
  fields: { gap: 16 },
  pair: { flexDirection: 'row', gap: 12 },
  hint: { fontSize: 15, lineHeight: 21 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
});
