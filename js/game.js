/* ==========================================================================
   SpellQuest — Game Engine
   Static single-page web game. No backend needed. Works on GitHub Pages.
   Accessible: keyboard-only, screen-reader compatible, semantic HTML.
   ========================================================================== */

/* ---------- Storage ---------------------------------------------------- */
const Storage = {
  KEY: "spellquest_progress",

  defaultProgress() {
    return {
      gems: 0,
      completed: [],
      achievements: [],
      total_correct: 0,
      total_wrong: 0,
      best_streak: 0,
      mistakes: [],
      focus_tokens: 0,
      bonus_games: [],
      visited_realms: [],
      realm_guides_met: [],
      workshop_visits: 0,
      studied_words: [],
      setup_complete: false,
      instruction_language: "standard",
      presentation_style: "story",
      recommended_start_level: 1,
    };
  },

  normalizeProgress(data) {
    const base = this.defaultProgress();
    if (!data || typeof data !== "object") return base;

    const normalizeInt = (value, fallback = 0) => {
      const num = Number(value);
      return Number.isFinite(num) && num >= 0 ? Math.floor(num) : fallback;
    };
    const uniqueStrings = (value) =>
      Array.isArray(value)
        ? [...new Set(value.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim()))]
        : [];
    const uniqueLevels = (value) =>
      Array.isArray(value)
        ? [...new Set(value.map((item) => normalizeInt(item, -1)).filter((item) => item >= 1 && item <= 15))].sort((a, b) => a - b)
        : [];
    const normalizeMistakes = (value) =>
      Array.isArray(value)
        ? value
            .filter((item) => item && typeof item === "object")
            .map((item) => ({
              level: normalizeInt(item.level, 1),
              prompt: String(item.prompt || "").slice(0, 100),
              correct: String(item.correct || "").slice(0, 100),
            }))
            .slice(-50)
        : [];

    return {
      gems: normalizeInt(data.gems, base.gems),
      completed: uniqueLevels(data.completed),
      achievements: uniqueStrings(data.achievements),
      total_correct: normalizeInt(data.total_correct, base.total_correct),
      total_wrong: normalizeInt(data.total_wrong, base.total_wrong),
      best_streak: normalizeInt(data.best_streak, base.best_streak),
      mistakes: normalizeMistakes(data.mistakes),
      focus_tokens: normalizeInt(data.focus_tokens, base.focus_tokens),
      bonus_games: uniqueStrings(data.bonus_games),
      visited_realms: uniqueStrings(data.visited_realms),
      realm_guides_met: uniqueStrings(data.realm_guides_met),
      workshop_visits: normalizeInt(data.workshop_visits, base.workshop_visits),
      studied_words: uniqueStrings(data.studied_words).map((word) => word.toLowerCase()),
      setup_complete: data.setup_complete === true,
      instruction_language: data.instruction_language === "simple" ? "simple" : "standard",
      presentation_style: data.presentation_style === "direct" ? "direct" : "story",
      recommended_start_level: [1, 4, 7, 10, 13].includes(normalizeInt(data.recommended_start_level, 1))
        ? normalizeInt(data.recommended_start_level, 1)
        : 1,
    };
  },

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return this.defaultProgress();
      return this.normalizeProgress(JSON.parse(raw));
    } catch (_) {
      return this.defaultProgress();
    }
  },

  save(progress) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(progress));
    } catch (_) {}
  },

  reset() {
    localStorage.removeItem(this.KEY);
  },
};

/* ---------- Game State -------------------------------------------------- */
const GameState = {
  progress: null,
  session: null,   // per-level session state
  screen: "init",  // current screen key

  init() {
    this.progress = Storage.load();
    applyPreferencesToDocument();
  },

  get gems()          { return this.progress.gems; },
  get completed()     { return this.progress.completed; },
  get achievements()  { return this.progress.achievements; },
  get focusTokens()   { return this.progress.focus_tokens; },
  get mistakes()      { return this.progress.mistakes; },
  get simpleEnglish() { return this.progress.instruction_language === "simple"; },
  get directPractice(){ return this.progress.presentation_style === "direct"; },
  get startLevel()    { return this.progress.recommended_start_level || 1; },

  rank() {
    let name = RANKS[0][1];
    for (const [t, n] of RANKS) {
      if (this.gems >= t) name = n;
    }
    return name;
  },

  addGems(n) {
    this.progress.gems += n;
    if (this.progress.gems >= 100) this.grant("hundred_gems");
    if (this.progress.gems >= 500) this.grant("five_hundred_gems");
    if (this.progress.gems >= 1000) this.grant("thousand_gems");
  },

  grant(achId) {
    if (!this.progress.achievements.includes(achId)) {
      this.progress.achievements.push(achId);
      return true;
    }
    return false;
  },

  addMistake(lv, r) {
    this.progress.mistakes.push({
      level: lv,
      prompt: ((r.type === "spell" ? r.hint : r.prompt || r.wrong || r.words) || "").slice(0, 100),
      correct: (r.answer || r.right || "").slice(0, 100),
    });
    if (this.progress.mistakes.length > 50) {
      this.progress.mistakes = this.progress.mistakes.slice(-50);
    }
  },

  save() { Storage.save(this.progress); },

  // Build scene structure for a level
  buildScenes(lv) {
    const data = LEVEL_DATA[lv];
    const sceneDefs = REALM_SCENES[data.realm] || REALM_SCENES["Village of Letters"];
    const rounds = data.rounds;
    const sceneCount = Math.min(sceneDefs.length, Math.max(1, rounds.length));
    const baseSize = Math.floor(rounds.length / sceneCount);
    const extra = rounds.length % sceneCount;

    const scenes = [];
    let idx = 0;
    for (let i = 0; i < sceneCount; i++) {
      const size = baseSize + (i < extra ? 1 : 0);
      const [title, intro] = sceneDefs[i];
      const chunk = rounds.slice(idx, idx + size);
      scenes.push({
        name: title, intro, rounds: chunk,
        number: i + 1, total: sceneCount,
      });
      idx += size;
    }
    return scenes;
  },
};

/* ---------- Screen Reader Announcer ------------------------------------ */
function announce(msg) {
  const el = document.getElementById("sr-announcer");
  if (!el) return;
  // Clear then set to trigger re-announcement
  el.textContent = "";
  requestAnimationFrame(() => { el.textContent = msg; });
}

/* ---------- DOM Helpers ------------------------------------------------ */
function $(sel) { return document.querySelector(sel); }
function $$(sel) { return document.querySelectorAll(sel); }

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "className") e.className = v;
    else if (k === "innerHTML") e.innerHTML = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2).toLowerCase(), v);
    else e.setAttribute(k, v);
  }
  for (const child of children) {
    if (typeof child === "string") e.appendChild(document.createTextNode(child));
    else if (child) e.appendChild(child);
  }
  return e;
}

function clearRoot() {
  const root = document.getElementById("game-root");
  root.innerHTML = "";
  return root;
}

function getActiveScreenContainer() {
  return document.querySelector("#game-root .screen:last-of-type") || document.getElementById("game-root");
}

function getChallengeMount() {
  return document.getElementById("challenge-host") || getActiveScreenContainer();
}

/* ---------- Menu Builder ------------------------------------------------ */
// Renders a keyboard-navigable menu list. Returns a Promise that resolves
// when the user selects an item (ENTER) or cancels (ESC).
// Items: array of [label, value] pairs.
// backLabel: description for ESC action.
function buildMenu(title, items, backLabel, subtitle) {
  return new Promise((resolve) => {
    const root = clearRoot();
    const screen = el("div", { className: "screen", role: "region", "aria-label": title });

    // Heading
    const hd = el("div", { className: "game-heading" });
    hd.appendChild(el("h1", {}, title));
    if (subtitle) hd.appendChild(el("div", { className: "subtitle" }, subtitle));
    screen.appendChild(hd);

    // Status bar
    screen.appendChild(statusBar());

    // Menu list
    const list = el("ul", { className: "menu-list", "aria-label": title });
    let selected = 0;
    const itemEls = [];

    items.forEach(([label, value], i) => {
      const li = el("li");
      const btn = el("button", {
        className: "menu-item",
        "data-value": String(value),
        "data-index": i,
      }, label);
      if (i === 0) btn.classList.add("selected");
      btn.addEventListener("focus", () => {
        itemEls[selected]?.classList.remove("selected");
        selected = i;
        btn.classList.add("selected");
      });
      btn.addEventListener("click", () => {
        cleanup();
        resolve(value);
      });
      li.appendChild(btn);
      list.appendChild(li);
      itemEls.push(btn);
    });
    screen.appendChild(list);

    // Keyboard hints
    if (backLabel && backLabel !== "quit") {
      screen.appendChild(el("button", { className: "btn", onClick() { cleanup(); resolve(null); } }, `Back to ${backLabel}`));
    }
    const hintText = backLabel
      ? `Use UP and DOWN arrows to choose. ENTER to select. ESC for ${backLabel}.`
      : "Use UP and DOWN arrows to choose. ENTER to select.";
    screen.appendChild(el("div", { className: "keyboard-hint" }, hintText));
    root.appendChild(screen);

    // Focus first item
    itemEls[0].focus();

    // Keyboard handler
    function onKeyDown(e) {
      if (e.target.closest?.("#audio-panel") || (e.target.matches?.(".btn") && e.key !== "Escape")) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        itemEls[selected].classList.remove("selected");
        if (e.key === "ArrowDown") selected = (selected + 1) % items.length;
        else selected = (selected - 1 + items.length) % items.length;
        itemEls[selected].classList.add("selected");
        itemEls[selected].focus();
        announce(items[selected][0]);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        cleanup();
        resolve(items[selected][1]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        cleanup();
        resolve(null);
        return;
      }
    }

    function cleanup() {
      document.removeEventListener("keydown", onKeyDown);
    }
    document.addEventListener("keydown", onKeyDown);
  });
}

/* ---------- Status Bar ------------------------------------------------- */
function statusBar() {
  const gs = GameState;
  const bar = el("div", { className: "status-bar", "aria-label": "Player status" });
  bar.appendChild(el("span", { className: "rank" }, gs.rank()));
  bar.appendChild(el("span", { className: "gems" }, `${gs.gems} gems`));
  bar.appendChild(el("span", {}, `${gs.focusTokens} crystals`));
  bar.appendChild(el("span", {}, `${gs.completed.length}/15 levels`));
  bar.appendChild(el("span", {
    className: "mode-badge",
    "aria-label": `Instructions: ${gs.simpleEnglish ? "Simple English" : "Standard English"}. Presentation: ${gs.directPractice ? "Direct Practice" : "Story Adventure"}`,
  }, `${gs.simpleEnglish ? "Simple" : "Standard"} · ${gs.directPractice ? "Direct" : "Story"}`));
  return bar;
}

/* ---------- Screen: Wait prompt ---------------------------------------- */
function waitPrompt(label = "Activate the Continue button to continue.") {
  return new Promise((resolve) => {
    const hint = document.createElement("div");
    hint.className = "keyboard-hint";
    hint.textContent = label;
    const container = getActiveScreenContainer();
    container.appendChild(hint);
    const btn = el("button", {
      className: "btn btn-primary",
      style: "display:block;margin:1rem auto;",
      onClick() { resolve(); }
    }, "Continue");
    container.appendChild(btn);
    btn.focus();
  });
}

function instructionText(standard, simple) {
  return GameState.simpleEnglish ? simple : standard;
}

function roundHint(round) {
  if (!GameState.simpleEnglish) return round.hint || "";
  if (round.simple_hint) return round.simple_hint;
  if (round.type === "fix" || round.type === "order") return round.hint;
  return round.hint || "Read the task carefully.";
}

function roundExplanation(round) {
  if (!GameState.simpleEnglish) return round.explain || "";
  if (round.simple_explain) return round.simple_explain;
  if (round.type === "spell") {
    const word = String(round.answer || "");
    return `${Array.from(word.toUpperCase()).join(" – ")}. ${round.explain?.replace(/^[A-Z-]+\.\s*/, "") || ""}`;
  }
  if (round.type === "choose") return round.explain;
  if (round.type === "fix" || round.type === "order") return `${round.right} ${round.explain}`;
  if (round.type === "write") return "Write complete sentences about the topic. Check spelling before you submit.";
  if (round.type === "story") return `Continue the story with at least ${round.min_sentences} complete sentences.`;
  if (round.type === "essay") return "Write complete sentences about what you learned. Check spelling before you submit.";
  return round.explain || "Read the result and try again if needed.";
}

function applyPreferencesToDocument() {
  if (!GameState.progress || typeof document === "undefined") return;
  document.body.dataset.instructions = GameState.simpleEnglish ? "simple" : "standard";
  document.body.dataset.presentation = GameState.directPractice ? "direct" : "story";
}

