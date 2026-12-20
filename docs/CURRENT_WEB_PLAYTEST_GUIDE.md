# SpellQuest 3.3.0 player guide

[Play the 20 December 2026 update](https://mazolius.github.io/spellquest-playtest/). Look for SpellQuest 3.3.0 above the sound controls.

## Starting the game

1. Open the public SpellQuest link in a modern browser.
2. Choose **Simple English** or **Standard English**. This changes instruction wording, not spelling difficulty.
3. Choose **Story Adventure** or **Direct Practice**. Both use the same lessons, mastery, rewards, and save progress.
4. Start at Level 1 or take the optional five-question placement check.
5. The placement check may recommend Level 1, 4, 7, 10, or 13. It gives no gems, achievements, completed levels, or statistics.
6. Read the introduction and activate **Begin Your Quest**.
7. Progress and preferences are saved automatically in that browser.

Supported browsers include current versions of Chrome, Edge, Firefox, and Safari. The game is designed for keyboard-only play and screen readers including NVDA, JAWS, Narrator, VoiceOver, and TalkBack.

## Controls and focus

### Optional music and effects

The menu, five realms, Crystal Enchanter and bonus trials now have eight orchestral themes. Listen for the printing press rhythm in the village, flute calls in the forest and a quieter string melody in the kingdom. Open **Sound and music** to see which piece is playing. **Use compact music to save data** switches to the earlier arrangements. Listen for a rising chime on a correct answer and two low cello notes on a miss.

Open **Sound and music** above the game, then activate
**Enable sound**. Use **Background music**, **Game sound effects**, and their
separate volume sliders to choose your mix. **Preview reward sound** plays a
treasure fanfare. **Mute all sound** stops both channels. Preferences are saved
in this browser separately from game progress. An enabled setting on a later
visit starts audio with your next interaction.

Music changes with each realm and softens while typing. Hidden tabs and Quit
stop playback. For screen-reader listening, lower music or switch it off;
screen-reader speech itself cannot be detected. Sound is optional: results and
instructions are always provided as text. Please test the mix with headphones
and your usual screen reader, particularly on real iPhone/Safari hardware.

### Game controls

SpellQuest uses controls according to the current focus context:

- In game menus, use **Up Arrow** and **Down Arrow** to move and **Enter** to choose.
- When a button such as **Begin**, **Continue**, or **Submit** has focus, use **Enter** or **Space** to activate that button.
- In a one-line lesson field, type normally and press **Enter** or choose **Submit Answer**.
- In longer writing fields, use **Tab** to reach the visible submit button and activate it.
- Use **Escape** only on screens that explicitly offer a way back or out.
- Normal **Tab** and **Shift+Tab** navigation remains available.

Screen-reader users should follow the announced control and its accessible name. Letter keys are reserved for typing while focus is in an answer field.

## Main menu

- **Continue Your Quest** opens the next available level.
- **The Traveler's Map** shows all realms and levels, including locked levels.
- **Your Journey Map** summarizes progress through the world.
- **The Crystal Enchanter's Alcove** exchanges gems for Focus Crystals and eligible bonus trials.
- **The Adventurer's Rest** contains the three bonus trials.
- **Review Your Mistakes** lists saved mistakes and correct answers.
- **View Your Stats** shows levels, gems, streaks, rank, and achievements.
- **Learning & Presentation Settings** changes instruction language or presentation without resetting progress.
- **Save and Load** exports, imports, or resets progress.
- **About SpellQuest** explains the game and its current features.

## Learning and spelling flow

SpellQuest now uses a teach-then-test cycle for spelling words.

1. The first time a spelling word appears, a study card shows the complete word.
2. The card spells the letters separately and gives the meaning and a pattern tip.
3. Activate **Continue** when ready.
4. The written answer is hidden.
5. Type the word from memory using only the meaning and hint.
6. On later level attempts, an already studied word is tested directly instead of automatically showing its study card again.

After a wrong answer, the result shows what was typed, the correct spelling, and an explanation. If a Focus Crystal is available, it may be spent on an immediate retry.

## Levels and mastery

The game contains 15 levels across five realms:

1. **Village of Letters**, Levels 1–3: basic and everyday spelling.
2. **Forest of Sounds**, Levels 4–6: tricky spelling, silent letters, and patterns.
3. **Mountain of Mastery**, Levels 7–9: difficult words, confusing word choices, and grammar correction.
4. **Tower of Eloquence**, Levels 10–12: precision vocabulary and sentence construction.
5. **Kingdom of Fluent Writing**, Levels 13–15: paragraphs, stories, and reflective writing.

The level guide gives the target before you start. Aim for 6 of 8 correct in Levels 1–6 and 7 of 8 in Levels 7–12. Levels 13–15 give participation credit for writing. Enter a response for each prompt. The game checks length or keywords and offers suggestions. It cannot judge the quality of your ideas or grammar.

If the mastery score is reached:

- The level is marked as mastered.
- The completion chest opens.
- The next level becomes available.
- Relevant achievements and bonus-trial milestones can be awarded.

If the mastery score is not reached:

- Gems from correct answers are kept.
- The completion chest remains closed, so no chest bonus is awarded.
- The next level remains locked.
- The result lists each missed exercise and its correct answer.
- The level can be replayed as often as needed.

Earlier failed attempts do not create a permanent blocker.

## Challenge types

- **Spell from memory:** type a studied word from its meaning and hint.
- **Choose the right word:** use the menu choices to select the correct word.
- **Fix the sentence:** type the complete corrected sentence.
- **Put words in order:** type the complete sentence in the right order.
- **Writing practice:** write a short paragraph and use the submit button.
- **Continue the story:** add the requested number of sentences.
- **Final essay:** write the requested reflection.
- **Choice moment:** select a narrative path; either choice continues the story.

## Gems, achievements, and Focus Crystals

- Correct answers earn gems, with additional streak rewards.
- A mastered level opens a treasure chest containing bonus gems.
- Even-numbered mastered levels can award a Focus Crystal.
- Achievements and rank reflect progress and performance.
- Important achievement and bonus-trial milestones are shown visually and announced to screen readers.
- A Focus Crystal provides a second chance after certain wrong answers.

## Bonus trials

Each bonus trial requires both curriculum progress and gems. Meeting the level requirement makes a trial eligible; it must then be unsealed in the Crystal Enchanter's Alcove.

### Word Simon

- Requirement: master Level 3.
- Cost: 60 gems.
- Study three to five words at your own pace. **Repeat words** announces the list through your screen reader. **Continue** hides it. Type the words in order with spaces and choose **Submit Sequence**.

### Typing Bomb

- Requirement: master Level 6.
- Cost: 75 gems.
- Copy the list using spaces, then choose **Cut the Fuse** or press Enter. The list stays visible. **Repeat words** leaves the clock running.
- The rules and exact time limit appear before play. The timer begins only after **Start Typing Bomb** is activated.

### Robot Reactor

- Requirement: master Level 11, where sentence construction is taught.
- Cost: 90 gems.
- Use every word once. Include the punctuation given in the hint. Choose **Charge Reactor** or press Enter. There is no timer.

All three games show the reward before you start. **Repeat instructions** sends the rules to your screen reader. **Leave Trial** or Escape exits an active game. Capitalization does not affect the result.

The workshop and Bonus Trials menus state the required level, current level progress, total gem cost, current gems, and remaining gems.

## Saving and privacy

- Normal progress is stored in the current browser using local storage.
- **Export Save** downloads a JSON backup.
- **Import Save** restores a JSON backup.
- Reset permanently clears the browser save after confirmation.
- The static web game has no account system and does not transmit answers to a server.

Use Export Save before changing browsers, devices, or browser-storage settings.

## What to test

Please pay particular attention to:

- Whether instructions name the control that actually has focus.
- Whether the study card provides enough support before the hidden-answer spelling test.
- Whether mastery requirements feel fair at early and advanced levels.
- Whether mistakes and correct answers are understandable after a failed level.
- Whether achievements and bonus-trial milestones are noticeable without becoming repetitive.
- Whether the level and gem requirements for bonus trials are clear.
- Whether Typing Bomb's separate instructions and Start screen make the timer fair with a screen reader.
- Whether the fantasy tone feels welcoming or too child-oriented for your preferred way of learning.

## Instruction language and presentation

The current playtest no longer asks players to identify themselves as children or adults. It separates two preferences:

- **Simple English** uses shorter instructions and common words.
- **Standard English** uses normal explanations and richer vocabulary.
- **Story Adventure** includes realms, characters, scene transitions, and narrative choices.
- **Direct Practice** reduces story transitions and goes to scored exercises faster.

Narrative choices never affect scores, streaks, gems, or mastery. Direct Practice omits them.

Simple English changes instructions, hints, and feedback templates but never changes the expected answer or mastery requirement. Spelling feedback uses letters directly; grammar and sentence-order feedback shows the correct full sentence in concise wording.

The optional placement check uses five typed answers. It opens a suggested starting point and leaves earlier levels available without marking them complete.

Testers are invited to compare the available settings, judge the placement recommendation, and report where Simple English remains unclear or Direct Practice still contains unnecessary story text.
