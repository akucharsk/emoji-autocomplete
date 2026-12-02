"""Regenerate the toolbar icons.

Usage: python3 scripts/make_icons.py   (needs Pillow)

A rounded square in Slack-blue with a white ":)" -- the colon that opens the
grid, smiling. The "off" set is the same mark in grey, used on sites where suggestions are off.
"""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "icons"
SETS = {"icon": ("#1264a3", "#ffffff"), "off": ("#868686", "#ffffff")}


def draw(size: int, bg: str, fg: str) -> Image.Image:
    s = size * 8  # supersample, then downscale for clean anti-aliasing
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=s * 0.22, fill=bg)
    # the colon: two dots
    r = s * (0.085 if size <= 16 else 0.075)
    cx = s * 0.34
    for cy in (s * 0.35, s * 0.65):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fg)
    # the smile: a ")" arc
    w = max(int(s * (0.11 if size <= 16 else 0.085)), 1)
    box = [s * 0.30, s * 0.22, s * 0.74, s * 0.78]
    d.arc(box, start=-62, end=62, fill=fg, width=w)
    return im.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (bg, fg) in SETS.items():
        for size in (16, 32, 48, 128):
            draw(size, bg, fg).save(OUT / f"{name}-{size}.png")


if __name__ == "__main__":
    main()
