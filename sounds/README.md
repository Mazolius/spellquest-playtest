# SpellQuest audio

The web game now generates its original music and sound effects in `js/audio.js`
using Web Audio. No audio files, external libraries, services, or downloads are
required, including when opening `index.html` directly.

## Music

Seven eight-bar themes cover the main menu, five realms, and bonus trials.
Each uses a plucked melody, soft chord tones, and bass, with different tempos
and note patterns. The workshop uses the tower theme. Themes change at realm
entry and when returning to the main menu; ordinary challenge changes keep the
current music flowing. A short lookahead scheduler avoids gaps and drops missed
time rather than replaying a backlog. Nodes disconnect after use; voices are capped.

## Effects

- `menu`: quiet navigation tick.
- `correct`: ascending answer chime, also used for accepted writing and trial success.
- `wrong`: gentle descending cue, also used for unsuccessful bonus trials.
- `crystal`: sparkling cue for buying or using a Focus Crystal.
- `scene`: scene-cleared flourish.
- `levelup`: treasure fanfare for mastering a level or purchasing a bonus trial.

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
and keyboard isolation. `node tests/audio.browser.mjs` runs real Chrome checks
with `playwright-core` available. Set `SPELLQUEST_PLAYWRIGHT_PATH` to an existing
installation if needed and `SPELLQUEST_BROWSER` to the Chrome/Chromium executable.
