# Draw an invite theme

A theme is one JSON file: colors, a drawing, and a few pieces that float over it. There is
no code or CSS to write, and you don't need a database to preview it.

![Twelve invites, one per theme](../docs/screenshots/invite-themes.jpg)

## Make one

1. Install once with `pnpm install`.
2. Copy a theme you like, for example `themes/under-the-sea.json`, to `themes/pirate-cove.json`.
3. In the new file, change `id` to match the file name, and put your GitHub username in `author`.
4. Add it to `themes/index.ts`: one `import` line and one line in the list.
5. Run `pnpm dev` and open <http://localhost:3000/themes/pirate-cove>. Save the file and reload to see changes.
6. Run `pnpm check:themes pirate-cove`. It tells you in plain words what to fix.
7. Open a pull request with those two files and a screenshot.

Once it's merged, every host can pick your theme, and the gallery shows your name.

## What's in the file

| Field | What it is |
| --- | --- |
| `id` | Lowercase words with dashes. Same as the file name. |
| `name`, `blurb` | The name hosts see (up to 30 characters) and one line about it (up to 100). |
| `author` | Your GitHub username, without the @. |
| `bestFor` | One or more of `birthday`, `dinner`, `shower`, `holiday`, `games`. The first picks the sample party in the preview. |
| `dark` | `true` if the page color is dark. Leave it out otherwise. |
| `colors` | Eight colors for the page, listed below. |
| `sky` | Two to four colors behind the drawing, top to bottom. |
| `parts` | Optional. Drawings you use more than once, like a tree. |
| `scene` | The drawing, back to front, on a canvas 400 wide and 700 tall. |
| `floaters` | One to six kinds of pieces that drift past, each drawn on a 100 by 100 canvas. |

**Colors** are written like `"#ff6b2c"`. `page` is behind everything, `card` is the boxes,
`ink` is the text and outlines, `muted` is quieter text, `main` is the title block and
buttons, `onMain` is the text on them, `soft` is a gentle tint, and `accent` is a second color.

### Shapes

```json
{ "circle": [200, 250, 90], "fill": "#fff4d2" }
{ "ellipse": [200, 470, 120, 12], "fill": "#5f6b31", "opacity": 0.4 }
{ "rect": [20, 30, 80, 40], "round": 8, "fill": "#a4623f" }
{ "path": "M0 0C-34 -40 -40 -110 0 -170Z", "fill": "#3f8a3a", "stroke": "#22592f", "strokeWidth": 3 }
```

A circle is center x, center y, radius. An ellipse is center x, center y, and two radii. A
rect is left, top, width, height. A path is SVG path data: draw it in Figma, Inkscape or
any drawing app, export an SVG, and copy what's inside `d="..."`.

### Groups, parts and motion

Group shapes to place or move them together. Inside a group, `0, 0` is the point you give in `at`.

```json
{ "at": [286, 190], "motion": "bob", "group": [ { "circle": [0, 0, 62], "fill": "#ff8f6b" } ] }
{ "use": "tree", "at": [36, 440], "scale": 1.2, "flip": true, "motion": "sway" }
```

- In the scene: `sway` (rooted at the bottom), `swing` (hung from the top), `bob`, `spin`, `twinkle`, `flicker`, `glide`.
- For floaters: `fall`, `flutter`, `rise`, `twinkle`, `fly` (left to right, so face right), `float`.

A floater is `{ "motion": "rise", "count": 14, "size": [10, 34], "shapes": [ ... ] }`, where
`size` is the smallest and largest in pixels.

## Make it look good

- Put the main drawing between y 100 and y 420. The party's title covers everything below that.
- Keep the left and right 30 units free of anything important. Wide screens and small phones crop a little.
- Fill down to y 700 and past both sides (from x -60 to 460), so no edge shows.
- Fewer, bigger shapes read better than lots of detail.
- Check it at phone width first. That's where almost every guest opens an invite.

## The rules

The check runs on every pull request. It makes sure that a theme:

- **Is safe.** Only shapes, colors and the motions above. No scripts, links, images, fonts or
  CSS, and nothing loaded from another site.
- **Is readable.** Text has strong contrast on every background.
- **Runs on old phones.** Up to 400 shapes in the scene, 24 moving parts, 40 floating pieces and 40 KB.
- **Is comfortable to watch.** Seeya sets the speeds, so nothing flashes. Guests who ask their
  phone for less motion get a still picture.

Please also make sure that your theme is **your own drawing**. No characters, logos or art
from films, games or brands, and nothing traced from someone else's work. By opening the pull request you
agree to share it under this project's license.

## For reviewers

A theme pull request should only touch its own `.json` file and `themes/index.ts`. If it
changes anything else, review that part as code. Then open `/themes/<id>` at phone width and look
for borrowed characters, brands, and hidden words or symbols, which a check can't catch.
