from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
out = root / 'public' / 'icons'
out.mkdir(parents=True, exist_ok=True)

purple = '#6750a4'
white = '#ffffff'

def draw_brand(size: int, maskable: bool) -> Image.Image:
    scale_factor = 4
    canvas = size * scale_factor
    image = Image.new('RGBA', (canvas, canvas), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    if maskable:
        draw.rectangle((0, 0, canvas, canvas), fill=purple)
        content = canvas * 0.72
    else:
        draw.rounded_rectangle((0, 0, canvas, canvas), radius=canvas * 18 / 64, fill=purple)
        content = canvas

    offset = (canvas - content) / 2
    u = content / 64

    def x(value):
        return offset + value * u

    def y(value):
        return offset + value * u

    width = max(1, round(6 * u))
    draw.line((x(20), y(47), x(20), y(17)), fill=white, width=width)
    draw.line((x(20), y(17), x(34.5), y(17)), fill=white, width=width)
    draw.arc((x(20), y(17), x(48), y(39)), start=-90, end=90, fill=white, width=width)
    draw.line((x(20), y(39), x(34.5), y(39)), fill=white, width=width)
    draw.line((x(30), y(35), x(43), y(47)), fill=white, width=width)
    draw.ellipse((x(35), y(24), x(43), y(32)), fill=purple)
    return image.resize((size, size), Image.Resampling.LANCZOS)

for name, size, maskable in [
    ('icon-192.png', 192, False),
    ('icon-512.png', 512, False),
    ('maskable-192.png', 192, True),
    ('maskable-512.png', 512, True),
    ('apple-touch-icon.png', 180, False),
]:
    draw_brand(size, maskable).save(out / name)
