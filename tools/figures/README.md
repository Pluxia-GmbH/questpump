# tools/figures: the move figure build

The motion files `contract/art/<move>.json` in; the load-on-demand pack `QuestPump_FigArmor/`, the key-pose icons
(`Media/MoveIcons.png` with `FigureIcons.lua`), `contract/fixtures/figure-steps.json`, the phones' and the desktop app's
films and the key-pose stills in `contract/figures/` (which the site's pages also import), the contact sheets and the review page out (`docs/plan.md` slice 10; the design in slice
2, "The move figure"). Built 2026-09-28 from the scratchpad prototype (`v3/armor`, `v4/pack`, `v4/tint`, `v4/props`).

## Commands

| Command | What it does | Needs |
|---|---|---|
| `make figures-check` | bakes every motion file into its 30 Hz track and runs the checks, a fault's among them | Python 3 only |
| `python3 tools/figures/figures.py preview <moves>` | a quick contact sheet per move in the real armour (9 frames, small, few samples), the fault still last | Blender |
| `python3 tools/figures/figures.py pose <move> <pose>` | one pose's joints and reach shortfalls, for writing a motion, and the target the move's fault breaks measured at that pose | Python 3 |
| `python3 tools/figures/figures.py clip [moves]` (`--json[=<file>]`) | plate-on-plate clipping in the real armour, measured ("Clipping" below): every frame and the fault still posed as the renderer poses them, each part against every part it does not meet at a joint; named moves print each pair from 0.5 cm deep (its deepest frame and phase, the part that reaches in, its frames from 0.5 cm) and a line a move with its worst, no moves that line for the whole library, worst first; `--json` writes the whole result (default `build/clip.json`) to compare a fix round with. `make check` does not run it | Blender |
| `python3 tools/figures/figures.py fmt` | rewrites the motion files in the house layout | Python 3 |
| `make figures` (`MOVES=a,b`, `ARGS=--prune`) | the whole build (renders, pack, icons, films, review page); with `MOVES` only theirs, the pack keeping every other entry and the icon sheets every other cell as the committed files have them, never as the build folder does; a move that fails to load, fails its checks or fails in its build keeps its pack entry as it was, and the run writes everything else, then lists those moves last and exits nonzero | setup below |
| `tools/figures/.venv/bin/python tools/figures/figures.py films [moves]` | the films (both encodings) alone, then `publish` (slice 29), only when the films' form alone changed: renders every tick a film lacks, passes over a film that stands (the same command goes on after a stop), never writes the pack, the pairs, the icons, the fixture, the contact sheets or the review page, and names a move whose pack entry shows another motion or look instead of filming it (`make figures` rebuilds both); a timing variant is filmed with its reference, and naming a variant builds its reference (`films tempo_squat` films `air_squat` and `tempo_squat`); a change too small for that reading (a shade in the style, the ground's) needs `make figures` too | setup below |
| `python3 tools/figures/figures.py approve <moves>` | records David's approval in `contract/art/approvals.json` | Python 3 |
| `tools/figures/.venv/bin/python tools/figures/figures.py publish` | the apps' figures in `contract/figures/`: `loops/<owner>.mp4` and `films/<owner>.mp4` (this build's films, HEVC and H.264; after any build, a full one too, only the moves it built whole, since the build folder is a cache other runs share: a move not rebuilt, or whose film failed, keeps its committed files, 2026-10-05; a render's ground pass counts as done only with each frame's floor and, where the props show, its prop layer whole), `stills/<owner>.webp` (each film's key-pose frame in crimson, cut from the film's master in its own square, the card keyed out) with its tint `stills/<owner>.t.webp`, `tiles/<owner>.webp` (the still's tile square alone, 192 px, what every app's tiles draw), the right-versus-wrong pair of each owner with a fault (`pairs/<owner>.key.webp` and `.fault.webp`, slice 22, with their tints `.key.t.webp` and `.fault.t.webp`, slice 29, as the build wrote them; a timing variant's are its reference's files under its own name), each extra's still `stills/<extra>.webp` with its tint as its build wrote them ("Writing an extra") and `figures.json` (version 7: each move's owner, the move itself, key-pose second, mirror and fault caption, and the same of each of its gear variants under `gear` (owner `<move>.<gear>`); each owner's box (its figure and props over the whole loop, the bottom where it stands), the edges that cut its floor light, its tile's square and its `loop`, the film's length in seconds; each extra's box, fade and tile under `extras`; the crimson and the films' layout; each file's sha256; `films_digest`, the H.264 set's name); the rest is pruned, player.js is copied again to the site and the desktop app, and last the watches' pack is brought up to the pack (`--watch` below); `make figures` and `films` run it | setup below |
| `tools/figures/.venv/bin/python tools/figures/publish.py --watch` | the watches' own pack alone, `contract/figures/watch/` ("The watches' pack" below): `pack.json` and `s/<owner>.<hash>.png` with its tint `s/<owner>.t.<hash>.png`, cut from `QuestPump_FigArmor/`, and the suit at rest (`react_done.png`, `react_done.t.png`), cut from `stills/`; an owner whose table and game sheets are unchanged and whose watch sheets exist keeps them, and a file no table names is deleted | setup below |
| `python3 tools/figures/publish.py --player` | `player.js`'s two copies (2026-10-09): the site's `site/src/scripts/player.js`, a module its pages import to composite the films (`addTint`), and the desktop app's `helper/dist/lib/player.js`; `publish` writes them too. The site's pages import the films and stills straight from `contract/figures/` at build time, so the site's hero of pack sheets (`site/public/figure.js` and `site/public/figure/`, `--site <move>`) went that day | Python 3 |
| `python3 tools/figures/publish.py --zip <folder>` | `<folder>/figures-<films_digest>.zip`, the desktop app's download of the H.264 films (each under its table name, stored, in name order, dated 1980-01-01, so a set gives the same bytes), refused while `--check` fails; `helper-release.yml` uploads it to the `helper-updater` release once per set | Python 3 |
| `tools/figures/.venv/bin/python tools/figures/figures.py prune` (`--dry-run` lists) | deletes the renders this tree no longer uses: every folder in `build/render/<move>/` but the move's current loop and fault-still folders, the folder of a move no motion file names, and in `build/loops/<move>/` what no build reads (the frames of a deleted folder, the crimson loops' cells and what a stopped run left; a move whose file does not bake keeps its folders); a build prunes the moves it built, and filming a move drops its frames of an older layout | setup below |