function normalizePlacementAnswer(value) {
  return String(value || "").trim().toLowerCase().replace(/[.!?]+$/, "").replace(/\s+/g, " ");
}

function askPlacementQuestion(number, prompt, placeholder = "Type your answer") {
  return new Promise((resolve) => {
    const root = clearRoot();
    const screen = el("div", { className: "screen" });
    screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, `Placement Check: ${number} of 5`)));
    screen.appendChild(el("div", { className: "prose" },
      el("p", {}, prompt),
      el("p", {}, instructionText(
        "This check recommends a starting point. It does not affect gems, achievements, or statistics.",
        "This check helps choose a start level. It does not change your gems, rewards, or scores."
      ))));
    const input = el("input", { className: "challenge-input", type: "text", autocomplete: "off", placeholder, "aria-label": prompt });
    const button = el("button", { className: "btn btn-primary" }, "Submit Answer");
    screen.appendChild(input);
    screen.appendChild(button);
    root.appendChild(screen);
    input.focus();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      resolve(input.value);
    };
    button.addEventListener("click", finish);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        finish();
      }
    });
    announce(`Placement question ${number} of 5. ${prompt}`);
  });
}

async function screenPlacementCheck() {
  const questions = [
    [instructionText("Spell the word for a small pet that says meow.", "Write the word for a small pet that says meow."), "cat"],
    [instructionText("Spell the word meaning 'for the reason that'.", "Write the word that gives a reason. Example: I stayed home ___ it rained."), "because"],
    [instructionText("Correct this sentence: He go to school yesterday.", "Fix this sentence: He go to school yesterday."), "he went to school yesterday"],
    [instructionText("Put these words in order: yesterday / to / went / I / the / park", "Make a sentence: yesterday / to / went / I / the / park"), "i went to the park yesterday"],
    [instructionText("Spell the word for a written set of questions used to collect information.", "Write the word for a form with many questions."), "questionnaire"],
  ];
  let score = 0;
  for (let index = 0; index < questions.length; index++) {
    const [prompt, expected] = questions[index];
    const answer = await askPlacementQuestion(index + 1, prompt);
    if (normalizePlacementAnswer(answer) === expected) score++;
  }

  const recommended = score <= 1 ? 1 : score === 2 ? 4 : score === 3 ? 7 : score === 4 ? 10 : 13;
  const choice = await buildMenu(
    instructionText("Placement Recommendation", "Suggested Start Level"),
    [
      [`Use recommended Level ${recommended}`, recommended],
      ["Start at Level 1", 1],
    ],
    null,
    instructionText(
      `You answered ${score} of 5 correctly. Level ${recommended} is a suggested starting point, not a permanent restriction. Earlier levels remain available from the Traveler's Map.`,
      `You got ${score} of 5 correct. We suggest Level ${recommended}. You can still play earlier levels from the map.`
    )
  );
  GameState.progress.recommended_start_level = choice || 1;
  GameState.save();
  return GameState.progress.recommended_start_level;
}

async function screenPreferenceSetup({ allowCancel = false } = {}) {
  const language = await buildMenu(
    "Choose Your Instruction Language",
    [
      ["Simple English — short sentences and common words", "simple"],
      ["Standard English — normal explanations and richer vocabulary", "standard"],
    ],
    allowCancel ? "main menu" : null,
    "This changes the instructions, not the difficulty of the spelling exercises."
  );
  if (!language) return false;

  const previous = {
    instruction_language: GameState.progress.instruction_language,
    presentation_style: GameState.progress.presentation_style,
  };
  function cancelSetup() {
    Object.assign(GameState.progress, previous);
    return false;
  }
  GameState.progress.instruction_language = language;
  const presentation = await buildMenu(
    instructionText("Choose Your Presentation", "Choose How You Want to Play"),
    [
      [instructionText("Story Adventure — realms, characters, and story scenes", "Story Adventure — play with a story"), "story"],
      [instructionText("Direct Practice — shorter screens focused on exercises", "Direct Practice — go to the exercises faster"), "direct"],
    ],
    allowCancel ? "main menu" : null,
    instructionText(
      "Both presentations use the same lessons, mastery rules, rewards, and saved progress.",
      "Both choices use the same lessons, scores, rewards, and saved progress."
    )
  );
  if (!presentation) return cancelSetup();

  GameState.progress.presentation_style = presentation;
  const startingChoice = await buildMenu(
    instructionText("Choose a Starting Point", "Choose Where to Start"),
    [
      [instructionText("Take a short five-question placement check", "Take a short test with five questions"), "placement"],
      ["Start at Level 1", "level1"],
    ],
    allowCancel ? "main menu" : null,
    instructionText(
      "The placement check recommends a level without completing earlier levels or awarding rewards.",
      "The short test suggests a level. It does not finish levels or give rewards."
    )
  );
  if (!startingChoice) return cancelSetup();
  GameState.progress.recommended_start_level = 1;
  GameState.progress.setup_complete = true;
  applyPreferencesToDocument();
  GameState.save();
  if (startingChoice === "placement") await screenPlacementCheck();
  announce(instructionText(
    `Preferences saved. ${language === "simple" ? "Simple" : "Standard"} English with ${presentation === "story" ? "Story Adventure" : "Direct Practice"}.`,
    "Your choices are saved. You can change them later from the main menu."
  ));
  return true;
}

async function screenPreferences() {
  const changed = await screenPreferenceSetup({ allowCancel: true });
  if (!changed) return;
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, instructionText("Preferences Updated", "Choices Saved"))));
  screen.appendChild(el("div", { className: "prose" }, el("p", {}, instructionText(
    "Your instruction language and presentation have been updated. Your levels, gems, achievements, and studied words have not changed.",
    "Your instructions and game style changed. Your levels, gems, rewards, and learned words are still saved."
  ))));
  root.appendChild(screen);
  await waitPrompt();
}

/* ---------- Screen: Intro ---------------------------------------------- */
function screenIntro() {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });

  const hd = el("div", { className: "game-heading" });
  hd.appendChild(el("h1", {}, "Welcome to SpellQuest!"));
  hd.appendChild(el("div", { className: "subtitle" }, "An English Spelling and Writing Adventure Game"));
  screen.appendChild(hd);

  const prose = el("div", { className: "prose" });
  if (GameState.directPractice) {
    prose.innerHTML = GameState.simpleEnglish ? `
      <p>SpellQuest helps you practise English spelling and writing.</p>
      <p>There are 15 levels. The first levels use short words. Later levels use difficult words, grammar, sentences, and writing.</p>
      <p>You first study a new word. Then the word is hidden and you spell it yourself.</p>
      <p>You earn gems for correct answers. You can make some mistakes. You must reach the score shown for the level before the next level opens.</p>
      <p><strong>HOW TO PLAY:</strong><br>
      In a menu, use UP and DOWN. Press ENTER to choose.<br>
      On a button, press ENTER or SPACE.<br>
      In an answer box, type your answer. Press ENTER to send a short answer.<br>
      For long writing, press TAB to find the submit button.</p>
    ` : `
      <p>SpellQuest provides structured English spelling and writing practice across 15 progressively challenging levels.</p>
      <p>The curriculum moves from everyday spelling to difficult word patterns, grammar correction, sentence construction, paragraphs, stories, and reflective writing.</p>
      <p>New spelling words use a study-then-recall cycle. Correct answers earn gems, while level progression requires the announced mastery score.</p>
      <p><strong>HOW TO PLAY:</strong><br>
      In menus, use UP and DOWN arrows and press ENTER to choose.<br>
      When a button has focus, press ENTER or SPACE to activate it.<br>
      In a short answer field, type and press ENTER. For long writing, use the visible submit button.<br>
      Use ESC only when the current screen offers a way back.</p>
    `;
  } else if (GameState.simpleEnglish) {
    prose.innerHTML = `
      <p>Welcome to a world made from words. You are a traveller. You will learn spelling and writing as you explore.</p>
      <p>There are five places and 15 levels. You start with short words. Later, you practise difficult words, grammar, sentences, and stories.</p>
      <p>You first study a new word. Then the word is hidden and you spell it yourself.</p>
      <p>You earn gems and open treasure chests. You can also unlock three bonus games.</p>
      <p><strong>HOW TO PLAY:</strong><br>
      In a menu, use UP and DOWN. Press ENTER to choose.<br>
      On a button, press ENTER or SPACE.<br>
      In an answer box, type your answer. Press ENTER to send a short answer.<br>
      For long writing, press TAB to find the submit button.</p>
      <p>Mistakes help you learn. You can try a level again.</p>
    `;
  } else prose.innerHTML = `
    <p>A letter arrives with a smudge where your name should be. Inside, someone has written, <em>“We need a traveler who can put words back together. Can you start today?”</em></p>
    <p>Your route runs from the Village of Letters to the Kingdom of Fluent Writing. Across 15 levels, you’ll spell words, repair sentences and write stories of your own.</p>
    <p>Study each new word before you choose Continue. The word will disappear. Use the clue to spell it from memory. Correct answers earn gems, and the level guide tells you how many you need to get right.</p>
    <p>In game menus, use UP and DOWN arrows to move and ENTER to choose.
    When a button such as Begin or Continue has focus, press ENTER or SPACE to activate that button.
    Type short answers and press ENTER. For longer writing, use the submit button.</p>
  `;
  prose.appendChild(el("p", {}, "For optional music and effects, open Sound and music above the game and choose Enable sound."));
  screen.appendChild(prose);
  screen.appendChild(el("div", { className: "keyboard-hint" }, "Activate the Begin Your Quest button to start."));
  root.appendChild(screen);

  announce("Welcome to SpellQuest! An English Spelling and Writing Adventure Game.");

  return new Promise((resolve) => {
    const btn = el("button", { className: "btn btn-primary", style: "display:block;margin:1rem auto;" }, "Begin Your Quest");
    btn.addEventListener("click", resolve);
    screen.appendChild(btn);
    btn.focus();

  });
}

/* ---------- Screen: Main Menu ------------------------------------------ */
async function screenMainMenu() {
  AudioFX.setScene("menu");
  const items = [
    ["Continue Your Quest", "continue"],
    ["The Traveler's Map  (Choose a Level)", "level"],
    ["Your Journey Map  (View Progress)", "map"],
    ["Visit the Crystal Enchanter", "workshop"],
    ["The Adventurer's Rest  (Bonus Trials)", "trials"],
    ["Review Your Mistakes", "mistakes"],
    ["View Your Stats", "stats"],
    [instructionText("Learning & Presentation Settings", "Change Instructions or Game Style"), "preferences"],
    ["Save & Load", "save_load"],
    ["About SpellQuest", "about"],
    ["Quit", "quit"],
  ];

  const choice = await buildMenu(
    `SpellQuest`,
    items,
    "quit",
    `Rank: ${GameState.rank()}  |  Gems: ${GameState.gems}`
  );

  switch (choice) {
    case "continue":
      await screenContinue();
      break;
    case "level":
      await screenLevelSelect();
      break;
    case "map":
      screenJourneyMap();
      await waitPrompt();
      break;
    case "workshop":
      await screenWorkshop();
      break;
    case "trials":
      await screenBonusTrials();
      break;
    case "mistakes":
      screenMistakes();
      await waitPrompt();
      break;
    case "stats":
      screenStats();
      await waitPrompt();
      break;
    case "preferences":
      await screenPreferences();
      break;
    case "save_load":
      await screenSaveLoad();
      break;
    case "about":
      screenAbout();
      await waitPrompt();
      break;
    case "quit":
    case null:
      screenGoodbye();
      return; // don't loop back to menu
  }

  // Loop back to menu unless we quit
  if (choice !== "quit" && choice !== null) {
    await screenMainMenu();
  }
}

/* ---------- Screen: Continue (find next uncompleted) ------------------- */
function isLevelAvailable(lv) {
  return lv === 1 || lv <= GameState.startLevel || GameState.completed.includes(lv - 1);
}

async function screenContinue() {
  for (let lv = GameState.startLevel; lv <= 15; lv++) {
    if (!GameState.completed.includes(lv) && isLevelAvailable(lv)) {
      await playLevel(lv);
      return;
    }
  }
  // All done!
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "You Did It!")));
  const prose = el("div", { className: "prose" });
  prose.appendChild(el("p", {}, GameState.completed.length === 15
    ? "You’ve completed all 15 levels. Pick a favorite to replay on the Traveler’s Map."
    : "You’ve reached the end of your chosen route. Open the Traveler’s Map to try any earlier levels you skipped."));
  screen.appendChild(prose);
  root.appendChild(screen);
  await waitPrompt();
}

