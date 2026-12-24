/**
 * Rough geography for the neighborhood map. Kitchens are placed by
 * neighborhood only; exact addresses stay private until a kitchen accepts
 * an order. Drive times are estimates from neighborhood centers.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

/** Approximate centers of the neighborhoods Manna lists. Add new markets' neighborhoods here. */
export const NEIGHBORHOOD_CENTERS: Record<string, LatLng> = {
  'Audubon Park': { lat: 28.5664, lng: -81.354 },
  'Baldwin Park': { lat: 28.566, lng: -81.329 },
  'College Park': { lat: 28.569, lng: -81.392 },
  Colonialtown: { lat: 28.5505, lng: -81.3575 },
  'Delaney Park': { lat: 28.526, lng: -81.37 },
  'Downtown Orlando': { lat: 28.541, lng: -81.379 },
  'Ivanhoe Village': { lat: 28.563, lng: -81.378 },
  'Lake Eola Heights': { lat: 28.548, lng: -81.37 },
  'Lake Nona': { lat: 28.396, lng: -81.251 },
  'Mills 50': { lat: 28.556, lng: -81.365 },
  Parramore: { lat: 28.54, lng: -81.392 },
  'Pine Hills': { lat: 28.558, lng: -81.453 },
  'Thornton Park': { lat: 28.541, lng: -81.366 },
  'Winter Park': { lat: 28.6, lng: -81.339 },
};

/** A few lakes locals steer by, drawn softly for orientation. Approximate, like the rest of the map. */
export const LANDMARK_LAKES: { name: string; center: LatLng; radiusKm: number }[] = [
  { name: 'Lake Eola', center: { lat: 28.5432, lng: -81.3729 }, radiusKm: 0.22 },
  { name: 'Lake Ivanhoe', center: { lat: 28.5622, lng: -81.3738 }, radiusKm: 0.45 },
  { name: 'Lake Adair', center: { lat: 28.5604, lng: -81.3962 }, radiusKm: 0.3 },
  { name: 'Lake Fairview', center: { lat: 28.5905, lng: -81.3905 }, radiusKm: 0.6 },
];

export function centerOf(neighborhood: string): LatLng | undefined {
  return NEIGHBORHOOD_CENTERS[neighborhood];
}

/** Straight-line distance in kilometers. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * A rough city drive time: roads run about a third longer than a straight
 * line, at around 35 km/h with lights, plus a few minutes to park. Rounded
 * to whole minutes, at least 3.
 */
export function driveMinutes(a: LatLng, b: LatLng): number {
  const km = distanceKm(a, b) * 1.35;
  return Math.max(3, Math.round((km / 35) * 60 + 2));
}

/** "About 8 min drive", or "In your neighborhood" when it's the same one. */
export function driveLabel(from: string, to: string): string | null {
  if (from === to) return 'In your neighborhood';
  const a = centerOf(from);
  const b = centerOf(to);
  if (!a || !b) return null;
  return `About ${driveMinutes(a, b)} min drive`;
}

/**
 * Fits points into a width × height box with padding, keeping true
 * proportions (longitude shrinks with latitude). Returns screen x, y.
 */
export function project(points: LatLng[], width: number, height: number, padding: number) {
  if (!points.length) return () => ({ x: width / 2, y: height / 2 });
  const midLat = points.reduce((s, p) => s + p.lat, 0) / points.length;
  const k = Math.cos((midLat * Math.PI) / 180);
  const xs = points.map((p) => p.lng * k);
  const ys = points.map((p) => p.lat);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = Math.max(maxX - minX, 0.01);
  const spanY = Math.max(maxY - minY, 0.01);
  const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY);
  const offX = (width - spanX * scale) / 2;
  const offY = (height - spanY * scale) / 2;
  return (p: LatLng) => ({ x: offX + (p.lng * k - minX) * scale, y: offY + (maxY - p.lat) * scale });
}

/**
 * Nudges points apart until none are closer than `gap`, keeping them inside
 * the bounds, so photo pins in neighboring areas don't cover each other.
 */
export function separate(
  points: { x: number; y: number }[],
  gap: number,
  bounds: { left: number; top: number; right: number; bottom: number },
): { x: number; y: number }[] {
  const out = points.map((p) => ({ ...p }));
  for (let round = 0; round < 60; round += 1) {
    let moved = false;
    for (let i = 0; i < out.length; i += 1) {
      for (let j = i + 1; j < out.length; j += 1) {
        const dx = out[j].x - out[i].x;
        const dy = out[j].y - out[i].y;
        const d = Math.hypot(dx, dy);
        if (d >= gap - 0.5) continue;
        moved = true;
        // Two points in the same spot have no direction to part in, so pick one from their order.
        const angle = d < 0.01 ? ((i + 1) * (j + 2)) % 6 : Math.atan2(dy, dx);
        const push = (gap - d) / 2;
        out[i].x -= Math.cos(angle) * push;
        out[i].y -= Math.sin(angle) * push;
        out[j].x += Math.cos(angle) * push;
        out[j].y += Math.sin(angle) * push;
      }
    }
    for (const p of out) {
      p.x = Math.min(bounds.right, Math.max(bounds.left, p.x));
      p.y = Math.min(bounds.bottom, Math.max(bounds.top, p.y));
    }
    if (!moved) break;
  }
  return out;
}
