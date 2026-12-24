import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';

import { BakeDaysEditor } from '@/components/bake-days-editor';
import { ChefAvatar } from '@/components/chef';
import { DayPicker, FormSection, PhotoButton, UploadTile } from '@/components/form-bits';
import { IntroVideo } from '@/components/intro-video';
import { KitchenStudio } from '@/components/kitchen-studio';
import { Group, ListRow } from '@/components/list';
import { OptionSheet } from '@/components/option-sheet';
import { Page } from '@/components/page';
import { PageStrength } from '@/components/page-strength';
import { Photo } from '@/components/photo';
import { TwoStepHeader } from '@/components/two-step-header';
import { Body, Chip, GoldButton, PickerField, TextField, TextLink, Toggle } from '@/components/ui';
import { DEFAULT_ACCENT, KITCHEN_ACCENTS } from '@/data/accents';
import { CATEGORIES, CUISINES } from '@/data/categories';
import {
  ALL_NEIGHBORHOODS,
  DEFAULT_STATE,
  isComingSoon,
  isOpenState,
  openStateNames,
  stateName,
  US_STATES,
} from '@/data/regions';
import { centerOf } from '@/lib/geo';
import { distanceMiles } from '@/lib/location';
import { lookupZip } from '@/lib/zips';
import { capitalize, formatTime, hoursOn, TIME_SLOTS, WEEKDAYS } from '@/lib/hours';
import { INTRO_VIDEO_SECONDS, pickImages, pickIntroVideo } from '@/lib/images';
import { photoSource } from '@/lib/photo';
import { cleanInstagram, TAGLINE_MAX } from '@/lib/kitchen-style';
import { isReferralCode, kitchenForCode, normalizeReferralCode } from '@/lib/referrals';
import { digitsOnly, isValidZip } from '@/lib/validation';
import { useFieldErrors } from '@/lib/use-field-errors';
import { useAllRestaurants } from '@/state/store';
import { useRestaurantDraft } from '@/state/use-restaurant-draft';
import { colors, fonts, radius } from '@/theme';
import type { CategoryId, Restaurant, Weekday } from '@/types';
import { Icon } from '@/components/icon';

type Sheet = 'cuisine' | 'specialties' | 'open' | 'close' | 'prep' | null | 'state';

const PREP_OPTIONS = [15, 20, 25, 30, 40, 45, 60, 75, 90].map((m) => ({
  value: String(m),
  label: `About ${m} minutes`,
}));

const BIO_MAX = 280;
const OPEN_STATE_NAMES = openStateNames().join(', ');
type ErrorKey = 'name' | 'instagram' | 'invite' | 'cuisine' | 'neighborhood' | 'address' | 'city' | 'areaCode' | 'days' | 'hours';
type Errors = Partial<Record<ErrorKey, string>>;

/** Which error message each kitchen field can clear when it's edited. */
const ERROR_FOR_FIELD: Partial<Record<keyof Restaurant, ErrorKey>> = {
  name: 'name',
  instagram: 'instagram',
  referredBy: 'invite',
  cuisine: 'cuisine',
  neighborhood: 'neighborhood',
  state: 'neighborhood',
  address: 'address',
  city: 'city',
  areaCode: 'areaCode',
  workingDays: 'days',
  bakeDays: 'days',
  orderMode: 'days',
  openTime: 'hours',
  closeTime: 'hours',
  dayHours: 'hours',
};

type Part = 'basics' | 'extras' | 'place' | 'orders';
const PART_ORDER: Part[] = ['basics', 'extras', 'place', 'orders'];
const PART_ERRORS: Record<Part, ErrorKey[]> = {
  basics: ['name', 'cuisine'],
  extras: ['instagram', 'invite'],
  place: ['neighborhood', 'address', 'city', 'areaCode'],
  orders: ['days', 'hours'],
};

const TIME_OPTIONS = TIME_SLOTS.map((t) => ({
  value: t,
  label: formatTime(t),
}));

