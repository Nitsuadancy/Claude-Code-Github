/**
 * Photos bundled for the demo kitchens and the welcome and sign-in screens,
 * referenced as "demo:<name>". Photographers and licenses are listed in
 * assets/photos/CREDITS.md.
 *
 * Each photo comes in three sizes (see scripts/photo-sizes.py) so small spots
 * never load a full-screen image: `full` (1800 px on its long side, or 2100
 * for the older ones) for heroes, `card` (1200) for cards and sheets, `thumb`
 * (480) for thumbnails.
 */
export type PhotoSize = 'full' | 'card' | 'thumb';

export const DEMO_PHOTOS: Record<string, Record<PhotoSize, number>> = {
  'apple-pie': {
    full: require('@/assets/photos/apple-pie.jpg'),
    card: require('@/assets/photos/card/apple-pie.jpg'),
    thumb: require('@/assets/photos/thumb/apple-pie.jpg'),
  },
  'apple-squares': {
    full: require('@/assets/photos/apple-squares.jpg'),
    card: require('@/assets/photos/card/apple-squares.jpg'),
    thumb: require('@/assets/photos/thumb/apple-squares.jpg'),
  },
  'apricot-tart': {
    full: require('@/assets/photos/apricot-tart.jpg'),
    card: require('@/assets/photos/card/apricot-tart.jpg'),
    thumb: require('@/assets/photos/thumb/apricot-tart.jpg'),
  },
  'banana-bread': {
    full: require('@/assets/photos/banana-bread.jpg'),
    card: require('@/assets/photos/card/banana-bread.jpg'),
    thumb: require('@/assets/photos/thumb/banana-bread.jpg'),
  },
  'berry-tart': {
    full: require('@/assets/photos/berry-tart.jpg'),
    card: require('@/assets/photos/card/berry-tart.jpg'),
    thumb: require('@/assets/photos/thumb/berry-tart.jpg'),
  },
  biscotti: {
    full: require('@/assets/photos/biscotti.jpg'),
    card: require('@/assets/photos/card/biscotti.jpg'),
    thumb: require('@/assets/photos/thumb/biscotti.jpg'),
  },
  'blood-orange-cake': {
    full: require('@/assets/photos/blood-orange-cake.jpg'),
    card: require('@/assets/photos/card/blood-orange-cake.jpg'),
    thumb: require('@/assets/photos/thumb/blood-orange-cake.jpg'),
  },
  'bread-shelves': {
    full: require('@/assets/photos/bread-shelves.jpg'),
    card: require('@/assets/photos/card/bread-shelves.jpg'),
    thumb: require('@/assets/photos/thumb/bread-shelves.jpg'),
  },
  'butter-loaf': {
    full: require('@/assets/photos/butter-loaf.jpg'),
    card: require('@/assets/photos/card/butter-loaf.jpg'),
    thumb: require('@/assets/photos/thumb/butter-loaf.jpg'),
  },
  'cherry-pie': {
    full: require('@/assets/photos/cherry-pie.jpg'),
    card: require('@/assets/photos/card/cherry-pie.jpg'),
    thumb: require('@/assets/photos/thumb/cherry-pie.jpg'),
  },
  'chocolate-chip': {
    full: require('@/assets/photos/chocolate-chip.jpg'),
    card: require('@/assets/photos/card/chocolate-chip.jpg'),
    thumb: require('@/assets/photos/thumb/chocolate-chip.jpg'),
  },
  'cinnamon-rolls': {
    full: require('@/assets/photos/cinnamon-rolls.jpg'),
    card: require('@/assets/photos/card/cinnamon-rolls.jpg'),
    thumb: require('@/assets/photos/thumb/cinnamon-rolls.jpg'),
  },
  'coconut-cookies': {
    full: require('@/assets/photos/coconut-cookies.jpg'),
    card: require('@/assets/photos/card/coconut-cookies.jpg'),
    thumb: require('@/assets/photos/thumb/coconut-cookies.jpg'),
  },
  conchas: {
    full: require('@/assets/photos/conchas.jpg'),
    card: require('@/assets/photos/card/conchas.jpg'),
    thumb: require('@/assets/photos/thumb/conchas.jpg'),
  },
  'country-loaf': {
    full: require('@/assets/photos/country-loaf.jpg'),
    card: require('@/assets/photos/card/country-loaf.jpg'),
    thumb: require('@/assets/photos/thumb/country-loaf.jpg'),
  },
  'currant-cakes': {
    full: require('@/assets/photos/currant-cakes.jpg'),
    card: require('@/assets/photos/card/currant-cakes.jpg'),
    thumb: require('@/assets/photos/thumb/currant-cakes.jpg'),
  },
  'ginger-cookies': {
    full: require('@/assets/photos/ginger-cookies.jpg'),
    card: require('@/assets/photos/card/ginger-cookies.jpg'),
    thumb: require('@/assets/photos/thumb/ginger-cookies.jpg'),
  },
  gizzada: {
    full: require('@/assets/photos/gizzada.jpg'),
    card: require('@/assets/photos/card/gizzada.jpg'),
    thumb: require('@/assets/photos/thumb/gizzada.jpg'),
  },
  granola: {
    full: require('@/assets/photos/granola.jpg'),
    card: require('@/assets/photos/card/granola.jpg'),
    thumb: require('@/assets/photos/thumb/granola.jpg'),
  },
  'hands-dough': {
    full: require('@/assets/photos/hands-dough.jpg'),
    card: require('@/assets/photos/card/hands-dough.jpg'),
    thumb: require('@/assets/photos/thumb/hands-dough.jpg'),
  },
  'lemon-loaf': {
    full: require('@/assets/photos/lemon-loaf.jpg'),
    card: require('@/assets/photos/card/lemon-loaf.jpg'),
    thumb: require('@/assets/photos/thumb/lemon-loaf.jpg'),
  },
  'midnight-cake': {
    full: require('@/assets/photos/midnight-cake.jpg'),
    card: require('@/assets/photos/card/midnight-cake.jpg'),
    thumb: require('@/assets/photos/thumb/midnight-cake.jpg'),
  },
  'night-cookies': {
    full: require('@/assets/photos/night-cookies.jpg'),
    card: require('@/assets/photos/card/night-cookies.jpg'),
    thumb: require('@/assets/photos/thumb/night-cookies.jpg'),
  },
  'orange-cookies': {
    full: require('@/assets/photos/orange-cookies.jpg'),
    card: require('@/assets/photos/card/orange-cookies.jpg'),
    thumb: require('@/assets/photos/thumb/orange-cookies.jpg'),
  },
  'peach-jam': {
    full: require('@/assets/photos/peach-jam.jpg'),
    card: require('@/assets/photos/card/peach-jam.jpg'),
    thumb: require('@/assets/photos/thumb/peach-jam.jpg'),
  },
  polvorones: {
    full: require('@/assets/photos/polvorones.jpg'),
    card: require('@/assets/photos/card/polvorones.jpg'),
    thumb: require('@/assets/photos/thumb/polvorones.jpg'),
  },
  'pound-cake': {
    full: require('@/assets/photos/pound-cake.jpg'),
    card: require('@/assets/photos/card/pound-cake.jpg'),
    thumb: require('@/assets/photos/thumb/pound-cake.jpg'),
  },
  'strawberry-jam': {
    full: require('@/assets/photos/strawberry-jam.jpg'),
    card: require('@/assets/photos/card/strawberry-jam.jpg'),
    thumb: require('@/assets/photos/thumb/strawberry-jam.jpg'),
  },
};
