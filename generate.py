"""Draws the fixed part of the profile picture (name, tagline, skills) into scripts/header.svg,
and the frame of the NekoKit card into scripts/card.svg.

Text becomes outlines, so it looks the same on every computer. Needs fonttools and Segoe UI Variable (Windows 11).
Then run: GITHUB_TOKEN=... node scripts/activity.mjs
"""
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

INK, BODY, LINE, GREEN = "#171717", "#4d4d4d", "#ebebeb", "#2ea44f"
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

# The NekoKit card. activity.mjs replaces {banner} with the current brand/banner.webp of the NekoKit repo.
label = "NekoKit, a kit for building Roblox games with AI. View the repo."
Path(__file__).with_name("scripts").joinpath("card.svg").write_text(
    f'<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640" role="img" aria-label="{label}">\n'
    '<rect x="1" y="1" width="1278" height="638" rx="20" fill="#ffffff" stroke="#d4d4d4" stroke-width="2"/>\n'
    '<image x="48" y="44" width="1184" height="488" href="data:image/webp;base64,{banner}"/>\n'
    + text("View the repo", 64, 592, 32, SEMIBOLD, "#22406f")[0] + "\n</svg>\n", encoding="utf-8", newline="\n")
