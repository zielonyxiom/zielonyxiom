# Profile design

A white page, black text, and big pastel blocks, with everything drawn from Roblox-style studs. One loud thing: the
name in green studs ("zielony" is Polish for green). Everything else stays quiet.

Adapted from the Figma and Clay files in [awesome-design-md](https://github.com/VoltAgent/awesome-design-md): the
pastel color blocks and black-on-white discipline from Figma, the small 3D characters from Clay.

## Color

| Role | Hex |
| --- | --- |
| Text | `#000000` |
| Name, mascot | `#3fbf5f` |
| Blocks | lime `#dceeb1`, lilac `#c5b0f4`, cream `#f4ecd6`, pink `#efd4d4`, mint `#c8e6cd`, coral `#f3c9b6` |
| Blush | `#ff7aa8`, only on faces and tiny details |

## Rules

- Headlines are stud lettering (`word()` in `scripts/studs.mjs`). Other text is black, never grey.
- Pictures sit on one flat pastel block with large rounded corners. No shadows, gradients or outlines.
- Characters are isometric blocks with studs, big shiny eyes and blush. One per tile.
- The name has no background, so it works on GitHub's light and dark themes.
- Only the mascot moves: it blinks, and stays still for people who ask for reduced motion.

## Rebuild

```console
$ node generate.mjs path/to/blockforge/docs/showcase.jpg
```

`assets/activity.svg` is redrawn every day by GitHub Actions.