/* ---------- Screen: Level Select --------------------------------------- */
async function screenLevelSelect() {
  while (true) {
    const realmItems = REALM_ORDER.map(realm => {
      const realmLevels = Object.keys(LEVEL_DATA)
        .map(Number).sort((a,b) => a-b)
        .filter(l => LEVEL_DATA[l].realm === realm);
      const done = realmLevels.filter(l => GameState.completed.includes(l));
      let tag;
      if (done.length === realmLevels.length) tag = "[COMPLETE]";
      else if (GameState.progress.visited_realms.includes(realm)) tag = "[ACTIVE]";
      else {
        const firstIncomplete = realmLevels.find(l => !GameState.completed.includes(l));
        if (firstIncomplete && isLevelAvailable(firstIncomplete))
          tag = "[OPEN]";
        else tag = "[LOCKED]";
      }
      return [`${tag}  ${realm}  (${done.length}/${realmLevels.length})`, realm];
    });

    const realm = await buildMenu("The Traveler's Map — choose a realm", realmItems, "main menu");
    if (!realm) return;

    const realmLevels = Object.keys(LEVEL_DATA)
      .map(Number).sort((a,b) => a-b)
      .filter(l => LEVEL_DATA[l].realm === realm);

    const levelItems = realmLevels.map(lv => {
      const ld = LEVEL_DATA[lv];
      let tag;
      if (GameState.completed.includes(lv)) tag = "[DONE]";
      else if (!isLevelAvailable(lv)) tag = "[LOCKED]";
      else tag = "[READY]";
      return [`${tag}  Level ${lv}: ${ld.name}`, lv];
    });

    const lv = await buildMenu(`${realm} — select a level`, levelItems, "realms");
    if (!lv) continue;

    if (!isLevelAvailable(lv)) {
      const root = clearRoot();
      root.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Level Locked!")));
      root.appendChild(el("div", { className: "prose" },
        el("p", {}, `Complete Level ${lv - 1} before playing Level ${lv}, or change your recommended start through the placement check.`),
        el("p", {}, "Keep going — you can do it!")));
      await waitPrompt();
    } else {
      await playLevel(lv);
      return;
    }
  }
}

/* ---------- Screen: Journey Map --------------------------------------- */
function screenJourneyMap() {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Your Journey Map")));

  let realmCount = 0;
  for (const realm of REALM_ORDER) {
    const realmLevels = Object.keys(LEVEL_DATA)
      .map(Number).sort((a,b) => a-b)
      .filter(l => LEVEL_DATA[l].realm === realm);
    const done = realmLevels.filter(l => GameState.completed.includes(l));

    const rp = el("div", { className: "realm-progress" });
    if (GameState.progress.visited_realms.includes(realm)) {
      realmCount++;
      const bar = "#".repeat(done.length) + "-".repeat(realmLevels.length - done.length);
      const status = done.length === realmLevels.length ? "COMPLETE" : "IN PROGRESS";
      rp.innerHTML = `<span class="realm-name">[${status}] ${realm}</span><br>
        Progress: [${bar}]  ${done.length}/${realmLevels.length} levels`;
      for (const guideId of GameState.progress.realm_guides_met) {
        if (REALM_FAREWELL[realm] && REALM_FAREWELL[realm][0] === guideId) {
          rp.appendChild(el("div", { className: "realm-status" }, `Guide met: ${guideId}`));
        }
      }
    } else {
      rp.innerHTML = `<span class="realm-name">[UNDISCOVERED] ${realm}</span><br>
        <span class="realm-status">??? — Journey onward to reveal this realm</span>`;
    }
    screen.appendChild(rp);
  }

  const bonusCount = GameState.progress.bonus_games.length;
  const info = el("div", { className: "prose" });
  info.innerHTML = `
    <p>Bonus trials unsealed: ${bonusCount}/${Object.keys(BONUS_GAMES).length}</p>
    <p>Focus crystals held: ${GameState.focusTokens}</p>
    <p>Workshop visits: ${GameState.progress.workshop_visits}</p>
    <p>Total realms visited: ${realmCount}/${REALM_ORDER.length}</p>`;
  screen.appendChild(info);
  root.appendChild(screen);
}

/* ---------- Screen: Save & Load (Export/Import/Reset) ----------------- */
async function screenSaveLoad() {
  while (true) {
    const items = [
      ["Export Save (download JSON)", "export"],
      ["Import Save (upload JSON)", "import"],
      ["Reset All Progress", "reset"],
    ];

    const choice = await buildMenu(
      "Save & Load",
      items,
      "main menu",
      `Rank: ${GameState.rank()}  |  Gems: ${GameState.gems}`
    );

    if (!choice) return;

    if (choice === "export") {
      const root = clearRoot();
      const screen = el("div", { className: "screen" });
      screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Export Save")));

      const json = JSON.stringify(GameState.progress, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = el("a", {
        href: url,
        download: "spellquest_save.json",
        className: "btn btn-primary",
        style: "display:block;margin:1rem auto;text-decoration:none;",
      }, "Click here to download your save file");
      screen.appendChild(a);

      const prose = el("div", { className: "prose" });
      prose.innerHTML = `<p>Your save data will download as <code>spellquest_save.json</code>.</p>
        <p>Keep this file safe! You can use it to restore your progress later, or move it to another device.</p>`;
      screen.appendChild(prose);

      // Also show the raw JSON in a textarea for copy-paste
      const ta = el("textarea", {
        className: "challenge-input",
        rows: 8,
        readonly: true,
        style: "font-size:0.75rem;font-family:monospace;",
        onClick() { this.select(); },
      }, json);
      screen.appendChild(el("p", { style: "margin-top:1rem;color:var(--text-secondary);" }, "Or copy this text:"));
      screen.appendChild(ta);

      root.appendChild(screen);
      a.focus();
      announce("Export save. A download link is ready.");
      await waitPrompt("Press ENTER or ESC to go back.");
      URL.revokeObjectURL(url);
      continue;
    }

    if (choice === "import") {
      const root = clearRoot();
      const screen = el("div", { className: "screen" });
      screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Import Save")));

      const prose = el("div", { className: "prose" });
      prose.innerHTML = `<p>Choose a <code>spellquest_save.json</code> file to restore your progress.</p>
        <p><strong>Warning:</strong> This will overwrite your current progress!</p>`;
      screen.appendChild(prose);

      const fileInput = el("input", {
        type: "file",
        accept: ".json",
        style: "display:block;margin:1rem auto;",
        "aria-label": "Choose a save file to import",
      });

      const statusEl = el("div");
      screen.appendChild(fileInput);
      screen.appendChild(statusEl);
      root.appendChild(screen);

      fileInput.focus();

      await new Promise((resolve) => {
        fileInput.addEventListener("change", function onChange() {
          const file = fileInput.files[0];
          if (!file) { resolve(); return; }

          const reader = new FileReader();
          reader.onload = function() {
            try {
              const data = JSON.parse(reader.result);
              GameState.progress = Storage.normalizeProgress(data);
              GameState.save();
              statusEl.innerHTML = `<div class="game-message msg-success">Save imported successfully! Your progress has been restored.</div>`;
              announce("Save imported successfully! Your progress has been restored.");
              AudioFX.play("correct");
            } catch (err) {
              statusEl.innerHTML = `<div class="game-message msg-error">Could not read that file. Make sure it's a valid SpellQuest save.</div>`;
              announce("Import failed. The file was not a valid save.");
              AudioFX.play("wrong");
            }
            resolve();
          };
          reader.readAsText(file);
        });
        // If user cancels file dialog, resolve after a short delay
        fileInput.addEventListener("cancel", () => resolve());
        // Fallback: if they click away without choosing, ESC will go back via waitPrompt
      });

      await waitPrompt("Press ENTER or ESC to go back.");
      continue;
    }

    if (choice === "reset") {
      // Confirmation
      const confirmed = await buildMenu(
        "Reset ALL progress? This cannot be undone!",
        [
          ["Yes, reset everything", "yes"],
          ["No, keep my progress", "no"],
        ],
        "Save & Load"
      );

      if (confirmed === "yes") {
        Storage.reset();
        GameState.progress = Storage.defaultProgress();
        const root = clearRoot();
        const screen = el("div", { className: "screen" });
        screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Progress Reset")));
        screen.appendChild(el("div", { className: "prose" },
          el("p", {}, "All progress has been erased. You start fresh, brave adventurer!")));
        root.appendChild(screen);
        announce("All progress has been reset.");
        await waitPrompt();
        return; // exit to main menu to refresh
      }
      continue;
    }
  }
}

/* ---------- Screen: Mistake Review ------------------------------------ */
function screenMistakes() {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Mistake Review")));

  const mistakes = GameState.mistakes;
  if (!mistakes.length) {
    screen.appendChild(el("div", { className: "prose" }, el("p", {}, "You have no mistakes on record! Amazing!")));
  } else {
    const prose = el("div", { className: "prose" });
    prose.appendChild(el("p", {}, "Here are your recent mistakes. Studying them helps you learn!"));
    const recent = mistakes.slice(-10);
    recent.forEach((m, i) => {
      prose.appendChild(el("p", {}, `${i + 1}. Level ${m.level}: ${m.prompt}`));
      prose.appendChild(el("p", { style: "color:var(--green);margin-left:1rem;" }, `Correct answer: ${m.correct}`));
    });
    screen.appendChild(prose);
  }
  root.appendChild(screen);
}

/* ---------- Screen: Stats --------------------------------------------- */
function screenStats() {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Your Stats")));

  const gs = GameState;
  const correct = gs.progress.total_correct;
  const wrong = gs.progress.total_wrong;
  const total = correct + wrong;
  const acc = total > 0 ? Math.round(100 * correct / total) : 0;

  const dl = el("dl", { className: "stats-grid" });
  const rows = [
    ["Rank", gs.rank()],
    ["Total Gems", gs.gems],
    ["Focus Crystals", gs.focusTokens],
    ["Levels Completed", `${gs.completed.length} out of 15`],
    ["Correct Answers", correct],
    ["Wrong Answers", wrong],
    ["Accuracy", `${acc}%`],
    ["Best Streak", `${gs.progress.best_streak} in a row`],
  ];
  for (const [dt, dd] of rows) {
    dl.appendChild(el("dt", {}, dt));
    dl.appendChild(el("dd", {}, String(dd)));
  }
  screen.appendChild(dl);

  if (gs.completed.length) {
    const prose = el("div", { className: "prose" });
    prose.appendChild(el("p", { style: "margin-top:1rem;" }, "Completed Levels:"));
    for (const lv of [...gs.completed].sort((a,b) => a-b)) {
      prose.appendChild(el("div", {}, `Level ${lv}: ${LEVEL_DATA[lv].name}`));
    }
    screen.appendChild(prose);
  }

  if (gs.achievements.length) {
    const prose = el("div", { className: "prose" });
    prose.appendChild(el("p", { style: "margin-top:1rem;" }, `Achievements (${gs.achievements.length}):`));
    const ul = el("ul", { className: "achievement-list" });
    for (const a of gs.achievements) {
      ul.appendChild(el("li", {}, ACHIEVEMENTS[a] || a));
    }
    prose.appendChild(ul);
    screen.appendChild(prose);
  }

  root.appendChild(screen);
}

/* ---------- Screen: About --------------------------------------------- */
function screenAbout() {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "About SpellQuest")));

  const prose = el("div", { className: "prose" });
  if (GameState.directPractice) prose.innerHTML = GameState.simpleEnglish ? `
    <p>SpellQuest helps you practise English spelling and writing.</p>
    <p>There are 15 levels. You study words, spell from memory, choose words, fix grammar, build sentences, and write longer texts.</p>
    <p>Correct answers earn gems. You must reach the level score before the next level opens. Some mistakes are allowed.</p>
    <p>You are using <strong>Direct Practice</strong>. You can change the instructions or game style from the main menu.</p>
  ` : `
    <p>SpellQuest is an accessible English spelling and writing practice game with 15 progressive levels.</p>
    <p>Exercises cover spelling recall, word choice, grammar correction, sentence construction, paragraphs, stories, and reflective writing.</p>
    <p>You are using <strong>Direct Practice</strong>, which reduces narrative transitions while preserving the complete curriculum, mastery system, rewards, and bonus trials.</p>
    <p>Change instruction language or presentation at any time from Learning &amp; Presentation Settings.</p>
  `;
  else if (GameState.simpleEnglish) prose.innerHTML = `
    <p>SpellQuest is a story game for English spelling and writing.</p>
    <p>You travel through five places. You learn words, grammar, sentences, and writing.</p>
    <p>You earn gems and rewards. Some mistakes are allowed. You can try levels again.</p>
    <p>You are using <strong>Simple English</strong> and <strong>Story Adventure</strong>. You can change these choices from the main menu.</p>
  `;
  else prose.innerHTML = `
    <p>SpellQuest is an English spelling and writing adventure game
    designed especially for screen reader users.</p>
    <p><strong>What is SpellQuest?</strong><br>
    You are a traveler in a world where words ARE magic. Every level
    is a journey through a realm — a village, a forest, a mountain,
    a tower, and finally a kingdom. In each realm you face challenges
    that test your spelling, grammar, and storytelling.</p>
    <p><strong>How to play:</strong><br>
    - Use UP and DOWN arrow keys to move through menus<br>
    - Press ENTER to select an option<br>
    - Press ESC to go back<br>
    - Type your answers for spelling and writing challenges</p>
    <p><strong>The world of SpellQuest:</strong><br>
    - 15 levels across 5 magical realms, each with three distinct scenes<br>
    - Seven challenge types: spell, choose, fix, order, write, story, and essay<br>
    - Story moments where YOU choose which path to take<br>
    - Bonus trials you can unseal at the Crystal Enchanter's alcove<br>
    - Focus Crystals for a second chance on hard encounters<br>
    - Gems, achievements, and nine ranks from Letter Learner to English Emperor</p>
    <p>Made for children and adults who want to learn English spelling
    in a world where every correct answer lights the way forward!</p>
  `;
  screen.appendChild(prose);
  root.appendChild(screen);
}

