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
| Green | `#2ea44f`, small text `#1a7f37` |
| Card frame | `#d4d4d4` |

- Everything lines up on one left edge. No shadows, gradients, characters or motion.
- One framed card, for prepkit. It links to the repo, and its eight tools are the only pictures.
- Sentence case, two weights: regular and semibold.

`assets/profile.svg` is redrawn every day by GitHub Actions. To change the name, tagline, skills or the
prepkit card (`assets/prepkit.svg`), edit and run `generate.py`.
