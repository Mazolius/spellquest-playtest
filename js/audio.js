/* Original music and cues with local VSCO instruments and a synth fallback.
   Audio is opt-in. Preferences are independent of game saves and portable saves. */
const AudioFX = (() => {
  const KEY = 'spellquest_audio';
  const defaults = { enabled: false, music: true, effects: true, musicVolume: 25, effectsVolume: 60 };
  let settings = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved && typeof saved === 'object') {
      for (const key of ['enabled', 'music', 'effects']) {
        if (typeof saved[key] === 'boolean') settings[key] = saved[key];
      }
      for (const key of ['musicVolume', 'effectsVolume']) {
        if (typeof saved[key] === 'number' && Number.isFinite(saved[key])) settings[key] = Math.max(0, Math.min(100, saved[key]));
      }
    }
  } catch (_) { /* A blocked preference store must not block play. */ }

  // Original eight-bar themes: plucked melody, warm triads, quiet bass.
  // MIDI pitches and half-beat melody steps; null is a deliberate rest.
  const themes = {
    menu: { bpm: 84, root: 60, chords: [0, 5, 9, 7], melody: [12, null, 16, 19, null, 16, 14, null, 12, 16, 19, null, 21, null, 19, null] },
    village: { bpm: 96, root: 60, chords: [0, 5, 7, 0], melody: [12, 16, null, 19, 16, null, 14, 12, 17, null, 16, 14, 12, null, 7, null] },
    forest: { bpm: 76, root: 62, chords: [9, 5, 0, 7], melody: [21, null, 19, null, 16, 14, null, 16, 17, null, 21, 19, null, 16, null, null] },
    mountain: { bpm: 88, root: 55, chords: [0, 7, 9, 5], melody: [12, null, 19, null, 24, 23, 19, null, 21, null, 19, 16, 14, null, 19, null] },
    tower: { bpm: 72, root: 65, chords: [9, 5, 0, 7], melody: [16, null, 19, 23, null, 24, null, 19, 17, null, 16, null, 14, 16, null, null] },
    kingdom: { bpm: 92, root: 60, chords: [0, 9, 5, 7], melody: [12, 16, 19, null, 24, null, 23, 19, 21, null, 19, 17, 16, 14, 12, null] },
    trials: { bpm: 108, root: 62, chords: [0, 5, 9, 7], melody: [12, null, 19, 16, 14, null, 19, null, 16, 19, null, 21, 19, 16, 14, null] },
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
  let context, musicBus, effectsBus, output;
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
  const levels = { harp: 1.65, cello: 1.3, marimba: 1.25, bell: 1.1 };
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
  function note(pitch, time, duration, level, bus, type = 'sine', attack = .014, instrument) {
    if (voices.size >= 64) return;
    const sample = instrument && instrumentVoice(instrument, pitch);
    const source = sample || context.createOscillator();
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, time);
    if (sample) {
      // Preserve the natural attack and resonance, then taper any remaining tail.
      const strength = level * levels[instrument];
      gain.gain.linearRampToValueAtTime(strength, time + .002);
      gain.gain.setValueAtTime(strength, time + duration * .55);
    } else {
      source.type = type;
      source.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      gain.gain.linearRampToValueAtTime(level, time + attack);
      gain.gain.exponentialRampToValueAtTime(level * .32, time + duration * .45);
    }
    gain.gain.exponentialRampToValueAtTime(.00001, time + duration);
    const release = context.createGain();
    source.connect(gain).connect(release).connect(bus);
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
  function stopMusic() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    clearVoices(musicBus);
  }
  function schedule() {
    if (!available() || !settings.music || settings.musicVolume === 0) { stopMusic(); return; }
    const theme = themes[scene];
    const halfBeat = 30 / theme.bpm;
    // Drop missed time rather than producing a burst after a stalled main thread.
    if (nextTime < context.currentTime) nextTime = context.currentTime + .03;
    while (nextTime < context.currentTime + .18) {
      const bar = Math.floor(step / 8) % 8;
      const beat = step % 8;
      const chord = bar === 6 ? 7 : bar === 7 ? 0 : theme.chords[bar % 4];
      const root = theme.root + chord;
      const third = chord === 9 ? 3 : 4;
      const triad = [root, root + third, root + 7];
      if (beat === 0) {
        // Keep the pad below the tune, with a slow bow and close chord voicings.
        for (const pitch of triad) {
          note(pitch > theme.root + 9 ? pitch - 12 : pitch, nextTime, halfBeat * 10, .036, musicBus, 'sine', .22);
        }
        note(root - 12, nextTime, halfBeat * 4.5, .079, musicBus, 'triangle', .04, 'cello');
      }
      if (beat === 4) note(root - 5, nextTime, halfBeat * 3.5, .052, musicBus, 'triangle', .014, 'cello');
      const picking = scene === 'forest' || scene === 'tower' ? [1, 5] : [1, 3, 5, 6];
      if (picking.includes(beat)) {
        const string = [0, 2, 1, 0, 1, 2, 1, 0][beat];
        note(triad[string], nextTime + .018, halfBeat * 2.6, .029, musicBus, 'triangle', .014, 'harp');
      }
      // The opening phrase gets a reply, then a short cadence back to the tonic.
      const reply = [12, null, 14, 16, 19, null, 16, null, 17, 16, 14, null, 12, null, null, null];
      const cadence = [19, null, 14, 16, 14, null, 11, null, 12, null, null, null, 7, null, null, null];
      const phrase = bar >= 6 ? cadence : bar === 2 || bar === 3 ? reply : theme.melody;
      const melody = phrase[step % 16];
      if (melody !== null) {
        const pitch = theme.root + melody;
        const length = halfBeat * (phrase[(step + 1) % 16] === null ? 3.5 : 1.95);
        const strength = beat % 2 === 0 ? .068 : .048;
        const lead = scene === 'trials' || scene === 'village' ? 'marimba' : 'harp';
        note(pitch, nextTime, length, strength, musicBus, 'sine', .024, lead);
        if (scene === 'tower' || scene === 'mountain') {
          note(pitch + 12, nextTime, length * .6, strength * .19, musicBus, 'sine', .014, 'bell');
        }
        if (bar === 4 || bar === 5) note(pitch - 12, nextTime + halfBeat * .75, length, .021, musicBus);
      }
      step = (step + 1) % 64;
      nextTime += halfBeat;
    }
  }
  function reconcile() {
    mix();
    if (!available()) { stopMusic(); clearVoices(); }
    else if (!settings.music || settings.musicVolume === 0) stopMusic();
    else if (timer === null) {
      nextTime = context.currentTime + .04;
      schedule();
      timer = setInterval(schedule, 70);
    }
    if (!settings.effects || settings.effectsVolume === 0) clearVoices(effectsBus);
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
    const next = realmIndex >= 0 ? ['village', 'forest', 'mountain', 'tower', 'kingdom'][realmIndex] : (themes[name] ? name : 'menu');
    stopped = false;
    if (scene !== next) { stopMusic(); scene = next; step = 0; }
    reconcile();
  }
  function configure(change) {
    for (const key of ['enabled', 'music', 'effects']) {
      if (typeof change[key] === 'boolean') settings[key] = change[key];
    }
    for (const key of ['musicVolume', 'effectsVolume']) {
      if (typeof change[key] === 'number' && Number.isFinite(change[key])) settings[key] = Math.max(0, Math.min(100, change[key]));
    }
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (_) {}
    reconcile(); updateStatus();
  }
  function stop() { stopped = true; reconcile(); updateStatus(); }
  function updateStatus(message) {
    if (!panel) return;
    const toggle = panel.querySelector('#audio-toggle');
    toggle.textContent = settings.enabled ? 'Mute all sound' : 'Enable sound';
    for (const key of ['music', 'effects']) panel.querySelector(`#audio-${key}`).checked = settings[key];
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
        <p>Gentle realm music and short game sounds. All information is also shown as text.</p>
        <button type="button" class="btn" id="audio-toggle">Enable sound</button>
        <div class="audio-options">
          <label><input id="audio-music" type="checkbox"> Background music</label>
          <label for="audio-musicVolume">Music volume <span id="audio-musicVolume-value"></span></label>
          <input id="audio-musicVolume" type="range" min="0" max="100" step="5">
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
    for (const key of ['music', 'effects']) panel.querySelector(`#audio-${key}`).addEventListener('change', event => configure({ [key]: event.target.checked }));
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
