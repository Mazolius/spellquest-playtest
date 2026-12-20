# SpellQuest audio

SpellQuest 3.2.2 plays original arrangements in Web Audio. Nine short recordings
are bundled in `sounds/instruments.js` (about 709 KiB). The file loads independently
of gameplay. Notes use the synth while recordings are unavailable. No streaming
service or installation is required, even when opening `index.html` directly.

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

## Music

Each of the seven scenes now has its own 16-bar theme. Listen for a clarinet dance in the village, flute calls in the forest and a slower return of the menu melody in the final writing levels. Marimba and bells are reserved for game feedback. The melody sends a little sound to a short stereo reverb before the music volume control. The workshop uses the tower theme. Themes change at realm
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
