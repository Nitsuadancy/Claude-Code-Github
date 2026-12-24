import { LinearGradient } from 'expo-linear-gradient';
import { type Href, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CodeInput } from '@/components/code-input';
import { Photo } from '@/components/photo';
import { BackButton, Body, GoldButton, Heading, TextLink, webNoOutline, Wordmark } from '@/components/ui';
import { resetTo } from '@/lib/navigation';
import { digitsOnly, formatUsPhone, isValidUsPhone, newId } from '@/lib/validation';
import {
  loadProfile,
  saveProfile,
  sendCode as remoteSendCode,
  verifyCode as remoteVerifyCode,
} from '@/lib/remote/api';
import { signInWithApple, signInWithGoogle, type SocialSignIn } from '@/lib/remote/social';
import { parseProviders, signInProviders, type SocialProvider } from '@/lib/sign-in-options';
import { isBackendConfigured, supabase } from '@/lib/supabase';
import { useStore } from '@/state/store';
import { colors, fonts, gutter, radius, spacing } from '@/theme';

/**
 * Phone sign-in. With the backend on, Supabase texts a real code (through
 * Twilio) and checks it. Without it, demo mode accepts any 6 digits.
 */
export default function Login() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { state, dispatch } = useStore();
  // Set when a guest signs in to do something (order, save a kitchen): where to go back to, and why.
  const { then, why } = useLocalSearchParams<{ then?: string; why?: string }>();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [stage, setStage] = useState<'phone' | 'code'>('phone');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const e164 = `+1${digitsOnly(phone)}`;
  const providers = signInProviders(parseProviders(process.env.EXPO_PUBLIC_SIGN_IN_WITH), Platform.OS, isBackendConfigured);

  /** Signed in: back to what they were doing, after their name if Manna doesn't know it yet. */
  const finish = async (userId: string, signedInPhone: string, extra: { name?: string; email?: string } = {}) => {
    dispatch({ type: 'signIn', userId, phone: signedInPhone, ...extra });
    if (!then) {
      resetTo('/');
      return;
    }
    let known = !!extra.name || (!!state.user?.name && !!signedInPhone && state.user.phone === signedInPhone);
    if (supabase && !known) known = !!(await loadProfile(supabase, userId).catch(() => null))?.name;
    if (known) router.replace(then as Href);
    else router.replace({ pathname: '/about-you', params: { then } });
  };

  const social = async (provider: SocialProvider) => {
    if (!supabase) return;
    setError(null);
    setBusy(true);
    let who: SocialSignIn | null = null;
    try {
      who = provider === 'apple' ? await signInWithApple(supabase) : await signInWithGoogle(supabase);
      // Apple shares the name only the first time; keep it on the profile.
      if (who?.name) await saveProfile(supabase, who.userId, { name: who.name }).catch(() => undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t work. Try again or use your phone number.');
    } finally {
      setBusy(false);
    }
    if (!who) return;
    await finish(who.userId, '', { name: who.name, email: who.email });
  };

  const sendCode = async () => {
    if (!isValidUsPhone(phone)) {
      setError('Enter a 10-digit US mobile number.');
      return;
    }
    setError(null);
    if (supabase) {
      setBusy(true);
      try {
        await remoteSendCode(supabase, e164);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'We couldn’t send a code. Try again.');
        return;
      } finally {
        setBusy(false);
      }
    }
    setStage('code');
  };

  const verify = async (code: string) => {
    if (busy) return;
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code.');
      return;
    }
    let userId = newId('user');
    if (supabase) {
      setBusy(true);
      try {
        userId = await remoteVerifyCode(supabase, e164, code);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'That code didn’t work.');
        return;
      } finally {
        setBusy(false);
      }
    }
    await finish(userId, e164);
  };

  // A cook joining sees what they're signing up for; everyone else just signs in.
  const cook = !then && state.pendingRole === 'chef';
  const heroHeight = Math.max(210, Math.min(400, height * 0.42));

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View style={{ height: heroHeight }}>
          <Photo uri={cook ? 'demo:country-loaf' : 'demo:cinnamon-rolls'} size="full" style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={['rgba(10,9,8,0.45)', 'rgba(10,9,8,0.05)', 'rgba(10,9,8,0.55)', colors.bg]}
            locations={[0, 0.3, 0.7, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.back, { top: insets.top + 10 }]}>
            <BackButton
              onPress={() =>
                stage === 'code'
                  ? setStage('phone')
                  : router.canGoBack()
                    ? router.back()
                    : resetTo('/welcome')
              }
            />
            <Wordmark width={96} />
            <View style={{ width: 44 }} />
          </View>
        </View>

        <View style={[styles.form, { paddingBottom: insets.bottom + spacing.lg }]}>
          <View style={{ gap: 10 }}>
            <Heading size={38} style={{ letterSpacing: -1.5 }}>
              {stage === 'code' ? 'Check your messages' : cook ? 'Your kitchen. Your storefront.' : 'What’s your number?'}
            </Heading>
            <Body muted style={styles.intro}>
              {stage === 'code'
                ? `We sent a 6-digit code to +1 ${formatUsPhone(phone)}.`
                : cook
                  ? 'Free to join. You keep 95% of every sale and every tip. Start with your mobile number.'
                  : why
                    ? `${why}. It takes a few seconds.`
                    : 'We’ll text you a code to sign in or join.'}
            </Body>
          </View>

          {stage === 'phone' ? (
            <>
              <View style={[styles.phone, !!error && { borderColor: colors.danger }]}>
                <Text style={styles.country}>+1</Text>
                <TextInput
                  style={[styles.phoneInput, webNoOutline]}
                  placeholder="(407) 555-0123"
                  placeholderTextColor={colors.textFaint}
                  selectionColor={colors.gold}
                  cursorColor={colors.gold}
                  keyboardAppearance="dark"
                  keyboardType="phone-pad"
                  accessibilityLabel="Mobile number"
                  autoFocus
                  textContentType="telephoneNumber"
                  autoComplete="tel"
                  value={formatUsPhone(phone)}
                  onChangeText={(t) => {
                    setPhone(digitsOnly(t).slice(0, 10));
                    setError(null);
                  }}
                  onSubmitEditing={() => void sendCode()}
                />
              </View>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <GoldButton title="Send code" loading={busy} onPress={() => void sendCode()} />

              {providers.length ? (
                <View style={{ gap: 10 }}>
                  <Text style={styles.or}>or</Text>
                  {providers.map((p) => (
                    <GoldButton
                      key={p}
                      title={p === 'apple' ? 'Continue with Apple' : 'Continue with Google'}
                      icon={p}
                      variant="outline"
                      disabled={busy}
                      onPress={() => void social(p)}
                    />
                  ))}
                </View>
              ) : null}

              <Text style={styles.legal}>
                By continuing you agree to Manna’s{' '}
                <Text accessibilityRole="link" style={styles.legalLink} onPress={() => router.push('/legal/terms')}>
                  Terms of Service
                </Text>{' '}
                and{' '}
                <Text accessibilityRole="link" style={styles.legalLink} onPress={() => router.push('/legal/privacy')}>
                  Privacy Policy
                </Text>
                .
              </Text>
            </>
          ) : (
            <>
              <CodeInput
                length={6}
                label="Verification code"
                value={code}
                autoFocus
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                onChange={(digits) => {
                  setCode(digits);
                  setError(null);
                  // The last digit signs you in; no need to reach for the button.
                  if (digits.length === 6 && digits !== code) void verify(digits);
                }}
                onSubmitEditing={() => void verify(code)}
                error={error}
              />
              {supabase ? null : (
                <Body muted>Demo mode: text messages aren’t connected yet, so any 6 digits will work.</Body>
              )}
              <GoldButton title="Verify" loading={busy} onPress={() => void verify(code)} />
              <View style={styles.codeLinks}>
                {supabase ? <TextLink title="Send a new code" onPress={() => void sendCode()} /> : null}
                <TextLink
                  title="Use a different number"
                  onPress={() => {
                    setCode('');
                    setError(null);
                    setStage('phone');
                  }}
                />
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  back: { position: 'absolute', left: spacing.md, right: spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  form: { flex: 1, paddingHorizontal: gutter, gap: 20, marginTop: -28 },
  intro: { fontSize: 17, lineHeight: 25 },
  phone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    height: 68,
    paddingHorizontal: 20,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.veil,
  },
  country: { fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.6, color: colors.textMuted },
  phoneInput: {
    flex: 1,
    minWidth: 0,
    height: 66,
    fontFamily: fonts.display,
    fontSize: 24,
    letterSpacing: -0.6,
    color: colors.ivory,
    fontVariant: ['tabular-nums'],
  },
  or: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted, textAlign: 'center' },
  error: { fontFamily: fonts.medium, color: colors.danger, fontSize: 15, marginTop: -8 },
  legal: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textMuted, textAlign: 'center' },
  legalLink: { color: colors.text, textDecorationLine: 'underline' },
  codeLinks: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 28, rowGap: 8 },
});
