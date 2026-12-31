<p align="center"><img src="docs/screenshots/logo.png" width="180" alt="Luna's logo: a clock with Roman numerals round a light violet moon, in a silver ring"></p>

# Luna

**A starry clock for your Windows desktop, with your news below it.** Pick one of twenty-one clock faces,
make the window any size you like, and let the headlines you choose drift past. Or switch the news
off and keep the clock. Or the other way round.

Luna is named after the Moon. It's part of the [Nox Requiem solar system](https://nox-requiem.github.io)
of apps, next to [Sol Light](https://github.com/AuroraDizon/SolLight), the sun.

> **Public beta.** Luna works, but it's new. Expect rough edges, and please
> [report what you find](#reporting-problems).

![A clock in a wreath of purple roses under the stars, with headlines passing below](docs/screenshots/luna.jpg)

## Twenty-one faces

![All twenty-one clock faces](docs/screenshots/faces.jpg)

| | |
|---|---|
| <img src="docs/screenshots/clockwork.gif" width="400" alt="A gold pocket watch with its gears turning"> | **Clockwork really runs.** The wheels are geared like a real watch: the center one carries the minute hand, the fourth goes round once a minute, and the balance swings back and forth. |

### The real-time sun and moon

| | |
|---|---|
| ![The sun with sunspots, behind a clock's hands](docs/screenshots/live-sun.jpg) | ![The moon, glowing among many stars](docs/screenshots/live-moon.jpg) |
| **While the sun is up where you are,** you see its churning surface, with sunspots that come and go. | **After sunset,** you see the moon in tonight's phase, with a faint glow that slowly brightens and dims. |
| ![A thin silver outline of the moon](docs/screenshots/live-ghost.jpg) | ![A blue sun, without clock hands](docs/screenshots/live-blue.jpg) |
| **While the moon is below the horizon, or new,** it's a ghost of itself. It fades in as it rises and out as it sets. Prefer just one of them? Pick **Always sun** or **Always moon** in the settings. | **Both come in any shade you like,** and the motion, the glow and the clock hands each switch off. |

Put plain or Roman numerals round it if you like, and forge the clock hands from Damascus steel, blued steel or bronze. The metal hands work on almost every face.

![Roman numerals and Damascus steel hands, round the moon in the dark and the sun in a navy blue sky](docs/screenshots/live-damascus.jpg)

**Tonight's moon** shows the Moon as it is right now. **Solar system today** has every planet where it
really is. And the **roses** grow in any color you like:

![Rose wreaths in eight colors](docs/screenshots/rose-colors.jpg)

## A look around

| | |
|---|---|
| ![The forest clock with a column of headlines](docs/screenshots/column.jpg) | ![Only the news](docs/screenshots/news-only.jpg) |
| **News in a column**, or as a ribbon along the bottom | **Only the news**, with the clock switched off |
| ![Large pink numerals](docs/screenshots/numerals-only.jpg) | ![The settings, with the faces to choose from](docs/screenshots/settings.jpg) |
| **Just the time**, in big numerals | **Settings** slide in from the side |

**Fifteen skies,** or your own colors for the background, hands, numerals and accents:

![All fifteen skies](docs/screenshots/skies.jpg)

**Fourteen kinds of numerals:**

![All the numerals](docs/screenshots/numerals.jpg)

<sub>The news in these pictures is made up. Sadly, there's no café at the edge of Ceres.</sub>

## What's in it

**Clock**
- Twenty-one faces, numerals, or both together, in a window of any size
- 12 or 24 hours, with or without seconds and the date
- Can stay on top of your other apps
- The hour marks light up one by one on the hour, and a touch can play a soft note, if you like

**News**
- Any website with an RSS or Atom feed. Type its address and Luna looks for the feed.
- A ribbon or a column, with its own lettering size and speed
- Press a headline to open it in your browser

**Looks**
- Drifting stars, and now and then a falling one. Each has an off switch.
- "Keep everything still" stops all the motion. Luna also follows Windows' own animation setting.

## Download

Get the newest **Luna for Windows** from the
[Releases page](https://github.com/AuroraDizon/Luna/releases).

You need 64-bit Windows 10 or 11 with Microsoft Edge (Windows comes with it) or Google Chrome.

**Windows will warn you** that the app is from an unknown publisher ("Windows protected your PC").
That's because Luna isn't signed with a paid certificate, not because something is wrong. Press
**More info**, then **Run anyway**. Some antivirus programs are also wary of new programs written in
Go. All the source code is here if you'd like to check it or build it yourself.

## Getting started

1. Unzip the download somewhere it can stay, and double-click `Luna.exe`.
2. Press the star in the corner, or `S`, to choose a face, a sky and your news.

| Keys | |
|---|---|
| `S` | Settings |
| `C` `N` | Clock or news on and off |
| `T` | Stay on top |
| `F` or a double-click | Full screen |

**Updates:** Luna checks this project's releases when you open it and twice a day, and tells you
when there's a new version. One click installs it. You can turn the check off in the settings.

## Privacy

Luna fetches the news feeds you've switched on, and asks GitHub for new versions. That's all: no
accounts, no ads, no tracking. Your settings stay on your PC, and so does
the town you type for sunrise and moonrise: the list of towns is part of Luna. If you press **Find me**
instead, your browser and Windows work out where you are, which can use Microsoft's or Google's location
service. There's more in
[SECURITY.md](SECURITY.md).

## Known problems in the beta

- **Not signed on Windows**, so Windows warns on first start (see [Download](#download)).
- **Windows only** for now, and **English only**.
- **Reddit can't be added**, because it no longer offers news feeds.

## Reporting problems

- **On GitHub:** [open an issue](https://github.com/AuroraDizon/Luna/issues). Say which version
  (at the bottom of the settings) and what you did just before.
- **Chat with us** on [Discord](https://discord.gg/v7X4qz9tAx).
- **Security problems:** please don't post them in public. See [SECURITY.md](SECURITY.md).

## Building from source

Needs Go 1.27.5 or newer. The window's pages in `web/` are built into the program.

```sh
GOOS=windows GOARCH=amd64 go build -trimpath -ldflags "-H windowsgui" -o Luna.exe .
go test .
node tools/test.mjs
```

It also builds on Linux, for trying things out in an ordinary browser:
`go run . -no-window -data /tmp/luna`, then open http://127.0.0.1:47902.

| | |
|---|---|
| `main.go`, `web.go` | Starting up, the little web server only this PC can reach, and fetching feeds |
| `update.go` | One-click updates |
| `win_windows.go`, `win_other.go` | Everything asked of Windows, and stand-ins for other systems |
| `place_windows.go` | Opens the clock small and the settings larger, or as you left them |
| `web/app.js` | The window: settings, skies and news |
| `web/faces.js`, `pictures.js`, `chart.js` | The clock faces |
| `web/globe.js`, `astro.js` | Drawing the planets and the Moon, and working out where they are |
| `web/metal.js` | The Damascus pattern on the clock hands |
| `web/mark.js` | The sun, moon or eclipse between the headlines |
| `web/settings.html`, `settings.js` | The settings’ own window |
| `web/live.js`, `zones.js` | The real-time sun and moon, and where the world's time zones are |
| `towns.go`, `towns.gz` | Finding your town by name (`tools/towns.mjs` makes the list) |

The version is `appVersion` in `main.go`. After changing it or the icon, run
`python3 tools/winres.py luna.ico 2.4.2`, and put the version behind `icon.png?` in `web/index.html`. After adding a library, font or picture, run
`sh tools/licenses.sh`.

## Making your own version

Luna is MIT licensed, so you're welcome to fork it, change it and share your version. For one-click
updates from your own releases:

1. `go run ./tools/signrelease -newkey update.key` makes a key and prints its public half. Keep
   `update.key` private and backed up.
2. Put your repository and the public half at the top of `update.go`.
3. For each release, run `go run ./tools/signrelease -key update.key -version 2.4.2 -out release Luna.exe`
   and add `Luna.exe`, `Luna-update.json` and `Luna-update.json.sig` to a release tagged
   `v2.4.2`. Releases marked "pre-release" aren't seen.

Pull requests are welcome too. Small, focused changes are the easiest to look at.

## License

MIT, by Nox Requiem. See [LICENSE](LICENSE). Some things in Luna keep their own licenses, all listed in
[web/licenses.txt](web/licenses.txt):

- **Planets, Sun and Moon:** maps from NASA (public domain), Solar System Scope, NestaEric and
  Shady Tex (CC BY 4.0), prepared by [Wakusei Planets](https://github.com/johnmorrisdotca/wakusei-planets).
  See [their credits](web/planets/CREDITS.txt).
- **Towns:** from [GeoNames](https://www.geonames.org) (CC BY 4.0).
- **Fonts:** all under the SIL Open Font License. See [the list](web/fonts/LICENSES.txt).
- **The other faces** were modeled for Luna in [Blender](https://www.blender.org).
  See [their credits](web/faces/CREDITS.txt).