`make check` and CI run `figures.py check` and `publish.py --check` (`make figures-check`): every motion file bakes and
passes every check (`test_motion.py`, which also held each approval to its motion file's hash, went on 2026-10-03 with
the tests), and every library move has its two films, still, tint still and tile in `contract/figures/` (each fault its
pair with both tints), every extra its still and tint, both 960 px square (a reaction's 928, beside its two films), and its
numbers, every film the stacked size in its folder's codec (`loops/` hvc1, `films/` avc1) with as many frames
and seconds as its owner's other film, each owner's `loop` its film's length, each timing variant's pair its
reference's, the table's crimson tokens.json's `figureCrimson`, `films_digest` the films', the table matching the pack
and the files, with no stray file, the watches' pack what the game's pack gives within its budget, and the site's
`site/src/scripts/player.js` and the desktop app's `helper/dist/lib/player.js` byte for byte `player.js`. Both phone
apps bundle that folder without `films/` and `watch/` (design v3 §11, 2026-10-04: no download): the iPhone app as
folder references copied to `figures/` (`apple/project.yml`), the Android phone app as its assets (`figureAssets`, a
`FolderAssets` task that skips them), and each watch app carries `watch/`'s files at the bundle's top,
where it carried the game pack's until 2026-10-21. The desktop app takes `films/`, `stills/`, `tiles/` and `pairs/` (its test
builds bundle them; from the public release, `docs/tasks.md`, it downloads the films).

## The watches' pack (2026-10-21)

App Store Connect refused iPhone build 17: its watchOS variant was 104 MB after app thinning, over the 75 MB a watch app
may take (ITMS-90389), 94.4 MB of it the game pack's 1,088 sheets. A watch draws the figure 44 pt high on the countdown
(88 px at 2x) and 96 pt on the legend unlock, plays it at most 5 s and then holds the key pose, so `publish.py`
(`write_watch`, `watch_tables`) cuts its own pack from the game's, deterministically:

- Cells: per owner the cells its own table and its variants' show in a watch's play, the runs that start before 5 s
  (`WATCH_PLAY_S`; every run of a shorter loop), each such run's cross-fade partner and the key cells, renumbered in
  their order (15,016 of the pack's 19,175). A longer loop is cut to those runs, its `ticks` their sum (5 s or more,
  so the play and Reduce Motion's one rep run as before) and its `fade` theirs but a cut table's last, whose partner
  the cut dropped.
- Size: each owner's cell scaled to at most 128 px high (`WATCH_HEIGHT`), Lanczos on RGB from the game's decoded
  cells, the base on the card and the tint on black, in a tight grid whose columns give the shortest longest side (no
  power of two, which would only add decoded memory; at most 2048 px a side).
- Encode: the base the smallest palette of 16, 24, 32, 48 (`WATCH_PALETTES`) and then the game's whose worst cell
  scores SSIMULACRA2 82 (`pack.TARGET`), each cell scored centred on the card in the game's 192 px box at the
  watch's scale (in the 192 px box a small cell scores higher than it looks); the tint the game's 32 colours.
- The suit at rest: both watches stand it over their one press (the start screen, between pumps), larger than a loop's
  cell, so the pack holds `react_done.png` and its tint at 480 px, cut from the phones' still (`write_rest`; `rest` in
  `pack.json` names the stills they were cut from), its crimson taken out, since a watch adds the tint in the player's
  colour to what it draws (until 2026-12-24 it added it to the crimson still: a pink crest). PNG, since watchOS 27.2 lists no WebP decoder and returned no image
  for the phones' still (2026-12-24, on the simulator).