/* ---------- Screen: Goodbye -------------------------------------------- */
function screenGoodbye() {
  AudioFX.stop();
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Safe travels, adventurer!")));
  const prose = el("div", { className: "prose" });
  prose.innerHTML = `<p>Your progress has been saved.</p>
    <p>Rank: ${GameState.rank()} — ${GameState.gems} gems</p>
    <p>Come back soon to continue your adventure!</p>`;
  screen.appendChild(prose);
  root.appendChild(screen);
  GameState.save();
  announce("Safe travels, adventurer! Your progress has been saved.");
}

/* ========================================================================
   LEVEL PLAYBACK
   ======================================================================== */

function getMasteryRequirement(lv, totalRounds) {
  let percent = 70;
  if (lv >= 4) percent = 75;
  if (lv >= 7) percent = 80;
  const requiredCorrect = totalRounds <= 3
    ? Math.max(1, totalRounds - 1)
    : Math.ceil(totalRounds * percent / 100);
  const effectivePercent = Math.round(requiredCorrect * 100 / totalRounds);
  return { percent: effectivePercent, requiredCorrect };
}

function getScoredRounds(data) {
  return data.rounds.filter((round) => round.type !== "choice_moment");
}

function getLevelMasteryResult(lv, data) {
  const requirement = getMasteryRequirement(lv, getScoredRounds(data).length);
  const scorePassed = GameState.session.levelCorrect >= requirement.requiredCorrect;
  return { ...requirement, passed: scorePassed };
}

function hasStudiedWord(round) {
  return GameState.progress.studied_words.includes(String(round.answer || "").toLowerCase());
}

function screenWordStudy(round) {
  const word = String(round.answer || round.prompt || "");
  const letters = Array.from(word.toUpperCase()).join(" – ");
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Study This Word")));
  screen.appendChild(el("div", { className: "prose" },
    el("p", {}, instructionText(
      "Study the letters in order. After Continue, the written word will be hidden and you will spell it yourself.",
      "Study this word. After Continue, the word will be hidden. Then you spell it yourself."
    )),
    el("div", { className: "game-message msg-info" }, el("strong", {}, word)),
    el("p", {}, `Letters: ${letters}`),
    el("p", {}, `Meaning: ${roundHint(round)}`),
    el("p", {}, `${instructionText("Pattern tip", "Spelling help")}: ${roundExplanation(round)}`)));
  root.appendChild(screen);
  if (!GameState.progress.studied_words.includes(word.toLowerCase())) {
    GameState.progress.studied_words.push(word.toLowerCase());
    GameState.save();
  }
  announce(`Study this word: ${word}. Letters: ${Array.from(word.toUpperCase()).join(", ")}. After Continue, spell it yourself.`);
  return waitPrompt("Activate Continue when you are ready to spell the word yourself.");
}

async function playLevel(lv) {
  const data = LEVEL_DATA[lv];
  const realm = data.realm;
  AudioFX.setScene(realm);
  const scenes = GameState.buildScenes(lv);

  // Per-level session
  GameState.session = {
    levelGems: 0,
    levelCorrect: 0,
    newAchievements: [],
    currentStreak: 0,
    streakAfterWrong: 0,
    missedRounds: [],
  };

  // Realm entry
  if (!GameState.directPractice && REALM_ENTRY[realm]) {
    const realmLevels = Object.keys(LEVEL_DATA).map(Number).sort((a,b) => a-b)
      .filter(l => LEVEL_DATA[l].realm === realm);
    const firstInRealm = !realmLevels.some(rl => GameState.completed.includes(rl));
    if (firstInRealm) {
      const [title, body] = REALM_ENTRY[realm];
      await screenRealmEntry(title, body);
    }
  }

  if (!GameState.progress.visited_realms.includes(realm)) {
    GameState.progress.visited_realms.push(realm);
  }

  // Level intro
  await screenLevelIntro(lv, data, scenes);

  // Play each scene
  for (const scene of scenes) {
    if (!GameState.directPractice) await screenSceneIntro(lv, data, scene);
    for (let i = 0; i < scene.rounds.length; i++) {
      const r = scene.rounds[i];
      if (r.type === "choice_moment" && GameState.directPractice) continue;
      if (r.type === "spell" && !hasStudiedWord(r)) {
        await screenWordStudy(r);
      }
      const result = await playChallenge(lv, scene, i, r);
      if (r.type !== "choice_moment") {
        if (result) handleCorrect(lv, r);
        else handleWrong(lv, r);
      }
      await waitPrompt();
    }
    if (!GameState.directPractice) await screenSceneCleared(scene);
  }

  // Level complete
  const mastered = await screenLevelComplete(lv, data, scenes);

  if (!mastered) {
    GameState.save();
    GameState.session = null;
    return;
  }

  // Realm farewell
  const realmEndLevels = {};
  for (const rl of Object.keys(LEVEL_DATA).map(Number)) {
    const r = LEVEL_DATA[rl].realm;
    if (!realmEndLevels[r] || rl > realmEndLevels[r]) realmEndLevels[r] = rl;
  }
  if (!GameState.directPractice && lv === realmEndLevels[realm] && REALM_FAREWELL[realm]) {
    const [guideName, farewellText] = REALM_FAREWELL[realm];
    if (!GameState.progress.realm_guides_met.includes(guideName)) {
      GameState.progress.realm_guides_met.push(guideName);
      await screenGuideFarewell(guideName, farewellText);
    }
  }

  GameState.save();
  GameState.session = null;
}

function handleCorrect(lv, r) {
  const s = GameState.session;
  s.levelCorrect++;
  s.currentStreak++;
  s.streakAfterWrong++;
  GameState.progress.total_correct++;

  if (s.currentStreak > GameState.progress.best_streak) {
    GameState.progress.best_streak = s.currentStreak;
  }

  const bonus = Math.min(s.currentStreak * 2, 20);
  const gems = 10 + bonus;
  GameState.addGems(gems);
  s.levelGems += gems;

  if (s.missedRounds.length && s.streakAfterWrong === 3) s.newAchievements.push("comeback");
  if (s.currentStreak === 3) s.newAchievements.push("streak_3");
  if (s.currentStreak === 5) s.newAchievements.push("streak_5");
  if (s.currentStreak === 10) s.newAchievements.push("streak_10");

  // Keep the award even when mastery falls short. Announce it once at level end.
  for (const ach of s.newAchievements) {
    if (GameState.grant(ach)) (s.earnedStreaks ??= []).push(ach);
  }
  s.newAchievements.length = 0;
}

function handleWrong(lv, r) {
  const s = GameState.session;
  s.currentStreak = 0;
  s.streakAfterWrong = 0;
  GameState.progress.total_wrong++;
  s.missedRounds.push(r);
  GameState.addMistake(lv, r);
}

/* ---------- Screen: Realm Entry ---------------------------------------- */
function screenRealmEntry(title, body) {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, title)));
  const prose = el("div", { className: "prose" });
  body.split("\n").forEach(line => {
    if (line.trim()) prose.appendChild(el("p", {}, line));
    else prose.appendChild(el("br"));
  });
  screen.appendChild(prose);
  root.appendChild(screen);
  announce(`${title}. ${body}`);
  return waitPrompt();
}

/* ---------- Screen: Level Intro ---------------------------------------- */
function screenLevelIntro(lv, data, scenes) {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" },
    el("h1", {}, `Level ${lv}: ${data.name}`)));

  screen.appendChild(statusBar());

  const meta = el("div", { className: "prose" });
  const scoredCount = getScoredRounds(data).length;
  const { requiredCorrect } = getMasteryRequirement(lv, scoredCount);
  const target = lv >= 13
    ? "Write a response for each prompt. You earn credit for taking part. The game counts words or sentences but cannot judge your ideas or grammar."
    : `Get ${requiredCorrect} of ${scoredCount} right to master this level. You keep the gems you earn even if you try again.`;
  if (!GameState.directPractice) meta.appendChild(el("p", {}, data.realm));
  meta.appendChild(el("p", {}, data.desc));
  meta.appendChild(el("p", { className: "game-message msg-info" }, target));
  if (lv === 1) meta.appendChild(el("p", {}, "First study the word. Choose Continue to hide it. Type it from memory and use Submit Answer or press Enter."));
  screen.appendChild(meta);
  root.appendChild(screen);
  announce(`Level ${lv}. ${data.name}. ${data.desc} ${target}`);
  return waitPrompt();
}

/* ---------- Screen: Scene Intro ---------------------------------------- */
function screenSceneIntro(lv, data, scene) {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });

  screen.appendChild(el("div", { className: "game-heading" },
    el("h1", {}, `Level ${lv}: ${data.name} — ${scene.name}`)));

  screen.appendChild(statusBar());

  screen.appendChild(el("div", { className: "scene-header" },
    el("div", { className: "scene-realm" }, `Realm: ${data.realm}`)));

  const prose = el("div", { className: "prose" });
  prose.appendChild(el("p", {}, scene.intro));
  prose.appendChild(el("p", { style: "color:var(--text-secondary);" },
    `Scene ${scene.number} of ${scene.total} — ${scene.rounds.length} encounters`));

  screen.appendChild(prose);
  root.appendChild(screen);
  announce(`${scene.name}. Scene ${scene.number} of ${scene.total}. ${scene.intro}`);
  return waitPrompt();
}

/* ---------- Play Challenge --------------------------------------------- */
async function playChallenge(lv, scene, roundIdx, r) {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });

  screen.appendChild(el("div", { className: "game-heading" },
    el("h1", {}, `${scene.name} — Encounter ${roundIdx + 1} of ${scene.rounds.length}`)));

  // Progress bar
  const totalRounds = scene.rounds.length;
  const pct = Math.round(100 * roundIdx / totalRounds);
  screen.appendChild(el("div", { className: "progress-bar" },
    el("span", {}, `${pct}%`),
    el("div", { className: "progress-fill" },
      el("div", { className: "progress-fill-inner", style: `width:${pct}%` }))));

  screen.appendChild(statusBar());

  // Keep the story out of Direct Practice and avoid repeating it on every turn.
  if (!GameState.directPractice && roundIdx === 0) screen.appendChild(el("div", { className: "prose" },
    el("p", { style: "font-style:italic;color:var(--text-secondary);" },
      CHALLENGE_SCENES[r.type] || "A language challenge stands in your way.")));

  const challengeHost = el("div", { id: "challenge-host" });
  screen.appendChild(challengeHost);
  root.appendChild(screen);

  // Dispatch to challenge handler
  let result;
  switch (r.type) {
    case "spell": result = await challengeSpell(r); break;
    case "choose": result = await challengeChoose(r); break;
    case "fix": result = await challengeFix(r); break;
    case "order": result = await challengeOrder(r); break;
    case "write": result = await challengeWrite(r); break;
    case "story": result = await challengeStory(r); break;
    case "essay": result = await challengeEssay(r); break;
    case "choice_moment": result = await challengeChoiceMoment(r); break;
    default: result = true;
  }

  return result;
}

