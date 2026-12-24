import { accentColor } from '@/data/accents';
import { DEMO_TINTS } from '@/data/demo-tints';
import { colors } from '@/theme';

function channels(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** `share` of color `a` (0 to 1) mixed into `b`. Both are "#RRGGBB". */
export function mix(a: string, b: string, share: number): string {
  const from = channels(a);
  const into = channels(b);
  return `#${from
    .map((v, i) => Math.round(v * share + into[i] * (1 - share)).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

/** The same color with an opacity, for gradients that fade out without going grey. */
export function alpha(hex: string, opacity: number): string {
  return `rgba(${channels(hex).join(',')},${opacity})`;
}

/**
 * The deep color behind a kitchen's page. Demo photos have one picked from
 * the photo itself; for a cook's own photos it comes from their accent color.
 */
export function kitchenTint(kitchen: { coverUris: string[]; accent?: string }): string {
  const cover = kitchen.coverUris[0];
  const demo = cover?.startsWith('demo:') ? DEMO_TINTS[cover.slice(5)] : undefined;
  return demo ?? mix(accentColor(kitchen.accent), colors.bg, 0.17);
}
