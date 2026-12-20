# SpellQuest audio

## Orchestral recordings

The eight instrumentals were generated with Suno for SpellQuest. The compact instrument samples listed below are credited separately. No third-party music player or account is required.

| Location | Theme | Listen for |
| --- | --- | --- |
| Main menu | The Library That Learned to Fly | A playful plucked figure that grows into a full string melody |
| Village of Letters | The Printer's Jig | A dance with short, bouncing replies between strings and reeds |
| Forest of Sounds | Leaves That Whisper Back | A harp opening, flute calls and long string lines |
| Mountain of Mastery | The Pass Above the Clouds | A walking pulse under a broad, rising melody |
| Tower of Eloquence | The Staircase Writes Itself | A curious waltz with short notes climbing in steps |
| Crystal Enchanter | The Enchanter's Workbench | A quieter variation with a low answering voice and quick plucks |
| Kingdom of Fluent Writing | A Kingdom Written in Ink | Warm, sustained strings with space for writing |
| The Adventurer's Rest and its three trials | The Clockwork Scriptorium | Offbeat bass and short wooden rhythms |

The player loads one track when it enters a new location with music enabled. The packaged scripts in `sounds/score/` carry stereo MP3 data and support opening `index.html` directly from disk. Each script is about 1.7 to 2 MB before HTTP compression. No track is requested on a fresh silent visit. The current decoded buffer can be reused after a mute or a hidden tab. Playback offsets stay in memory for the session.

Run `node tools/build-score.mjs <originals-folder>` in the source project with FFmpeg and ffprobe on the path. Supply the original files named menu.mp3, village.mp3, forest.mp3, mountain.mp3, tower.mp3, kingdom.mp3, workshop.mp3 and trials.mp3. Add a scene name as a final argument to rebuild one track. The builder applies short fades and two-pass loudness normalization and writes 128 kbps stereo MP3 at 44.1 kHz without cover art. The recordings play at 46% gain before the player's music slider and master volume.

**Use compact music to save data** selects the earlier arrangements for all scenes. If the track is missing, corrupt or still loading after six seconds, that scene falls back to compact music. Cancelling a request prevents a delayed decode from starting after a scene change, mute or Quit.

## Compact music and feedback

Nine short recordings are bundled in `sounds/instruments.js` (about 709 KiB). The file loads independently of gameplay. Notes use synthesized sound when those samples are unavailable.

## Instrument credits

The recordings come from [Versilian Studios Chamber Orchestra 2, Community Edition](https://versilian-studios.com/vsco-community/),
released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
The original WAV files are in the [VSCO library at the revision used here](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e).

- Harp in `Strings/Harp/` uses `KSHarp_D4_mf.wav`, `KSHarp_C5_mf.wav` and `KSHarp_G5_mf.wav`.
- Cello in `Strings/Cello Section/pizzT/` uses `pizzT_D2_v1_RR1.wav`.
- Marimba in `Percussion/Marimba/` uses `Marimba_hit_Outrigger_C4_loud_01.wav`.
- Glockenspiel in `Percussion/Glock/` uses `glock_medium_C5.wav`.
- Bowed cello in `Strings/Cello Section/susvib/` uses `susvib_F2_v1_1.wav`.
- Flute in `Woodwinds/Flute/susNV/` uses `LDFlute_susNV_C4_v1_1.wav`.
- Clarinet in `Woodwinds/Clarinet/susLong/` uses `DCClar_susLong_F3_v1_rr1_sum.wav`.

To rebuild from the source project, place those nine WAVs in one folder and run
`node tools/build-instruments.mjs <folder>` with FFmpeg on the path.
The builder trims, normalizes, fades and converts each recording to 24 kHz
mono 16-bit PCM. Web Audio adjusts pitch at playback using the nearest recorded
note. The player decodes a recording only on first use and reuses the buffer.

## Compact arrangements

Seven 16-bar themes cover the eight locations in compact mode. Listen for a clarinet dance in the village, flute calls in the forest and a slower return of the menu melody in the final writing levels. Marimba and bells are reserved for game feedback. The melody sends a little sound to a short stereo reverb before the music volume control. The workshop uses the tower theme. Themes change at realm
entry and when returning to the main menu; ordinary challenge changes keep the
current music flowing. A short lookahead scheduler avoids gaps and drops missed
time rather than replaying a backlog. Nodes disconnect after use; voices are capped.

## Effects

- `menu`: quiet navigation tick.
- `correct`: rising marimba and bell chime, also used for accepted writing and trial success.
- `wrong`: two descending cello notes, also used for unsuccessful bonus trials.
- `crystal`: glockenspiel cue for buying or using a Focus Crystal.
- `scene`: scene-cleared flourish.
- `levelup`: harp, cello and bell fanfare for mastering a level or purchasing a bonus trial.

Calls are `AudioFX.play(id)` and `AudioFX.setScene(realmOrTheme)`. A newer feedback cue
fades older effects. Rate-limited menu ticks let rewards finish. `AudioFX.stop()` silences
both channels on Quit. No generated speech is added over the screen reader.

## Controls and lifecycle

Sound begins only after the player selects **Enable sound** under **Sound and
music**. Music and effects have separate switches and volume sliders. Defaults
are 25% music and 60% effects. **Mute all sound** stops both channels. All essential
feedback remains text. Music softens to 28% of its selected level while an answer
field is focused; screen-reader speech cannot be detected, so music can also be
turned off independently. No claim is made of automatic screen-reader ducking.

Preferences use `spellquest_audio` in localStorage, separate from progress and
save exports. An enabled preference on reload still waits for a real interaction.
Hidden pages stop their music scheduler and pending voices; returning restarts
only if Web Audio is running, otherwise a further interaction retries resume.
Missing Web Audio and rejected resume requests never prevent text gameplay.

Gain envelopes and a compressor limit abrupt changes and simultaneous levels.
The real Chrome check measures output, audibility, and headroom for representative
theme-plus-fanfare combinations at full volume; it is not a guarantee of perceived
loudness on every device. Real iPhone/headphone and screen-reader listening remain
manual checks.

## Validation

`npm test` covers gameplay, opt-in, unsupported audio, preference normalization,
and keyboard isolation. `node tests/audio.browser.mjs` checks sample playback, fallback synthesis and controls in Chrome
with `playwright-core` available. Set `SPELLQUEST_PLAYWRIGHT_PATH` to an existing
installation if needed and `SPELLQUEST_BROWSER` to the Chrome/Chromium executable.

Set `SPELLQUEST_TEST_URL` to run the same browser checks on a hosted web build. The default opens the local game.