/* ---------- Focus Token Retry Helper ----------------------------------- */
// Shows a "Use Focus Crystal" prompt after a wrong answer.
// Returns true if the player used a crystal (caller should reset for retry).
// Returns false if player declines or has no crystals (caller should resolve false).
function offerRetry(resultEl, wrongMsg, onRetry, onDecline) {
  if (GameState.focusTokens > 0 && !resultEl.dataset.retried) {
    const retryBox = el("div", { className: "game-message msg-tip", style: "margin-top:1rem;" });
    retryBox.innerHTML = `<p>You have ${GameState.focusTokens} Focus Crystal(s). Use one to try again?</p>`;
    const retryBtn = el("button", {
      className: "btn btn-primary",
      style: "margin-right:0.5rem;",
      onClick() {
        resultEl.dataset.retried = "true";
        GameState.progress.focus_tokens--;
        AudioFX.play("crystal");
        GameState.save();
        retryBox.remove();
        announce("Focus Crystal used. Try again!");
        onRetry();
      }
    }, "Use Crystal (retry)");
    const noBtn = el("button", {
      className: "btn",
      onClick() { retryBox.remove(); onDecline(); }
    }, "No thanks");
    retryBox.appendChild(retryBtn);
    retryBox.appendChild(noBtn);
    resultEl.appendChild(retryBox);
    retryBtn.focus();
    announce(`${wrongMsg} Use one Focus Crystal to try again, or choose No thanks to move on.`);

    function onKey(e) {
      if (e.target.closest?.("#audio-panel")) return;
      if (e.key === "Escape") { e.preventDefault(); cleanup(); noBtn.click(); }
    }
    function cleanup() { document.removeEventListener("keydown", onKey); }
    document.addEventListener("keydown", onKey);
    // Also handle cleanup on button clicks
    retryBtn.addEventListener("click", cleanup);
    noBtn.addEventListener("click", cleanup);
    return true; // retry offered, caller should NOT resolve yet
  }
  return false; // no tokens, caller should resolve false
}

/* ---------- Challenge: Spell ------------------------------------------- */
function challengeSpell(r) {
  return new Promise((resolve) => {
    const root = getChallengeMount();
    const area = el("div", { className: "challenge-area" });
    area.innerHTML = `<span class="challenge-label">Challenge: SPELL THE WORD FROM MEMORY</span>
      <p class="challenge-prompt">Meaning and hint: ${roundHint(r)}</p>
      <p class="challenge-prompt">The written answer is now hidden. Type the word you studied.</p>`;

    const input = el("input", {
      className: "challenge-input",
      type: "text", autocomplete: "off", autocorrect: "off", spellcheck: "false",
      placeholder: "Type the word and press ENTER...",
      "aria-label": `Type the word you studied. Meaning and hint: ${roundHint(r)}`,
    });
    area.appendChild(input);
    root.appendChild(area);
    input.focus();

    const resultEl = el("div");
    root.appendChild(resultEl);
    announce(`Spell the word from memory. Meaning and hint: ${roundHint(r)}`);

    const submit = el("button", { className: "btn btn-primary" }, "Submit Answer");
    area.appendChild(submit);
    submit.addEventListener("click", () => handler());
    input.addEventListener("keydown", handler);
    function handler(e) {
      if (input.disabled || (e && (e.key !== "Enter" || e.isComposing))) return;
      e?.preventDefault();
      const ans = input.value.trim();
      submit.disabled = true;
      input.disabled = true;
      input.removeEventListener("keydown", handler);

      if (ans.toLowerCase() === r.answer.toLowerCase()) {
        resultEl.innerHTML = `<div class="game-message msg-success">CORRECT! ${r.answer} is right!</div>`;
        announce("Correct!");
        AudioFX.play("correct");
        resolve(true);
      } else {
        resultEl.innerHTML = `
          <div class="game-message msg-error">NOT QUITE. The correct spelling is: <strong>${r.answer}</strong></div>
          <div class="game-message msg-neutral"></div>
          <div class="game-message msg-tip">TIP: ${roundExplanation(r)}</div>`;
        resultEl.querySelector(".msg-neutral").textContent = "You typed: " + ans;
        announce(`Not quite. The correct spelling is ${r.answer}.`);
        AudioFX.play("wrong");

        if (!offerRetry(resultEl, `Not quite. The correct spelling is ${r.answer}.`, () => {
          // Retry: re-enable input for another attempt
          resultEl.innerHTML = "";
          input.value = "";
          input.disabled = false;
          submit.disabled = false;
          input.focus();
          input.addEventListener("keydown", handler);
        }, () => {
          resolve(false);
        })) {
          resolve(false);
        }
      }
    }
  });
}

/* ---------- Challenge: Choose (multiple choice) ------------------------ */
function challengeChoose(r) {
  return new Promise((resolve) => {
    const root = getChallengeMount();
    const area = el("div", { className: "challenge-area" });
    area.innerHTML = `<span class="challenge-label">Challenge: CHOOSE THE RIGHT WORD</span>
      <p class="challenge-prompt">${r.prompt}</p>`;

    const options = shuffle(r.options);
    const spoken = option => {
      const word = option.split(" (")[0];
      return `${option}. Spelled ${Array.from(word).map(c => c === "'" ? "apostrophe" : c === " " ? "space" : c).join(", ")}`;
    };
    const list = el("ul", { className: "menu-list", "aria-label": "Choose the right word" });
    let selected = 0;
    const btns = [];

    options.forEach((opt, i) => {
      const li = el("li");
      const btn = el("button", { className: "menu-item", "data-index": i, "aria-label": spoken(opt) }, opt);
      if (i === 0) btn.classList.add("selected");
      btn.addEventListener("click", () => {
        cleanup();
        evaluate(opt);
      });
      li.appendChild(btn);
      list.appendChild(li);
      btns.push(btn);
    });
    area.appendChild(list);
    root.appendChild(area);

    const resultEl = el("div");
    root.appendChild(resultEl);

    const hintEl = el("div", { className: "keyboard-hint" },
      "Use UP/DOWN to choose, ENTER to select, TAB to move normally, ESC to skip.");
    root.appendChild(hintEl);

    btns.forEach((button, index) => button.addEventListener("focus", () => {
      btns[selected].classList.remove("selected");
      selected = index;
      button.classList.add("selected");
    }));
    btns[0].focus();
    announce(`Choose the right word. ${r.prompt.replace("____", "blank")} Option 1 of ${options.length}. ${spoken(options[0])}`);

    function onKey(e) {
      if (e.target.closest?.("#audio-panel")) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        btns[selected].classList.remove("selected");
        if (e.key === "ArrowDown") selected = (selected + 1) % options.length;
        else selected = (selected - 1 + options.length) % options.length;
        btns[selected].classList.add("selected");
        btns[selected].focus();
        announce(`Option ${selected + 1} of ${options.length}. ${spoken(options[selected])}`);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        cleanup();
        evaluate(options[selected]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        cleanup();
        resultEl.innerHTML = `<div class="game-message msg-error">You didn't pick an answer.</div>
          <div class="game-message msg-tip">TIP: ${roundExplanation(r)}</div>`;
        announce("No answer selected.");
        resolve(false);
      }
    }
    document.addEventListener("keydown", onKey);

    function evaluate(choice) {
      btns.forEach(button => { button.disabled = true; });
      if (choice === r.answer) {
        resultEl.innerHTML = `<div class="game-message msg-success">CORRECT! ${r.answer} is the right choice!</div>`;
        resultEl.appendChild(el("p", {}, roundExplanation(r)));
        announce("Correct. " + roundExplanation(r));
        AudioFX.play("correct");
        cleanup();
        resolve(true);
      } else {
        resultEl.innerHTML = `
          <div class="game-message msg-error">NOT QUITE. The right answer was: <strong>${r.answer}</strong></div>
          <div class="game-message msg-tip">TIP: ${roundExplanation(r)}</div>`;
        announce(`Not quite. The right answer was ${spoken(r.answer)}. ${roundExplanation(r)}`);
        AudioFX.play("wrong");
        cleanup(); // remove old keydown listener

        if (!offerRetry(resultEl, `Not quite. The right answer was ${spoken(r.answer)}.`, () => {
          // Retry: re-enable keyboard navigation
          resultEl.innerHTML = "";
          btns.forEach((b, i) => {
            b.disabled = false;
            b.classList.toggle("selected", i === selected);
          });
          btns[selected].focus();
          document.addEventListener("keydown", onKey);
          announce(`Try again. Option ${selected + 1} of ${options.length}: ${options[selected]}`);
        }, () => {
          resolve(false);
        })) {
          resolve(false);
        }
      }
    }

    function cleanup() { document.removeEventListener("keydown", onKey); }
  });
}

/* ---------- Challenge: Fix --------------------------------------------- */
function challengeFix(r) {
  return new Promise((resolve) => {
    const root = getChallengeMount();
    const area = el("div", { className: "challenge-area" });
    area.innerHTML = `<span class="challenge-label">Challenge: FIX THIS SENTENCE</span>
      <p class="challenge-prompt">Wrong sentence: <em style="color:var(--red);">${r.wrong}</em></p>
      <p class="challenge-prompt">Hint: ${roundHint(r)} ${sentenceRule(r)}</p>`;

    const input = el("input", {
      className: "challenge-input", type: "text",
      placeholder: "Type the correct sentence and press ENTER...",
      "aria-label": `Fix the sentence. Wrong: ${r.wrong}. Hint: ${roundHint(r)} ${sentenceRule(r)}`,
    });
    area.appendChild(input);
    root.appendChild(area);
    input.focus();

    const resultEl = el("div");
    root.appendChild(resultEl);
    announce(`Fix this sentence: ${r.wrong}. Hint: ${roundHint(r)} ${sentenceRule(r)}`);

    const submit = el("button", { className: "btn btn-primary" }, "Submit Answer");
    area.appendChild(submit);
    submit.addEventListener("click", () => handler());
    input.addEventListener("keydown", handler);
    function handler(e) {
      if (input.disabled || (e && (e.key !== "Enter" || e.isComposing))) return;
      e?.preventDefault();
      const ans = input.value.trim();
      submit.disabled = true;
      input.disabled = true;
      input.removeEventListener("keydown", handler);

      if (sameSentence(ans, r.right)) {
        resultEl.innerHTML = `<div class="game-message msg-success">PERFECT! ${r.right}</div>`;
        announce("Perfect!");
        AudioFX.play("correct");
        resolve(true);
      } else {
        resultEl.innerHTML = `
          <div class="game-message msg-error">NOT QUITE. The correct sentence is: <strong>${r.right}</strong></div>
          <div class="game-message msg-neutral"></div>
          <div class="game-message msg-tip">TIP: ${roundExplanation(r)}</div>`;
        resultEl.querySelector(".msg-neutral").textContent = "You typed: " + ans;
        announce(`Not quite. The correct sentence is ${r.right}.`);
        AudioFX.play("wrong");

        if (!offerRetry(resultEl, `Not quite. Correct: ${r.right}.`, () => {
          resultEl.innerHTML = "";
          input.value = "";
          input.disabled = false;
          submit.disabled = false;
          input.focus();
          input.addEventListener("keydown", handler);
        }, () => {
          resolve(false);
        })) {
          resolve(false);
        }
      }
    }
  });
}

/* ---------- Challenge: Order ------------------------------------------- */
function challengeOrder(r) {
  return new Promise((resolve) => {
    const root = getChallengeMount();
    const area = el("div", { className: "challenge-area" });
    area.innerHTML = `<span class="challenge-label">Challenge: PUT THE WORDS IN ORDER</span>
      <p class="challenge-prompt">Words to arrange: <strong>${r.words}</strong></p>
      <p class="challenge-prompt">Hint: ${roundHint(r)} ${sentenceRule(r)}</p>`;

    const input = el("input", {
      className: "challenge-input", type: "text",
      placeholder: "Type the complete sentence and press ENTER...",
      "aria-label": `Put words in order: ${r.words}. Hint: ${roundHint(r)} ${sentenceRule(r)}`,
    });
    area.appendChild(input);
    root.appendChild(area);
    input.focus();

    const resultEl = el("div");
    root.appendChild(resultEl);
    announce(`Put the words in order: ${r.words}. Hint: ${roundHint(r)} ${sentenceRule(r)}`);

    const submit = el("button", { className: "btn btn-primary" }, "Submit Answer");
    area.appendChild(submit);
    submit.addEventListener("click", () => handler());
    input.addEventListener("keydown", handler);
    function handler(e) {
      if (input.disabled || (e && (e.key !== "Enter" || e.isComposing))) return;
      e?.preventDefault();
      const ans = input.value.trim();
      submit.disabled = true;
      input.disabled = true;
      input.removeEventListener("keydown", handler);

      if (sameSentence(ans, r.right)) {
        resultEl.innerHTML = `<div class="game-message msg-success">YES! ${r.right}</div>`;
        announce("Correct!");
        AudioFX.play("correct");
        resolve(true);
      } else {
        resultEl.innerHTML = `
          <div class="game-message msg-error">NOT QUITE. The correct sentence is: <strong>${r.right}</strong></div>
          <div class="game-message msg-neutral"></div>
          <div class="game-message msg-tip">TIP: ${roundExplanation(r)}</div>`;
        resultEl.querySelector(".msg-neutral").textContent = "You typed: " + ans;
        announce(`Not quite. Correct: ${r.right}.`);
        AudioFX.play("wrong");

        if (!offerRetry(resultEl, `Not quite. Correct: ${r.right}.`, () => {
          resultEl.innerHTML = "";
          input.value = "";
          input.disabled = false;
          submit.disabled = false;
          input.focus();
          input.addEventListener("keydown", handler);
        }, () => {
          resolve(false);
        })) {
          resolve(false);
        }
      }
    }
  });
}

