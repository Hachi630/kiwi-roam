"""Draw the app icons (PNG) from the favicon's kiwi, for the PWA manifest
and the iOS home screen.

    scripts/.venv/Scripts/python scripts/build_icons.py
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
SS = 4  # supersampling

BG = "#BFE6DA"
DOT = "#A9DCCB"
BODY = "#8B6A45"
BEAK = "#E9C98A"
EYE = "#3A2A1A"
CHEEK = (255, 154, 162, 205)


def quad(p0, p1, p2, n=40):
    return [
        ((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
         (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])
        for t in (i / n for i in range(n + 1))
    ]


def draw_icon(size: int, art_scale: float, rounded: bool) -> Image.Image:
    """art_scale: how much of the icon the 32-unit favicon drawing fills."""
    S = size * SS
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=S * 0.22, fill=BG)
    else:
        d.rectangle([0, 0, S, S], fill=BG)
    # the cozy dot grid
    step = S / 9
    r = S * 0.012
    for i in range(10):
        for j in range(10):
            x, y = i * step + step / 2, j * step + step / 2
            d.ellipse([x - r, y - r, x + r, y + r], fill=DOT)

    u = S * art_scale / 32
    ox = oy = (S - 32 * u) / 2

    def P(x, y):
        return (ox + x * u, oy + y * u)

    # shadow under the bird
    d.ellipse([*P(6, 25.2), *P(22, 27.4)], fill="#9FCFC0")
    # body
    d.ellipse([*P(5, 10), *P(23, 26)], fill=BODY)
    # legs
    for x in (11, 16):
        d.line([P(x, 25), P(x, 27)], fill="#C79A5C", width=round(1.2 * u))
    # beak
    d.line(quad(P(20, 14), P(27, 15), P(30, 22)), fill=BEAK, width=round(2 * u), joint="curve")
    for end in (P(20, 14), P(30, 22)):
        rr = u
        d.ellipse([end[0] - rr, end[1] - rr, end[0] + rr, end[1] + rr], fill=BEAK)
    # eye and cheek
    d.ellipse([*P(17 - 1.3, 15 - 1.3), *P(17 + 1.3, 15 + 1.3)], fill=EYE)
    d.ellipse([*P(17.4 - 0.45, 14.4 - 0.45), *P(17.4 + 0.45, 14.4 + 0.45)], fill="white")
    cheek = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(cheek).ellipse([*P(13 - 1.8, 19 - 1.6), *P(13 + 1.8, 19 + 1.6)], fill=CHEEK)
    img = Image.alpha_composite(img, cheek)
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for size in (192, 512):
        draw_icon(size, 0.86, rounded=False).save(OUT / f"icon-{size}.png", optimize=True)
        # maskable: launchers crop to a circle, keep the bird in the middle 80%
        draw_icon(size, 0.62, rounded=False).save(OUT / f"maskable-{size}.png", optimize=True)
    draw_icon(180, 0.8, rounded=False).convert("RGB").save(OUT / "apple-touch-icon.png", optimize=True)
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
