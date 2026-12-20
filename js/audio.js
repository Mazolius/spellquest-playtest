/* Recorded orchestral score, compact Web Audio music and local game cues.
   Audio is opt-in. Preferences are independent of game saves and portable saves. */
const AudioFX = (() => {
  const KEY = 'spellquest_audio';
  const defaults = { enabled: false, music: true, effects: true, compact: false, musicVolume: 25, effectsVolume: 60 };
  let settings = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && typeof saved === 'object') {
      for (const key of ['enabled', 'music', 'effects', 'compact']) {
        if (typeof saved[key] === 'boolean') settings[key] = saved[key];
      }
      for (const key of ['musicVolume', 'effectsVolume']) {
        if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) settings[key] = Math.max(0, Math.min(100, saved[key]));
      }
    }
  } catch (_) { /* A blocked preference store must not block play. */ }

  // Compact score for low bandwidth and fallback playback.
  // One character per eighth note. Capitals start at C4, lower case at C5.
  // '-' holds the previous note and '.' leaves space. Each line is a four-bar phrase.
  const pitches = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71, c: 72, d: 74, e: 76, f: 77, g: 79 };
  // Bass followed by three close harp voices. Keep the high bells for game feedback.
  const chords = {
    C:  [48, 55, 60, 64], Em: [52, 55, 59, 64], Am: [45, 57, 60, 64],
    F:  [41, 57, 60, 65], Dm: [50, 57, 62, 65], G:  [43, 55, 59, 62],
    Cg: [43, 55, 60, 64], Gs: [43, 55, 60, 62], Fa: [45, 53, 60, 65],
  };
  // In the accompaniment, b plucks the bass and 1-3 pick the chord voices.
  function score(bpm, pattern, harmony, phrases) {
    const bars = [];
    const sequence = harmony.split(' ');
    for (const [instrument, line] of phrases) {
      for (const tune of line.split(' ')) {
        bars.push({ instrument, tune, chord: chords[sequence[bars.length]] });
      }
    }
    return { bpm, pattern, bars };
  }
  const themes = {
    // A little upward fourth opens the map and returns in the final realm.
    menu: score(90, 'b.12.3.2', 'C G Am F C Em F Gs Am Em F C Dm Fa G C', [
      ['flute',    '..Gc--d- B---G-.. A--GE-G- F---....'],
      ['harp',     'E-G.c--d e--dB-.. c--AG-F- G---..D-'],
      ['clarinet', 'E--Ac-A- G---B-.. A--G.F-A G---E-..'],
      ['flute',    'F-A.d--- c--AG-.. B--dG-B- c----...'],
    ]),
    // A skipping village dance in two groups of three.
    village: score(116, 'b.13.2', 'C C F G C Am Dm G F C G Am Dm G C C', [
      ['clarinet', 'E-Gc-G E-DC.. F-Ac-A G--D..'],
      ['harp',     'G-ec-G A-cE.. F-AD-F G--..G'],
      ['flute',    'c--A-G E-Gc.. d-BG-B c--A..'],
      ['clarinet', 'A-FD-F G-DB-D E--G-E C--...'],
    ]),
    // Long flute calls with space for the harp to answer.
    forest: score(77, 'b.2.3.', 'Am Em F C Dm Am G Em F G Am Em Dm F Em Am', [
      ['flute',    'A---c- B--... ..Ac-e G---..'],
      ['harp',     'F-A.d- c---A- B-d.G- E-....'],
      ['flute',    '..ce-f d---G- A---.. ......'],
      ['clarinet', 'D--E-F A--.G- E---D- E--...'],
    ]),
    // Open fifths, then a higher answer on the ridge.
    mountain: score(95, 'b..1b.3.', 'G Dm F C G Am F G C G Am F Cg Dm F G', [
      ['harp',     'G---d--G A---F-.. A-c-f--c e---....'],
      ['clarinet', 'D---G--D E-A-G-.. F--AC-F- G---....'],
      ['flute',    'G-c-e--- d---B-.. c---E-A- c----...'],
      ['harp',     'G--ce--c d---A-.. F-A-c--A G---..D-'],
    ]),
    // A quiet triple-time puzzle for the tower and workshop.
    tower: score(82, 'b.2.1.', 'Dm Am Em Dm F C G Am Dm F C Em Dm Am G Dm', [
      ['harp',     'D-A..F E--A.. B-G.E- D---..'],
      ['flute',    '..Ac-- G--E.. D-G.B- A---..'],
      ['harp',     'A-d..A c-A.F- E--G.c B---..'],
      ['clarinet', 'F--.A- E-C.E- G--.E- D---..'],
    ]),
    // The map's fourth, stretched into a calmer phrase for long writing tasks.
    kingdom: score(78, 'b..2.3..', 'C G Am F Dm G C C Fa Em Dm Gs F G C C', [
      ['flute',    'G-c----- d---B-.. c---A-G- A----...'],
      ['harp',     '..FA-d-- B--G.D-. E-G-c--- ........'],
      ['clarinet', 'A---G--E G----... F---E-D- G----...'],
      ['flute',    'A--Gc--- B---G-.. E--Gc--- ........'],
    ]),
    // Syncopated plucks keep the trials moving without a countdown sound.
    trials: score(111, 'b.1..2.3', 'Am G Dm Am Am C Dm Em F C G Dm Am F Em Am', [
      ['harp',     'A-.Ec-.A G-.DB-.. F-A..D-F E--A....'],
      ['clarinet', 'E-.Ac-.A G-E..C.. D-.FA-G- E---..G-'],
      ['harp',     'A-c..F-A G-.Ec-.. d-B..G-D F--A..D-'],
      ['clarinet', 'C-.EA-.E F-.Ac-.. B-G..D-E A---....'],
    ]),
  };
  const titles = {
    "menu": "The Library That Learned to Fly",
    "village": "The Printer's Jig",
    "forest": "Leaves That Whisper Back",
    "mountain": "The Pass Above the Clouds",
    "tower": "The Staircase Writes Itself",
    "kingdom": "A Kingdom Written in Ink",
    "trials": "The Clockwork Scriptorium",
    "workshop": "The Enchanter's Workbench"
  };
  const realms = ['Village of Letters', 'Forest of Sounds', 'Mountain of Mastery', 'Tower of Eloquence', 'Kingdom of Fluent Writing'];
  const cues = {
    menu: [[76, 0, .07, .045]],
    correct: [[72, 0, .13, .12], [76, .09, .15, .12], [79, .18, .24, .10]],
    wrong: [[57, 0, .18, .092], [53, .14, .26, .078]],
    crystal: [[81, 0, .25, .085], [88, .10, .28, .065], [93, .22, .4, .045]],
    scene: [[67, 0, .18, .08], [72, .12, .22, .08], [76, .24, .32, .07]],
    levelup: [[60, 0, .35, .08], [64, .12, .3, .08], [67, .24, .3, .08], [72, .4, .6, .10], [76, .4, .6, .055], [79, .4, .6, .045]],
  };
  let context, musicBus, effectsBus, output, room;
  let scene = 'menu', timer = null, step = 0, nextTime = 0, pending = null;
  let stopped = false, pageHidden = false, typing = false, lastCue = -Infinity;
  const voices = new Set();
  let panel;

  function available() { return settings.enabled && !document.hidden && !pageHidden && !stopped && context?.state === 'running'; }
  function ramp(param, value, seconds = .08) {
    param.cancelScheduledValues(context.currentTime);
    param.setTargetAtTime(value, context.currentTime, seconds);
  }
  function mix() {
    if (!context) return;
    ramp(output.gain, available() ? .8 : 0, .015);
    ramp(musicBus.gain, settings.music ? settings.musicVolume / 100 * (typing ? .28 : 1) : 0);
    ramp(effectsBus.gain, settings.effects ? settings.effectsVolume / 100 : 0);
  }
  const buffers = new Map();
  const levels = { harp: 1.65, cello: 1.3, marimba: 1.25, bell: 1.1, flute: .69, clarinet: .62, bowed: 1 };
  const cueInstruments = { menu: 'marimba', correct: 'marimba', wrong: 'cello', crystal: 'bell', scene: 'harp', levelup: 'harp' };
  function instrumentVoice(instrument, pitch) {
    const bank = window.SpellQuestInstruments;
    const samples = bank?.instruments?.[instrument];
    if (!samples?.length) return null;
    const sample = samples.reduce((a, b) => Math.abs(a.pitch - pitch) <= Math.abs(b.pitch - pitch) ? a : b);
    if (!buffers.has(sample)) {
      try {
        // Decode only on first use. Inline mono PCM works even on file://.
        const bytes = atob(sample.pcm);
        const buffer = context.createBuffer(1, bytes.length / 2, bank.rate);
        const channel = buffer.getChannelData(0);
        for (let i = 0; i < channel.length; i++) {
          const value = bytes.charCodeAt(2 * i) | (bytes.charCodeAt(2 * i + 1) << 8);
          channel[i] = (value >= 32768 ? value - 65536 : value) / 32768;
        }
        buffers.set(sample, buffer);
      } catch (_) {
        buffers.set(sample, null);
      }
    }
    if (!buffers.get(sample)) return null;
    const source = context.createBufferSource();
    source.buffer = buffers.get(sample);
    source.playbackRate.value = 2 ** ((pitch - sample.pitch) / 12);
    return source;
  }
  // Give the melody a short stereo tail. Route it before the music volume
  // so typing and mute also quiet the reflections. Feedback stays dry.
  function createRoom() {
    const reverb = context.createConvolver();
    const impulse = context.createBuffer(2, Math.floor(context.sampleRate * .72), context.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = Math.floor(context.sampleRate * .023); i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
      }
    }
    reverb.buffer = impulse;
    const wet = context.createGain();
    wet.gain.value = .25;
    reverb.connect(wet).connect(musicBus);
    return reverb;
  }
  function note(pitch, time, duration, level, bus, type = 'sine', attack = .014, instrument) {
    if (voices.size >= 64) return;
    const sample = instrument && instrumentVoice(instrument, pitch);
    const source = sample || context.createOscillator();
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, time);
    if (sample) {
      // Preserve the natural attack and resonance, then taper any remaining tail.
      const strength = level * levels[instrument];
      const sustained = ['bowed', 'flute', 'clarinet'].includes(instrument);
      gain.gain.linearRampToValueAtTime(strength, time + (sustained ? attack : .002));
      gain.gain.setValueAtTime(strength, time + duration * (sustained ? .73 : .55));
      if (sustained) gain.gain.linearRampToValueAtTime(strength * .12, time + duration * .97);
    } else {
      source.type = type;
      source.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      gain.gain.linearRampToValueAtTime(level, time + attack);
      gain.gain.exponentialRampToValueAtTime(level * .32, time + duration * .45);
    }
    gain.gain.exponentialRampToValueAtTime(.00001, time + duration);
    const release = context.createGain();
    source.connect(gain).connect(release).connect(bus);
    if (bus === musicBus && ['harp', 'flute', 'clarinet'].includes(instrument)) release.connect(room);
    const voice = { source, release, bus };
    voices.add(voice);
    source.onended = () => { source.disconnect(); gain.disconnect(); release.disconnect(); voices.delete(voice); };
    source.start(time);
    source.stop(time + duration + .025);
  }
  function clearVoices(bus) {
    for (const voice of voices) {
      if (bus && voice.bus !== bus) continue;
      // Fade independently of the attack and decay. Cancelling either ramp can click.
      if (voice.releasing) continue;
      voice.releasing = true;
      const param = voice.release.gain;
      const now = context.currentTime;
      param.setValueAtTime(1, now);
      param.linearRampToValueAtTime(0, now + .065);
      voice.source.stop(now + .075);
    }
  }
  // One decoded score at a time. Preserve our place when the map, a tab
  // switch or a mute briefly interrupts a theme.
  const positions = new Map();
  let song = null, loading = null, cached = null;

  function stopMusic() {
    if (loading) {
      loading.cancel();
      loading = null;
    }
    if (song) {
      const { source, gain, name, started, offset } = song;
      const now = context.currentTime;
      positions.set(name, (offset + now - started) % source.buffer.duration);
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, .045);
      source.stop(now + .24);
      song = null;
    }
    if (timer !== null) clearInterval(timer);
    timer = null;
    clearVoices(musicBus);
  }

  function playScore(name, buffer) {
    const source = context.createBufferSource();
    const gain = context.createGain();
    const started = context.currentTime;
    const offset = (positions.get(name) || 0) % buffer.duration;
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain).connect(musicBus);
    // The full recordings are mastered to -20 LUFS. Leave room for feedback.
    gain.gain.setValueAtTime(0, started);
    gain.gain.setTargetAtTime(.46, started, .095);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start(started, offset);
    song = { source, gain, name, started, offset };
  }

  function startCompactMusic() {
    nextTime = context.currentTime + .04;
    schedule();
    timer = setInterval(schedule, 70);
  }

  function startMusic() {
    if (settings.compact) { cached = null; startCompactMusic(); return; }
    const name = scene;
    if (cached?.name === name) { playScore(name, cached.buffer); return; }
    cached = null;
    // A local script per recording also works when opening index.html from disk.
    // An obsolete request must never start music after mute, Quit or a scene change.
    const script = document.createElement('script');
    const timeout = setTimeout(fallback, 6000);
    const request = {
      cancel() {
        clearTimeout(timeout);
        script.onload = script.onerror = null;
        script.remove();
      },
    };
    loading = request;
    function fallback() {
      if (loading !== request) return;
      request.cancel();
      loading = null;
      startCompactMusic();
      updateTrack();
    }
    script.onerror = fallback;
    script.onload = async () => {
      try {
        const binary = atob(script.track);
        script.track = null;
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
        const buffer = await context.decodeAudioData(bytes.buffer);
        if (loading !== request) return;
        playScore(name, buffer);
        cached = { name, buffer };
        request.cancel();
        loading = null;
        updateTrack();
      } catch (_) { fallback(); }
    };
    script.src = 'sounds/score/' + name + '.js?v=3.3.0';
    document.head.appendChild(script);
  }
  function schedule() {
    if (!available() || !settings.music || settings.musicVolume === 0) { stopMusic(); return; }
    const theme = themes[scene === 'workshop' ? 'tower' : scene];
    const halfBeat = 30 / theme.bpm;
    // Drop missed time rather than producing a burst after a stalled main thread.
    if (nextTime < context.currentTime) nextTime = context.currentTime + .03;
    while (nextTime < context.currentTime + .18) {
      const width = theme.pattern.length;
      const bar = Math.floor(step / width);
      const beat = step % width;
      const { chord, tune, instrument } = theme.bars[bar];
      const pick = theme.pattern[beat];
      if (beat === 0) {
        const length = halfBeat * width;
        const dance = scene === 'village' || scene === 'trials';
        if (!dance || bar % 2 === 0) {
          note(chord[0], nextTime, length * 1.13, dance ? .019 : .029, musicBus, 'sine', .19, 'bowed');
        }
        for (const pitch of chord.slice(1)) {
          note(pitch, nextTime, length * 1.25, .014, musicBus, 'sine', .24);
        }
      }
      if (pick === 'b') {
        note(chord[0] + (beat ? 7 : 0), nextTime, halfBeat * 3, beat ? .042 : .062, musicBus, 'triangle', .025, 'cello');
      } else if (pick !== '.' && !(bar % 4 === 3 && beat > width / 2)) {
        note(chord[pick], nextTime + .016, halfBeat * 3.2, .029, musicBus, 'triangle', .016, 'harp');
      }
      if (pitches[tune[beat]]) {
        let span = 1;
        while (tune[beat + span] === '-') span++;
        const plucked = instrument === 'harp';
        const length = halfBeat * (span + (plucked ? 1.45 : .32));
        const strength = (beat === 0 ? .062 : .052) * (bar % 4 === 3 ? .85 : 1) * (plucked ? .83 : 1);
        note(pitches[tune[beat]], nextTime, length, strength, musicBus, 'sine', .04, instrument);
      }
      step = (step + 1) % (width * theme.bars.length);
      nextTime += halfBeat;
    }
  }
  function reconcile() {
    mix();
    if (!available()) { stopMusic(); clearVoices(); }
    else if (!settings.music || settings.musicVolume === 0) stopMusic();
    else if (timer === null && !loading && !song) startMusic();
    if (!settings.effects || settings.effectsVolume === 0) clearVoices(effectsBus);
    updateTrack();
  }
  async function activate() {
    if (!settings.enabled || stopped || document.hidden || pageHidden) return false;
    if (available()) return true;
    if (pending) return pending;
    pending = (async () => {
      try {
        if (!context) {
          const Constructor = window.AudioContext || window.webkitAudioContext;
          if (!Constructor) { updateStatus('Audio is unavailable in this browser. You can still play every challenge.'); return false; }
          context = new Constructor();
          musicBus = context.createGain(); effectsBus = context.createGain(); output = context.createGain();
          room = createRoom();
          musicBus.gain.value = settings.music ? settings.musicVolume / 100 * (typing ? .28 : 1) : 0;
          effectsBus.gain.value = settings.effects ? settings.effectsVolume / 100 : 0;
          output.gain.value = 0;
          const limiter = context.createDynamicsCompressor();
          limiter.threshold.value = -12; limiter.knee.value = 12; limiter.ratio.value = 8;
          musicBus.connect(output); effectsBus.connect(output); output.connect(limiter).connect(context.destination);
          context.addEventListener('statechange', () => { reconcile(); updateStatus(); });
        }
        if (context.state !== 'running') await context.resume();
        reconcile(); updateStatus();
        return available();
      } catch (_) {
        updateStatus('Audio could not start. Try another game interaction, or keep playing without sound.');
        return false;
      }
    })();
    try { return await pending; } finally { pending = null; }
  }
  function play(id) {
    if (!cues[id] || !available() || !settings.effects || settings.effectsVolume === 0) return;
    const now = context.currentTime;
    if (id === 'menu' && now - lastCue < .12) return;
    lastCue = now;
    // Latest feedback replaces older feedback, so fast clicks cannot build a chorus.
    if (id !== 'menu') clearVoices(effectsBus);
    if (id === 'levelup') note(48, now + .41, .8, .075, effectsBus, 'triangle', .025, 'cello');
    cues[id].forEach(([pitch, delay, duration, gain]) => {
      note(pitch, now + .01 + delay, duration * 1.4, gain * .78, effectsBus,
        id === 'wrong' ? 'triangle' : 'sine', .014, cueInstruments[id]);
      if ((id === 'levelup' && delay >= .4) || (id === 'correct' && delay >= .18)) {
        note(pitch + 12, now + .016 + delay, duration * 1.35, gain * .38, effectsBus, 'sine', .014, 'bell');
      }
    });
  }
  function setScene(name) {
    const realmIndex = realms.indexOf(name);
    const next = realmIndex >= 0 ? ['village', 'forest', 'mountain', 'tower', 'kingdom'][realmIndex] : (Object.prototype.hasOwnProperty.call(titles, name) ? name : 'menu');
    stopped = false;
    if (scene !== next) { stopMusic(); scene = next; step = 0; }
    reconcile(); updateStatus();
  }
  function configure(change) {
    const wasCompact = settings.compact;
    for (const key of ['enabled', 'music', 'effects', 'compact']) {
      if (typeof change[key] === 'boolean') settings[key] = change[key];
    }
    for (const key of ['musicVolume', 'effectsVolume']) {
      if (typeof change[key] === 'number' && Number.isFinite(change[key])) settings[key] = Math.max(0, Math.min(100, change[key]));
    }
    if (settings.compact !== wasCompact) stopMusic();
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) {}
    reconcile(); updateStatus();
  }
  function stop() { stopped = true; reconcile(); updateStatus(); }
  function updateTrack() {
    if (!panel) return;
    const track = panel.querySelector('#audio-track');
    const text = song ? 'Now playing: ' + titles[song.name] :
      loading ? 'Loading ' + titles[scene] :
      timer !== null ? (settings.compact ? 'Compact music' : 'Recording unavailable. Playing compact music.') : '';
    if (track.textContent !== text) track.textContent = text;
  }
  function updateStatus(message) {
    if (!panel) return;
    const toggle = panel.querySelector('#audio-toggle');
    toggle.textContent = settings.enabled ? 'Mute all sound' : 'Enable sound';
    for (const key of ['music', 'effects', 'compact']) panel.querySelector(`#audio-${key}`).checked = settings[key];
    for (const key of ['musicVolume', 'effectsVolume']) {
      panel.querySelector(`#audio-${key}`).value = settings[key];
      panel.querySelector(`#audio-${key}-value`).textContent = `${settings[key]}%`;
    }
    const status = panel.querySelector('#audio-status');
    const next = message || (!settings.enabled ? 'Sound is off.' :
      stopped ? 'Sound stopped.' : available() ? 'Sound enabled. Music softens while you type.' : 'Sound will start with your next game interaction.');
    if (status.textContent !== next) status.textContent = next;
  }
  function installControls() {
    panel = document.getElementById('audio-panel');
    if (!panel) return;
    panel.innerHTML = `<summary>Sound and music</summary>
      <div class="audio-content">
        <p>Each place has its own orchestral theme. All information is also shown as text.</p>
        <button type="button" class="btn" id="audio-toggle">Enable sound</button>
        <div class="audio-options">
          <label><input id="audio-music" type="checkbox"> Background music</label>
          <label for="audio-musicVolume">Music volume <span id="audio-musicVolume-value"></span></label>
          <input id="audio-musicVolume" type="range" min="0" max="100" step="5">
          <label><input id="audio-compact" type="checkbox"> Use compact music to save data</label>
          <p id="audio-track"></p>
          <label><input id="audio-effects" type="checkbox"> Game sound effects</label>
          <label for="audio-effectsVolume">Effects volume <span id="audio-effectsVolume-value"></span></label>
          <input id="audio-effectsVolume" type="range" min="0" max="100" step="5">
        </div>
        <button type="button" class="btn" id="audio-preview">Preview reward sound</button>
        <p id="audio-status" role="status"></p>
        <p class="audio-note">For screen-reader listening, turn music off or lower its volume. These settings are saved in this browser.</p>
      </div>`;
    panel.querySelector('#audio-toggle').addEventListener('click', async () => {
      configure({ enabled: !settings.enabled });
      if (settings.enabled) { stopped = false; await activate(); play('crystal'); }
    });
    panel.querySelector('#audio-preview').addEventListener('click', async () => {
      if (!settings.enabled) { updateStatus('Activate Enable sound first to hear the preview.'); return; }
      if (!settings.effects || settings.effectsVolume === 0) { updateStatus('Turn on game sound effects and raise Effects volume to hear the preview.'); return; }
      await activate(); play('levelup');
    });
    for (const key of ['music', 'effects', 'compact']) panel.querySelector(`#audio-${key}`).addEventListener('change', event => configure({ [key]: event.target.checked }));
    for (const key of ['musicVolume', 'effectsVolume']) panel.querySelector(`#audio-${key}`).addEventListener('input', event => configure({ [key]: Number(event.target.value) }));
    updateStatus();
  }
  function onGesture(event) {
    if (event.isTrusted && !event.repeat && event.target.id !== 'audio-toggle' && !available()) void activate();
  }
  document.addEventListener('click', onGesture, true);
  document.addEventListener('keydown', onGesture, true);
  document.addEventListener('focusin', event => {
    typing = event.target.matches('textarea, input:not([type=range]):not([type=checkbox])');
    mix();
    if (event.isTrusted && event.target.matches('#game-root .menu-item')) play('menu');
  });
  document.addEventListener('visibilitychange', () => { reconcile(); updateStatus(); });
  window.addEventListener('pagehide', () => { pageHidden = true; reconcile(); });
  window.addEventListener('pageshow', () => { pageHidden = false; reconcile(); });
  installControls();
  return { play, setScene, configure, activate, stop, getSettings: () => ({ ...settings }), speak() {} };
})();
