"""Pick a deep page color for every demo photo, so a kitchen's page is tinted by its own food.

Reads assets/photos/thumb/<name>.jpg, averages the photo's more colorful pixels, then sets the
result to one dark, muted level so ivory text always reads on it.

Writes src/data/demo-tints.ts. Usage: python3 scripts/photo-tints.py   (needs Pillow)
"""
import colorsys
import glob
import os

from PIL import Image

# Dark enough that ivory text passes AAA on every tint, colorful enough to feel like the food.
LIGHTNESS = 0.135
SATURATION = (0.24, 0.42)


def tint(path: str) -> str:
    im = Image.open(path).convert('RGB').resize((48, 32))
    r = g = b = total = 0.0
    for px in im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata():
        c = [v / 255 for v in px]
        _, light, sat = colorsys.rgb_to_hls(*c)
        # Midtones with color count most; blown highlights, shadows and grey plates hardly count.
        weight = sat * max(0.0, 1 - abs(light - 0.45) * 2) + 0.01
        r, g, b, total = r + c[0] * weight, g + c[1] * weight, b + c[2] * weight, total + weight
    hue, _, sat = colorsys.rgb_to_hls(r / total, g / total, b / total)
    # Dark yellow turns olive, which looks like nothing you'd eat; lean it toward toast brown.
    if 24 / 360 < hue < 70 / 360:
        hue = 24 / 360 + (hue - 24 / 360) * 0.2
    out = colorsys.hls_to_rgb(hue, LIGHTNESS, min(SATURATION[1], max(SATURATION[0], sat * 0.8)))
    return '#' + ''.join(f'{round(v * 255):02X}' for v in out)


def main() -> None:
    lines = ['/** Page tints for the demo photos. Made by scripts/photo-tints.py; don\'t edit by hand. */']
    lines.append('export const DEMO_TINTS: Record<string, string> = {')
    for path in sorted(glob.glob('assets/photos/thumb/*.jpg')):
        name = os.path.splitext(os.path.basename(path))[0]
        key = name if name.isidentifier() else f"'{name}'"
        lines.append(f"  {key}: '{tint(path)}',")
    lines.append('};')
    with open('src/data/demo-tints.ts', 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    print('\n'.join(lines))


if __name__ == '__main__':
    main()
