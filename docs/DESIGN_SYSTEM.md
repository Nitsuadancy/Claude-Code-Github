# Design System

Manna should feel like an experience, not another food app: warm, immersive and
quiet. The food lights every screen; the interface stays out of the way.
The tokens live in `src/theme/index.ts`.

## Principles

1. **Open on the food.** Photography leads every screen. A kitchen opens on a full-height
   photo with its name across it, and home on a carousel of featured kitchens.
2. **Three materials.** Everything is made of light, glass or paper (below). If a new
   piece doesn't fit one of them, rethink it before adding a fourth.
3. **One typeface.** Hanken Grotesk, set large and tight for headlines. The serif lives
   only in the MANNA wordmark.
4. **Quiet luxury colors.** Warm black, warm white type, champagne gold only for the brand,
   live values and a few highlights.
5. **One primary action per screen.** A warm-white pill with black text, held at the bottom
   where a thumb reaches. Secondary actions are outlined pills or gold text.
6. **No empty photos.** A kitchen without photos gets a quiet monogram.

## Materials (`src/components/material.tsx`)

- **Light** (`Ambient`): the page's own food, blurred into a warm glow behind the title. Each
  screen is lit by what it's about: a dish, a kitchen, an order. On kitchen pages the
  whole background takes a tint from the cover (`src/lib/tint.ts`).
- **Glass** (`Glass`): controls that float over photos or scrolling content, such as the tab
  bar, status pills and round buttons. Real Liquid Glass on iOS 26 and later, a blur on older
  iPhones and the web, and a near-solid warm black on Android, where blurs are slow.
- **Paper** (`Paper`): anything you'd hold, such as tickets, receipts, calendar pages, invite
  codes, the passport and a note to a cook. Perforated between sections, dark ink on cream.
  **A chosen option turns to paper** (dates, tabs, chips, plans), so "selected" always looks the same.

Quiet groups sit on a `veil` (warm white at 7%), never in a bordered box. Words over a photo
get a `TextShade` (`text-shade.tsx`) inside their own block, so they stay readable whatever the
photo, phone or text size.

## Color

| Token | Value | Use |
|---|---|---|
| `bg` | `#0A0908` | Screen background (warm black) |
| `surface` / `surfaceRaised` | `#161412` / `#211E1B` | Sheets, fields, photo placeholders |
| `veil` / `veilStrong` | warm white at 7% / 12% | Groups, chips, quiet buttons |
| `glass` / `glassSolid` | warm black at 62% / 96% | Floating controls |
| `border` / `borderStrong` / `hairline` | `#292521` / `#3E3933` / warm white at 10% | Fields, outlined buttons, dividers |
| `paper` / `paperShade` | `#F6F0E4` / `#E9E0CF` | Tickets, chosen options |
| `ink` / `inkMuted` / `inkGold` | `#1C1712` / `#6B6154` / `#8A6420` | Type on paper |
| `gold` / `goldBright` / `goldDeep` | `#D4B26E` / `#E8CD92` / `#A88A4E` | Brand and links / live values / quiet marks |
| `ivory` / `text` / `textMuted` / `textFaint` | `#F7F4EE` / `#ECE9E3` / `#A39D94` / `#777168` | Headings, body, secondary, placeholder |
| `success` / `danger` | `#7FC79A` / `#F08A76` | Open, done / errors, decline |

On gold, use `onGold` (`#141109`) for text.

## Type

| Role | Style | Example |
|---|---|---|
| Kitchen names on photos | SemiBold 40–56px, tracking about −3% | "Sunrise Bakehouse" |
| Screen titles | SemiBold 34–40px, tracking about −3% | "Your order" |
| Sections | SemiBold 24px | "Fresh today" |
| Names | SemiBold 17–20px | Dishes, kitchens |
| Body | Regular / Medium 15–17px | Descriptions, facts, fields |
| Buttons | SemiBold 16px, sentence case | "Order for Sat, Nov 14 · $46.20" |
| Wordmark | The MANNA logotype (image) | Masthead |

Watch for a single word left alone on the last line of a headline; break the line by hand.

## Components

- `Page` (`page.tsx`): the frame for most screens. Large title over the page's light, which
  shrinks into a small bar on scroll, and an optional pinned footer. `FormScreen` is the same for forms.
- `ui.tsx`: `Logo`, `Wordmark`, `Rays`, `Heading`, `Body`, `SectionHeader`, `GoldButton`
  (`primary`, `outline`, `ghost`), `TextField`, `PickerField`, `Chip`, `Toggle`, `IconCircleButton`.
