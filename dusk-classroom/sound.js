export function classroomSound() {
  const volume = 0.9;
  let context;
  let mix;
  let noise;
  let music;
  let enabled = true;
  let playing = false;

  function prepare() {
    if (music) return;
    music = document.createElement('audio');
    music.loop = true;
    music.preload = 'auto';
    music.src = new URL('assets/classroom-golden-theme.mp3', import.meta.url);
  }

  function init() {
    if (context) return true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    try { context = new AudioContext(); }
    catch { return false; }
    mix = context.createGain();
    mix.gain.value = volume;
    mix.connect(context.destination);

    prepare();
    context.createMediaElementSource(music).connect(mix);

    noise = context.createBuffer(1, Math.ceil(context.sampleRate / 3), context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let sample = 0; sample < samples.length; sample++) samples[sample] = Math.random() * 2 - 1;
    return true;
  }

  function resume() {
    if (!enabled || !playing || document.hidden || !init()) return;
    context.resume().catch(() => {});
    music.play().catch(() => {});
  }

  function setEnabled(value) {
    if (enabled === value) return value;
    enabled = value;
    if (context) {
      const now = context.currentTime;
      mix.gain.cancelScheduledValues(now);
      mix.gain.setTargetAtTime(value ? volume : 0, now, 0.045);
    }
    if (value) resume();
    else music?.pause();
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
    note.connect(envelope).connect(mix);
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
    source.connect(filter).connect(envelope).connect(mix);
    source.start(time);
    source.stop(time + length);
  }

  return {
    prepare,
    setEnabled,
    begin({ delay = 0, fade = 0 } = {}) {
      playing = true;
      if (!enabled || !init()) return;
      const now = context.currentTime;
      mix.gain.cancelScheduledValues(now);
      mix.gain.setValueAtTime(fade ? 0 : volume, now);
      if (fade) {
        mix.gain.setValueAtTime(0, now + delay);
        mix.gain.linearRampToValueAtTime(volume, now + delay + fade);
      }
      resume();
    },
    pause() { music?.pause(); context?.suspend().catch(() => {}); },
    resume,
    rewind() {
      playing = false;
      if (!music) return;
      music.pause();
      music.currentTime = 0;
      context?.suspend().catch(() => {});
    },
    close() {
      playing = false;
      if (music) {
        music.pause();
        music.removeAttribute('src');
        music.load();
      }
      context?.close().catch(() => {});
    },
    toggle() { return setEnabled(!enabled); },
    effect(name) {
      if (!enabled || !playing || !context || document.hidden) return;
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
      } else {
        tap(now, 466, 0.095, 0.036);
        rustle(now, 1650, 0.082, 0.033);
      }
    },
  };
}
