"""Draws the fixed part of the profile picture (name, tagline, skills) into scripts/header.svg,
and the framed prepkit card into assets/prepkit.svg.

Text becomes outlines, so it looks the same on every computer. Needs fonttools and Segoe UI Variable (Windows 11).
Then run: GITHUB_TOKEN=... node scripts/activity.mjs
"""
from base64 import b64encode
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

INK, BODY, LINE, GREEN = "#171717", "#4d4d4d", "#ebebeb", "#2ea44f"
GREEN_TEXT = "#1a7f37"  # darker, so small text stays readable
LEFT, RIGHT = 96, 1184


def face(weight):
    font = TTFont(r"C:\Windows\Fonts\SegUIVar.ttf")
    return font.getGlyphSet(location={"wght": weight, "opsz": 36}), font.getBestCmap(), font["head"].unitsPerEm


REGULAR, SEMIBOLD = face(400), face(600)


def text(s, x, y, size, font, fill, track=0.0, draw=True):
    """Returns (svg path, end x, x center of every letter)."""
    glyphs, cmap, upm = font
    k, pen, mids = size / upm, SVGPathPen(None, ntos=lambda n: f"{n:.1f}".rstrip("0").rstrip(".")), []
    for ch in s:
        g = glyphs[cmap[ord(ch)]]
        if draw:
            g.draw(TransformPen(pen, (k, 0, 0, -k, x, y)))
        mids.append(x + g.width * k / 2)
        x += g.width * k + track * size
    return f'<path fill="{fill}" d="{pen.getCommands()}"/>', x - track * size, mids


def stud(cx, cy, s):
    """The dot on each i: one Roblox stud, seen from above."""
    return (f'<rect x="{cx - s / 2:.1f}" y="{cy - s / 2:.1f}" width="{s}" height="{s}" rx="3" fill="{GREEN}"/>'
            f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{s * 0.29:.1f}" fill="#5cc87a"/>')


out = []
name = "zielonyxiom"
path, _, mids = text(name.replace("i", "ı"), LEFT - 1, 226, 164, SEMIBOLD, INK, -0.035)
out.append(path)
out += [stud(m, 118, 27) for ch, m in zip(name, mids) if ch == "i"]
out.append(text("Games, tools and 3D models for Roblox.", LEFT, 336, 44, REGULAR, BODY, -0.01)[0])

skills = ["Luau", "Python", "Blender", "Photo and video", "AI tools and agents"]
widths = [text(s, 0, 0, 34, SEMIBOLD, INK, draw=False)[1] for s in skills]
gap = (RIGHT - LEFT - sum(widths)) / (len(skills) - 1)
x = LEFT
out.append(f'<path d="M{LEFT} 412H{RIGHT}M{LEFT} 512H{RIGHT}" stroke="{LINE}" stroke-width="2"/>')
for s, w in zip(skills, widths):
    out.append(text(s, x, 474, 34, SEMIBOLD, INK)[0])
    x += w + gap

Path(__file__).with_name("scripts").joinpath("header.svg").write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 530">\n' + "\n".join(out) + "\n</svg>\n", encoding="utf-8", newline="\n")

# The prepkit card. Its pictures are copies of brand/things in the roblox-prepkit repo.
ROOT = Path(__file__).parent
card = ['<rect x="1" y="1" width="1278" height="558" rx="20" fill="#ffffff" stroke="#d4d4d4" stroke-width="2"/>']
path, _, mids = text("prepkıt", LEFT - 1, 192, 112, SEMIBOLD, INK, -0.035)
card += [path, stud(mids[5], 118, 19)]
for i, line in enumerate(["Everything your coding", "agent needs to build", "good Roblox games."]):
    card.append(text(line, LEFT, 292 + i * 52, 40, REGULAR, BODY, -0.01)[0])
card.append(text("View the repo", LEFT, 466, 32, SEMIBOLD, GREEN_TEXT)[0])
for i, thing in enumerate(["brick", "book", "camera", "axe", "pad", "lens", "brush", "wrench"]):
    data = b64encode((ROOT / "scripts/prepkit" / f"{thing}.webp").read_bytes()).decode()
    card.append(f'<image x="{584 + i % 4 * 152}" y="{122 + i // 4 * 172}" width="144" height="144" href="data:image/webp;base64,{data}"/>')
label = "prepkit. Everything your coding agent needs to build good Roblox games. View the repo."
(ROOT / "assets/prepkit.svg").write_text(
    f'<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="560" viewBox="0 0 1280 560" role="img" aria-label="{label}">\n'
    + "\n".join(card) + "\n</svg>\n", encoding="utf-8", newline="\n")
