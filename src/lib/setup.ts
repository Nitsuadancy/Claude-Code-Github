import type { DocumentKind, Restaurant, UserProfile } from '@/types';

import { DEFAULT_STATE, isOpenState, marketFor } from '@/data/regions';
import { lookupZip } from '@/lib/zips';

import { isValidBakeDay } from './bake-days';
import { hoursOn } from './hours';
import { isValidZip } from './validation';

export type SetupStep = 'information' | 'documents' | 'menu' | 'preview';

export const SETUP_STEPS: { key: SetupStep; title: string }[] = [
  { key: 'information', title: 'Kitchen details' },
  { key: 'documents', title: 'Documents' },
  { key: 'menu', title: 'Menu' },
  { key: 'preview', title: 'Preview & publish' },
];

export const DOCUMENT_TYPES: {
  kind: DocumentKind;
  title: string;
  description: string;
  required: boolean;
}[] = [
  {
    kind: 'food-handler',
    title: 'Food handler certificate',
    description: 'A current food handler or food manager card (for example, ServSafe).',
    required: true,
  },
  {
    kind: 'government-id',
    title: 'Government ID',
    description: 'Used only to verify who you are. Never shown to customers.',
    required: true,
  },
  {
    kind: 'home-kitchen-permit',
    title: 'Food permit or license',
    description:
      'A commercial kitchen, food truck, catering or home-kitchen permit. Once approved, your kitchen shows as Licensed and ranks higher.',
    required: false,
  },
];

/** Bake-day kitchens need at least one bake day; the rest need days and hours. */
export function hasOrderingSchedule(r: Restaurant): boolean {
  if (r.orderMode === 'bake-days') return (r.bakeDays ?? []).some(isValidBakeDay);
  return r.workingDays.length > 0 && r.workingDays.every((d) => hoursOn(r, d) !== null);
}

export function isInformationComplete(r: Restaurant | undefined): boolean {
  return (
    !!r &&
    r.name.trim().length > 0 &&
    r.cuisine.trim().length > 0 &&
    r.neighborhood.length > 0 &&
    r.address.trim().length > 0 &&
    r.city.trim().length > 0 &&
    isOpenState(r.state ?? DEFAULT_STATE) &&
    isValidZip(r.areaCode) &&
    lookupZip(r.areaCode)?.state === (r.state ?? DEFAULT_STATE) &&
    hasOrderingSchedule(r)
  );
}

export function isDocumentsComplete(r: Restaurant | undefined): boolean {
  if (!r) return false;
  return DOCUMENT_TYPES.filter((d) => d.required).every((d) =>
    r.documents.some((doc) => doc.kind === d.kind),
  );
}

export function isMenuComplete(r: Restaurant | undefined): boolean {
  return !!r && r.menu.some((m) => m.available);
}

/** Everything needed to open: the three setup steps, plus the cook's food-law confirmation. */
export function isReadyToOpen(r: Restaurant | undefined): boolean {
  return isInformationComplete(r) && isDocumentsComplete(r) && isMenuComplete(r) && !!r?.lawAttestedAt;
}

export function completedSteps(r: Restaurant | undefined): Record<SetupStep, boolean> {
  return {
    information: isInformationComplete(r),
    documents: isDocumentsComplete(r),
    menu: isMenuComplete(r),
    preview: r?.status === 'live',
  };
}

/** The first step that still needs work. */
export function currentStep(r: Restaurant | undefined): SetupStep {
  const done = completedSteps(r);
  return SETUP_STEPS.find((s) => !done[s.key])?.key ?? 'preview';
}

export function blankRestaurant(user: UserProfile, id: string): Restaurant {
  return {
    id,
    ownerId: user.id,
    name: '',
    chefName: user.name,
    chefBio: '',
    verified: false,
    prepMinutes: 30,
    cuisine: '',
    categories: [],
    coverUris: [],
    address: '',
    city: '',
    areaCode: '',
    state: marketFor(user.neighborhood)?.state ?? DEFAULT_STATE,
    neighborhood: '',
    workingDays: [],
    openTime: '',
    closeTime: '',
    rating: 0,
    ratingCount: 0,
    hasOffer: false,
    createdAt: new Date().toISOString(),
    acceptingOrders: true,
    menu: [],
    documents: [],
    status: 'draft',
    // New kitchens start with bake days, which is how most home bakers already sell.
    orderMode: 'bake-days',
    bakeDays: [],
    skippedBakeDays: [],
    pickupInstructions: '',
  };
}

/* ---------- Page strength: the touches that make a kitchen page feel like theirs ---------- */

export interface PageTouch {
  key: string;
  label: string;
  /** Why it's worth doing, in a line. */
  why: string;
  done: boolean;
  /** The setup screen where it's done. */
  route: '/chef/setup/information' | '/chef/setup/menu' | '/chef/setup/documents';
}

type StrengthKitchen = Pick<
  Restaurant,
  'coverUris' | 'menu' | 'chefBio' | 'chefPhotoUri' | 'logoUri' | 'introVideoUri' | 'tagline' | 'instagram' | 'documents'
>;

/** Everything a cook can add beyond the basics, most impactful first. */
export function pageTouches(r: StrengthKitchen): PageTouch[] {
  const info = '/chef/setup/information' as const;
  return [
    { key: 'cover', label: 'Cover photos', why: 'The first thing customers see.', done: r.coverUris.length > 0, route: info },
    { key: 'dishes', label: 'Dish photos', why: 'Photos sell dishes.', done: r.menu.some((m) => !!m.photoUri), route: '/chef/setup/menu' },
    { key: 'story', label: 'Your story', why: 'Where your recipes come from.', done: r.chefBio.trim().length >= 40, route: info },
    { key: 'face', label: 'A photo of you', why: 'People buy from people.', done: !!r.chefPhotoUri, route: info },
    { key: 'logo', label: 'Your logo', why: 'Your brand on every card.', done: !!r.logoUri, route: info },
    { key: 'video', label: 'A 30-second hello', why: 'Say hi from your kitchen.', done: !!r.introVideoUri, route: info },
    { key: 'tagline', label: 'A tagline', why: 'Your kitchen in one line.', done: !!r.tagline?.trim(), route: info },
    { key: 'instagram', label: 'Your Instagram', why: 'Followers become customers.', done: !!r.instagram?.trim(), route: info },
    {
      key: 'permit',
      label: 'A food permit or license',
      why: 'Earns the Licensed label.',
      done: r.documents.some((d) => d.kind === 'home-kitchen-permit'),
      route: '/chef/setup/documents',
    },
  ];
}

export interface PageStrength {
  done: number;
  total: number;
  /** "Just getting started", "Coming along", "Looking good", "Ready to impress". */
  label: string;
  /** The next touch to add, or undefined when the page is complete. */
  next?: PageTouch;
}

export function pageStrength(r: StrengthKitchen): PageStrength {
  const touches = pageTouches(r);
  const done = touches.filter((t) => t.done).length;
  const share = done / touches.length;
  const label =
    share === 1 ? 'Ready to impress' : share >= 0.67 ? 'Looking good' : share >= 0.34 ? 'Coming along' : 'Just getting started';
  return { done, total: touches.length, label, next: touches.find((t) => !t.done) };
}
