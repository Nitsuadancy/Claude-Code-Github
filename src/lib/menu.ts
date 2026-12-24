import type { MenuItem, Restaurant } from '@/types';

/**
 * Sections cooks can file dishes under, in the order they appear on the menu.
 * Manna takes every kind of food; cooks follow their own state's rules on what
 * they may sell (see lib/kitchen-kind).
 */
export const MENU_SECTIONS = [
  'Specials',
  'Mains',
  'Sides',
  'Soups',
  'Breads',
  'Pastries',
  'Cakes',
  'Pies',
  'Cookies',
  'Candy',
  'Desserts',
  'Pantry',
  'Drinks',
] as const;

/** The list with the item at `index` moved one place up (-1) or down (+1). */
export function moveItem<T>(list: readonly T[], index: number, delta: -1 | 1): T[] {
  const to = index + delta;
  if (index < 0 || index >= list.length || to < 0 || to >= list.length) return [...list];
  const next = [...list];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

type DishList = Pick<Restaurant, 'menu' | 'signatureItemId'>;

/** The menu with one dish added, or replaced if it's already there. The first dish becomes the signature. */
export function saveDish({ menu, signatureItemId }: DishList, item: MenuItem): DishList {
  const known = menu.some((m) => m.id === item.id);
  return {
    menu: known ? menu.map((m) => (m.id === item.id ? item : m)) : [...menu, item],
    signatureItemId: signatureItemId ?? item.id,
  };
}

/** The menu without one dish. If it was the signature, the dish now on top takes over. */
export function removeDish({ menu, signatureItemId }: DishList, id: string): DishList {
  const rest = menu.filter((m) => m.id !== id);
  return { menu: rest, signatureItemId: rest.some((m) => m.id === signatureItemId) ? signatureItemId : rest[0]?.id };
}

export interface MenuGroup {
  title: string | null;
  items: MenuItem[];
}

/**
 * The menu as customers see it: the signature dish first on its own, then
 * dishes grouped by section in a fixed order, then anything unfiled. When no
 * dish has a section, everything stays in one untitled group.
 */
export function groupMenu(menu: MenuItem[], signatureItemId?: string): MenuGroup[] {
  const signature = menu.find((m) => m.id === signatureItemId);
  const rest = menu.filter((m) => m.id !== signatureItemId);
  const groups: MenuGroup[] = signature ? [{ title: null, items: [signature] }] : [];
  const anySection = rest.some((m) => m.section);
  if (!anySection) {
    if (rest.length) groups.push({ title: null, items: rest });
    return groups;
  }
  for (const section of MENU_SECTIONS) {
    const items = rest.filter((m) => m.section === section);
    if (items.length) groups.push({ title: section, items });
  }
  const unfiled = rest.filter((m) => !m.section || !(MENU_SECTIONS as readonly string[]).includes(m.section));
  if (unfiled.length) groups.push({ title: 'Also on the menu', items: unfiled });
  return groups;
}

/** Manna's website. Its pages are the app's web build. */
export const SITE = 'https://eatmanna.app';

/**
 * Shared links point at the website: they work in Instagram, texts and QR
 * codes, open the kitchen in the app for people who have it (universal links,
 * set in app.json) and in the browser for everyone else.
 */
export const SHARE_BASE_URL = `${SITE}/`;

/** Text and link for sharing a kitchen. */
export function kitchenShareMessage(name: string, chefName: string, id: string): { message: string; url: string } {
  const url = `${SHARE_BASE_URL}restaurant/${encodeURIComponent(id)}`;
  return {
    url,
    message: `${name} by ${chefName} is cooking on Manna. Order here: ${url}`,
  };
}
