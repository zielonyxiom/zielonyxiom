# Profile design

A plain white sheet with black type and a lot of empty space. The only color is green ("zielony" is Polish for green):
the dots on the letter i, which are Roblox studs, and the contribution graph.

Adapted from the Vercel file in [awesome-design-md](https://github.com/VoltAgent/awesome-design-md): near-black ink on
white, tight semibold headline, hairline rules.

| Role | Hex |
| --- | --- |
| Sheet | `#ffffff`, on GitHub's dark theme too |
| Name, skills | `#171717` |
| Tagline | `#4d4d4d` |
| Month labels | `#666666` |
| Hairlines | `#ebebeb` |
| Green | `#2ea44f` |
| Card frame | `#d4d4d4` |

- Everything lines up on one left edge. No shadows, gradients, characters or motion.
- One framed card, for NekoKit. It links to the repo and shows that repo's own indigo curtain (`#22406f`), the only
  picture and the only other color.
- Sentence case, two weights: regular and semibold.

`assets/profile.svg` is redrawn every day by GitHub Actions. To change the name, tagline, skills or the
NekoKit card (`assets/nekokit.svg`), edit and run `generate.py`.
