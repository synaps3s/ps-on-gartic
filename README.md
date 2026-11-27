<p align="center"><img src="docs/images/logo-wide.png" alt="Photoshop on Gartic" width="640"></p>

# Ps On Gartic

A Chrome extension I made for [Gartic Phone](https://garticphone.com). It puts a cleaner, bigger drawing screen on top of Gartic: the paper as large as your window allows, the tools grouped and easy to reach, the prompts translated into your language, a reference picture and a grid when you need them. You can fold everything away, or go back to plain Gartic with one click.

It doesn't change the game. Nobody else needs it to see your drawings, and it can't do anything a player couldn't do by hand.

![The drawing screen with Ps On Gartic](docs/images/screen-dark.png)

## What it does

- **A bigger paper.** Gartic keeps the paper small, inside its notebook. Here only the white paper shows, on a clean background, filling all the space between the panels, and if you fold the panels away it gets bigger still.
- **Tools in groups.** Pen and eraser, the shapes, the fill. Colour, size and opacity sit in a panel on the other side.
- **Panels you can move and fold.** Tools on the left and colours on the right, or the other way round if you're left-handed. Each panel folds into a thin tab, and you can drag the colour panel to make it wider.
- **Any colour, any size.** Gartic's palette, plus any colour you like, a colour picked from the screen, and your last eight colours. Sizes go from 1 to 100, not just Gartic's five: drag the slider or type the number.
- **Translated prompts.** If someone writes in a language you don't know, you get it in yours, with the original just above. More on this below.
- **A reference window.** A picture to look at while you draw, in a small window you can move, resize and close. Only you see it.
- **A grid** over the paper, in three sizes. Only you see it.
- **Classic button.** A small button on the paper takes you back to Gartic exactly as it is, for quick rounds. The same button brings Ps On Gartic back.
- **Themes.** Dark, light or Gartic purple, a main colour of your choice, and four sizes for buttons and text (I made the biggest one for people who see badly, like me).
- **Small things:** the faded Gartic logo behind the paper can go, and the tab gets the Ps On Gartic icon so you know it's on.

| Light theme, grid and reference | Panels folded away |
|---|---|
| ![Light theme with the grid and a reference picture](docs/images/screen-light.png) | ![Both panels folded, the paper as big as it gets](docs/images/screen-folded.png) |

| Settings | Classic: plain Gartic |
|---|---|
| ![The settings window](docs/images/window-settings.png) | ![Classic mode, Gartic as it comes](docs/images/screen-classic.png) |

## Settings

The gear in the top bar opens the settings, one section at a time:

- **Look:** dark, light or Gartic purple, the main colour, and how big buttons and text are.
- **Layout:** which side the tools go, the colour panel's width, which panels start open, and whether a drawing turn starts in Ps On Gartic or in Classic.
- **Gartic:** the logo behind the paper, the tab icon, and how many of your pieces were sent and made it to the album.
- **Translation:** on or off, into which language, with or without the original. There's a box to try it, too.
- **Language:** the language of Ps On Gartic itself.
- **Debug**, **What's new** and **About**, below.

![Translation settings](docs/images/window-translation.png)

## Install it

It isn't on the Chrome Web Store yet, so for now it goes in by hand:

1. Download this folder (on GitHub: **Code → Download ZIP**, then unzip it).
2. In Chrome, open `chrome://extensions`.
3. Turn on **Developer mode**, top right.
4. Click **Load unpacked** and pick the **`extension`** folder inside it.
5. Open Gartic Phone, or reload it if it was already open.

If you also use my other extension, Gartic Big Canvas, turn it off: both try to resize the paper and they get in each other's way.

To update: replace the folder with the new one, then press the round arrow on Ps On Gartic in `chrome://extensions` and reload Gartic.

## How I built it, and why

### Your lines are Gartic's lines

Ps On Gartic doesn't draw anything itself. When you press a tool, a colour or a size in its panels, it presses Gartic's own button for you. Gartic's buttons are still there, just hidden. You draw on Gartic's own paper with Gartic's own pen. That's on purpose: whatever you draw goes to the other players exactly as it would without the extension, and if Gartic changes something the worst that can happen is that a button stops working. Your drawing never breaks.

The bigger paper works the same way. Gartic decides how big its paper is from the size of the window, and it uses that same size to turn your mouse position into a point on the paper. If I just stretched the page, your lines would land in the wrong place. So for a moment Ps On Gartic tells Gartic the window is a different size, Gartic picks the bigger paper itself, and your pen stays exactly where it should.

### The sending speed

When I started, some of my drawings came out with pieces missing in the album, even though I'd seen them on my screen while drawing. So I recorded what Gartic sends and receives in real games and compared it with the album. It turns out Gartic's server only keeps about **16 pieces every 2 seconds** from each player. A piece is one line, one shape or one bucket fill. Anything over that it throws away without telling anyone.

So Ps On Gartic sends at most 12 pieces every 2.6 seconds, a bit under the limit, because messages don't always arrive at the same pace they leave. If you draw faster than that, the pieces wait their turn, in order, and the bar under the paper says how many are still on their way. Done waits behind them too, so it can't arrive before your last lines. In the last seconds of a round, wait until it says **All sent**.

At the end of a game, Ps On Gartic checks every piece you sent against the album and writes down how many made it, in the Debug window.

### The replay in the album

In the album, Gartic plays every drawing back: pen lines are drawn again point by point, as if by hand, while shapes and bucket fills appear all at once. That's just how Gartic replays things, and Ps On Gartic doesn't change it, because your pieces are Gartic's ordinary pieces. Your replay looks exactly like it would without the extension.

### Translations

The translation is done by the translator built into Chrome, on your computer. Nothing anyone writes is sent anywhere. The first time a language is needed, Chrome downloads it once, and it only allows that after a click, so a small button asks you the first time.

### No cheating

There's no way to put a picture into your drawing, and there won't be. The reference window is just a window for you to look at: it never goes onto the paper, and it's not see-through, so it can't be traced. Everything you send, you drew.

## Debug

Settings › Debug is for the curious, and for when something goes wrong:

- **Log:** everything Ps On Gartic did, with the time, and the problems and errors in colour.
- **Numbers:** pieces and bytes sent, the longest wait, the album check, how big the paper is, your browser.
- **Report:** all of that as text, to copy or save as a file. If something doesn't work, send me that file. It has no names or drawings in it, only what the extension did.

![The Debug window](docs/images/window-debug.png)

## What's inside

Everything is plain JavaScript that Chrome runs as it is: nothing is compiled or hidden. The files are in `extension/src/`, in the order `manifest.json` lists them:

| Folder | What's in it |
|---|---|
| `bridge.js` | The only file on Chrome's side: tells the rest where the fonts are |
| `core/` | The basics: settings, the log, the words of the interface |
| `locales/` | The words in each language (only English for now) |
| `gartic/` | Everything that knows about Gartic: where its buttons are, its connection to the server, the paper size |
| `features/` | Translation, the hidden logo, the tab icon |
| `interface/` | What you see: the bars, the panels, the reference, the grid |
| `interface/settings/` | One file for each section of the settings |
| `changelog.js` | What changed in each version |

If Gartic changes its site and something stops working, `gartic/page.js` is the first place to look.

### Translating it

Every word Ps On Gartic shows is in `extension/src/locales/en.js`. To add a language, copy that file (as `it.js`, `es.js`...), translate the text on the right of each line, and add it to `manifest.json` under `en.js`. It then shows up under Settings → Language.

### Tests

The `tests/` folder has a pretend Gartic drawing screen and about thirty checks that run in a hidden Chrome: the panels, the paper size, the tools, the colours, the translation, the sending speed, the Debug window. To run them you need [Node.js](https://nodejs.org):

```
npm install
npm test
```

`npm run screenshots` takes the pictures in this README again.

## What's next

- Layers and new brushes (soft, airbrush, watercolour, texture)
- My Big Canvas pen tools: pressure, tapered lines, the stabiliser, symmetry, perfect shapes, effects
- An intro before your drawings in the album, and your signature in a corner
- Saving the drawings you see during a game
- A nicer lobby
- More languages

The changes in each version are in [CHANGELOG.md](CHANGELOG.md), and in Settings › What's new inside the extension.

## Credits

Made by **synaps3s**. Logo and icons made for Ps On Gartic.

Fonts: [Inter](https://github.com/rsms/inter) and [Space Grotesk](https://github.com/floriankarsten/space-grotesk), under the SIL Open Font License (the licences are in `extension/fonts/`). Icons: [Lucide](https://lucide.dev), ISC licence (copied into the extension by `tools/make-icons.js`).

Ps On Gartic isn't made by or connected to Gartic Phone or Adobe Photoshop. Gartic Phone belongs to its owners.
