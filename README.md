<p align="center"><img src="docs/images/logo-wide.png" alt="Photoshop on Gartic" width="640"></p>

# Ps On Gartic

A Chrome extension I made for [Gartic Phone](https://garticphone.com). It puts a cleaner, bigger drawing screen on top of Gartic: the paper as large as your window allows, the tools grouped and easy to reach, the prompts translated into your language, a reference picture and a grid when you need them. You can fold everything away, or go back to plain Gartic with one click.

Out of the box it keeps Gartic's own look: the drawing screen you know, with every tool of mine in it. The first time you open Gartic, it asks which one you want. And it gets along with the other Gartic extensions you may already use.

It doesn't change the game. Nobody else needs it to see your drawings, and it can't do anything a player couldn't do by hand.

**Chrome Web Store:** [Ps On Gartic](https://chromewebstore.google.com/detail/mceomipillfgiefohglglpphpiimdema) · **Website:** [synaps3s.github.io/ps-on-gartic](https://synaps3s.github.io/ps-on-gartic/)

[What it does](#what-it-does) · [Settings](#settings) · [How to install](#how-to-install) · [How I built it](#how-i-built-it-and-why) · [Debug](#debug) · [What's inside](#whats-inside) · [What's next](#whats-next) · [Credits](#credits)

![The drawing screen with Ps On Gartic](docs/images/screen-dark.png)

## What it does

- **Two looks.** Studio, the screens described below, or the **Gartic look**: Gartic's own drawing screen, its palette on the left, its tools on the right, its icons, fonts and notebook, but with a bigger paper and every tool of Ps On Gartic. The - and + over Palettes make the colours smaller or bigger. A click on a tool picks it and opens its options next to it, so nothing on screen moves; the + opens the extra tools; the layers, the paper's view and This game sit under the boxes. In the Gartic look the lobby, the album and the other pages are Gartic's own. The Gartic look is the one it starts with. The first time you open Gartic a window asks which look you want, and Settings › Gartic changes it any time. Themes still recolour it, Gartic's own screens included, and a theme can put its own logo in place of Gartic's; the shapes stay Gartic's, and so do the settings' windows.
- **Plays well with other extensions.** It recognises the most used ones by what they show on Gartic's page, with no extra permission: Streamer Tools, Artist Tools and Custom Avatars by SillyV, Garticverse by RottenApple and NataDeGallery by NataDeBarbie. The drawing screen is mine and the rest stays Gartic's and theirs: Streamer Tools' Safe Mode cover is respected on the paper, Artist Tools' palettes join mine while its keys and sketch layer stay off my paper, custom avatars show in my lobby and album, Garticverse's gear and NataDeGallery's badge sit in the notebook's header, and a Garticverse skin dresses the Gartic style's drawing screen too. The first visit says which ones it found, and Settings › Extensions changes how each one works with it.
- **A bigger paper.** Gartic keeps the paper small, inside its notebook. Here only the white paper shows, on a clean background, filling all the space between the panels, and if you fold the panels away it gets bigger still.
- **A screen like a real paint program.** Tools in a column on one side, the colour panel on the other, and an options bar on top with size and opacity, like in Photoshop. Neutral greys all round, so the only colour on screen is the one you paint with, and the paper sits on mid grey so colours look the way they will on the white page.
- **Its own icons.** The tool you're using takes your colour on its tip: the brush, the bucket, the inside of the shapes.
- **Panels you can move and fold.** Tools on the left and colours on the right, or the other way round if you're left-handed. Each panel folds into a thin tab, and you can drag the colour panel to make it wider.
- **A Compact layout, for speed.** As in Gartic: every tool close together in a grid on one side, the colours on the other, a bigger paper. The full panel with brushes and layers is one click away.
- **A real pen.** Press harder with a tablet pen for a thicker line, smoothing that irons out the wobbles, lines that start and end thin like a brush. Hold the pen still at the end of a circle, box, triangle or line and it becomes a clean one.
- **Effects:** glass, neon, outline, shadow, rainbow, 8-bit and ASCII, all made of Gartic's own lines and shapes. 8-bit shows its grid on the paper while it's picked, as big as the size. ASCII draws with characters: the way the line goes, fuller the harder you press (with a mouse, the slower you go), letters, or the ones you type.
- **Special tools:** Curve (drag a line, drag again to bend it), Copy and paste (drag a box, click where the copy goes), Ghosts (see-through copies of a character behind it), and Symmetry, from left and right to a kaleidoscope.
- **Colouring fast:** a bucket that closes small gaps in your lines instead of leaking out, a Lasso fill (draw a loop, its inside fills), a Gradient from one colour to another or to clear, and Shapes: triangle, diamond, star, polygon, heart and arrow, outlined or filled. They all work on waiting layers too.
- **For streamers:** your Twitch chat joins the game (Settings › Creator). Players write a word in chat to show they read the rules and turn green in the lobby, the chat votes the album's best drawings, and sends ideas for the first sentence with !frase. The chat is only read, never written to.
- **Safe on stream:** hide a player from their row in the lobby or the album, and their album pages are skipped (streamer mode) or covered; players can hide themselves with !hideme in chat, and your moderators with !hide name. What you get in a turn can come covered too, to look at first in a window only you see.
- **Keep every drawing.** Yours, the ones you describe and the whole album are kept while you play, under "This game", to see big, save as PNG or copy. Gartic doesn't let you save the drawing you're describing; this does. A whole album can be saved as a video or a GIF, each page replayed on Gartic's violet desk, in either look; in Exquisite corpse, the joined drawings as one tall PNG too.
- **Your signature,** written once and added to every drawing as real pen lines, so in the album everyone sees it being written by hand, with the pen style you pick (marker, brush, nib, outline, shadow, glow). And an intro if you like: a black page with your signature before each of your drawings, or before every drawing of the album on your screen only.
- **Brushes that paint,** in a list to scroll like in Photoshop: soft round, airbrush, marker, pencil, chalk, charcoal, wax crayon, watercolour, ink nib, Sumi, paint, glow, dry brush, hatching, cross-hatching, a dot screen, the special ones from Big Canvas (glass, neon, outline, shadow, rainbow, 8-bit), and a Manga group: hatching with no edge, a fine mesh, a screentone and speed lines. Sumi is the Japanese brush: wide when you go slowly, thin when you go fast, and as its ink runs out it opens into dry streaks, like an ensō. Gartic has only hard lines, but its bucket fill is any patch of one colour at any opacity: each stroke becomes a few of those patches laid over each other, so the edge comes out soft, and everyone sees exactly what you painted. They follow the symmetry too. And up to five brushes of your own: the tip, the width, the edge, the grain and a texture, a ready-made one or yours drawn square by square, tried on a pad in the same window that tells you how many pieces a stroke costs, and shared as a code.
- **Layers:** a Sketch only you see, the Drawing everyone sees, and as many waiting layers as you like. Gartic draws pieces in the order they arrive, so nothing can go under what's already sent: what you draw on a waiting layer stays on your screen and goes out on top of everything when you press Done, when you send it, or by itself before the time runs out. In Masterpiece, where the clock only starts at the host's Done, they never hold more than its last 37 seconds can send. Lines over colours, the way you'd do it in a paint program. Drawing moves among them too: put it over a waiting layer and what you draw on it waits as well, so it lands on top of that layer, and at Done everything goes out from the bottom up. Drag them into a new order, hide them, rename them, and move what's on them with Select and move, the Sketch's lines included: drag it, resize it from the corners and sides, turn it from the round handle, flip it. The Sketch can go under the drawing, and Ctrl+Z takes back its lines. Before waiting layers go out by themselves, a card asks, and they never go in the middle of a line.
- **Tools your way.** Drag them into the order your hand likes, hide the ones you never use, put them in two columns so they're closer together (a short window does it by itself, so none goes out of sight), and give each one a key (B pen, E eraser, P curve, and so on), all in Settings › Tools and keys. Colours have keys too: X (or Q) swaps with the one before, as in Photoshop, Shift + 1-8 for your recent ones, [ and ] along the palette.
- **Zoom, move, turn and mirror** the paper: Gartic's own zoom, the paper turned 15° at a time like in Procreate (Shift + [ and ]), and mirrored to check the shapes (Shift + M). Only your view changes, so your lines still land under the pen and reach everyone straight.
- **Undo that makes sense.** A line with its mirrors and its effect is many pieces for Gartic, but one undo takes all of it back.
- **Any colour, any size.** Any colour from the shade square and the hue strip, a colour picked from the screen, your last eight colours, and palettes: Gartic's, well-known ones ready to use (PICO-8, Sweetie 16, DawnBringer 16, Endesga 32, Nord, Solarized, Dracula, Catppuccin, Gruvbox, each credited to its makers), a few I made for drawing (skin tones, pastels, nature, greys), and your own with up to 64 colours. You can paste a list of colours from Lospec or Coolors, and share a palette as a code. Sizes go from 1 to 100, not just Gartic's five: drag the slider or type the number.
- **Translated prompts.** If someone writes in a language you don't know, you get it in yours, with the original just above. More on this below.
- **A reference window.** A picture to look at while you draw, in a small window you can move, resize and close. Only you see it.
- **A grid** over the paper, in three sizes or in thirds. Only you see it.
- **Perspective guides:** 1, 2 or 3 vanishing points, isometric, a tiled floor or a fish-eye, moved with a click on the paper. The pen and Gartic's Line tool run along them, bending along the fish-eye's curves; Shift for a free line. Only you see them.
- **Light:** a sun you drag on the paper, and the time of day (day, sunset, night, fog). Your drawing stays as you drew it: the light lays a shadow on the ground under each thing, a veil for the time of day and, at night, lit windows, all as plain bucket pieces on a Light layer that follows the drawing and goes last, at Done. Not in Classic or in Animation games.
- **Flip note:** a little film for Masterpiece. You draw frames on your screen with the one before faint under it, and at Done they go as one drawing that plays like a film when watched at 0.1 in the album, with a last card that says so. Each frame is a white page and plain bucket pieces; how long each one shows and how long it takes to send are under the frames. Not in Classic or in Animation games.
- **Time and sending at a glance.** The time left is a ring that empties. Under the paper, twelve marks show how much Gartic's server will take right now (more on this below).
- **Classic button.** Under the paper, a button takes you back to Gartic exactly as it is, for quick rounds. A small button on the paper brings Ps On Gartic back.
- **Dark or light,** and four sizes for buttons and text (I made the biggest one for people who see badly, like me). The font is Atkinson Hyperlegible, made to be easy to read.
- **A real lobby:** the players, Gartic's games as tiles (and Custom, for rules set one by one), every rule of the game in view and changeable, invites and Start, built like the drawing screen over Gartic's own lobby.
- **The albums, done properly:** the page large on the desk and replayed the way Gartic does, every page of the album in a strip to look back at, the players in album order, the drawings of the game to save, and only the choices this game has, over Gartic's own album page.
- **Gartic's popups and its countdown,** drawn like the rest: the questions and warnings as our own windows (our buttons press Gartic's), and 3, 2, 1 on the white paper before the game.
- **Every page of the game in the same style:** the first sentence, the one where you describe a drawing, and the scores, built over Gartic's own pages.
- **Your animation as it grows:** playing Animation on your own, a panel plays every frame so far, at the speed you like, with the previous frame faintly under the paper if you want it.
- **Moderation:** the host can kick players from the lobby, and Gartic's moderation rule gets a proper window with the moderator's link. The moderator's page (mod.garticphone.com) is redrawn too: block a drawing or a sentence for everyone before it shows up. Sentences with a banned word are blocked by themselves, in the Gartic look on Gartic's own page too, each card saying which word, and confirmed in time if you don't.
- **Streamer mode:** the album waits for you. Each page, the first one too, shows up first in a small window only you see, and goes on screen when you press "Show it", or you skip it.
- **A word filter** for streams, on or off: a list of banned words for each language (yours first), plus words of your own. They're covered in prompts, names and the album, and with the moderator's page they can be blocked for everyone.
- **A Gartic theme:** a special one, in Gartic's own colours and fonts: its violet-to-red desk, the chunky lavender buttons with the dark outline, mint titles. Pick it in Settings › Look.
- **Themes of your own:** five colours, a picture, GIF or video behind the paper, and the details: corners, how the picked tool stands out, a glowing edge (steady or pulsing), lines, shadows, the font. Pictures, GIFs or videos behind every bar, and on Done and the picked tool. A theme can keep a layout too, and a logo of yours for Gartic's screens in the Gartic look. The preview shows it all as you change it, with a small Gartic lobby in the Gartic look. Only you see it, never on the paper; animations stand still while you draw. Share one as a code: links go with it, files from your computer stay with you.
- **Done asks first** if you're the host, since for the host it starts the clock for everyone. Or always, or never.
- **In English, Italian, Spanish, Brazilian Portuguese or French,** following Gartic's own language or picked in the settings, switched right away.
- **Small things:** the faded Gartic logo behind the paper can go, and the tab gets the Ps On Gartic icon so you know it's on.

| Light theme, grid and reference | Panels folded away |
|---|---|
| ![Light theme with the grid and a reference picture](docs/images/screen-light.png) | ![Both panels folded, the paper as big as it gets](docs/images/screen-folded.png) |

| The lobby | The album |
|---|---|
| ![The lobby: players, Gartic's games and every rule](docs/images/lobby.png) | ![An album page with the strip of pages](docs/images/album.png) |

| The Gartic look | Its tools, a click away |
|---|---|
| ![The Gartic look: Gartic's own drawing screen with a bigger paper](docs/images/screen-gartic.png) | ![The Gartic look with the pen's brushes and options open next to its button](docs/images/screen-gartic-tools.png) |

| The first visit | Classic: plain Gartic |
|---|---|
| ![The window that asks which look you want, Studio or Gartic](docs/images/choice.png) | ![Classic mode, Gartic as it comes](docs/images/screen-classic.png) |

## Settings

The gear in the top bar opens the settings, one section at a time (in the Gartic look, it's in the notebook's header):

![The settings window](docs/images/window-settings.png)

- **Look:** dark, light, Gartic or a theme of yours (colours, details, animations, layout), how big buttons and text are, and whether animations stop while you draw.
- **Layout:** Normal or Compact, which side the tools go, the colour panel's width, which panels start open, and whether a drawing turn starts in Ps On Gartic or in Classic. The Gartic look keeps Gartic's own layout.
- **Tools and keys:** the order of the tools, the ones you see, one or two columns, and a key for each tool. It also lists the keys that always work.
- **Gartic:** first, the big Gartic Phone card that turns the Gartic look on and off. Then the logo behind the paper, the tab icon, the Studio lobby, album, pages, popups and moderator's page (in the Gartic look they're Gartic's own), whether Done asks first, and how many of your pieces were sent and made it to the album.
- **Extensions:** the other Gartic extensions it found, and for each one how they work together: Streamer Tools' preview panel on the drawing screen, Artist Tools' palettes, keys and sketch layer, custom avatars in the album.
- **Translation:** on or off, into which language, with or without the original. There's a box to try it, too.
- **Pen** and **Signature:** how the pen feels, your own brushes, and your signature and intro.
- **Words:** the word filter, its lists and your own words, with a box to try it.
- **Language:** the language of Ps On Gartic itself: English, Italian, Spanish, Brazilian Portuguese or French.
- **Debug**, **What's new** and **About**, below. About also says whether a newer version is out (the lobby shows a button when there is one), and can stop looking.

![Translation settings](docs/images/window-translation.png)

## How to install

The easiest way is the [Chrome Web Store](https://chromewebstore.google.com/detail/mceomipillfgiefohglglpphpiimdema): press **Add to Chrome**, then open Gartic Phone, or reload it if it was already open. Chrome keeps it up to date by itself.

It works in Chrome and in the browsers built on it (Edge, Brave, Opera, Vivaldi, Arc), version 111 or later, on a computer: it runs on garticphone.com, so not on phones and not in Gartic Phone inside Discord.

It can also go in by hand, from the zip of the latest version. It takes a minute, and updating later is just as quick.

### By hand, the first time

1. **Make a folder that will stay where it is**, for example `Documents/Ps On Gartic`. Chrome loads the extension from this folder every time it starts, so don't delete it or move it later.
2. Download [`ps-on-gartic.zip`](https://github.com/synaps3s/ps-on-gartic/releases/latest/download/ps-on-gartic.zip) (it's always the latest version, also under **Assets** in the [latest release](https://github.com/synaps3s/ps-on-gartic/releases/latest)) and unzip it.
3. Open the unzipped `ps-on-gartic` folder and copy **everything inside it** (`manifest.json`, `_locales`, `src`, `fonts`, `icons`) into your folder.
4. In Chrome, open `chrome://extensions` and turn on **Developer mode**, top right.
5. Click **Load unpacked** and pick your folder.
6. Open Gartic Phone, or reload it if it was already open.

### By hand, to update

1. Download [`ps-on-gartic.zip`](https://github.com/synaps3s/ps-on-gartic/releases/latest/download/ps-on-gartic.zip) again and unzip it.
2. Copy everything inside it into **the same folder** as before, replacing the files that are already there.
3. In `chrome://extensions`, press the **round arrow** on Ps On Gartic.
4. Reload Gartic Phone.

Installed by hand, when a new version is out, a button in the lobby says so and has the download. There's no need to remove the extension. The version you have is under Settings › About, and what changed in each one is under Settings › What's new and in the [Releases](https://github.com/synaps3s/ps-on-gartic/releases).

### Your settings stay

Your settings, themes, palettes, signature and word lists aren't kept in the extension's folder: Chrome keeps them with Gartic Phone's site data. Updating doesn't touch them, and neither does removing and adding the extension again. They only go if you clear Gartic's site data or your browsing data, or move to another browser or computer. The extension keeps a copy in its own storage too (the one permission it asks for), because to Chrome the moderator's page, mod.garticphone.com, is another site: that way your theme, its logo and your word lists are there as well, and what you change on one is on the other at once. Pictures and videos from your computer bigger than 2 MB stay only on the site where you added them.

### Good to know

If you also use my other extension, Gartic Big Canvas, turn it off: both try to resize the paper and they get in each other's way.

Other Gartic extensions can stay on. Gartic's own pages are still there under mine, and the extensions that read them or add an "are you sure?" to Done keep working: when one of them asks before Done, mine doesn't ask again. Their buttons are moved where they don't cover mine, a column of theirs (a Twitch chat, a side panel) gets its own side of the screen, and the keys you press in their windows stay theirs.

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

- **What works:** Ps On Gartic keeps checking the parts of Gartic it relies on (its tools, its paper, its lobby, its albums). If an update of Gartic breaks one, a notice says so straight away, offers Gartic's own screen to go on with, and the report is one click away.
- **Log:** everything Ps On Gartic did, with the time, and the problems and errors in colour.
- **Numbers:** pieces and bytes sent, the longest wait, the album check, how big the paper is, your browser.
- **Report:** all of that as text, to copy or save as a file. If something doesn't work, send me that file. It has no names or drawings in it, only what the extension did.

![The Debug window](docs/images/window-debug.png)

## What's inside

Everything is plain JavaScript that Chrome runs as it is: nothing is compiled or hidden. The files are in `extension/src/`, in the order `manifest.json` lists them:

| Folder | What's in it |
|---|---|
| `bridge.js` | The only file on Chrome's side: tells the rest where the fonts are, asks GitHub for the latest version, keeps the copy of your settings the moderator's page shares, and reads the Twitch chat for Settings › Creator |
| `core/` | The basics: settings, the log, the words of the interface |
| `locales/` | The words in each language: English, Italian, Spanish, Brazilian Portuguese and French |
| `gartic/` | Everything that knows about Gartic: where its buttons are, its connection to the server, the paper size |
| `pen/` | The pen: pressure, smoothing, tapered ends, effects, symmetry, curve, copy, ghosts and undo. It comes from my other extension, Gartic Big Canvas. The painting brushes and your own ones live here too |
| `features/` | Translation, layers, perspective guides, the Light, Flip note, palettes, the word filter, the signature, the hidden logo, the tab icon, the drawings kept during the game, the stream's chat |
| `interface/` | What you see: the bars, the panels, the lobby, the album, the other pages, the moderator's page, themes, the reference, the grid, the icons |
| `interface/settings/` | One file for each section of the settings |
| `changelog.js` | What changed in each version |

If Gartic changes its site and something stops working, `gartic/page.js` is the first place to look.

### Translating it

Every word Ps On Gartic shows is in `extension/src/locales/`: `en.js`, `it.js` and `es.js`. To add a language, copy `en.js` (as `fr.js`, `de.js`...), translate the text on the right of each line, and add it to `manifest.json` under the others. It then shows up under Settings → Language. A word you haven't translated yet shows in English.

### Tests

The `tests/` folder has a pretend Gartic and about a hundred checks that run in a hidden Chrome: the panels, the paper size, the tools, the colours, the lobby, the album, the moderation, the word filter, the themes, the sending speed, the Debug window. To run them you need [Node.js](https://nodejs.org):

```
npm install
npm test
```

`npm run screenshots` takes the pictures in this README again. The ones of the Gartic look are taken on Gartic's own page, which isn't in this repository.

## What's next

- Trying everything from 0.11 on in real games
- More languages

The changes in each version are in [CHANGELOG.md](CHANGELOG.md), and in Settings › What's new inside the extension.

## Credits

Made by **synaps3s**. Logo and icons made for Ps On Gartic.

Font: [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) by the Braille Institute, under the SIL Open Font License (the licence is in `extension/fonts/`). The icons are drawn for Ps On Gartic, in `extension/src/interface/icons.js`.

### Thanks

- **Rum** ([Discord](https://discord.com/users/232648970491527170)): tested the pen and sent the recordings that made its lines clean again
- **CrSira** ([Twitch](https://www.twitch.tv/crsira)): helped with the tests, and with ruling out what wasn't the problem

They're in Settings › About too.

Ps On Gartic isn't made by or connected to Gartic Phone or Adobe Photoshop. Gartic Phone belongs to its owners.
