# Changes since the August web playtest

Kurt's feedback concerned the August 2026 web playtest. The legacy Python and Windows builds are not the comparison baseline.

## What changed

### Version 3.3.0 · December 20, 2026

The menu, five realms, Crystal Enchanter and bonus trials now have eight orchestral themes. Listen for the printing press rhythm in the village, flute calls in the forest and a quieter string melody in the kingdom. Open **Sound and music** to see which piece is playing. **Use compact music to save data** switches to the earlier arrangements. The new music uses the same sound controls and save format.

### Version 3.2.2 · December 20, 2026

Each of the seven scenes now has its own 16-bar theme. Listen for a clarinet dance in the village, flute calls in the forest and a slower return of the menu melody in the final writing levels. Marimba and bells are reserved for game feedback. The new music uses the same sound controls and works offline.

### Version 3.2.1 · December 19, 2026

The seven original themes now use recorded harp, plucked cello, marimba and glockenspiel. Listen for a rising marimba chime on a correct answer, two low cello notes on a miss and a bell over the treasure fanfare. The recordings ship with the game. If they cannot load, the browser synthesizes the music and cues.

### Version 3.2 · December 19, 2026

- Shorter dialogue and a different response for each of the ten story options.
- Each level explains its goal before play. Corrected spelling tips cover words such as “enough”, “house” and “rhythm”. Screen-reader labels spell out word choices.
- Each mini-game shows an example, the reward and how to exit. Sequence games use single words and identify the first mismatch. Robot Reactor gives punctuation clues.
- Touch controls for short answers and navigation. Empty writing stays editable. The results explain what earns writing credit.

- Optional original music for the menu, five realms, and bonus trials.
- Short cues for navigation, answers, writing submissions, crystals, scene
  completion, treasure, and bonus-trial results/unlocks.
- Persistent Sound and music controls with explicit opt-in, independent volumes,
  and master mute. Music softens while typing and stops on hidden pages or Quit.
- All feedback remains available as text; no game voice is layered over a screen reader.

### Earlier web improvements

- Continue and Begin instructions now describe focused button activation instead of implying that a global key always works.
- Introductory keyboard instructions distinguish menus, buttons, typing fields, and screens that support Escape.
- Achievement and bonus-trial unlocks receive clearer visual and screen-reader announcements.
- Bonus trials now require curriculum milestones as well as gems:
  - Word Simon: Level 3 and 60 gems.
  - Typing Bomb: Level 6 and 75 gems.
  - Robot Reactor: Level 11 and 90 gems.
- Locked-trial menus explain both level progress and gem progress.
- Levels now require a mastery score; merely reaching the result screen no longer unlocks the next level.
- A failed level preserves correct-answer gems but withholds the completion chest, next level, completion achievements, and related bonus-trial milestone.
- Failed-level results list missed exercises and correct answers.
- Spelling now uses a first-study, then hidden-answer test cycle. Previously, the target word remained visible during the spelling challenge.
- Automated browser coverage has been expanded for focus-aware instructions, trial requirements, mastery gating, failed-level rewards, and the study/test cycle.
- Every mini-game now has a consistent How to Play screen describing its goal, exact input, success condition, reward, and exit control.
- Typing Bomb now announces its time limit before play and starts the timer only after **Start Typing Bomb** is activated.
- New players separately choose Simple or Standard English and Story Adventure or Direct Practice.
- Preferences are saved and can be changed later without resetting progress.
- Direct Practice reduces realm and scene transitions and omits narrative choices while preserving lessons and rewards.
- Narrative choices no longer count as correct answers and cannot inflate mastery, accuracy, streaks, or gems.
- An optional five-question typed placement check recommends Level 1, 4, 7, 10, or 13 without completing levels or granting rewards.
- Simple English now supplies shorter task instructions and direct feedback templates across spelling, choice, grammar, sentence-order, and writing challenges while preserving identical answers.

## What has not changed yet

Kurt's concern is now partly addressed in code without forcing an age label.

Players can select Simple or Standard English and a Story Adventure or Direct Practice presentation. Direct Practice reduces inherited fantasy transitions. Story Adventure deliberately retains realms, characters, ranks, treasure chests, and fantasy framing.

Therefore the honest current position is:

- The learning design is more age-flexible.
- A direct, more age-neutral presentation is available.
- Placement quality and remaining difficult vocabulary in level-specific content require public testing.

A future design could separate language level from presentation style. The same lessons and save progress could support a **Story Adventure** presentation and a **Direct Practice** presentation without labeling either mode as being exclusively for children or adults.

The project decision now also separates instruction-language comprehension from spelling and writing skill. See [PRODUCT_DECISIONS.md](PRODUCT_DECISIONS.md).