- `HeroCarousel` (`hero-carousel.tsx`): featured kitchens with a slow drift; still when "reduce motion" is on.
- `RestaurantCard` (`restaurant-card.tsx`): the cover with two dishes beside it, and who's cooking.
- `menu-cards.tsx`: the signature dish, large; the rest in pairs or rows. `FactStrip` holds a kitchen's three facts.
- `DateBlock` and `DateStrip` (`date-block.tsx`, `form-bits.tsx`): tear-off calendar pages, wherever a pickup day matters.
- `Sheet` (`sheet.tsx`): every pop-up. A handle, a title, a close button and a pinned action.
- `FoodFan` (`food-fan.tsx`): three photos fanned like prints, for empty screens and collections.
- `LiveOrderBar` (`live-bar.tsx`): an active order above the tab bar. The time comes first.
- `OrderCelebration` (`order-celebration.tsx`): the dish inside a gold sunburst, then the pickup
  ticket slides up. It fades into tracking on its own, and a tap skips it.
- `ChefCard`, `ChefAvatar`, `VerifiedSeal` (`chef.tsx`): the cook's story. The seal appears only on verified kitchens.
- `DishSheet`, `DietaryIcons`, `StockNote` (`dish.tsx`): dish details, diet marks and "Only 3 left today".
- `CollectionCard` and `src/data/collections.ts`: each collection is a rule over categories and
  dietary tags, so new kitchens join automatically.
- `RatingSummary`, `ReviewCard`, `RateOrderSheet` (`reviews.tsx`): reviews show only a first name and last initial.
- `admin-ui.tsx`: the Manna team's screens, built from the same pieces.

## Accessibility

- Text follows the phone's text-size setting. Headings are capped at 1.4×, labels at 1.3× and the tab bar at 1.2×, so layouts never break.
- Every tappable element has a spoken label. Touch targets are at least 44pt.
- Never put a button inside another button. Cards with secondary actions (favorite, reorder, add) keep those actions as siblings of the card's main button.
- Gold and ivory on the background, and all three inks on paper, pass WCAG AA contrast.

## Motion and touch

- Keep motion slow and soft. The logo's rays turn once every 90 seconds, and fades last 400–900ms.
- Small springs answer a touch, and only a touch (`src/components/motion.tsx`):
  buttons sink while held (`usePressScale`), cards sink (`PressableScale`), the heart and the
  cart icon pop (`Pop`), and the "+" grows into the quantity stepper (`SpringIn`). Nothing
  bounces on its own.
- All of it is skipped when the phone's Reduce Motion setting is on.
- Vibration (`src/lib/haptics.ts`) is reserved for moments that matter: a light tap when adding to the cart or changing order status, and a success pulse when an order is placed.
- Every celebration can be skipped with a tap.

Icons are Lucide thin-line icons at one 1.6 stroke, through `src/components/icon.tsx`.
The seven crafts (Vegan, Cottage, Global, Bakery, Breakfast, Late Night, Sweet) have
Manna's own drawings in `src/components/craft-icon.tsx`. They use a finer 1.35 stroke to
match the logo's rays, and Breakfast is a sunrise drawn from those rays. Collections reuse them.
Filled shapes are reserved for states (a filled heart, a gold seal). Dietary marks are
menu-style letter codes (V, VG, GF, DF, H), not pictograms.

## What keeps it from looking generated

- **Photography leads, full-bleed.** Kitchens are introduced by their food. A photo carries one small label at most.
- **No luxury clichés.** No gold gradients, no letter-spaced gold capitals, no ornate serifs in the interface.
- **Motion with purpose.** Slow drift on the hero, paging between kitchens, a celebration when an order is placed. Springs only answer a tap.
- **Restraint.** Gold appears a few times per screen at most.

## Updating the logo

The source art is `logo.png` (the full logo on transparent, 1024×1024), `rays.png` (just its
gold rays on the same grid) and `wordmark.png` (just the lettering). The launch screen and the
animated logo use these directly.

The app icons are built from them with `python3 scripts/build-icons.py`. The icon draws the
rays a little thicker than the logo so they still read at Settings and Spotlight sizes, and
writes `icon.png`, the Android adaptive and themed icons and the web favicon. After changing
the logo, replace the three source files and run the script.

The launch screen's background is the app background (`#0B0B0B`), and on iPhone it fades
into the first screen instead of cutting.

## Kitchen personalization

Every kitchen page uses the same layout, type, buttons, cart and checkout, so customers never
relearn the app. Cooks make their page their own with a few controlled choices:

- **Accent color**, one of six in `src/data/accents.ts` (Champagne, Terracotta, Sage, Berry,
  Lavender, Sky). Each reads at better than 6.9:1 on the page background. It colors the tab
  underline, the "Chef's signature" and "Most ordered" labels, the pinned update, the
  in-person pins and the Instagram Story card's kicker. It never touches the feed, buttons,
  prices or Manna's own badges (Founding stays champagne).
