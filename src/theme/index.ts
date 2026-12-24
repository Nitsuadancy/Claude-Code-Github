/**
 * Manna design tokens.
 *
 * Three materials on a warm black: light (a glow taken from the food itself),
 * glass (controls that float over photos) and paper (tickets, receipts and
 * passports). Champagne gold is kept for the brand and a few highlights.
 */
export const colors = {
  // Surfaces, darkest to lightest.
  bg: '#0A0908',
  surface: '#161412',
  surfaceRaised: '#211E1B',
  border: '#292521',
  borderStrong: '#3E3933',
  hairline: 'rgba(255, 246, 232, 0.10)',

  // Glass: controls and cards that let the light behind them through.
  glass: 'rgba(24, 21, 18, 0.62)',
  glassSolid: 'rgba(26, 23, 20, 0.96)',
  veil: 'rgba(255, 246, 232, 0.07)',
  veilStrong: 'rgba(255, 246, 232, 0.12)',

  // Paper: tickets, receipts, invite codes.
  paper: '#F6F0E4',
  paperShade: '#E9E0CF',
  ink: '#1C1712',
  inkMuted: '#6B6154',
  inkGold: '#8A6420',

  // Champagne gold, from the logo's rays.
  gold: '#D4B26E',
  goldBright: '#E8CD92',
  goldDeep: '#A88A4E',
  goldTint: 'rgba(212, 178, 110, 0.12)',
  goldGlow: 'rgba(212, 178, 110, 0.4)',
  onGold: '#141109',

  // Type.
  ivory: '#F7F4EE',
  text: '#ECE9E3',
  textMuted: '#A39D94',
  textFaint: '#777168',

  success: '#7FC79A',
  danger: '#F08A76',
  overlay: 'rgba(0, 0, 0, 0.72)',
  black: '#000000',
} as const;

/** Gold gradient for primary buttons and highlights. */
export const goldGradient = ['#EBD08E', '#CDA558', '#A8853D'] as const;

export const fonts = {
  /**
   * One typeface, Hanken Grotesk, set large and tight for headlines. The serif
   * lives only in the MANNA wordmark.
   */
  display: 'HankenGrotesk_600SemiBold',
  displayBold: 'HankenGrotesk_700Bold',
  displayItalic: 'HankenGrotesk_400Regular',
  serif: 'HankenGrotesk_400Regular',
  body: 'HankenGrotesk_400Regular',
  medium: 'HankenGrotesk_500Medium',
  semibold: 'HankenGrotesk_600SemiBold',
  bold: 'HankenGrotesk_700Bold',
  mono: 'HankenGrotesk_500Medium',
  monoMedium: 'HankenGrotesk_600SemiBold',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

/** Space between content and the edge of the screen. */
export const gutter = 20;

/** Smooth, generous corners, like iOS. */
export const radius = {
  sm: 12,
  md: 18,
  lg: 26,
  xl: 34,
  pill: 999,
} as const;

/** Lifts paper and floating controls off the page. */
export const shadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.45,
  shadowRadius: 24,
  shadowOffset: { width: 0, height: 12 },
  elevation: 12,
} as const;

/** react-native-web colors the Switch knob with its own prop; native uses thumbColor. */
export const webSwitchThumb = { activeThumbColor: '#FFF5E0' } as object;

/** Soft gold glow for primary actions. */
export const goldGlow = {
  shadowColor: colors.gold,
  shadowOpacity: 0.35,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 6 },
  elevation: 6,
} as const;
