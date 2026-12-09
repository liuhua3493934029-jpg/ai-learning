export function classroomSound() {
  const lateExcerpt = { source: new URL('assets/beyond-the-afternoon-cue.mp3', import.meta.url) };
  let context;
  let effects;
  let speech;
  let output;
  let accompaniment;
  let scoreGain;
  let scoreStop;
  let noise;
  let music;
  let enabled = true;
  let playing = false;
  let ducked = false;
  let spoken;
  let cue;
  let cuePlayed = false;
  const buffered = new Map();
  const requests = new AbortController();

  function prepare() {
    if (music) return;
    music = document.createElement('audio');
    music.preload = 'auto';
    music.src = new URL('assets/beyond-the-afternoon-score.mp3', import.meta.url);
  }

  function init() {
    if (context) return true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    try { context = new AudioContext(); }
    catch { return false; }
    output = context.createGain();
    output.gain.value = enabled ? 1 : 0;
    output.connect(context.destination);
    effects = context.createGain();
    effects.gain.value = .9;
    effects.connect(output);
    speech = context.createGain();
    speech.connect(output);

    prepare();
    accompaniment = context.createGain();
    scoreGain = context.createGain();
    accompaniment.connect(output);
    context.createMediaElementSource(music).connect(scoreGain).connect(accompaniment);

    noise = context.createBuffer(1, Math.ceil(context.sampleRate / 3), context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let sample = 0; sample < samples.length; sample++) samples[sample] = Math.random() * 2 - 1;
    return true;
  }

  function resume() {
    if (!enabled || (!playing && !spoken && !cue) || document.hidden || !init()) return;
    context.resume().catch(() => {});
    if (playing && !music.ended) music.play().catch(() => {});
  }

  function prefetchAudio(clip) {
    if (!enabled || !clip || buffered.has(clip)) return;
    const request = fetch(clip.source, { signal: requests.signal }).then(response =>
      response.ok ? response.arrayBuffer() : null).catch(() => null);
    buffered.set(clip, request);
    request.then(data => { if (!data) buffered.delete(clip); });
  }

  function duck(value) {
    if (!accompaniment || context.state === 'closed' || ducked === value) return;
    ducked = value;
    const now = context.currentTime;
    const gain = accompaniment.gain;
    const held = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(held, now);
    gain.setTargetAtTime(ducked ? .39 : 1, now, ducked ? .045 : .16);
  }

  function stopVoice(restoreMusic = true) {
    const previous = spoken;
    spoken = null;
    if (previous?.source && context.state !== 'closed') {
      const now = context.currentTime;
      const gain = previous.gain.gain;
      gain.setValueAtTime(gain.value, now);
      gain.linearRampToValueAtTime(0, now + .032);
      previous.source.stop(now + .036);
    }
    if (restoreMusic) duck(false);
  }

  function speak(clip) {
    if (!enabled || !clip || !init()) {
      stopVoice();
      return;
    }
    stopVoice(false);
    prefetchAudio(clip);
    const take = { clip };
    spoken = take;
    // Keep music under the next voice while its recording is being decoded.
    duck(true);
    resume();
    buffered.get(clip).then(data => {
      if (spoken === take && data) return context.decodeAudioData(data.slice(0));
      return null;
    }).then(wave => {
      if (spoken !== take) return;
      if (!wave) { stopVoice(); return; }
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = wave;
      source.connect(gain).connect(speech);
      take.started = context.currentTime + .012;
      take.source = source;
      take.gain = gain;
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (spoken === take) { spoken = null; duck(false); }
      };
      source.start(take.started);
    }).catch(() => { if (spoken === take) stopVoice(); });
  }

  function stopCue() {
    const previous = cue;
    cue = null;
    if (previous?.source && context.state !== 'closed') previous.source.stop();
  }

  function lateCue() {
    if (!enabled || playing || cuePlayed || document.hidden || !init()) return;
    const take = {};
    cue = take;
    cuePlayed = true;
    prefetchAudio(lateExcerpt);
    resume();
    buffered.get(lateExcerpt).then(data => {
      if (cue === take && data) return context.decodeAudioData(data.slice(0));
      return null;
    }).then(wave => {
      if (cue !== take) return;
      if (!wave) { stopCue(); return; }
      const source = context.createBufferSource();
      source.buffer = wave;
      source.connect(accompaniment);
      take.source = source;
      source.onended = () => {
        source.disconnect();
        if (cue === take) cue = null;
      };
      source.start();
    }).catch(() => { if (cue === take) stopCue(); });
  }

  function setEnabled(value) {
    if (enabled === value) return value;
    enabled = value;
    if (context) {
      const now = context.currentTime;
      output.gain.setTargetAtTime(value ? 1 : 0, now, .04);
    }
    if (value) resume();
    else { stopVoice(); stopCue(); music?.pause(); }
    return value;
  }

  function tap(time, frequency, length, level, type = 'sine') {
    const note = context.createOscillator();
    const envelope = context.createGain();
    note.type = type;
    note.frequency.value = frequency;
    envelope.gain.setValueAtTime(0.00001, time);
    envelope.gain.exponentialRampToValueAtTime(level, time + 0.013);
    envelope.gain.exponentialRampToValueAtTime(0.00001, time + length);
    note.connect(envelope).connect(effects);
    note.start(time);
    note.stop(time + length + 0.01);
  }

  function rustle(time, frequency, length, level, kind = 'bandpass') {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = noise;
    filter.type = kind;
    filter.frequency.value = frequency;
    envelope.gain.setValueAtTime(0.00001, time);
    envelope.gain.exponentialRampToValueAtTime(level, time + length * 0.2);
    envelope.gain.exponentialRampToValueAtTime(0.00001, time + length);
    source.connect(filter).connect(envelope).connect(effects);
    source.start(time);
    source.stop(time + length);
  }

  return {
    prepare,
    prefetchVoice: prefetchAudio,
    speak,
    speaking() { return Boolean(spoken) && context?.state === 'running'; },
    mouth() {
      if (!spoken) return null;
      if (!spoken.source || context.state !== 'running') return 0;
      const elapsed = context.currentTime - spoken.started;
      if (elapsed < 0 || elapsed >= spoken.clip.duration) return 0;
      const exact = elapsed * 60;
      const index = Math.floor(exact);
      const levels = spoken.clip.openings;
      const current = levels[index] ?? 0;
      return (current + ((levels[index + 1] ?? 0) - current) * (exact - index)) / 100;
    },
    setEnabled,
    begin({ delay = 0, fade = 0 } = {}) {
      playing = true;
      if (!enabled || !init()) return;
      prefetchAudio(lateExcerpt);
      const now = context.currentTime;
      clearTimeout(scoreStop);
      const gain = scoreGain.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(fade ? 0 : 1, now);
      if (fade) {
        gain.setValueAtTime(0, now + delay);
        gain.linearRampToValueAtTime(1, now + delay + fade);
      }
      resume();
    },
    fadeScore(duration = .48) {
      if (!playing) return;
      playing = false;
      if (!scoreGain || !context) return;
      const now = context.currentTime;
      const gain = scoreGain.gain;
      const held = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(held, now);
      gain.linearRampToValueAtTime(0, now + duration);
      scoreStop = setTimeout(() => music.pause(), duration * 1000 + 35);
    },
    lateCue,
    pause() { music?.pause(); context?.suspend().catch(() => {}); },
    resume,
    rewind() {
      clearTimeout(scoreStop);
      playing = false;
      stopVoice();
      stopCue();
      cuePlayed = false;
      if (!music) return;
      music.pause();
      music.currentTime = 0;
      context?.suspend().catch(() => {});
    },
    close() {
      clearTimeout(scoreStop);
      playing = false;
      stopVoice();
      stopCue();
      requests.abort();
      buffered.clear();
      if (music) {
        music.pause();
        music.removeAttribute('src');
        music.load();
      }
      context?.close().catch(() => {});
    },
    toggle() { return setEnabled(!enabled); },
    effect(name) {
      if (!enabled || !context || document.hidden) return;
      const now = context.currentTime;
      if (name === 'entrance') {
        rustle(now + 0.14, 285, 0.25, 0.08, 'lowpass');
        tap(now + 0.16, 125, 0.14, 0.045);
        rustle(now + 0.49, 580, 0.27, 0.075);
        tap(now + 0.50, 109, 0.17, 0.05);
      } else if (name === 'choice') {
        tap(now, 659.25, 0.24, 0.075);
        tap(now + 0.053, 880, 0.24, 0.063);
      } else if (name === 'keys') {
        tap(now, 1386, 0.18, 0.039, 'triangle');
        tap(now + 0.052, 1820, 0.15, 0.031);
        rustle(now + 0.015, 3000, 0.12, 0.07);
      } else if (name === 'chalk-snap') {
        rustle(now, 3900, .038, .19, 'highpass');
        tap(now + .009, 740, .052, .062, 'triangle');
        tap(now + .174, 450, .081, .055, 'triangle');
        tap(now + .234, 640, .064, .033, 'triangle');
      } else if (name === 'frame-touch') {
        tap(now, 238, .105, .055, 'triangle');
        rustle(now + .016, 1140, .12, .038);
      } else if (name === 'frame-lift' || name === 'paper-fall') {
        rustle(now, name === 'frame-lift' ? 940 : 1600, .19, .055);
        tap(now + .08, 310, .09, .034);
      } else if (name === 'paper-offer') {
        rustle(now, 1540, .19, .06);
        tap(now + .16, 587.33, .25, .027);
      } else {
        tap(now, 466, 0.095, 0.036);
        rustle(now, 1650, 0.082, 0.033);
      }
    },
  };
}