/* ---------- Challenge: Write (always "correct" - encouragement) -------- */
function challengeWrite(r) {
  return new Promise((resolve) => {
    const root = getChallengeMount();
    const area = el("div", { className: "challenge-area" });
    area.innerHTML = `<span class="challenge-label">Challenge: WRITING PRACTICE</span>
      <p class="challenge-prompt">Topic: ${r.prompt}</p>
      <p class="challenge-prompt">Try to use these words: ${r.keywords.join(", ")}</p>
      <div class="game-message msg-tip">${roundExplanation(r)}</div>`;

    const textarea = el("textarea", {
      className: "challenge-input",
      rows: 5,
      placeholder: "Write your paragraph here...\nPress ENTER on an empty line when done.",
      "aria-label": `Write about: ${r.prompt}`,
    });
    area.appendChild(textarea);
    const submit = el("button", { className: "btn btn-primary" }, "Submit Writing");
    area.appendChild(submit);
    root.appendChild(area);

    const resultEl = el("div");
    root.appendChild(resultEl);
    textarea.focus();
    announce(`Writing practice: ${r.prompt}`);

    let submitted = false;
    function evaluate() {
      if (submitted) return;
      if (!textarea.value.trim()) {
        resultEl.textContent = "Write something before you submit. Your draft stays here while you work.";
        textarea.focus();
        announce(resultEl.textContent);
        return;
      }
      submitted = true;
      textarea.disabled = true;
      submit.disabled = true;
      const text = textarea.value.trim();
      const words = text.split(/\s+/).filter(Boolean);
      const sentences = text.split(/[.!?]+/).filter(s => s.trim());
      const lowerText = text.toLowerCase();

      let msg = `<p>You wrote ${words.length} words in ${sentences.length} sentences!</p>`;
      for (const kw of r.keywords) {
        const escaped = kw.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp(`\\b${escaped}\\b`, "i").test(lowerText)) {
          msg += `<p style="color:var(--green);">Used keyword: ${kw}</p>`;
        }
      }

      if (words.length < 10) {
        msg += `<div class="game-message msg-tip">Next time, try to write a bit more. More practice helps you get better!</div>`;
        resultEl.innerHTML = msg;
      } else {
        resultEl.innerHTML = msg + `<div class="game-message msg-success">Great effort! Read the paragraph once more. Can you add a detail that helps a reader picture it?</div>`;
      }
      announce(resultEl.textContent);
      AudioFX.play("correct");
      resolve(true);
    }

    submit.addEventListener("click", evaluate);

    textarea.addEventListener("keydown", function handler(e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && textarea.selectionStart === textarea.value.length) {
        // Check if current line is empty
        const val = textarea.value;
        const cursorPos = textarea.selectionStart;
        const beforeCursor = val.slice(0, cursorPos);
        const lastLine = beforeCursor.split("\n").pop();
        if (lastLine.trim() === "") {
          e.preventDefault();
          evaluate();
        }
      }
    });
  });
}

/* ---------- Challenge: Story (always "correct" - encouragement) ------ */
function challengeStory(r) {
  return new Promise((resolve) => {
    const root = getChallengeMount();
    const area = el("div", { className: "challenge-area" });
    area.innerHTML = `<span class="challenge-label">Challenge: CONTINUE THE STORY</span>
      <p class="challenge-prompt">Start here: <em>${r.prompt}</em></p>
      <p class="challenge-prompt">Write at least ${r.min_sentences} sentences to continue.</p>
      <div class="game-message msg-tip">${roundExplanation(r)}</div>`;

    const textarea = el("textarea", {
      className: "challenge-input", rows: 5,
      placeholder: "Continue the story...\nPress ENTER on an empty line when done.",
      "aria-label": `Continue the story: ${r.prompt}`,
    });
    area.appendChild(textarea);
    const submit = el("button", { className: "btn btn-primary" }, "Submit Story");
    area.appendChild(submit);
    root.appendChild(area);

    const resultEl = el("div");
    root.appendChild(resultEl);
    textarea.focus();
    announce(`Continue the story: ${r.prompt}`);

    let submitted = false;
    function evaluate() {
      if (submitted) return;
      if (!textarea.value.trim()) {
        resultEl.textContent = "Write something before you submit. Your draft stays here while you work.";
        textarea.focus();
        announce(resultEl.textContent);
        return;
      }
      submitted = true;
      textarea.disabled = true;
      submit.disabled = true;
      const text = textarea.value.trim();
      const sc = text.split(/[.!?]+/).filter(s => s.trim()).length;
      if (sc >= r.min_sentences) {
        resultEl.innerHTML = `<div class="game-message msg-success">Great story! You wrote about ${sc} sentences.</div>`;
      } else {
        resultEl.innerHTML = `<p>You wrote about ${sc} sentences. Try to write at least ${r.min_sentences} next time!</p>`;
      }
      announce(resultEl.textContent);
      AudioFX.play("correct");
      resolve(true);
    }

    submit.addEventListener("click", evaluate);

    textarea.addEventListener("keydown", function handler(e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && textarea.selectionStart === textarea.value.length) {
        const val = textarea.value;
        const cursorPos = textarea.selectionStart;
        const beforeCursor = val.slice(0, cursorPos);
        if (beforeCursor.split("\n").pop().trim() === "") {
          e.preventDefault();
          evaluate();
        }
      }
    });
  });
}

/* ---------- Challenge: Essay (always "correct" - encouragement) ------- */
function challengeEssay(r) {
  return new Promise((resolve) => {
    const root = getChallengeMount();
    const area = el("div", { className: "challenge-area" });
    area.innerHTML = `<span class="challenge-label">Challenge: FINAL ESSAY</span>
      <p class="challenge-prompt">Topic: ${r.prompt}</p>
      <div class="game-message msg-tip">${roundExplanation(r)}</div>`;

    const textarea = el("textarea", {
      className: "challenge-input", rows: 6,
      placeholder: "Write your essay here...\nPress ENTER on an empty line when done.",
      "aria-label": `Final essay: ${r.prompt}`,
    });
    area.appendChild(textarea);
    const submit = el("button", { className: "btn btn-primary" }, "Submit Essay");
    area.appendChild(submit);
    root.appendChild(area);

    const resultEl = el("div");
    root.appendChild(resultEl);
    textarea.focus();
    announce(`Final essay: ${r.prompt}`);

    let submitted = false;
    function evaluate() {
      if (submitted) return;
      if (!textarea.value.trim()) {
        resultEl.textContent = "Write something before you submit. Your draft stays here while you work.";
        textarea.focus();
        announce(resultEl.textContent);
        return;
      }
      submitted = true;
      textarea.disabled = true;
      submit.disabled = true;
      const text = textarea.value.trim();
      if (text.split(/[.!?]+/).filter(part => part.trim()).length >= 4) {
        resultEl.innerHTML = `<div class="game-message msg-success">Outstanding! You finished your reflection. Pick one sentence you would like to remember and read it aloud.</div>`;
      } else {
        resultEl.innerHTML = `<p>You made a start. Next time, add an example of a word or sentence you found tricky.</p>`;
      }
      announce(resultEl.textContent);
      AudioFX.play("correct");
      resolve(true);
    }

    submit.addEventListener("click", evaluate);

    textarea.addEventListener("keydown", function handler(e) {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && textarea.selectionStart === textarea.value.length) {
        const val = textarea.value;
        const cursorPos = textarea.selectionStart;
        const beforeCursor = val.slice(0, cursorPos);
        if (beforeCursor.split("\n").pop().trim() === "") {
          e.preventDefault();
          evaluate();
        }
      }
    });
  });
}

/* ---------- Challenge: Choice Moment (narrative fork - always correct) */
function challengeChoiceMoment(r) {
  return new Promise((resolve) => {
    const root = getChallengeMount();
    const area = el("div", { className: "challenge-area" });
    area.innerHTML = `<span class="challenge-label">A MOMENT OF CHOICE</span>
      <p class="challenge-prompt">${r.prompt}</p>`;

    const list = el("ul", { className: "menu-list", "aria-label": "Which path do you take?" });
    let selected = 0;
    const btns = [];

    r.options.forEach(([label, value], i) => {
      const li = el("li");
      const btn = el("button", { className: "menu-item", "data-index": i }, label);
      if (i === 0) btn.classList.add("selected");
      btn.addEventListener("click", () => { cleanup(); finish(value); });
      li.appendChild(btn);
      list.appendChild(li);
      btns.push(btn);
    });
    area.appendChild(list);
    root.appendChild(area);

    const resultEl = el("div");
    root.appendChild(resultEl);

    const hintEl = el("div", { className: "keyboard-hint" }, "Use Up or Down to choose, then Enter. This story choice does not affect your score.");
    root.appendChild(hintEl);

    btns.forEach((button, index) => button.addEventListener("focus", () => {
      btns[selected].classList.remove("selected");
      selected = index;
      button.classList.add("selected");
    }));
    btns[0].focus();
    announce(`A moment of choice. ${r.prompt}`);

    function onKey(e) {
      if (e.target.closest?.("#audio-panel")) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        btns[selected].classList.remove("selected");
        if (e.key === "ArrowDown") selected = (selected + 1) % r.options.length;
        else selected = (selected - 1 + r.options.length) % r.options.length;
        btns[selected].classList.add("selected");
        btns[selected].focus();
        announce(r.options[selected][0]);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        cleanup();
        finish(r.options[selected][1]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        cleanup();
        finish(r.options[0][1]); // default to first option
      }
    }
    document.addEventListener("keydown", onKey);

    function finish(value) {
      const response = r.responses[value];
      btns.forEach(button => { button.disabled = true; });
      resultEl.appendChild(el("div", { className: "game-message msg-info" }, response));
      announce(response);
      resolve(true);
    }
    function cleanup() { document.removeEventListener("keydown", onKey); }
  });
}

/* ---------- Screen: Scene Cleared -------------------------------------- */
function screenSceneCleared(scene) {
  AudioFX.play("scene");
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, `${scene.name} Cleared`)));

  const sceneDoneVariants = [
    "You pause to catch your breath. The path ahead is clearer now.",
    "The last word-magic fades from the air. You gather your thoughts and press on.",
    "A sense of accomplishment settles over you. The realm has more to show.",
  ];

  const prose = el("div", { className: "prose" });
  if (scene.number < scene.total) {
    const idx = Math.min(scene.number - 1, sceneDoneVariants.length - 1);
    prose.appendChild(el("p", {}, sceneDoneVariants[idx]));
  } else {
    prose.appendChild(el("p", {}, "The last obstacle falls away and the way opens before you. You have crossed this entire stretch of the realm."));
  }
  prose.innerHTML += `<p>Current gems: ${GameState.gems}<br>Focus crystals: ${GameState.focusTokens}</p>`;
  screen.appendChild(prose);
  root.appendChild(screen);
  announce(`${scene.name} cleared.`);
  return waitPrompt();
}

