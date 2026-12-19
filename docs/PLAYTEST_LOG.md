# SpellQuest web playtest log

## 19 December 2026 · Versions 3.2.0 and 3.2.1

[Play SpellQuest](https://mazolius.github.io/spellquest-playtest/) · [Player guide](CURRENT_WEB_PLAYTEST_GUIDE.md) · [Changes since the August web playtest](CHANGES_SINCE_AUGUST_PLAYTEST.md)

**Live build at the end of this session — 3.2.1.** The version appears above **Sound and music**. Both releases use the same public address. To continue a previous adventure, open the link in the same browser and browser profile you used before. If WhatsApp opens its own browser and your save is missing, open the link in your usual browser before starting over.

| Public release | Published revision | Main change |
| --- | --- | --- |
| [3.2.0](https://github.com/Mazolius/spellquest-playtest/releases/tag/v3.2.0) | [af2cc1f](https://github.com/Mazolius/spellquest-playtest/commit/af2cc1f5f67f55e92a2dd9ea3e11b830a4741250) | Story replies, lesson instructions, mini-game guides and optional music |
| [3.2.1](https://github.com/Mazolius/spellquest-playtest/releases/tag/v3.2.1) | [128b8c1](https://github.com/Mazolius/spellquest-playtest/commit/128b8c1e34f5e7fb169eae078be8afca66c3d80e) | Recorded instruments, revised answer cues and audio fallback tests |

### 3.2.0 · Dialogue and lessons

- Rewrote the five guides' dialogue. Each of the ten story options now gets its own reply. In the village, for example, the baker's rhyme and the smith's story lead to different responses. Either choice continues the lesson without changing the score, streak, gems or mastery.
- Added the goal before each lesson. Levels 1–6 require 6 of 8 correct answers. Levels 7–12 require 7 of 8. Levels 13–15 give participation credit for writing. The game offers feedback on length or vocabulary and cannot evaluate the quality of an argument or a story.
- Corrected spelling tips for words including **enough**, **house** and **rhythm**. Word-choice labels spell out the options so players can distinguish words that sound alike. Sentence tasks tell players which punctuation to include.
- Added **Submit Answer** for short answers alongside Enter. An empty writing submission keeps the editor open. Players can use touch controls to continue or leave without a physical keyboard.

### 3.2.0 · Bonus trials

Master the listed level, then choose **Visit the Crystal Enchanter** to spend gems. Play unlocked trials in **The Adventurer’s Rest**. Each guide shows an example, the current reward, how to submit and how to leave. **Repeat instructions** sends the rules to the screen reader. **Leave Trial** or Escape exits an active round.

| Trial | Unlock | What to try |
| --- | --- | --- |
| Word Simon | Level 3 and 60 gems | Study three to five words without a timer. Use **Repeat words**, then **Continue** to hide the list. Type the words in order, separated by spaces, and choose **Submit Sequence**. |
| Typing Bomb | Level 6 and 75 gems | Read the time limit before choosing **Start Typing Bomb**. Copy the visible words in order and choose **Cut the Fuse** before time runs out. Repeating the words leaves the timer running. |
| Robot Reactor | Level 11 and 90 gems | Use each word once and follow the punctuation hint. For example, “open / gate / the” becomes “Open the gate.” Choose **Charge Reactor**. There is no timer. |

The two sequence games now select distinct single spelling words. A missed sequence identifies the first difference and shows the correct order. Capitalization does not affect the result. Leaving a timed round cancels its timer, and repeated submissions cannot earn a second reward.

### 3.2.0 to 3.2.1 · Sound and listening review

The first release introduced seven original themes covering the menu, five realms and bonus trials. It also added six cues for navigation, correct answers, missed answers, crystals, scene completion and level rewards.

Listening back to the first Chrome recordings revealed that answers and melodies shared a similar electronic tone. The second release kept the tunes and changed the instruments.

- Harp carries the menu and most realm melodies. Marimba leads the village and bonus trials. Plucked cello supplies the bass. Glockenspiel accents the mountain and tower.
- A correct answer plays a rising marimba phrase with a bell. An early mix used marimba for mistakes too, which blended into the village tune. Two descending cello notes now signal a miss. **Preview reward sound** plays the harp, cello and bell fanfare.
- Six short [CC0 recordings from Versilian Studios](https://versilian-studios.com/vsco-community/) were trimmed, tuned and packaged locally in about 331 KiB. They load independently of gameplay. If the recordings are unavailable, the browser synthesizes the notes. See [audio credits and technical details](../sounds/README.md).

Sound starts off for new players. Choose **Sound and music → Enable sound**. Music defaults to 25% and effects to 60%. Both have independent controls. Music falls to 28% of its selected level while an answer field has focus. It cannot detect screen-reader speech. Hidden tabs and Quit stop playback. Text carries all essential information.

Sound preferences stay in the current browser separately from progress and exported saves. Returning players who enabled sound will hear it after their next interaction. There is no account sign-in or automatic transfer to another browser.

### Verification on 19 December

| Check | Result |
| --- | --- |
| Automated gameplay and settings tests | 44 passed, 0 failed. Coverage included story choices, mastery, trial timing, saving, keyboard focus and unavailable audio. |
| Live Chrome walkthrough | Completed all 15 levels with scripted answers, unlocked and won all three trials, then restored progress after reload. No page errors. |
| Trial rewards observed | After completing all 15 levels, Word Simon on Hard gave 70 gems, Typing Bomb on Hard gave 75 and Robot Reactor gave 60. Rewards vary with progress and selected difficulty. |
| Listening review | Reviewed Chrome recordings of all seven themes and all six cues by ear. Compared the original sound with the instrument mix and checked the revised cello cue against the village tune. |
| Playback and volume | Live Chrome checks confirmed sound after opt-in, independent controls, softer music while typing, mute, tab switching and Quit. With both sliders at 100%, the highest measured theme-plus-fanfare peak in the repeat run was 0.3084 on a scale where 1 is full scale. |
| Missing recordings | Blocked the instrument file in Chrome and confirmed that both the synthesized reward cue and music still played. |
| Layout and controls | Checked widths of 320, 390 and 1024 CSS pixels with enlarged text. No horizontal overflow. Arrow keys on a volume slider did not activate a game menu choice. |

### Next playtest

The walkthrough used known answers. Player feedback is still needed to judge whether the explanations work on a first attempt and whether the sound is comfortable during longer sessions.

1. **Returning players** — Does your usual browser find your progress? Is the next step clear when you resume?
2. **New players** — Try one lesson. Which instruction, word or story reply would you change? If you used the placement check, did the recommended level suit you?
3. **Mini-game players** — Could you tell what to enter, when the timer would start and how to leave? Was the reward clear?
4. **Phone and screen-reader users** — Please try the game with your usual device and speech settings. Can you hear the feedback while typing? Can you reach the controls when the on-screen keyboard opens? Listening on physical phones and with live screen readers remains unverified.

For a useful report, include the version, device, browser, screen reader if used, level or trial, what you tried, what you expected and what actually happened. A short example of any confusing wording is especially helpful.