- **Tagline**, up to 60 characters, under the kitchen's name.
- **Pinned update**, up to 140 characters at the top of the menu, hidden after 7 days.
- **Instagram** username, linked from the About tab.
- **Dish order**, set with the arrows in the menu editor.

## Icons, status glyphs and controls

- **Icons** are Lucide line icons at a 1.6 stroke (`src/components/icon.tsx`).
- **Status glyphs** are Manna's own vectors (`src/components/glyphs.tsx`), never recolored stock
  icons: the solid check disc (`check-circle`), the cross disc (`close-circle`), the empty ring
  (`checkbox-blank-circle-outline`) and the scalloped Verified seal (`check-decagram`). Ask for them
  through `<Icon name=…>` as usual.
- **Switches** use `Toggle` from `ui.tsx`, drawn the same on every platform: a gold track when on.
- **Pickers** always end in a chevron; only time pickers show a clock.
- **Demo photos** ship at 1800 × 1200 (tall ones 1200 × 1800) with one shared grade
  (`assets/photos/CREDITS.md`), so they read as one shoot.

## Loading, empty and number details

- **Photos** appear in one go, with no blur and no fade, so the app never looks like it's
  catching up. Use `<Photo uri=… size=… />` (`src/components/photo.tsx`) and pick the smallest
  size that's still sharp: `thumb` (480 × 320) for thumbnails and avatars, `card` (1200 × 800)
  for cards and sheets, `full` (1800 × 1200) only for full-screen heroes. All sizes are baseline
  JPEGs, which draw in one pass. Rebuild them with `scripts/photo-sizes.py`. Uploaded photos
  should be stored in the same three sizes.
- **Empty screens** use `EmptyState` (`src/components/empty-state.tsx`): fanned food photos or a
  small gold line drawing, a plain title, one sentence on what will appear, and at most one
  action. Draw new ones on the same 120 × 110 grid with a 2px stroke.
- **Loading** uses `Skeleton` shapes that match the content coming in
  (`src/components/skeleton.tsx`), never a lone spinner. If kitchens can't load,
  `CouldNotLoad` says so and offers "Try again". The demo has nothing to load, so neither shows there.
- **Numbers** that change or line up (prices, totals, counts, stats) use tabular figures,
  `fontVariant: ['tabular-nums']`, so they don't shift as digits change.
- **Lists** scroll to the top when you tap the tab you're already on. Orders and the cook
  dashboard refresh when pulled down, with a gold spinner.

## Immersive pieces

- **Taste** (`src/app/taste.tsx`): one dish per screen, full-bleed photo, text on a bottom
  gradient, Add and Full menu at the thumb. Kitchens take turns (`src/lib/taste.ts`).
- **Kitchen updates** (`src/components/kitchen-updates.tsx`): the newest update large with a
  4:3 photo, older ones smaller. Captions are italic, in the cook's voice.
- **Pickup spot** (`src/components/pickup-spot.tsx`): photo with an ivory "Your pickup spot"
  pill, then the address and instructions. Only after the kitchen accepts.
- **Passport stamps** (`src/components/passport.tsx`): the kitchen's food in a gold ring,
  tilted a few degrees per kitchen; untried kitchens are dashed rings.
- **Countdown** (`src/components/countdown.tsx`): muted text that turns gold in the last six
  hours before a cutoff. Never red: it's a nudge, not an alarm.
- **Intro video** (`src/components/intro-video.tsx`): plays muted on a loop, tap for sound;
  waits for a tap when Reduce Motion is on.
- **Map** (`src/app/map.tsx`): drawn, not a tile map. Mile rings around you, and each kitchen
  is a round photo of its food with a green dot when it's taking orders. Neighborhoods
  only, never addresses.


## Pro pieces

- **Featured label:** a Pro kitchen in a featured spot always says so. The hero line reads "Featured · …", and Taste shows "Featured · …" above the dish name. Never feature a kitchen without the label.
- **Drop card** (`src/components/drop-card.tsx`): the kitchen's accent color as the border, a dish photo, the drop name, a short pickup line ("Sat, Nov 21 · 10 AM–2 PM") and a live "Orders close in" countdown. It's used on the kitchen page and in the home Drops row.
- **Pro lock** (`src/components/pro-gate.tsx`): a Pro tool opened without Pro shows one icon, one sentence on what the tool does, and "See Manna Pro". It never shows a fake preview of the tool.
- **Insights charts:** one series of thin bars in the app's gold, with the peak in full gold and the rest at 55% opacity. Rounded tops, and labels and values in text colors. Each chart has a written summary of every value for screen readers.