/* ---------- Screen: Level Complete ------------------------------------ */
function screenLevelComplete(lv, data, scenes) {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });

  const s = GameState.session;
  const totalRounds = getScoredRounds(data).length;
  const pct = Math.round(100 * s.levelCorrect / totalRounds);
  const mastery = getLevelMasteryResult(lv, data);

  if (!mastery.passed) {
    screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, `Level ${lv}: More Practice Needed`)));
    const prose = el("div", { className: "prose" });
    prose.appendChild(el("p", {}, `You answered ${s.levelCorrect} of ${totalRounds} correctly (${pct}%). This level requires at least ${mastery.requiredCorrect} correct answers (${mastery.percent}% mastery) to unlock the next level.`));
    if (s.missedRounds.length) {
      prose.appendChild(el("p", {}, "Review these mistakes before trying again:"));
      const list = el("ul", { className: "achievement-list" });
      for (const round of s.missedRounds) {
        const question = round.hint && round.type === "spell" ? round.hint : round.prompt || round.wrong || round.words || "Practice item";
        const answer = round.answer || round.right || "Review the explanation shown after the question";
        list.appendChild(el("li", {}, `${question} — correct answer: ${answer}. ${roundExplanation(round)}`));
      }
      prose.appendChild(list);
    }
    prose.appendChild(el("div", { className: "reward-box", role: "status", "aria-live": "polite" },
      el("p", {}, `You keep ${s.levelGems} gems earned from correct answers. The treasure chest does not open yet. Replay this level when you are ready; the next level remains locked until you reach the mastery score.`)));
    screen.appendChild(prose);
    root.appendChild(screen);
    GameState.save();
    announce(`Level ${lv} needs more practice. You got ${s.levelCorrect} of ${totalRounds} correct and need at least ${mastery.requiredCorrect}. You keep ${s.levelGems} gems, but the treasure chest and next level remain locked.`);
    return waitPrompt().then(() => false);
  }

  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, `Level ${lv} Mastered!`)));
  AudioFX.play("levelup");

  const prose = el("div", { className: "prose" });
  const summary = lv >= 13
    ? "You completed the writing prompts. This score reflects participation, not a grammar grade."
    : `You got ${s.levelCorrect} out of ${totalRounds} right (${pct}%).`;
  prose.appendChild(el("p", {}, summary));

  // Treasure chest
  const bonus = lv * 25;
  GameState.addGems(bonus);
  s.levelGems += bonus;
  const chest = el("div", { className: "reward-box" },
    el("p", {}, "You open a treasure chest!"),
    el("div", { className: "reward-amount" }, `+${bonus} bonus gems`));
  if (lv % 2 === 0) {
    GameState.progress.focus_tokens++;
    chest.appendChild(el("p", {}, "You also earned a Focus Crystal. Use it to retry a missed answer once."));
  }
  prose.appendChild(chest);
  prose.appendChild(el("p", {}, `Gems this level including the chest: ${s.levelGems}. Total gems: ${GameState.gems}. Best streak: ${GameState.progress.best_streak}.`));

  if (!GameState.completed.includes(lv)) {
    GameState.completed.push(lv);
  }

  // Achievements
  if (lv === 1) s.newAchievements.push("first_steps");
  for (const [index, achievement] of ["village_master", "forest_guide", "mountain_climber", "tower_scholar"].entries()) {
    if ([1, 2, 3].every(n => GameState.completed.includes(index * 3 + n))) s.newAchievements.push(achievement);
  }
  if (GameState.completed.length === 15) s.newAchievements.push("kingdom_scribe");
  if (lv < 13 && s.levelCorrect === totalRounds) s.newAchievements.push("perfect_round");

  // Actually grant them
  const granted = [...(s.earnedStreaks || [])];
  for (const a of [...new Set(s.newAchievements)]) {
    if (GameState.grant(a)) granted.push(a);
  }

  if (granted.length) {
    prose.innerHTML += `<div class="reward-box" role="status" aria-live="polite" aria-atomic="true"><p><strong>Achievement unlocked!</strong></p></div>`;
    const ul = el("ul", { className: "achievement-list" });
    for (const a of granted) {
      ul.appendChild(el("li", {}, ACHIEVEMENTS[a] || a));
    }
    prose.appendChild(ul);
  }

  const newlyEligible = getNewlyEligibleBonusGames(lv);
  for (const [, data] of newlyEligible) {
    prose.appendChild(el("div", {
      className: "reward-box",
      role: "status",
      "aria-live": "polite",
      "aria-atomic": "true",
    },
    el("p", {}, el("strong", {}, `New bonus trial available: ${data.name}`)),
    el("p", {}, `You completed Level ${data.required_level}. Visit the Crystal Enchanter's workshop to unseal this trial for ${data.cost} gems.`)));
  }

  prose.appendChild(el("p", {}, "Your rank is now: ", el("strong", {}, GameState.rank())));
  screen.appendChild(prose);
  root.appendChild(screen);
  GameState.save();
  const achievementAnnouncement = granted.length
    ? ` Achievement unlocked: ${granted.map((a) => ACHIEVEMENTS[a] || a).join("; ")}.`
    : "";
  const trialAnnouncement = newlyEligible.length
    ? ` New bonus trial available: ${newlyEligible.map(([, data]) => data.name).join("; ")}. Visit the Crystal Enchanter's workshop to unseal it with gems.`
    : "";
  announce(`Level ${lv} complete! ${summary} You earned ${s.levelGems} gems including the chest.${achievementAnnouncement}${trialAnnouncement}`);
  return waitPrompt().then(() => true);
}

/* ---------- Screen: Guide Farewell ------------------------------------ */
function screenGuideFarewell(guideName, text) {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, guideName)));
  const prose = el("div", { className: "prose" });
  text.split("\n").forEach(line => {
    if (line.trim()) prose.appendChild(el("p", {}, line));
  });
  screen.appendChild(prose);
  root.appendChild(screen);
  announce(`${guideName}. ${text}`);
  return waitPrompt();
}

function getProgressTier() {
  return Math.max(0, Math.min(4, Math.floor(GameState.completed.length / 3)));
}

function getAvailableRealmsForTrials() {
  const visited = GameState.progress.visited_realms || [];
  return visited.length ? visited : [REALM_ORDER[0]];
}

function getTrialWordPool(difficulty) {
  const availableRealms = getAvailableRealmsForTrials();
  let maxRealmCount = 1;
  if (difficulty === "medium") maxRealmCount = Math.min(3, availableRealms.length);
  if (difficulty === "hard") maxRealmCount = availableRealms.length;
  const allowedRealms = new Set(availableRealms.slice(0, maxRealmCount));

  // Only actual vocabulary words can be recalled as one space-separated token.
  const words = new Set();
  for (const level of Object.values(LEVEL_DATA)) {
    if (!allowedRealms.has(level.realm) && level.realm !== REALM_ORDER[0]) continue;
    for (const round of level.rounds) {
      if (round.type === "spell" && /^[a-z]+$/i.test(round.answer)) words.add(round.answer.toLowerCase());
    }
  }
  return [...words];
}

function getTrialReward(baseReward) {
  return baseReward + Math.floor(GameState.completed.length / 3) * 5;
}

function getBonusGameProgress(data) {
  const levelComplete = GameState.completed.includes(data.required_level);
  const levelsDone = GameState.completed.filter((level) => level <= data.required_level).length;
  const gemsNeeded = Math.max(0, data.cost - GameState.gems);
  return { levelComplete, levelsDone, gemsNeeded, canPurchase: levelComplete && gemsNeeded === 0 };
}

function getNewlyEligibleBonusGames(completedLevel) {
  return Object.entries(BONUS_GAMES)
    .filter(([, data]) => data.required_level === completedLevel)
    .filter(([id]) => !GameState.progress.bonus_games.includes(id));
}

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showTrialInstructions(title, instructions, buttonText) {
  const root = clearRoot();
  const screen = el("div", { className: "screen" });
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, `${title}: How to Play`)));
  const rules = el("ol", { className: "trial-guide" });
  for (const instruction of instructions) rules.appendChild(el("li", {}, instruction));
  screen.appendChild(rules);
  root.appendChild(screen);
  const message = `${title}. ${instructions.join(" ")} Choose ${buttonText} when ready.`;
  return new Promise(resolve => {
    const start = el("button", { className: "btn btn-primary", onClick: () => resolve(true) }, buttonText);
    screen.appendChild(el("div", { className: "trial-actions" }, start,
      el("button", { className: "btn", onClick: () => announce(message) }, "Repeat instructions"),
      el("button", { className: "btn", onClick: () => resolve(false) }, "Back to Bonus Trials")));
    screen.addEventListener("keydown", event => {
      if (event.key === "Escape") resolve(false);
    });
    start.focus();
    announce(message);
  });
}

function trialWords(text) {
  return text.toLowerCase().trim().split(/\s+/).filter(Boolean);
}

function wordFeedback(expected, typed) {
  const i = expected.findIndex((word, index) => word !== typed[index]);
  if (i < 0) return typed.length > expected.length ? `Stop after word ${expected.length}. You typed an extra word.` : "";
  if (i >= typed.length) return `Word ${i + 1} is missing. It was “${expected[i]}”.`;
  return `Check word ${i + 1}. You typed “${typed[i]}”. The word was “${expected[i]}”.`;
}

function sentenceRule(round) {
  const ending = round.right.endsWith("?") ? "Finish with a question mark." : "Finish with a period.";
  const comma = round.right.includes(",") ? ` Put a comma after “${round.right.split(",")[0].split(" ").pop()}”.` : "";
  return `${ending}${comma} Capital letters do not affect your score.`;
}

function sameSentence(a, b) {
  const normalize = text => text.trim().toLowerCase().replace(/’/g, "'").replace(/\s+/g, " ");
  return normalize(a) === normalize(b);
}

async function playWordSimon() {
  const difficulty = await buildMenu("Word Simon", [
    ["Easy — 3 words", "easy"], ["Medium — 4 words", "medium"], ["Hard — 5 words", "hard"],
  ], "bonus trials", "Study a list. Hide it. Type it from memory. There is no timer.");
  if (!difficulty) return;
  const count = { easy: 3, medium: 4, hard: 5 }[difficulty];
  const reward = getTrialReward(20 + count * 5);
  const ready = await showTrialInstructions("Word Simon", [
    `Study ${count} words for as long as you like. Choose Continue to hide them.`,
    "Type the words from memory with spaces between them. For example, for sun, cat, red, type “sun cat red”.",
    "Spelling and word order must both be exact. Capital letters do not matter.",
    `Press Enter or choose Submit Sequence to earn ${reward} gems for a match. Choose Leave Trial or press Escape to exit.`,
  ], "Start Word Simon");
  if (!ready) return;
  const sequence = shuffle(getTrialWordPool(difficulty)).slice(0, count);
  const screen = el("div", { className: "screen" });
  clearRoot().appendChild(screen);
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Word Simon")));
  if (!GameState.directPractice) screen.appendChild(el("p", {}, BONUS_GAMES.simon.flavor));
  screen.appendChild(el("div", { className: "game-message msg-info" }, sequence.join("  -  ")));
  screen.appendChild(el("p", {}, "Continue hides these words. Type them from memory on the next screen."));
  const message = `Remember these words. ${sequence.join(", ")}. Choose Continue to hide them.`;
  const proceed = await new Promise(resolve => {
    const next = el("button", { className: "btn btn-primary", onClick: () => resolve(true) }, "Continue");
    screen.appendChild(el("div", { className: "trial-actions" }, next,
      el("button", { className: "btn", onClick: () => announce(message) }, "Repeat words"),
      el("button", { className: "btn", onClick: () => resolve(false) }, "Leave Trial")));
    screen.addEventListener("keydown", event => { if (event.key === "Escape") resolve(false); });
    next.focus();
    announce(message);
  });
  if (proceed) await trialAnswer({ id: "simon", sequence, reward, action: "Submit Sequence",
    prompt: `Type all ${count} words from memory, in order, with spaces between them.` });
}

async function playTypingBomb() {
  const difficulty = await buildMenu("Typing Bomb", [
    ["Easy — 3 words", "easy"], ["Medium — 4 words", "medium"], ["Hard — 5 words", "hard"],
  ], "bonus trials", "Copy the list before time runs out. The words stay on the screen.");
  if (!difficulty) return;
  const count = { easy: 3, medium: 4, hard: 5 }[difficulty];
  const seconds = 18 + (count - 3) * 4 - getProgressTier();
  const reward = getTrialReward(25 + count * 5);
  const ready = await showTrialInstructions("Typing Bomb", [
    `When you choose Start Typing Bomb, the timer begins. You have ${seconds} seconds to copy ${count} words.`,
    "Use spaces between words. For example, type “sun cat red”. Keep the spelling and order. Capital letters do not matter.",
    "The list stays on screen. Repeat words reads it again without stopping the clock.",
    `Press Enter or choose Cut the Fuse before time runs out. A match earns ${reward} gems. Choose Leave Trial or press Escape to exit.`,
  ], "Start Typing Bomb");
  if (!ready) return;
  const sequence = shuffle(getTrialWordPool(difficulty)).slice(0, count);
  await trialAnswer({ id: "bomb", sequence, seconds, reward, action: "Cut the Fuse",
    prompt: `Copy these ${count} words in order. Separate them with spaces.` });
}

