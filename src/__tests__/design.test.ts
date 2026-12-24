import { describe, expect, test } from '@jest/globals';

import { SAMPLE_RESTAURANTS } from '@/data/sample-restaurants';
import { countdownParts } from '@/lib/countdown';
import { clockRange } from '@/lib/schedule';
import { startWith, tasteFeed, temptingPhotos } from '@/lib/taste';
import { alpha, kitchenTint, mix } from '@/lib/tint';
import { INITIAL_STATE, reducer } from '@/state/reducer';

const local = (h: number, m = 0) => new Date(2026, 10, 14, h, m).toISOString();

describe('clockRange', () => {
  test('says AM or PM once when both ends share it', () => {
    expect(clockRange(local(8), local(11)).replace(/\s/g, ' ')).toBe('8–11 AM');
    expect(clockRange(local(16, 30), local(18)).replace(/\s/g, ' ')).toBe('4:30–6 PM');
  });
  test('keeps both when the window crosses noon', () => {
    expect(clockRange(local(10), local(13)).replace(/\s/g, ' ')).toBe('10 AM–1 PM');
  });
});

describe('countdownParts', () => {
  const now = new Date('2026-11-07T12:00:00Z');
  test('shows days, hours and minutes, and drops days on the last day', () => {
    expect(countdownParts('2026-11-09T15:20:00Z', now)).toEqual([
      { value: 2, unit: 'days' },
      { value: 3, unit: 'hrs' },
      { value: 20, unit: 'min' },
    ]);
    expect(countdownParts('2026-11-07T13:05:00Z', now)).toEqual([
      { value: 1, unit: 'hrs' },
      { value: 5, unit: 'min' },
    ]);
  });
  test('never shows zero while time is left, and is null once it has passed', () => {
    expect(countdownParts('2026-11-07T12:00:20Z', now)).toEqual([
      { value: 0, unit: 'hrs' },
      { value: 1, unit: 'min' },
    ]);
    expect(countdownParts('2026-11-07T11:59:00Z', now)).toBeNull();
  });
});

describe('page tints', () => {
  test('mix blends two colors by share', () => {
    expect(mix('#FFFFFF', '#000000', 0)).toBe('#000000');
    expect(mix('#FFFFFF', '#000000', 1)).toBe('#FFFFFF');
    expect(mix('#FF0000', '#0000FF', 0.5)).toBe('#800080');
  });
  test('alpha keeps the color', () => {
    expect(alpha('#0A0908', 0.5)).toBe('rgba(10,9,8,0.5)');
  });
  test('every demo kitchen has a dark tint, and so does a cook with their own photos', () => {
    const own = { coverUris: ['file:///photo.jpg'], accent: 'sage' };
    for (const k of [...SAMPLE_RESTAURANTS, own]) {
      const hex = kitchenTint(k);
      expect(hex).toMatch(/^#[0-9A-F]{6}$/i);
      // White text has to stay readable on it.
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      expect(0.2126 * r + 0.7152 * g + 0.0722 * b).toBeLessThan(80);
    }
  });
});

describe('dish photos', () => {
  test('startWith moves the tapped dish to the front and keeps the rest in order', () => {
    const feed = tasteFeed(SAMPLE_RESTAURANTS, new Date(2026, 10, 7, 10, 40));
    expect(feed.length).toBeGreaterThan(2);
    const key = `${feed[2].restaurant.id}:${feed[2].item.id}`;
    const moved = startWith(feed, key);
    expect(moved[0]).toBe(feed[2]);
    expect(moved.slice(1, 3)).toEqual([feed[0], feed[1]]);
    expect(moved).toHaveLength(feed.length);
    expect(startWith(feed, 'nope')).toBe(feed);
    expect(startWith(feed, undefined)).toBe(feed);
  });
  test('temptingPhotos takes one photo per kitchen', () => {
    const photos = temptingPhotos(SAMPLE_RESTAURANTS);
    expect(photos).toHaveLength(3);
    expect(new Set(photos).size).toBe(3);
    expect(temptingPhotos([])).toEqual([]);
  });
});

describe('adding several at once', () => {
  const add = (quantity: number, max?: number) =>
    reducer(INITIAL_STATE, { type: 'addToCart', restaurantId: 'r1', itemId: 'a', quantity, max }).cart.lines;
  test('adds the number picked', () => {
    expect(add(3)).toEqual([{ itemId: 'a', quantity: 3 }]);
  });
  test('stops at what the kitchen has left', () => {
    expect(add(5, 2)).toEqual([{ itemId: 'a', quantity: 2 }]);
    expect(add(5, 0)).toEqual([]);
  });
});
