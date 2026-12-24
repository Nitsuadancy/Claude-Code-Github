import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { confirmAction, notify } from '@/lib/alert';
import { resetTo } from '@/lib/navigation';
import { formatE164UsPhone, isValidEmail } from '@/lib/validation';
import { useStore } from '@/state/store';
import { colors, fonts, spacing } from '@/theme';

import { Group, ListRow } from './list';
import { GoldButton, Heading, TextField, Wordmark } from './ui';

/** For a customer browsing before signing in: sign in, open a kitchen, help and the legal pages. */
export function GuestSettings() {
  const { dispatch } = useStore();
  return (
    <>
      <Group title="Account">
        <ListRow
          icon="account-outline"
          label="Sign in or join"
          onPress={() => router.push({ pathname: '/login', params: { then: '/foodie/profile' } })}
        />
        <ListRow
          icon="chef-hat"
          label="Become a Culinary Entrepreneur"
          detail="Open your own kitchen on Manna"
          onPress={() => {
            dispatch({ type: 'chooseRole', role: 'chef' });
            resetTo('/login');
          }}
        />
      </Group>
      <AboutManna />
      <Colophon />
    </>
  );
}

function AboutManna() {
  return (
    <Group title="Help and legal">
      <ListRow icon="lifebuoy" label="Help & support" onPress={() => router.push('/support')} />
      <ListRow icon="file-document-outline" label="Terms of Service" onPress={() => router.push('/legal/terms')} />
      <ListRow icon="shield-lock-outline" label="Privacy Policy" onPress={() => router.push('/legal/privacy')} />
    </Group>
  );
}

function Colophon() {
  return (
    <View style={styles.footer}>
      <Wordmark width={96} />
      <Text style={styles.version}>Version {Constants.expoConfig?.version ?? '0.1.0'} · Made with care</Text>
      <Text style={styles.version}>Demo kitchen photos from Wikimedia Commons</Text>
    </View>
  );
}

/** Profile editing plus role switching and sign out; shared by Foodie and Chef. */
export function AccountSettings({ showIdentity = true }: { showIdentity?: boolean } = {}) {
  const { state, dispatch } = useStore();
  const user = state.user;
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [error, setError] = useState<string | null>(null);
  if (!user) return null;

  const initials = user.name
    .split(' ')
    .map((p) => p.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const save = () => {
    if (!name.trim()) return setError('Name can’t be empty.');
    if ((user.role === 'chef' || email.trim()) && !isValidEmail(email)) return setError('Please enter a valid email.');
    setError(null);
    dispatch({
      type: 'updateProfile',
      changes: { name: name.trim(), email: email.trim() },
    });
    notify('Saved', 'Your profile is up to date.');
  };

  const switchRole = () => {
    dispatch({ type: 'chooseRole', role: user.role === 'chef' ? 'foodie' : 'chef' });
    resetTo('/');
  };

  const deleteAccount = () =>
    confirmAction(
      'Delete your account?',
      user.role === 'chef'
        ? 'This removes your profile, your kitchen and its menu, your orders and your reviews from Manna. It can’t be undone.'
        : 'This removes your profile, your orders, your reviews and your favorites from Manna. It can’t be undone.',
      'Delete account',
      () => {
        dispatch({ type: 'deleteAccount' });
        resetTo('/');
      },
    );

  const signOut = () => {
    dispatch({ type: 'signOut' });
    resetTo('/');
  };

  return (
    <View style={{ gap: 32 }}>
      {showIdentity ? (
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.initials}>{initials || 'M'}</Text>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Heading size={26}>{user.name || 'Your name'}</Heading>
            <Text style={styles.role}>{user.role === 'chef' ? 'Culinary Entrepreneur' : 'Foodie'}</Text>
          </View>
        </View>
      ) : null}

      <View style={{ gap: 12 }}>
        <Text style={styles.label}>Your details</Text>
        <TextField label="Full name" icon="account-outline" value={name} onChangeText={setName} />
        <TextField
          label={user.role === 'chef' ? 'Email' : 'Email (optional)'}
          icon="email-outline"
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <TextField label="Phone number" icon="lock-outline" value={formatE164UsPhone(user.phone)} editable={false} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <GoldButton title="Save changes" variant="outline" onPress={save} />
      </View>

      <Group title="Account">
        <ListRow
          icon={user.role === 'chef' ? 'silverware-variant' : 'chef-hat'}
          label={user.role === 'chef' ? 'Switch to Foodie' : 'Become a Culinary Entrepreneur'}
          detail={user.role === 'chef' ? 'Order from other kitchens' : 'Open your own kitchen on Manna'}
          onPress={switchRole}
        />
        {user.isAdmin ? <ListRow icon="shield-lock-outline" label="Manna team tools" onPress={() => router.push('/admin')} /> : null}
        <ListRow icon="logout" label="Sign out" onPress={signOut} trailing={null} />
      </Group>

      <AboutManna />

      {/* Deleting is rare and permanent, so it sits apart from everyday actions. */}
      <Pressable
        accessibilityRole="button"
        onPress={deleteAccount}
        hitSlop={8}
        style={({ pressed }) => [styles.deleteLink, pressed && { opacity: 0.6 }]}>
        <Text style={styles.deleteText}>Delete account</Text>
      </Pressable>

      <Colophon />
    </View>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.veilStrong },
  initials: { fontFamily: fonts.display, fontSize: 25, color: colors.gold },
  role: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted },
  label: { fontFamily: fonts.semibold, fontSize: 15, letterSpacing: -0.1, color: colors.textMuted, paddingHorizontal: 4 },
  error: { fontFamily: fonts.medium, color: colors.danger, fontSize: 14 },
  deleteLink: { alignSelf: 'center', paddingVertical: spacing.xs },
  deleteText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.danger },
  footer: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md, opacity: 0.8 },
  version: { fontFamily: fonts.body, fontSize: 13, color: colors.textFaint, textAlign: 'center' },
});