async function playRobotReactor() {
  const orders = Object.values(LEVEL_DATA).flatMap(level => level.rounds.filter(round => round.type === "order"));
  const round = orders[Math.floor(Math.random() * orders.length)];
  const reward = getTrialReward(35);
  const ready = await showTrialInstructions("Robot Reactor", [
    "Put the robot’s words in order. Use every word once. There is no timer.",
    "For example, “open / gate / the” becomes “Open the gate.” Include the punctuation in the hint. Capital letters do not matter.",
    `Press Enter or choose Charge Reactor. A matching sentence earns ${reward} gems. Choose Leave Trial or press Escape to exit.`,
  ], "Start Robot Reactor");
  if (!ready) return;
  await trialAnswer({ id: "robot", round, reward, action: "Charge Reactor",
    prompt: `Make one sentence. ${round.hint} ${sentenceRule(round)}` });
}

function trialAnswer({ id, sequence, round, seconds, reward, action, prompt }) {
  const { name, flavor } = BONUS_GAMES[id];
  const screen = el("div", { className: "screen" });
  const root = clearRoot();
  root.appendChild(screen);
  screen.appendChild(el("div", { className: "game-heading" }, el("h1", {}, name)));
  if (!GameState.directPractice && round) screen.appendChild(el("p", {}, flavor));
  screen.appendChild(el("p", {}, prompt));
  const words = round ? round.words.split(" / ") : seconds ? sequence : null;
  if (words) screen.appendChild(el("div", { className: "game-message msg-info" }, words.join("  -  ")));
  const clock = el("div", { className: "game-message msg-neutral", role: "timer" }, `Time left: ${seconds}s`);
  if (seconds) screen.appendChild(clock);
  const input = el("input", { type: "text", className: "challenge-input", autocomplete: "off",
    autocorrect: "off", spellcheck: "false", "aria-label": round ? "Type the correct Robot Reactor sentence" : `Type the ${name} sequence` });
  screen.appendChild(input);
  const actions = el("div", { className: "trial-actions" });
  screen.appendChild(actions);
  return new Promise(resolve => {
    let done = false;
    let timer;
    const deadline = seconds ? performance.now() + seconds * 1000 : Infinity;
    const timeLeft = () => Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
    const read = () => announce([seconds ? `${timeLeft()} seconds left.` : "", words?.join(", "), prompt].filter(Boolean).join(" "));
    function finish(leave = false) {
      if (done) return;
      done = true;
      clearInterval(timer);
      if (leave) { resolve(); return; }
      const expired = performance.now() >= deadline;
      const feedback = round
        ? (sameSentence(input.value, round.right) ? "" : `Check your sentence. ${round.explain}`)
        : wordFeedback(sequence, trialWords(input.value));
      const correct = !expired && !feedback;
      const success = { simon: "Perfect recall.", bomb: "Fuse cut in time.", robot: "The robot lights up." };
      if (correct) {
        GameState.addGems(reward);
        GameState.save();
      }
      const message = correct ? `${success[id]} You earn ${reward} gems.`
        : expired ? "Time ran out. Submit before the clock reaches zero." : feedback;
      const solution = round ? `Correct sentence: ${round.right}` : `Correct sequence: ${sequence.join(" ")}`;
      const result = el("div", { className: "screen" },
        el("div", { className: "game-heading" }, el("h1", {}, `${name} Result`)),
        el("div", { className: correct ? "game-message msg-success" : "game-message msg-error" }, message));
      if (!correct) result.appendChild(el("p", {}, `Your answer: ${input.value.trim() || "No answer"}`));
      result.appendChild(el("p", {}, solution));
      clearRoot().appendChild(result);
      AudioFX.play(correct ? "correct" : "wrong");
      announce(`${name}. ${message} ${correct ? "" : solution} Choose Continue to return to Bonus Trials.`);
      waitPrompt().then(resolve);
    }
    actions.appendChild(el("button", { className: "btn btn-primary", onClick: () => finish() }, action));
    if (words) actions.appendChild(el("button", { className: "btn", onClick() { input.focus(); read(); } }, "Repeat words"));
    actions.appendChild(el("button", { className: "btn", onClick: () => finish(true) }, "Leave Trial"));
    screen.addEventListener("keydown", event => {
      if (event.isComposing) return;
      if (event.key === "Escape") { event.preventDefault(); finish(true); }
      if (event.key === "Enter" && event.target === input) { event.preventDefault(); finish(); }
    });
    input.focus();
    read();
    if (seconds) timer = setInterval(() => {
      const remaining = timeLeft();
      clock.textContent = `Time left: ${remaining}s`;
      if (!remaining) finish();
    }, 100);
  });
}

/* ---------- Screen: Workshop ------------------------------------------- */
async function screenWorkshop() {
  AudioFX.setScene("workshop");
  GameState.progress.workshop_visits++;
  GameState.save();
  const visits = GameState.progress.workshop_visits;

  let greeting;
  if (visits === 1) {
    greeting = "You step into a warmly lit alcove tucked beneath a stairway. Shelves of glowing crystals line the walls, each one humming with a different kind of word-magic. An enchanter in cobalt robes looks up from their workbench and smiles.";
  } else if (visits <= 3) {
    greeting = "The enchanter looks up as you enter. 'Back again?' they say, setting aside a half-finished crystal. The familiar scent of ozone and old parchment fills the alcove.";
  } else {
    greeting = "The enchanter has come to expect your visits. 'My best customer,' they chuckle, gesturing at the glowing shelves. The alcove feels almost like a second home now.";
  }

  while (true) {
    const items = [["Bind a Focus Crystal — 30 gems", "focus"]];
    for (const [id, data] of Object.entries(BONUS_GAMES)) {
      if (GameState.progress.bonus_games.includes(id)) {
        items.push([`${data.name} — already unlocked`, id]);
      } else {
        const progress = getBonusGameProgress(data);
        const requirement = progress.levelComplete
          ? `level requirement complete; costs ${data.cost} gems; you have ${GameState.gems}; ${progress.gemsNeeded} more needed`
          : `locked; complete Level ${data.required_level} first; level progress ${progress.levelsDone} of ${data.required_level}; then costs ${data.cost} gems`;
        items.push([`${data.name} — ${requirement}`, id]);
      }
    }

    const choice = await buildMenu(
      "The Crystal Enchanter's Alcove",
      items,
      "main menu",
      `Gems: ${GameState.gems}  |  Crystals: ${GameState.focusTokens}\n${greeting}`
    );

    if (!choice) return;

    if (choice === "focus") {
      if (GameState.gems < 30) {
        const root = clearRoot();
        root.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Not Enough Gems")));
        root.appendChild(el("div", { className: "prose" },
          el("p", {}, "The enchanter shakes their head gently. 'I need 30 gems to bind a Focus Crystal. Come back when you have more.'")));
        await waitPrompt();
        continue;
      }
      GameState.progress.gems -= 30;
      GameState.progress.focus_tokens++;
      GameState.save();
      AudioFX.play("crystal");
      const root = clearRoot();
      root.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Focus Crystal Bound")));
      root.appendChild(el("div", { className: "prose" },
        el("p", {}, "The enchanter holds a gem in each hand and whispers words of concentration. The gems glow brighter, then merge into a single Focus Crystal that pulses with gentle light."),
        el("p", {}, `You now have ${GameState.focusTokens} Focus Crystal(s). When a challenge goes wrong, you can use one to try once more.`)));
      await waitPrompt();
      continue;
    }

    const data = BONUS_GAMES[choice];
    if (GameState.progress.bonus_games.includes(choice)) {
      const root = clearRoot();
      root.appendChild(el("div", { className: "game-heading" }, el("h1", {}, data.name)));
      root.appendChild(el("div", { className: "prose" },
        el("p", {}, "The enchanter gestures to a glowing doorway. 'That trial is already open to you. You can find it at the Adventurer's Rest.'"),
        el("p", {}, data.desc)));
      await waitPrompt();
      continue;
    }

    const progress = getBonusGameProgress(data);
    if (!progress.levelComplete) {
      const root = clearRoot();
      root.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Level Requirement Not Met")));
      root.appendChild(el("div", { className: "prose" },
        el("p", {}, `${data.name} practices skills introduced by Level ${data.required_level}. Complete that level before unsealing this trial.`),
        el("p", {}, `Level progress: ${progress.levelsDone} of ${data.required_level}. Once eligible, the trial costs ${data.cost} gems.`)));
      await waitPrompt();
      continue;
    }

    if (GameState.gems < data.cost) {
      const root = clearRoot();
      root.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Not Enough Gems")));
      root.appendChild(el("div", { className: "prose" },
        el("p", {}, `The enchanter studies the seal. 'This one needs ${data.cost} gems to break. You have ${GameState.gems}.'`)));
      await waitPrompt();
      continue;
    }

    GameState.progress.gems -= data.cost;
    GameState.progress.bonus_games.push(choice);
    GameState.save();
    AudioFX.play("levelup");
    const root = clearRoot();
    root.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Trial Unsealed!")));
    root.appendChild(el("div", { className: "prose" },
      el("p", {}, `The enchanter touches the door and it shimmers open. '${data.name} is now available at the Adventurer's Rest.'`),
      el("p", {}, data.desc),
      el("div", { className: "reward-box", role: "status", "aria-live": "assertive", "aria-atomic": "true" },
        el("p", {}, `Bonus trial unlocked: ${data.name}. Open it from Bonus Trials at the Adventurer's Rest.`))));
    announce(`Bonus trial unlocked: ${data.name}. Open it from Bonus Trials at the Adventurer's Rest.`);
    await waitPrompt();
  }
}

/* ---------- Screen: Bonus Trials --------------------------------------- */
async function screenBonusTrials() {
  AudioFX.setScene("trials");
  while (true) {
    const items = [];
    for (const [id, data] of Object.entries(BONUS_GAMES)) {
      if (GameState.progress.bonus_games.includes(id)) {
        items.push([`${data.name} — ${data.desc}`, id]);
      } else {
        const progress = getBonusGameProgress(data);
        const requirement = progress.levelComplete
          ? `ready to unseal in the workshop for ${data.cost} gems; you have ${GameState.gems}; ${progress.gemsNeeded} more needed`
          : `locked until Level ${data.required_level}; level progress ${progress.levelsDone} of ${data.required_level}; then costs ${data.cost} gems`;
        items.push([`${data.name} — ${requirement}`, id]);
      }
    }

    const choice = await buildMenu(
      "Bonus Trials — The Adventurer's Rest",
      items,
      "main menu",
      "Choose a game to see how to play. Unlock games at the Crystal Enchanter’s workshop."
    );

    if (!choice) return;

    if (!GameState.progress.bonus_games.includes(choice)) {
      const data = BONUS_GAMES[choice];
      const progress = getBonusGameProgress(data);
      const root = clearRoot();
      root.appendChild(el("div", { className: "game-heading" }, el("h1", {}, "Door Sealed")));
      root.appendChild(el("div", { className: "prose" },
        el("p", {}, data.locked_desc),
        el("p", {}, progress.levelComplete
          ? `Level requirement complete. Unlock it in the Crystal Enchanter's workshop for ${data.cost} gems. You have ${GameState.gems} and need ${progress.gemsNeeded} more.`
          : `Complete Level ${data.required_level} first. Your level progress is ${progress.levelsDone} of ${data.required_level}. After that, unsealing it costs ${data.cost} gems.`)));
      await waitPrompt();
      continue;
    }

    if (choice === "simon") {
      await playWordSimon();
    } else if (choice === "bomb") {
      await playTypingBomb();
    } else if (choice === "robot") {
      await playRobotReactor();
    }
  }
}

/* ========================================================================
   ENTRY POINT
   ======================================================================== */

function exposeTestHooks() {
  if (typeof window === "undefined") return;
  const data = window.SpellQuestData || {};
  window.SpellQuestTest = {
    Storage,
    GameState,
    LEVEL_DATA: data.LEVEL_DATA,
    BONUS_GAMES: data.BONUS_GAMES,
    getTrialWordPool,
    getTrialReward,
    getMasteryRequirement,
    getScoredRounds,
    getLevelMasteryResult,
    isLevelAvailable,
    roundHint,
    roundExplanation,
    screenPreferenceSetup,
    screenPreferences,
    screenPlacementCheck,
    hasStudiedWord,
    screenWordStudy,
    announce,
    playChallenge,
    playLevel,
    screenLevelComplete,
    playWordSimon,
    playTypingBomb,
    playRobotReactor,
    screenSaveLoad,
    screenWorkshop,
    screenBonusTrials,
  };
}

async function main() {
  GameState.init();

  if (!GameState.progress.setup_complete) {
    await screenPreferenceSetup();
  }

  // Show intro if it's a fresh save
  if (GameState.completed.length === 0 && GameState.progress.total_correct === 0) {
    await screenIntro();
  }

  await screenMainMenu();
}

exposeTestHooks();

// Boot when DOM is ready unless tests disable autoboot.
if (!(typeof window !== "undefined" && window.__SPELLQUEST_DISABLE_AUTOBOOT)) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", main);
  } else {
    main();
  }
}