export default function RestaurantInformation() {
  const { draft, update: updateDraft, save } = useRestaurantDraft();
  const allKitchens = useAllRestaurants();
  const [step, setStep] = useState<1 | 2>(1);
  const [sheet, setSheet] = useState<Sheet>(null);
  // Which day's opening or closing time is being picked, for days with their own hours.
  const [dayPick, setDayPick] = useState<{
    day: Weekday;
    which: 'open' | 'close';
  } | null>(null);
  const [splitHours, setSplitHours] = useState(() => Object.keys(draft.dayHours ?? {}).length > 0);
  const { errors, setErrors, clear } = useFieldErrors<ErrorKey>();
  // Editing a field hides its error straight away, instead of waiting for the next tap on Next.
  const update = (changes: Partial<Restaurant>) => {
    updateDraft(changes);
    const fixed = (Object.keys(changes) as (keyof Restaurant)[]).flatMap((k) => ERROR_FOR_FIELD[k] ?? []);
    if (fixed.length) clear(...fixed);
  };
  const [spotPlace, setSpotPlace] = useState('');
  const [spotWhen, setSpotWhen] = useState('');
  const scroller = useRef<ScrollViewInstance>(null);
  // Where each part of the form starts, so a missed field can be scrolled to.
  const tops = useRef<Partial<Record<Part, number>>>({});
  /** Shows what needs fixing and scrolls to the first of it. */
  const showErrors = (e: Errors): boolean => {
    setErrors(e);
    const missed = PART_ORDER.find((part) => PART_ERRORS[part].some((k) => e[k]));
    if (!missed) return false;
    scroller.current?.scrollTo({ y: Math.max((tops.current[missed] ?? 0) - 90, 0), animated: true });
    return true;
  };

  const next = () => {
    if (step === 1) {
      const e: Errors = {};
      if (!draft.name.trim()) e.name = 'Give your kitchen a name.';
      if (!draft.cuisine) e.cuisine = 'Choose a cuisine.';
      const instagram = cleanInstagram(draft.instagram ?? '');
      if (draft.instagram && !instagram) e.instagram = 'Use just your username, like @susiessweets.';
      // An invite code from another cook: checked against the kitchens Manna knows (the server checks again).
      const invite = draft.referredBy ? normalizeReferralCode(draft.referredBy) : '';
      const inviter = invite ? kitchenForCode(allKitchens, invite) : undefined;
      if (invite && (!isReferralCode(invite) || !inviter)) e.invite = 'We couldn’t find that invite code. Check it with the cook who sent it.';
      else if (inviter && inviter.id === draft.id) e.invite = 'That’s your own code. Share it with other cooks instead.';
      if (showErrors(e)) return;
      save({
        name: draft.name.trim(),
        tagline: (draft.tagline ?? '').trim(),
        instagram,
        referredBy: invite || undefined,
      });
      setStep(2);
      scroller.current?.scrollTo({ y: 0, animated: false });
      return;
    }
    const e: Errors = {};
    // Cooks in states Manna hasn't opened yet can still save; they open their kitchen once it launches there.
    if (!draft.neighborhood.trim()) e.neighborhood = 'Name your neighborhood or area.';
    if (!draft.address.trim()) e.address = 'Enter the pickup address.';
    if (!draft.city.trim()) e.city = 'Enter a city.';
    const zipPlace = lookupZip(draft.areaCode);
    if (!isValidZip(draft.areaCode)) e.areaCode = 'Enter a 5-digit ZIP code.';
    else if (!zipPlace) e.areaCode = 'We couldn’t find that ZIP code.';
    else if (zipPlace.state !== kitchenState)
      e.areaCode = `That ZIP is in ${stateName(zipPlace.state)}. Check your state or ZIP.`;
    if (bakeDayMode) {
      if (!(draft.bakeDays ?? []).length) e.days = 'Pick a day and pickup times below, then tap “Add bake day”.';
    } else {
      if (draft.workingDays.length === 0) e.days = 'Pick at least one day.';
      if (!draft.openTime || !draft.closeTime) e.hours = 'Set your opening and closing times.';
      else if (draft.openTime === draft.closeTime) e.hours = 'Opening and closing times can’t match.';
      else if (splitHours && draft.workingDays.some((d) => !hoursOn(draft, d))) {
        e.hours = 'Each day needs an opening and a closing time that differ.';
      }
    }
    if (showErrors(e)) return;
    save();
    router.back();
  };

  const toggleDay = (day: Weekday) =>
    update({
      workingDays: draft.workingDays.includes(day)
        ? draft.workingDays.filter((d) => d !== day)
        : [...draft.workingDays, day],
    });

  const allSelected = draft.workingDays.length === WEEKDAYS.length;
  const bakeDayMode = draft.orderMode === 'bake-days';
  const kitchenState = draft.state ?? DEFAULT_STATE;
  const stateOpen = isOpenState(kitchenState);
  // Suggestions for the public area name: neighborhoods Manna has mapped near the ZIP, and the ZIP's city.
  const zipFound = lookupZip(draft.areaCode);
  const zipCity = zipFound?.city ?? null;
  const areaIdeas = zipFound
    ? [
        ...ALL_NEIGHBORHOODS.filter((n) => {
          const c = centerOf(n);
          return c && distanceMiles(c, zipFound) <= 8;
        }).slice(0, 8),
        ...(zipCity ? [zipCity] : []),
      ]
    : [];

  const chooseLogo = async () => {
    const [uri] = await pickImages(1);
    if (uri) update({ logoUri: uri });
  };
  const chooseMe = async () => {
    const [uri] = await pickImages(1);
    if (uri) update({ chefPhotoUri: uri });
  };
  const missed = Object.values(errors).find(Boolean);

  return (
    <>
      <Page
        title={step === 1 ? 'Make it yours' : 'Where and when'}
        intro={
          step === 1
            ? 'This is your page on Manna. The more of you in it, the more neighbors order.'
            : 'Where people pick up, and when you cook.'
        }
        ambient={draft.coverUris[0]}
        onBack={() => (step === 2 ? setStep(1) : router.back())}
        scrollRef={scroller}
        contentStyle={{ gap: 44 }}
        footer={
          <View style={{ gap: 12 }}>
            {missed ? (
              <Text accessibilityRole="alert" style={[styles.error, { textAlign: 'center' }]}>
                {missed}
              </Text>
            ) : null}
            <GoldButton title={step === 1 ? 'Next' : 'Save'} chevron={step === 1} onPress={next} />
          </View>
        }>
        <TwoStepHeader step={step} labels={['Your page', 'Pickup and hours']} />

        {step === 1 ? (
          <>
            <View style={{ gap: 14 }}>
              <KitchenStudio draft={draft} onCovers={(coverUris) => update({ coverUris })} />
              <PageStrength restaurant={draft} here="/chef/setup/information" />
            </View>

            <FormSection title="The basics" onLayout={(e) => {
                tops.current.basics = e.nativeEvent.layout.y;
              }}>
              <TextField
                label="Kitchen name"
                placeholder="e.g. Mrs. Susie’s Kitchen"
                value={draft.name}
                onChangeText={(name) => update({ name })}
                error={errors.name}
              />
              <TextField
                label={`Tagline (${(draft.tagline ?? '').length}/${TAGLINE_MAX})`}
                placeholder="Small-batch sourdough, baked Saturdays"
                maxLength={TAGLINE_MAX}
                value={draft.tagline ?? ''}
                onChangeText={(tagline) => update({ tagline })}
              />
              <PickerField
                label="Cuisine"
                placeholder="Choose a cuisine"
                value={draft.cuisine || null}
                onPress={() => setSheet('cuisine')}
                error={errors.cuisine}
              />
              <PickerField
                label="Specialties (optional)"
                placeholder="Vegan, Bakery, Late Night Bites…"
                value={
                  draft.categories.length
                    ? draft.categories.map((c) => CATEGORIES.find((x) => x.id === c)?.label).join(', ')
                    : null
                }
                onPress={() => setSheet('specialties')}
              />
            </FormSection>

            <FormSection title="Your look" note="Your logo and color carry through your page and your Instagram Story card.">
              <View style={styles.look}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={draft.logoUri ? 'Change logo' : 'Upload logo'}
                  onPress={() => void chooseLogo()}
                  style={({ pressed }) => [styles.logo, pressed && { opacity: 0.7 }]}>
                  {draft.logoUri ? (
                    <Image source={photoSource(draft.logoUri, 'thumb')} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : (
                    <>
                      <Icon name="image-plus" size={26} color={colors.gold} />
                      <Text style={styles.logoText}>Logo</Text>
                    </>
                  )}
                </Pressable>
                <View style={{ flex: 1, gap: 12 }}>
                  <Text style={styles.accentName}>
                    {KITCHEN_ACCENTS.find((a) => a.id === (draft.accent ?? DEFAULT_ACCENT))?.label}
                  </Text>
                  <View style={styles.swatches} accessibilityRole="radiogroup" accessibilityLabel="Accent color">
                    {KITCHEN_ACCENTS.map((a) => {
                      const on = (draft.accent ?? DEFAULT_ACCENT) === a.id;
                      return (
                        <Pressable
                          key={a.id}
                          accessibilityRole="radio"
                          accessibilityLabel={a.label}
                          accessibilityState={{ checked: on }}
                          onPress={() => update({ accent: a.id })}
                          style={[styles.swatch, on && { borderColor: a.color }]}>
                          <View style={[styles.swatchFill, { backgroundColor: a.color }]}>
                            {on ? <Icon name="check" size={17} color={colors.ink} /> : null}
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </View>
            </FormSection>

            <FormSection title="You" note="Neighbors buy from people. Say where your recipes come from.">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={draft.chefPhotoUri ? 'Change your photo' : 'Add your photo'}
                onPress={() => void chooseMe()}
                style={({ pressed }) => [styles.me, pressed && { opacity: 0.7 }]}>
                <ChefAvatar name={draft.chefName || 'Chef'} photoUri={draft.chefPhotoUri} size={92} />
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.meTitle}>{draft.chefPhotoUri ? 'Looking good' : 'Add your photo'}</Text>
                  <Body muted style={styles.small}>
                    {draft.chefPhotoUri ? 'Tap to change it.' : 'Warm light, in your kitchen, builds trust instantly.'}
                  </Body>
                </View>
              </Pressable>
              <TextField
                label={`Your story (${draft.chefBio.length}/${BIO_MAX})`}
                placeholder="I learned to cook in my grandmother’s kitchen…"
                multiline
                maxLength={BIO_MAX}
                value={draft.chefBio}
                onChangeText={(chefBio) => update({ chefBio })}
              />
              {draft.introVideoUri ? (
                <View style={styles.introPreview}>
                  <IntroVideo uri={draft.introVideoUri} chefName={draft.chefName || 'you'} style={{ width: '100%', aspectRatio: 4 / 5 }} />
                  <PhotoButton icon="close" label="Remove video" onPress={() => update({ introVideoUri: undefined })} />
                </View>
              ) : (
                <UploadTile
                  icon="play"
                  label={`Add a ${INTRO_VIDEO_SECONDS}-second hello`}
                  hint="Say hi and show your kitchen. It plays quietly on your page until someone taps for sound."
                  onPress={async () => {
                    const uri = await pickIntroVideo();
                    if (uri) update({ introVideoUri: uri });
                  }}
                />
              )}
            </FormSection>

            <FormSection title="A few extras" onLayout={(e) => {
                tops.current.extras = e.nativeEvent.layout.y;
              }}>
              <PickerField
                label="Typical prep time"
                placeholder="How long does an order take?"
                value={`About ${draft.prepMinutes} minutes`}
                onPress={() => setSheet('prep')}
              />
              <TextField
                label="Instagram (optional)"
                placeholder="@yourkitchen"
                icon="instagram"
                autoCapitalize="none"
                autoCorrect={false}
                value={draft.instagram ? `@${draft.instagram}` : ''}
                onChangeText={(text) =>
                  update({
                    instagram: text.replace(/^@/, '').replace(/\s/g, '').toLowerCase(),
                  })
                }
                error={errors.instagram}
              />
              {draft.status === 'live' ? null : (
                <>
                  <TextField
                    label="Invite code (optional)"
                    placeholder="SUSIES-7K2Q"
                    icon="ticket-percent"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    value={draft.referredBy ?? ''}
                    onChangeText={(text) => update({ referredBy: text.toUpperCase().replace(/\s/g, '') })}
                    error={errors.invite}
                  />
                  <Body muted style={styles.small}>
                    Did a cook invite you? Enter their code, and you’ll both get a month with no Manna fee when your
                    kitchen opens.
                  </Body>
                </>
              )}
            </FormSection>
          </>
        ) : (
          <>
            <FormSection
              title="Pickup spot"
              note="Customers see only your neighborhood. Your address is shared once you accept their order."
              onLayout={(e) => {
                tops.current.place = e.nativeEvent.layout.y;
              }}>
              <TextField
                label="Pickup address"
                placeholder="Street address"
                icon="map-marker-outline"
                textContentType="fullStreetAddress"
                value={draft.address}
                onChangeText={(address) => update({ address })}
                error={errors.address}
              />
              <View style={styles.pair}>
                <TextField
                  containerStyle={{ flex: 1 }}
                  label="City"
                  placeholder="City"
                  textContentType="addressCity"
                  value={draft.city}
                  onChangeText={(city) => update({ city })}
                  error={errors.city}
                />
                <TextField
                  containerStyle={{ flex: 1 }}
                  label="ZIP code"
                  placeholder="ZIP"
                  keyboardType="number-pad"
                  textContentType="postalCode"
                  maxLength={5}
                  value={draft.areaCode}
                  onChangeText={(t) => {
                    const areaCode = digitsOnly(t).slice(0, 5);
                    const found = lookupZip(areaCode);
                    // A known ZIP fills in the city and state.
                    update(
                      found
                        ? {
                            areaCode,
                            city: draft.city.trim() ? draft.city : found.city,
                            state: found.state,
                          }
                        : { areaCode },
                    );
                  }}
                  error={errors.areaCode}
                />
              </View>
              <PickerField
                label="State"
                placeholder="Choose your state"
                value={stateName(kitchenState)}
                onPress={() => setSheet('state')}
              />
              {stateOpen ? null : (
                <Body muted style={styles.small}>
                  {isComingSoon(kitchenState)
                    ? `Manna is opening in ${stateName(kitchenState)} soon. Set up your kitchen now, and you can open it the day ${stateName(kitchenState)} launches.`
                    : `Manna isn’t open in ${stateName(kitchenState)} yet; it’s in ${OPEN_STATE_NAMES} for now. Save your kitchen, and you can open it as soon as Manna launches in ${stateName(kitchenState)}.`}
                </Body>
              )}
              <TextField
                label="Neighborhood or area"
                placeholder={zipCity ?? 'College Park'}
                maxLength={40}
                value={draft.neighborhood}
                onChangeText={(neighborhood) => update({ neighborhood })}
                error={errors.neighborhood}
              />
              {areaIdeas.length ? (
                <View style={styles.areaIdeas}>
                  {areaIdeas.map((n) => (
                    <Chip key={n} label={n} selected={draft.neighborhood === n} onPress={() => update({ neighborhood: n })} />
                  ))}
                </View>
              ) : null}
            </FormSection>

            <FormSection title="Finding your door" note="Shared with the address, so nobody rings the wrong bell.">
              <TextField
                label="Pickup instructions (optional)"
                placeholder="Cooler on the porch, ring once."
                maxLength={140}
                value={draft.pickupInstructions ?? ''}
                onChangeText={(pickupInstructions) => update({ pickupInstructions })}
              />
              {draft.pickupPhotoUri ? (
                <View>
                  <Photo uri={draft.pickupPhotoUri} size="card" style={styles.pickupPhoto} />
                  <PhotoButton icon="close" label="Remove pickup spot photo" onPress={() => update({ pickupPhotoUri: undefined })} />
                </View>
              ) : (
                <UploadTile
                  icon="camera-plus-outline"
                  label="Add a photo of your pickup spot"
                  hint="Your door, gate or cooler."
                  onPress={async () => {
                    const [uri] = await pickImages(1, [4, 3]);
                    if (uri) update({ pickupPhotoUri: uri });
                  }}
                />
              )}
            </FormSection>

            <FormSection title="How you take orders" onLayout={(e) => {
                tops.current.orders = e.nativeEvent.layout.y;
              }}>
              <View style={{ gap: 10 }} accessibilityRole="radiogroup">
                {(
                  [
                    [
                      'bake-days',
                      'Bake days',
                      'Recommended. Customers order ahead, you bake in one batch, and they pick up in a window.',
                    ],
                    ['hours', 'Set hours', 'Customers order while you’re open and pick up when it’s ready.'],
                  ] as const
                ).map(([mode, title, body]) => {
                  const on = (draft.orderMode ?? 'hours') === mode;
                  return (
                    <Pressable
                      key={mode}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: on }}
                      onPress={() => update({ orderMode: mode })}
                      style={({ pressed }) => [styles.mode, on && styles.modeOn, pressed && { opacity: 0.85 }]}>
                      <Text style={[styles.modeTitle, on && { color: colors.ink }]}>{title}</Text>
                      <Text style={[styles.modeBody, on && { color: colors.inkMuted }]}>{body}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {bakeDayMode ? (
                <BakeDaysEditor
                  value={draft.bakeDays ?? []}
                  onChange={(bakeDays) => update({ bakeDays })}
                  error={errors.days}
                />
              ) : (
                <>
                  <View style={styles.daysTop}>
                    <Text style={styles.subTitle}>Working days</Text>
                    <TextLink
                      title={allSelected ? 'Clear all' : 'Select all'}
                      onPress={() => update({ workingDays: allSelected ? [] : [...WEEKDAYS] })}
                    />
                  </View>
                  <DayPicker multiple selected={draft.workingDays} onPress={toggleDay} />
                  {errors.days ? <Text style={styles.error}>{errors.days}</Text> : null}
                  <View style={styles.pair}>
                    <PickerField
                      containerStyle={{ flex: 1 }}
                      label="Opens"
                      placeholder="Opening time"
                      icon="clock-outline"
                      value={draft.openTime ? formatTime(draft.openTime) : null}
                      onPress={() => setSheet('open')}
                    />
                    <PickerField
                      containerStyle={{ flex: 1 }}
                      label="Closes"
                      placeholder="Closing time"
                      icon="clock-outline"
                      value={draft.closeTime ? formatTime(draft.closeTime) : null}
                      onPress={() => setSheet('close')}
                    />
                  </View>
                  <Body muted style={styles.small}>
                    Closing after midnight? Pick an earlier close time, like 6:00 PM to 2:00 AM.
                  </Body>
                  <Group>
                    <ListRow
                      label="Different hours on some days"
                      detail="For example, shorter Saturdays or a late Friday."
                      trailing={
                        <Toggle
                          accessibilityLabel="Different hours on some days"
                          value={splitHours}
                          onValueChange={(on) => {
                            setSplitHours(on);
                            if (!on) update({ dayHours: {} });
                          }}
                        />
                      }
                    />
                  </Group>
                  {splitHours
                    ? WEEKDAYS.filter((d) => draft.workingDays.includes(d)).map((day) => {
                        const own = draft.dayHours?.[day];
                        const h = own ?? {
                          open: draft.openTime,
                          close: draft.closeTime,
                        };
                        return (
                          <View key={day} style={styles.dayHoursRow}>
                            <Text style={styles.dayHoursName}>{capitalize(day).slice(0, 3)}</Text>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`${capitalize(day)} opens ${h.open ? formatTime(h.open) : 'not set'}`}
                              onPress={() => setDayPick({ day, which: 'open' })}
                              style={[styles.dayHoursTime, own && styles.dayHoursOwn]}>
                              <Text style={styles.dayHoursText}>{h.open ? formatTime(h.open) : 'Opens'}</Text>
                            </Pressable>
                            <Text style={styles.dayHoursDash}>to</Text>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`${capitalize(day)} closes ${h.close ? formatTime(h.close) : 'not set'}`}
                              onPress={() => setDayPick({ day, which: 'close' })}
                              style={[styles.dayHoursTime, own && styles.dayHoursOwn]}>
                              <Text style={styles.dayHoursText}>{h.close ? formatTime(h.close) : 'Closes'}</Text>
                            </Pressable>
                          </View>
                        );
                      })
                    : null}
                  {errors.hours ? <Text style={styles.error}>{errors.hours}</Text> : null}
                </>
              )}
            </FormSection>

            <FormSection
              title="Find me in person"
              note="Optional. Sell at a market or a coffee shop pop-up? Add it so customers can find you there too.">
              {(draft.inPerson ?? []).length ? (
                <Group>
                  {(draft.inPerson ?? []).map((spot, i) => (
                    <ListRow
                      key={`${spot.place}-${i}`}
                      icon="map-marker-outline"
                      label={spot.place}
                      detail={spot.when}
                      trailing={
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${spot.place}`}
                          hitSlop={12}
                          onPress={() => update({ inPerson: (draft.inPerson ?? []).filter((_, j) => j !== i) })}>
                          <Icon name="close" size={20} color={colors.textMuted} />
                        </Pressable>
                      }
                    />
                  ))}
                </Group>
              ) : null}
              {(draft.inPerson ?? []).length < 3 ? (
                <>
                  <TextField
                    label="Where"
                    placeholder="Saturday market, College Park"
                    value={spotPlace}
                    onChangeText={setSpotPlace}
                  />
                  <TextField label="When" placeholder="Saturdays, 8 AM – noon" value={spotWhen} onChangeText={setSpotWhen} />
                  <GoldButton
                    title="Add this spot"
                    variant="outline"
                    disabled={!spotPlace.trim() || !spotWhen.trim()}
                    onPress={() => {
                      update({
                        inPerson: [...(draft.inPerson ?? []), { place: spotPlace.trim(), when: spotWhen.trim() }],
                      });
                      setSpotPlace('');
                      setSpotWhen('');
                    }}
                  />
                </>
              ) : null}
            </FormSection>
          </>
        )}
      </Page>

      <OptionSheet
        visible={sheet === 'cuisine'}
        title="Cuisine"
        options={CUISINES.map((c) => ({ value: c, label: c }))}
        selected={draft.cuisine ? [draft.cuisine] : []}
        onSelect={([cuisine]) => update({ cuisine: cuisine ?? '' })}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'prep'}
        title="Typical prep time"
        options={PREP_OPTIONS}
        selected={[String(draft.prepMinutes)]}
        onSelect={([m]) => update({ prepMinutes: Number(m ?? 30) })}
        onClose={() => setSheet(null)}
      />
      <OptionSheet<CategoryId>
        visible={sheet === 'specialties'}
        title="Specialties"
        multiple
        options={CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
        selected={draft.categories}
        onSelect={(categories) => update({ categories })}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'state'}
        title="State"
        options={[
          ...US_STATES.filter((st) => isOpenState(st.code)),
          ...US_STATES.filter((st) => isComingSoon(st.code)),
          ...US_STATES.filter((st) => !isOpenState(st.code) && !isComingSoon(st.code)),
        ].map((st) => ({
          value: st.code,
          label: isOpenState(st.code)
            ? st.name
            : isComingSoon(st.code)
              ? `${st.name} · opening soon`
              : `${st.name} · coming later`,
        }))}
        selected={[kitchenState]}
        onSelect={([code]) => {
          if (!code) return;
          update({ state: code });
        }}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={dayPick !== null}
        title={dayPick ? `${capitalize(dayPick.day)} ${dayPick.which === 'open' ? 'opens' : 'closes'}` : ''}
        options={TIME_OPTIONS}
        selected={(() => {
          if (!dayPick) return [];
          const h = draft.dayHours?.[dayPick.day] ?? {
            open: draft.openTime,
            close: draft.closeTime,
          };
          const t = dayPick.which === 'open' ? h.open : h.close;
          return t ? [t] : [];
        })()}
        onSelect={([t]) => {
          if (!dayPick || !t) return;
          const current = draft.dayHours?.[dayPick.day] ?? {
            open: draft.openTime,
            close: draft.closeTime,
          };
          const next = dayPick.which === 'open' ? { ...current, open: t } : { ...current, close: t };
          const same = next.open === draft.openTime && next.close === draft.closeTime;
          const dayHours = { ...(draft.dayHours ?? {}) };
          // A day back on the usual hours needs no entry of its own.
          if (same) delete dayHours[dayPick.day];
          else dayHours[dayPick.day] = next;
          update({ dayHours });
        }}
        onClose={() => setDayPick(null)}
      />
      <OptionSheet
        visible={sheet === 'open'}
        title="Opens at"
        options={TIME_OPTIONS}
        selected={draft.openTime ? [draft.openTime] : []}
        onSelect={([openTime]) => update({ openTime: openTime ?? '' })}
        onClose={() => setSheet(null)}
      />
      <OptionSheet
        visible={sheet === 'close'}
        title="Closes at"
        options={TIME_OPTIONS}
        selected={draft.closeTime ? [draft.closeTime] : []}
        onSelect={([closeTime]) => update({ closeTime: closeTime ?? '' })}
        onClose={() => setSheet(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  small: { fontSize: 15, lineHeight: 21 },
  error: { fontFamily: fonts.medium, color: colors.danger, fontSize: 15, lineHeight: 21 },
  pair: { flexDirection: 'row', gap: 12 },
  look: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  logo: {
    width: 104,
    height: 104,
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: colors.veil,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  logoText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ivory },
  accentName: { fontFamily: fonts.display, fontSize: 20, letterSpacing: -0.6, color: colors.ivory },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginLeft: -4 },
  swatch: { padding: 3, borderRadius: 24, borderWidth: 2, borderColor: 'transparent' },
  swatchFill: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  me: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  meTitle: { fontFamily: fonts.display, fontSize: 20, letterSpacing: -0.6, color: colors.ivory },
  introPreview: { width: '70%', borderRadius: radius.lg, overflow: 'hidden' },
  areaIdeas: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: -4 },
  pickupPhoto: { width: '100%', aspectRatio: 4 / 3, borderRadius: radius.lg },
  // The chosen way of taking orders turns to paper.
  mode: { gap: 5, borderRadius: radius.lg, padding: 20, backgroundColor: colors.veil },
  modeOn: { backgroundColor: colors.paper },
  modeTitle: { fontFamily: fonts.display, fontSize: 21, letterSpacing: -0.6, color: colors.ivory },
  modeBody: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 21, color: colors.textMuted },
  daysTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  subTitle: { fontFamily: fonts.semibold, fontSize: 17, letterSpacing: -0.3, color: colors.ivory },
  dayHoursRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dayHoursName: { width: 46, fontFamily: fonts.semibold, fontSize: 16, color: colors.ivory },
  dayHoursTime: {
    flex: 1,
    minHeight: 50,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.veil,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayHoursOwn: { borderColor: colors.gold },
  dayHoursText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.text, fontVariant: ['tabular-nums'] },
  dayHoursDash: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted },
});
