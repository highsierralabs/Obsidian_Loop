# Obsidian 93.3

Two minutes of darksynth that never end: **https://highsierralabs.github.io/Obsidian_Loop/**

The music comes from Obsidian 93.3, a radio station in
[Synthwave City](https://github.com/highsierralabs/Synthwave_City), rebuilt as a seamless loop in
[OpenProd](https://github.com/torinvdb/OpenProd): 64 bars at 112 BPM. The page plays it with no gap at the join. The
ring is the track's own loudness, once round for each time through. The sunset behind it is Synthwave Postcard 4k, with
its grid moving one line every two beats.

Two files to take away, both in `site/`:

- `obsidian-loop.flac`: the loop, 16-bit 48 kHz.
  Its first two seconds carry the end of the last chorus, so that it can go round.
- `obsidian-loop.openprod`: the project, 15 editable tracks. In OpenProd press Ctrl+O and open it, then drag along the
  ruler from bar 1 to the end to loop the whole song.

The page itself starts with `site/opening.flac`, the first three seconds without that echo, and then stays in the loop. It asks
iPhones (iOS 16.4 and later) to play even when the phone is on silent.

`site/` is the whole site, with no build step and nothing loaded from elsewhere. A push to `main` publishes it.

| Command | What it does |
|---|---|
| `node tools/check.mjs` | Plays the page across the join in Chromium and Firefox. WebKit is checked for layout only: its test build for Windows has no Web Audio |
| `node tools/make.mjs <flac>` | Makes the 16-bit audio files and the ring's levels from the 24-bit loop and the opening beside it, and copies the project |
| `node tools/card.mjs` | Draws the picture shown with a shared link |

The tools need Node 24, ffmpeg, and Playwright from the folder named in `PLAYWRIGHT_DIR`.

## License

MIT, for the page, the music and the OpenProd project. The drum samples in the recording are OpenProd's own, which are CC0.