- `pack.json` carries `hz`, `source` (the game pack's `digest`), `height` and per move only what the watches read,
  plus each owner's `from` (the game sheets and cells it is cut from, which `--watch` compares to keep a sheet);
  `publish.py --check` recomputes the tables from the game's pack (stdlib), reads each sheet's size from its IHDR and
  fails past `WATCH_BUDGET`, 55,000,000 bytes (75 MB less about 20 MB for the rest of the thinned watch app).

Measured on 2026-10-21 over all 544 owners (`--watch`, 315 s on David's Mac under load, `nice`): 39.2 MB, 38.9 MB of
sheets and 0.32 MB of `pack.json` (the game's: 94.4 MB and 1.2 MB); palettes 16 (2 owners), 24 (133), 32 (292), 48
(108), 64 (9), none truecolour; the worst cell 82.0; the largest sheet 1260 x 1188 px. With it the Apple Watch app
of an unsigned archive build is 53.3 MB, 48.1 MB thinned to its larger binary slice (against 75 MB), and Wear's
unsigned release APK 44.9 MB.

## The films (slices 29 and 35)

Each owner's `loops/<owner>.mp4` is one stacked film, 928 wide and 1888 high (`publish.py` `SIDE`, `GUARD`, `TINT`;
`figures.json` `film`; 480 x 992 until 2026-12-24, when David picked the sharper of four looks): the base in rows 0-927
(the sash and the crest a very dark indigo, on the card with its floor and props), a 32-px black band, then the tint in
rows 960-1887 (the cloth's light on black). It is the pack's class colour split at the film's size, so a phone shows
`clamp(base + tint x colour / 255)` per channel on the stored sRGB values, exactly as the game's ADD tint draws the
sheets, and one decoder keeps both halves in step. 928 is the largest side whose stack stays inside full HD turned
upright (HEVC level 4.0). The tint starts on x265's 64-px coding tree block boundary (960, with `ctu=64` pinned), so no
block or its SAO parameters hold both the card and the tint, and the band ends the block row above it, so HEVC's
deblocking filter across row 960 mixes in only black.
Both halves ship or neither: a base alone shows a near-black crest. `stills/<owner>.webp` is the film's key frame in
crimson (`figures.json` `crimson`, tokens.json's `figureCrimson`, Figure.lua's CRIMSON), the tiles' still, and
`stills/<owner>.t.webp` is that frame's tint half, so a phone recolours the still drawn over the card (S; keyed, the
still alone holds the cloth's light only at its alpha) as `clamp(S - tint x crimson + tint x colour)`; the pairs' tints
work the same way on their opaque stills, as the game's `View:ShowPair` tints its pair. Stills and pairs are lossy WebP
at quality 80 since 2026-12-24 (palette PNGs until then): at 928 px a palette PNG takes two and a half times the bytes
of the 480-px one, a WebP about 70 KB with its alpha. The iPhone's ImageIO, Android's `BitmapFactory`, WebKit and
Chromium decoded them within one level of each other that day. The watches' and the game's packs stay PNG.
The loop is libx265 with `aq-mode=3` (x265's adaptive quantisation biased to dark scenes), its colour tagged as what it is (`build.py` `FILM_COLOUR`: ffmpeg's BT.601 matrix in the limited range, BT.709 primaries
and transfer, in the VUI and the MP4's `colr` box), since an untagged film gets its matrix from
Android's default by frame size (AOSP `ColorUtils`) while ffmpeg wrote BT.601.
Measured on 2026-10-06, at 480 px and the crf 28 and medium preset of then: at plain crf 28 the crimson composite scored as the old crimson loop did against the direct
crimson render (the archer pull-up: SSIMULACRA2 worst 65.9 against 65.4, mean 75.5 against 73.5), seven class colours
scored alike against the exact split (worst 65.6 to 65.9) and the tint half decoded black away from the cloth, but the
encoder left ghosts of the moving cloth in the tint half for a frame, pixels up to 100 levels above black more than
4 px from any cloth (432 such pixels over every frame of 15 sampled films), which a bright class colour would light;
`aq-mode=3` cut them to 86 and lowered both halves' mean error, for 10.7 % more film bytes over the library (44.4 MB
against 40.1 MB). The 32-px band, re-encoded from the same frames the same day: 44.5 MB over the library, and on 16
films (every 20th by size) the tint's pixels more than 8 levels above black and more than 4 px from the exact tint's
cloth fell from 709 to 319 over every frame, the brightest from 59 to 49 levels.
Each owner's `films/<owner>.mp4` is the desktop app's copy (slice 35, 2026-10-08): the same frames through the same
listing in H.264 (`build.py` `ENCODINGS`, libx264 High with x264's own `aq-mode=3`, `avc1`, the index first in the
file), since WebView2 plays HEVC only through an extra Windows extension; its layout and colour tags are the loop's
(row 960 is a multiple of H.264's 16-px macroblock and of the 8-px chroma block, and its deblocking filter also reaches
3 px across an edge). Measured for the first set, at 480 px, at the medium preset, on the same 16 films against
their exact frames: the HEVC loops 2.56 MB with 333 ghost pixels (the brightest 52 levels), mean errors 1.84 (base) and
0.037 (tint); H.264 at crf 20 4.97 MB, 0 ghosts; crf 22 4.14 MB, 30; crf 24 3.42 MB, 3 (the brightest 13), mean errors
1.59 and 0.033; crf 26 2.80 MB, 36, 1.70 and 0.038; crf 28 2.29 MB, 23, 1.84 and 0.044. Crf 24 keeps every error under
the phones' film for a third more bytes; on six moving films its tint's first four rows sit within 1 level of the exact
frames (the HEVC's within 8) and the band's brightest leak is 7 levels (the HEVC's 13).
Every library move owns its films (2026-10-09, for the rep count that follows the figure): a timing variant's film is
its reference's motion baked at the variant's own ticks (`motion.retimed`), in the reference's crop and written
whenever the reference is built, so the apps play `tempo_squat` at its 5.3 s and not `air_squat`'s 2.87 s, as the game
does; its still and numbers are cut from its own film, and its pair is its reference's files under its own name, since
the apps find a pair by owner. Each owner's `loop` is its film's length in seconds, the samples' durations summed over
the track's timescale (its frames / 30), never the `mdhd` duration, which the H.264 muxer lengthens by its B-frame
delay on some of the desktop films. `build.encode` has ffmpeg stamp the images itself at 30 a second: a concat
listing's `duration` a tick is rounded into the images' 1/25 s time base, where every sixth tick's stamp falls on its
neighbour's, so a film encoded before 2026-11-18 and not since shows tick 6k + 3's frame at tick 6k + 2 too and may
hold one frame past its pack entry's ticks: an app counts by `loop`, the film it shows, never by the pack's ticks.

### Every tick its picture (2026-12-21)

Until then a film was made of the frames the game's pack keeps, the few `pack.select` stores for the sheets' budget:
about 12 different pictures a second while the figure moves, over the library's 625 films in the median, and a hold
whose breath moves less than 1.5 px at 192 px stood still for most of its loop. Since then `build.py` `film_frames`
renders the motion's every tick for the film alone:

- Two renders of the cloth a tick, not five: the darkest and the lightest (`pack.ENDS`). A surface's light is linear in
  its colour, so `pack.split_ends` foretells the three levels between them in linear light and splits the five as the
  sheets' are. On the push-up it came within 0.41 levels (base) and 0.21 (tint) of the split of five renders in the
  mean over the cloth.
- A quiet stretch (every joint within 3 cm and no hand landing or letting go over 17 ticks to each side, the longest an
  arm eases past its tasset) draws a pose once: ticks within 0.1 cm of each other share a picture (`drawn`). A breath
  passes its poses four times and more, which saves about a quarter of the library's ticks.
- The game's pack takes its pictures from the same layers since 2026-12-23 and renders only what the film has not: each
  tick in crimson, on which the stored frames are chosen, is mixed from the cloth's two ends (`pack.between_ends`; on
  the push-up 0.35 levels from the rendered crimson in the mean over the cloth, every other pixel the same), and a
  stored frame renders the three levels between them and its floor at the style's samples. That is about a third fewer
  layers for a build of the library.
- The renders go to `build/render/<move>/<track sha8>/film/`, `FILM_JOB` ticks a Blender job, and are deleted once the
  move's master is written ("The masters" below; 5 MB a tick against 0.15). `build/loops/<move>/film.json` records the
  master, the films' form and both films' sha256, so a run passes over a film that stands and goes on where it was
  stopped.
- `figures.py films` holds each film to the pack: a move whose pack entry has another length, caption or count than its
  motion, another crop than the film's, or a cell no picture of its ticks shows (`unlike_pack`) is named, never filmed.
  `make figures` holds its films to the sheet it has just made the same way, and passes over a film that stands in
  that crop. A film whose shared pictures miss a cell draws every tick.

A film built either way passes every check, so the library changes over move by move: `figures.py films <moves>`, or no
names for all of them.

Measured on 16 moves the same day (nine that repeat, seven that hold):

- A new picture on every tick of a moving phase (30 a second, 28 in two holds), where the stored cells gave 2 to 16 (26
  and 30 in the two fastest drills). The longest stand of a hold that breathes fell from 5-6 s to 0.5-1.0 s, a breath's
  turn; a hold whose motion file authored no breath still stood, and the library's last 20 (the chest lifts, the
  curl-up, the kneeling good mornings among them) got theirs on 2026-12-22, inside the hold's own seconds and phase.
  The four presses held 5 s breathe in their `pause` (`breath`, half a second into their reference's own breath), the
  bed's side split press in its own motion.
- **The encoders.** The old settings (x265 medium at crf 28, x264 medium at crf 24) made seven of these films 3 to
  55 % larger. The slower presets at crf 31 and 25 hold the size: the phones' films of the 16 came to 1.04 times today's
  bytes, the desktop's to 1.03 (the reps 0.96 and 0.91, the holds 1.12 and 1.17), about 127 MB (from 124) and 166 MB
  (from 164) for the library. Scored with SSIMULACRA2 on the crimson composite against the exact pictures, the worst
  frame of a film stays within 5 points of today's (58 to 75 on the phones, higher in 10 of the 16; 70 to 82 on the
  desktop, 1 to 5 lower) and the mean falls by 1 to 5.
  At 928 px (2026-12-24) the same presets run at crf 37 and 31, since a larger picture hides more of the loss: the
  library came to 147 MB for the phones (from 126) and 209 MB for the desktop (from 166; 2026-12-26).
  One key frame a film since 2026-12-22 (`-g 900`): the encoders' default set a second one after 250 frames, where a
  still hold's edges flickered once a loop in the desktop's films. On two holds the films came out 2 to 14 % smaller.
- The game's pack keeps its few cells: a hold's breath spans 1.5 to 2.7 px of its 192-px cell, and its two ends as cells
  cost about 9 KB a move, some 2.5 MB over the 264 holds that breathe, in the zip and in the watches' pack too, whose
  budget has 8 MB left.
- About 100,000 pictures for the whole library, each two renders of the armour and one of the ground (16 samples,
  `FILM_FLOOR`): about 5 seconds of one Blender process, a day of six.

### The masters (2026-12-24)

Every film, still and pair is made from its move's master, and a master from the move's render layers (`masters.py`,
whose docstring is the reference): the finished pictures without loss, at the renderer's own pixels, in
`~/.questpump/figures/masters/<move>/` on the Mac that renders (`FIGURE_MASTERS` names another folder), never in the
repo. So another film size, encoder setting or still format needs no Blender, only the motion, the armour, its light,
its signs or a prop does. In order (`build.py` `film_master`, `film_frames`, `write_loop`, `write_stills`):

1. Blender draws the layers of every tick that has a picture of its own (`drawn`) at 1280 px, and of the fault still.
2. `master_picture` lays them on the card inside the move's crop and splits the cloth's colour out: a base, a tint and a
   cover (how much of each pixel the armour and its props fill), three pictures over each other.
3. `masters.write` stores them as one lossless H.264 film (RGB, red and blue as their distance from green, which takes
   40 % off), reads it back, compares every byte, and only then replaces the old one. `film.json` beside it names what
   it was drawn from: the track and the look (its render folder), the crop, the ticks. Then the layers go.
4. The films: each master picture scaled (Lanczos) to its cell in the 928-px square, stacked, and encoded twice
   (`ENCODINGS`). The stills and the pair: the same pictures at the still's and the pair's ticks, the still's card keyed
   out by the cover, as WebP.

To change the films' size or encoding: edit `publish.SIDE`, `GUARD` and `TINT` or `build.ENCODINGS`, then `make
figures`; it goes from step 4 for every move whose master stands. A move without a master, or whose master was drawn
from another motion or look, starts at step 1. `figures.py prune` never deletes a master; deleting `~/.questpump/figures`
costs a render of the whole library.

A change of a script every move is drawn with makes every master old, by design. Where such a change can show in some
moves only, or in none, `build.SAME_AS` may say so: it names the look of today and the earlier ones, and a move the
change cannot show in keeps the earlier one in its key, so what was drawn of it stands. An entry needs its proof, written here, and the next
change to such a script gives a look with no entry, which draws everything again:

- `7712215a0f41` for `f7a1fbedc596` (2026-12-24, `render.py` closes the hands of the moves with a grip): seven moves
  without one (`squat_jump`, `glute_bridge`, `desk_archer_pushup`, `couch_stretch`, `chair_leg_lift` and, with something
  held in open hands or worn, `ball_goblet_squat` and `backpack_squat`), four ticks each, drawn with both versions: all
  156 layers (figure, glow, floor, props) equal to the bit.
- `794d75748d21` for `7712215a0f41` with a grip and `f7a1fbedc596` without (2026-12-25, `armor_model.py` takes a plate's
  side from the track, "Plates that keep their side" below): of the library's 1,009 tracks (moves, variants, timing
  variants, fault stills) 941 bake to the same bytes, and at every tick of those the matrix of every rigid part and the
  roll of every closed hand is equal to the bit; the other 68 are the 40 moves the fix is for. Seven moves of the 941
  (`pushup`, `kb_swing`, `pistol`, `handstand`, `warrior2`, `pullup`, `jumping_jacks`), four ticks each, drawn with both
  versions: 90 of 92 layers equal to the bit, two off by 1 or 2 levels in 3 pixels, which the renderer does by itself
  (the earlier version drawn three times gave three of each, and one of the new version's repeats equals one of them).
- `96dccca7c5d1` for `794d75748d21` (2026-12-26, the comment above the signs in `armor_model.py`): a comment alone, no
  statement changed. `ast.dump(ast.parse(...))` of the file before and after is the same text, so nothing was drawn
  again; `helm.json` took the file's new SHA-256 by the same proof, without a measurement.

A loop that shows more than one rep (a dead bug's two sides, a squat to punch's two punches, a monster walk's two
steps) names the phases whose end finishes one, `rep_ends` in its motion file (2026-10-09). The pack entry then carries
`counts`, the tick at which each rep but the last ends (`build.py` `rep_counts`, a timing variant's from its
reference's `rep_ends`), and `figures.json` the move's `counts` in seconds, so every surface's rep count lands as the
figure finishes a rep, the loop's end the last one's. A file without it is one rep a loop. `figures.py check` holds
each pack entry's `counts` to its motion's `rep_ends`, so a motion edit without `make figures` fails `make check`.

The game shows a phase's caption while the run that starts with it plays, so a run ends where the cell changes and
where a phase begins (`motion.run_table`, 2026-12-26). Until then a phase that began inside a still cell got its caption
with the next cell or never: 296 of the pack's 625 entries left a phase out, and a quarter of the time the words named
another phase than the one shown. A phase under 0.15 s (`CAPTION_S`: ten entries have one, four pictures at most) gets
no run of its own, since its word would only flash. `figures.py check` holds every entry's runs and captions to its
motion (`motion.table_problem`). The watches show no caption and the films seek to one second, so both read the runs
whole again (`publish.joined`).

## Setup (on the Mac that renders)

`tools/figures/setup.sh` builds the venv (`requirements.txt`: numpy, pillow, scipy) and, run again after a pin there
moves, brings the venv's packages to the new pins; it checks for Homebrew's
`blender` (5.2 LTS, the cask `blender@lts`: the plain `blender` cask follows the newest series), `magick`,
`ssimulacra2`, `oxipng`, `pngquant` and `ffmpeg`. Renders and
intermediates go to `tools/figures/build/` (gitignored): each move renders into a folder named by its track's hash and
the style, so a changed motion or style renders fresh. A build then deletes the older folders of the moves it built,
and `figures.py prune` deletes every render folder the tree no longer uses (David, 2026-10-06: "clean up after
yourself"; the cache had grown to 361 GB, 223 GB of it renders no tree used); a folder touched in the last hour stays,
since another session's build may be writing it.

EEVEE renders on the GPU: with the game open a render job manages about one frame every 7 s (2026-09-28), so a full
library build takes several hours; with the game closed it is much faster (the films' own renders: "Every tick its
picture" above). Blender jobs run under `nice` with a 30-min timeout each, so a stalled GPU fails the build instead of
hanging it. A job waits until fewer than `FIGURE_JOBS` Blender processes (default 6; any session's, any project's) run
on the Mac; `FIGURE_FLOOR` (default 0) is how many of its own a run keeps going beside a full Mac, that many more in
all at most. While a WoW client runs, it waits until fewer than `FIGURE_GAME_JOBS` (default 1, 0 for none) do, because
a render's GPU time comes out of the game's frame rate and `nice` lowers only the CPU (2026-10-05); with under 20 % of
the memory free a run keeps to one job.

## The pieces

| File | Role |
|---|---|
| `rig.py` | the skeleton (the armour's bone lengths), vectors, frames, two-bone IK, FK limbs, the armour's clearances |
| `motion.py` | the motion file format (its docstring is the reference), poses and helpers (`line` for planks and leaning bodies, `fit`, `orbit` for a hand or foot on a circle), blending (field by field, a limb that changes mode by its angles about its own hinge, planks by the helper's own numbers), the sash (a chain that lands on the floor and the props and keeps off the near leg), the glow, the camera fit, the props' box the crop grows toward (`prop_box`: the points the camera keeps) and the track, whose frames name the arms that hold an item and the ones resting on a surface (`held_arms` by `items.holders`, `planted_arms` by the contacts) |
| `plates.py` | which way round each plate of an arm or a leg sits ("Plates that keep their side" below): the armour's rule (`layout`, `armor_model.place`'s in pure Python), the plates that turn over (`turned_over`, the check), and their sides for the whole loop (`steadied`); a track's frame carries them as `plates` |
| `props.py` | the props as solid boxes and rods: wall, chair, desk, table, doorframe, door, bar (hung from above, or an outdoor bar on two posts from the ground with free space above it; its posts at `half` apart from the middle for a wide grip, 60 cm by default), pole (a steel post fixed in the ground, for the human flag), rings, bench, step, stairs (an endless flight scrolls under a climber), bike, walking pad, foam roller, mat, runner; one definition for the checks and the Blender prop pass |
| `items.py` | the held implements placed from the joints: barbell, kettlebell (its handle in the closed fingers and the bell clear of them, or resting on the hips), backpack (in hand, worn on the backplate, hugged to the breastplate or on the hips), a skipping rope that trails the hands, ab wheel, towel, dumbbells (in hand, or one across the hips), a medicine ball (free to fly for a slam or a wall pass), weighted vest, bands, landmine bar, bike cranks, rings on straps, a bath towel knotted and shut in a door or hung over a bar (its tails bowed, their ends wrapped in the fists), a light chair held by its seat (slice 21), a standard whose cloth takes the class colour (slice 45, the standard-bearer); `holders` names the hands that hold an item at a moment (the renderer leaves their arms as posed); `shape` is each placed item's solid for the checks (spheres, boxes, lines with their radii and held points), from the same pose and measures `blender/scene.py` draws |
| `checks.py` | reach, solids (joints, soles, the sash's cloth past its knot and, while the head is no contact, the helm by `helm.json`'s points, against the floor and the props), items (`items.shape`'s spheres and boxes, a vest's plates among them, in the armour or the helm by `helm.json`'s points, a rope's, a band's or a door towel's line through the armour or the helm by `helm.json`'s distance grid past what holds it, a skipping rope's pass under the feet while they are in the air), bend, range (an ankle, a foot's turn against its knee, a wrist), pop (a joint's jolt in one tick), plates (a plate, a cap or a foot that turns over beside its limb, `plates.turned_over`), balance, tempo (by the move's dose in `contract/moves.json`), targets, the fault still, variants, show (every prop's faces clear the card by 1.6:1 at their darkest, a part narrower than 10 cm across by 2:1, since the phones draw the figure lighten over a page of nearly the card's colour; the held implements' palettes in `blender/scene.py` keep even their shadow bands about 2:1) |
| `figures.py` | the command line: check, preview, pose, clip, helm, fmt, approve, build, films, publish, prune; and `layers`, the one order the render layers are laid in ("Layers" below) |
| `helm.py`, `helm.json` | the helm's points for the checks, measured on the real armour by `figures.py helm` (its docstring is the reference): the helm's farthest vertex in 80 directions and a 3-cm grid over its middle plane, past the head's own ball, and the distance to its surface (negative inside) every 1 cm round it; `helm.json` carries the SHA-256 of `blender/armor_model.py` it was measured from, and `figures.py check` stops on any other until `figures.py helm` runs again; `helm.py` sits beside `blender/` for `clip.py`'s reason |
| `clip.py` | the clipping measure Blender runs for `figures.py clip` (its docstring is the reference): each part's solid, the pairs it skips, a point's depth; it sits beside `blender/`, never in it, since `build.render_key` hashes every script there into each render folder's name and a new one would render the whole library again |
| `build.py` | the build: the film's layers of every tick, the crimson mixed from them, frame selection, the stored frames' grey-cloth and ground passes, the fault still, the tint split, the sheets, variants, the manifest, icons, the films (every tick rendered and split at their size, HEVC and H.264) and the phones' fault pairs with their tints, contact sheets, the review page, the fixture; an extra's still or a reaction's films (`build_extra`) |
| `masters.py` | the films' lossless masters outside the repo: writes one of a move's finished pictures, reads it back, hands them out ("The masters" above) |
| `pack.py` | the crop (the figure first, its fault still held: a prop fills only room the cell has), compositing, the pose distance, selection and the run table, sheet packing, the base sheet as the smallest palette PNG scoring SSIMULACRA2 >= 82 (the client shows an addon's JPEG as a green box), the tint split, the manifest's Lua |
| `steps.py` | the Python twin of `Figure.lua`'s core and the writer of `contract/fixtures/figure-steps.json` |
| `player.js` | the JavaScript twin of `Figure.lua`'s core (its steps equal `figure-steps.json`'s, checked once on 2026-10-08) and of its four-layer draw on a canvas, one ES module for the review page (written into it), the site (`site/src/scripts/player.js`, whose `addTint` its pages composite the films with; on import it also plays any `canvas[data-figure]` of pack sheets, with its pause button and the key pose under reduced motion) and the desktop app (`helper/dist/lib/player.js`, whose `addTint` and `recolour` its `lib/figure.js` draws the films and the stills in a colour with) |
| `review.py` | `build/review/index.html` (every move playing from its sheets through `player.js`, in a chosen class colour, with its fault pair where it has one) and the approvals |
| `publish.py` | the figures outside the game: owns the films' layout, the extras' still size and the watches' pack, writes and prunes `contract/figures/` (both films, the key-pose stills and their tints, the fault pairs with theirs, the extras' stills with theirs, and `watch/`, the watches' pack cut from the game's), `--player` (`player.js`'s copies), `--watch` and `--zip`, and `--check` (stdlib) holds them to the library, the extras' motion files, the pack, tokens.json's crimson, `player.js`, the watches' budget and its own tables |
| `turns.py` | the friends' links' pictures (`web/turn/`), cut from the films behind every publish; its docstring is the reference |
| `blender/armor_model.py`, `blender/plate_kit.py` | the armour: the prototype's plates, posed by `armor_model.place` (each limb's frame by its view, a front view's turning with the body as it turns off the view axis; the pauldrons' schedule, held still near overhead; `arm_turns`, which turns a free arm clear of its tasset, a planted one only while its hand stays within 2 cm of its surface in the picture, and leaves a holding one as posed, each turn worked out over the whole loop so it eases in and out, 1.5° a tick at most; the sash); their docstrings hold the rules |
| `blender/scene.py`, `blender/render.py` | the floor pool and what the other scripts share; the figure pass and the ground pass (the floor, and the props with the figure held out) |
| `blender/stage_props.py`, `blender/held_items.py`, `blender/grip.py` | the props; the held implements; the hands closed round what they hold. Each counts in the render folders of the moves that show one alone (`build.render_key`), so a change to a kettlebell renders the moves with an implement and no other |
| `grips.py` | what each hand grips at each tick, from the pose and what is placed in it ("Hands that hold" below); the track's frames carry it as `grips` |
| `style.json` | the card, the floor pool, the prop materials and their lights |

## Layers

Each frame is three renders that register pixel for pixel (`blender/render.py`): the figure pass (the armour, its held
implements and its cloth, with the glow outside its silhouette as a layer of its own), and the ground pass's floor (the
pool with every shadow, the figure and the props hidden from the camera) and, where the move has a prop, its prop layer:
the props with the figure as a holdout (Blender's `is_holdout`), so the layer holds only what of the props the figure
leaves in sight. `figures.layers` lays them card, floor, figure, props, glow, for every image the build makes (the
cells and so the sheets, the films and the stills and pairs cut from them, the icons, an extra's still) and for the
preview: a prop nearer the camera than the figure hides it (a bar in front of the hips, a hand gripping a bar from
behind, the near post of a dip bar, a wall's near end), and where the figure stands in front the prop layer is empty.
Where the two share an edge pixel the figure keeps min(1, its alpha / (1 - the prop's)) under the prop, so each covers
its own part of the pixel (a disjoint over): on `straight_bar_dip`'s layers that came within 0.002 levels of the
composite in floating point, where laying the prop plainly over the figure was off by up to 2.5 levels at those edges
and the old order, the prop under the figure, drew the bar behind the body (2026-10-22). It costs no render: the prop
layer was rendered per stored frame already, for the figure's shadow on it. The figure's shadows on the props and the
floor are the same renders as before, and a move without a prop gives the same cells.
The glow is the light's bloom outside the figure, laid last, so a prop in front of the visor's light would let it shine
through: where the prop layer covers a light, `pack.in_sight` fades the bloom by as much of the light as is hidden
(2026-12-24; `table_row_bent`'s visor shone through the tabletop until then).

## Hands that hold (2026-12-24)

A hand closes round whatever round thing passes through it, by one rule for the whole library; no motion file names a
grip. `grips.at` takes the rods of the props (a bar, a pole, rings, a stair's rail, a bike's and a walking pad's handles)
and of the held implements (a bar's shaft, a kettlebell's or a pack's handle, a dumbbell's middle, a rope's and a band's
ends, a landmine, a wheel's axle, a ring on its strap, a towel's end, the standard's pole) and looks where the line from
the wrist to the fingertips passes nearest one: within 5 cm the hand is closed, from 9 cm on it is open. A ball, a
chair's seat, a goblet dumbbell's head, a pack on the back or hugged to the chest and every edge of a desk or a door
meet an open hand, as before. `grips.eased` spreads a closing and an opening over 10 frames.

`blender/grip.py` bends the gauntlet's own mesh, with nothing added to it and the wrist and the held thing where the
motion put them: the hand rolls about its own line until its fingers curl round the thing's direction, the palm lies on
it, the fingers wrap a circle of its radius and the thumb goes round the other way, so a bar, a thick pole and a rope
each get the fist they need. Of the two ways round it takes the overhand one; where neither is near (a pole, a handle
pointing forward), the palm faces the thing, else the body's middle. A soft thing gives no direction, and the roll
follows a turning handle no faster than 12° a tick. `figures.py clip` measures the closed hands too.

## Plates that keep their side (2026-12-25)

The armour lays a limb's plate along the limb and turns it about that line by the shoulders' or the hips' line, in a
front view by the camera. Where a limb comes to point along that line the rule has no answer, and past it the opposite
one: a plate turned over in one picture, or spun round within three, in 40 moves (both arms of `tree_eyes_up` raised out
to the side and overhead, 180 degrees). `plates.steadied` finds those limbs at every bake and gives them their sides for
the whole loop, and no motion file names one:

- a plate keeps the side it had in the picture before; there is no turn where none is needed. Where the loop must close
  on another side than it began with, it comes round over many pictures, at most 20 degrees each, where its limb moves
  fastest and as good as not at all while it holds still (`plates.path`, the cheapest way over the whole loop).
- a bent elbow or knee says where its plates and its cap sit, for a leg and a cap even at the price of a turn (`SHOWS`:
  the turn hides in a stride, a knee drawn sideways shows); a straight limb's sit where the rule has them, a hand's
  palm and a standing foot's sole always. A thigh that never turned over keeps the rule's side whatever its knee says,
  since its tasset hangs on it (turned 20 degrees, the side crows' cut 5 cm into the shin).
- a front view's rule takes a body upside down for one that faces away, and drew its knees back to front (the wall
  hold of `wall_kickup_turnout`, the flags' way in and out): such legs go by the hips' line, their feet by the shin.
- a hand that grips is `blender/grip.py`'s to turn. A limb whose plates never turned over follows the rule as it always
  did.

`figures.py check` fails on a plate that turns over (`plates.FLIP`, `SPIN`), in the picture where it does, so a new
motion cannot bring it back. What `steadied` cannot settle is a hand or a foot whose own pose swings through its
opposite: the motion misses the pose between the two. `face_to_shins` got its `loose` that way, and `pigeon` its `step`:
its front foot swung flat across the other shin, which the rule hid by never drawing a side view's foot across.

## Clipping

The checks see the skeleton, never the plates, so how far the armour's parts pass into each other is measured on the
armour itself (2026-10-14, after David: "generally with this one and others there is an aweful lot of clipping. Can we
improve?"). `figures.py clip` bakes the moves, then `clip.py` builds the suit once in one headless Blender process (it
renders nothing, so it takes no turn at the game's render gate), poses every frame and the fault still as
`blender/render.py` does (`armor_model.place`: `arm_clear`, the pauldrons' schedule, the fauld's ride and the tassets'
slide, the closed hands) and measures every part against every part it does not meet at a joint. A part's solid is what its plates
enclose: where a slice across its long axis has a closed ring of plate (the helm, the cuirass, the belt, the arm and leg
tubes, the gauntlet, the sabaton, a pauldron's dome), everything inside the ring; elsewhere (a cop and its fan, a
tasset, the fauld, the culet, the open front of the belly lames, a trimmed tube end) the plate alone. A vertex of the
other part's raw mesh (never the outline shell) sits as deep as its shortest way out of that solid, and a pair's depth
is its deepest vertex either way, with its frame, its phase and the part that reaches in. Two open plates crossing read
at most half a plate (5 to 11 mm), and a part hidden inside another reads as deep as one poking through it. `clip.py`'s
docstring holds the method and its accuracy: on eight moves the search came within 1.2 mm of measuring each pair's 600
deepest candidate vertices on the mesh.

The pairs it skips meet at a joint and touch there by design (`clip.ADJACENT`, by the names it prints): `head` with
`chest`; the torso's plates among themselves (`chest`, `abdomen`, `fauld`, `culet`), which telescope as the waist bends
and the hips flex; and on each side `chest` with `pauldron` and `upper_arm`, `pauldron` with `upper_arm`; `upper_arm`
with `elbow` (the couter) and `forearm`, `elbow` with `forearm`, `forearm` with `hand`; `abdomen`, `fauld` and `culet`
each with `thigh` and `tasset`, `thigh` with `tasset`; `thigh` with `knee` (the poleyn) and `shin`, `knee` with `shin`;
`shin` with `foot`. That leaves 257 of the 300 pairs; at `air_squat`'s first frame, standing, only skipped pairs overlap
(`abdomen` 4.4 cm in `chest`, `fauld` 3.2 cm), and at `jumping_jacks`' the two `thigh`s 0.3 cm besides.

Calibrated on 2026-10-14 against the moves the visual survey rated, and the child's pose before its rework:

| Move | Worst | Where |
|---|---|---|
| `childs_pose` (reworked) | 3.2 cm | `knee` in `hand` as the body folds forward (52 of 450 frames); 1.1 cm, `thigh` in `chest`, through the hold |
| `childs_pose` before its rework (`c47b5723`) | 8.8 cm | `chest` in `thigh` in all 150 frames; `knee` 7.7 cm in `head` |
| `bear_plank`, `bear_crawl` | 0.7, 0.8 cm | the two `thigh`s against each other |
| `forward_fold` | 6.2 cm | `knee` in `chest`, head down |
| `bound_squat` | 9.9 cm | `chest` in `thigh`, heels down |
| `crow`, `frog_stand` | 8.1 cm each | `elbow` in `shin` |
| `forehead_to_knees` | 15.6 cm | `knee` in `chest`, head down |

The library (395 moves, the timing variants playing their references' frames: 61,733 frames and the fault stills) took
705 s in one process on 2026-10-14 with the game running, about 11 ms a frame after 18 s building the suit; 41 moves
reached 10 cm and 117 reached 5 cm, `chest` and `thigh` the commonest worst pair (a trunk folded onto the thighs), then
a `knee`, an `elbow` or a `forearm` in `chest`. For a fix round, measure the moves with `--json=<before>`, change their
motions, measure again with `--json=<after>` and compare the pairs' `depth`s. `make check` does not gate on it.

## Writing a motion

Start from a similar move, bake with `make figures-check`, look with `preview`, and read the numbers with `pose`. A
problem line names the fault, the worst value and the frames (`reach: arm_far falls 6.8 cm short of its contact
(frames 0-12)`). Timing variants (`variant_of` with `phases` or `pause`) cost no art: the build retimes the reference
move's run table. A hold or a pose shows the way into its position (David, 2026-10-26: "Generally it should always
show how to get into that position"): its loop starts where the move's `how` (contract/moves.json) has the player set
up (seated between the books, the back on the wall, on hands and knees, under the bar), reaches the key pose within
about 3 s (a watch plays the first 5 s, then holds the key pose), breathes there and goes back to the start, as
`lsit_tuck`, `tuck_planche` and `handstand` do; `checks.py` `entry` holds a hold's first frame `ENTRY_CM` (12 cm) from
its key pose and a pose's loop to that much motion. Start from the nearest setup the `how` names, never a stand that
adds nothing: the crop covers the whole loop, so a far start makes the held position smaller. Holds set
`"breathe": true`, so the pack cross-fades their runs. A move fast all
through its loop sets `"fast_phase"` below 1, the pack's fast-phase allowance (`pack.REL`, 1: a stored frame stands in
for the ticks up to one tick of motion away): at 1 butt kicks kept 4 frames for its 18-tick loop, held up to 5 ticks,
and froze and jumped; at 0.3 its 22-tick loop keeps 17, none held over 2 ticks (2026-10-10). Read the move's `seq` in
`QuestPump_FigArmor/pack.json` after its build: a run longer than 2 ticks in a fast loop is a hold the player sees,
unless the motion itself stands still there (a `hold` step). Take the largest value that ends those holds: jog 0.4 (its
one run of 3 a dwell inside the tolerance, 2026-10-23), high knees 0.6, sprint 0.45, fast feet 0.4, seal jacks 0.8 (its
3 is the arms-open hold), cross knee drives 0.3, pogo hops 0.9, shadow skip 0.8 (its 3 moves about 1.5 px a tick)
(2026-10-10); wall climbers 0.4 (at 1 it kept 5 of its 31 frames, held one for up to 6 ticks while the pose moved 11 px,
then jumped, and showed the near leg's frames on the far leg's drive; at 0.4 it keeps 15, its two runs of 3 the knee's
own stop at the wall, inside 1.5 px), mountain climbers 0.4, jumping jacks 0.6, squat thrusts 0.55,
sprawl 0.65, shadow boxing 0.5, quick steps 0.6 (2026-10-23), punch and duck 0.45, stairs all out 0.85,
backpack squat drives 0.25, which its vest figure takes with the rest of its motion (2026-10-15; David: "The animation
for wall climbers is broken. stutters"). A move with two mirrored sides is read for a frame of the wrong side too, a
cell that moving ticks of both sides share: step jacks at 0.6 showed the far leg's lift for one tick of the near leg's
step (ticks 6 and 28: the arms' sweep allowed 8.9 px there and the other side's frame lay 8.3 px off), so it takes
0.4, the largest value at which the tolerance admits no frame of one step for a moving tick of the other (Rapha,
2026-11-18: "leg moves out then one frame back in then out and feels like a jump"). The other 17 two-sided fast moves
were read the same way (2026-11-21: each tick's side, the stored frame it shows and the pose distance between them, from
the build's `work/d_<tag>.npy`), and two more showed it: lunge knee drives at 0.6 showed the far knee's top for the first
tick of the near knee's (tick 22, 9.1 px off) and takes 0.45; skater hops at 0.55 showed the hop back's frames in the hop
out (ticks 6 and 7, 9.5 and 11.5 px off) and one of the hop out in the hop back (tick 24, 8.7 px) and takes 0.35, at
which each of its 35 ticks keeps its own frame. The other 15 share a cell only at the ticks where the sides meet. No `fast_phase` shortens a dwell inside the 1.5 px pose tolerance, where every
part slows at once: an `out` ease into a pose met by an `in` ease out of it, or a short `hold` between them. Change the
motion there: pogo hops lost its ground hold and bounces on `linear` contact steps, and shadow skip's rope arms, which
stopped at each eased pose, turn on `linear` steps, its flight's arc drawn by a pose each way (`rise`, `fall`). A limb
that reaches a pose at full speed and stops there snaps: cross knee drives' arm came back to its guard on an `in` ease,
50 cm in the loop's last tick, and its steps are `inout` now.

### Writing a fault

A fault is the wrong picture of the New-move view's still right-versus-wrong pair (slice 22): only a form break the
side camera shows (the hips sagging or piked, a rounded back, heels lifting, the head dropping, bent elbows in a
straight-arm hold); a knee caving in needs a front-view move. Add a pose to `poses` (usually `"from"` the key pose,
changing only what breaks the form; it need not be on the timeline) and a `fault` block naming it:

    "fault": {"pose": "sag", "caption": "hips_sag",
              "breaks": {"check": "angle", "joints": ["ankle_near", "pelvis", "neck"], "min": 172}}

`caption` is the key of its line in `Locales/enUS.lua` (`figure.fault.<caption>`); `breaks` is a form target without
`at`, in the grammar of `targets` (`height`, `angle`, or `offset`: a joint's signed distance from another along `f`,
`u` or `l`), usually the target the key pose already holds. `make figures-check` holds the fault to it: the fault pose
passes reach, solids, limbs, touch, items, bend and range in the key frame's place (never balance or tempo), the target holds
at the key pose and fails at the fault pose, and the camera fitted with the fault pose added is the loop's (a joint
of the fault pose past where every frame of the loop keeps it changes the camera, and fails).
`pose <move> <fault pose>` prints the measured target while you tune it; `preview` shows the still beside the loop's
frames. The build renders the still once, in a folder of its own beside the loop's (a changed fault renders one
frame, never the loop), as the sheet's last cell (the entry's `fault` and `fault_cap`; one stored frame fewer where
the cell would grow the sheet, so only a hold of one frame grows), and writes the phones' pair to
`build/stills/`; the contact sheet ends with the pair. A still whose armour passes the loop's crop (its alpha box plus
the 12 px margin; the joint-level check above cannot see armour, so a pose can pass it and still overshoot) is left
out: the move is packed without a fault and named at the end of the run with the overshoot in render px; keep contact
limbs no lower and the trunk no further back than the loop has them. A timing variant shares its reference move's
fault.

### Writing a gear variant

A move whose load a real implement can carry (Library.lua `holds`: the bag row, the bag deadlifts, the carries, the
squat drives, the hip thrust; 2026-10-09) shows the implement the player has: the game plays `<move>.<gear>` from the
pack where `ns.Implement` names a gear the pack has a variant for, the apps the move's `gear` entry in
`contract/figures/figures.json` for the core's implement, and every other player the move's own figure. A gear
variant is `contract/art/<move>.<gear>.json`:

    {"move": "backpack_row.dumbbells", "gear_of": "backpack_row", "gear": "dumbbells",
     "items": [{"kind": "dumbbell", "hand": "near"}]}

`gear` is an equipment key (ns.Gear; `make figures-check` holds it to `contract/sheet.json` `gear_order`) and `items`
replace the move's; where the implement sits in other hands, `poses` replaces the arm fields (`arms`, `arm_near`,
`arm_far`) of the move's poses of those names (two dumbbells held apart where a bag hung from both hands together, the
hands on a dumbbell's heads where they held a bag's top). Everything else is the move's: the timeline, the key, the
fault, the targets, the props, the camera's angles. The gear variant of a timing variant names only `gear_of` and
`gear`: it is that timing variant's table on its reference's gear variant of the same gear. It bakes, passes every
check and renders as a move of its own (its own crop, frames, sheets, film, stills and pair; `make figures
MOVES=<move>.<gear>`), while the key-pose icon stays the move's. Since the checks see joints, never contact, measure
each grip against its implement (`items.grip` against a dumbbell's heads, `items.hook` against a kettlebell's handle or
a bag's strap) before a render.

### Writing an extra

An extra is a figure that is no library move (slice 45, 2026-10-16): the streak card's standard-bearer,
`contract/art/streak_banner.json`, which the phones' and the desktop app's share cards draw in the player's colour. Its
motion file says `"extra": true`, its name is lower_snake and no key of `contract/moves.json`, and it takes no `fault`
or `rep_ends`; its timeline is a pose held (`[{"pose": "stand"}, {"hold": 1.0, "phase": "stand"}]`). It bakes and
passes every check a move does but the dose's tempo. `make figures MOVES=<extra>` renders its key pose alone (crimson,
the cloth's two ends, its floor and props) at the build's 1280 px, cuts it with a crop of that frame (the figure with
its held items, a few px of floor before the feet) into `publish.EXTRA_SIDE`'s square (960 px: the share cards are
1080 px wide and draw it larger than a move's still), splits it into base and tint as a film's frame
is, and writes `build/stills/<extra>.webp` (crimson, the card keyed out, as an owner's still)
with its tint `<extra>.t.webp`; `publish` takes both into `contract/figures/stills/` and lists the extra under
`figures.json` `extras` with its still's `box`, `fade` and `tile` (an owner's numbers but `loop`: it has no film),
read off the still drawn over the card. It never enters the pack, the key-pose icons, the films, the fixture or the
review page, and a run that names extras alone leaves those as they are. An app draws it as an owner's still:
recoloured with its tint as `clamp(S - tint x crimson + tint x colour)`.

A reaction (2026-12-21) is an extra that also says `"once": true`: the figure's answer to a win, played once and left
standing on its last pose. `react_record` (a new record: a fist up, every rune flaring), `react_level` (a new level: the
standard raised), `react_color` (a new colour: a step forward, the sash and the crest in it) and `react_done` (a pump
done: the fist to the breastplate, a nod, a breath out as the runes calm). They are no moves and never join the library
(David took the victory dance out of it on 2026-10-03), and show no weapon, dance or taunt. A reaction lasts 1.5 to
2.5 s and its last step holds its key pose; its cloth starts at rest, its glow does not run round from its end into its
start, and `checks.py` `check_once` holds its length, its end and its planted feet (0.5 cm). It builds both films as a
move does (`make figures MOVES=<reaction>` or `figures.py films <reaction>`), and `publish` cuts its still and tint
from the film's last frame at 928 px, so the still takes over where the film stops, and lists it under `extras` with
its film's length as `loop`. The gauntlet does not close, so a raised fist is a wrist turned to show its folded side:
the hand's direction points away from the camera (`react_record`'s `arm_far`).
They play on a pump's Result on the phones and the desktop app, one a Result by the rule of
`contract/fixtures/reaction.json` (`docs/ui.md`, "The pump's Result: the armour reacts").

The standard (`items.py` `banner`) is a wooden pole with a gold finial, standing on the floor at the item's `foot`
through one hand's grip or held in both hands (its butt `low` cm under the lower grip), and a gold crossbar carrying a
cloth flying forward of the pole, its foot cut into two tails, hemmed in gold, with a device of two gold chevrons (the
days a streak stacks) on both faces. The cloth is the armour's own material (`qp_cloth`), which `blender/render.py`
swaps for the grey levels with the sash's, so the tint carries the player's colour on the banner as on the sash and
the crest. The device stands 1.4 cm off the cloth's middle, clear of the cloth's outline hull (inside it, it stood in
the hull's shadow and rendered dark), with an outline of its own. The checks keep the pole and the cloth out of the
armour.

The standard-bearer was picked on 2026-10-16 from three poses rendered side by side at the 192 px box (and at 480 px,
in crimson and two class colours): a guard with the standard planted, the standard raised high in both hands, and the
march with the standard carried in stride. The march shows the streak as what it is, a march of days that goes on (it
fits a milestone and a streak shared as it stands alike), and its stride and carried standard read at 192 px; the
planted pole split a narrow, static figure, and the raised arm crossed the visor.

The body map is the sibling tool `tools/bodymap.py` (`make bodymap`): `contract/art/body.svg` in, `Media/BodyMap.tga`
and `BodyArt.lua` out.
