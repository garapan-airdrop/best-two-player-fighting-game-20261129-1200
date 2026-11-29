// Ember Clash — audio.js
// Semua suara disintesis dengan WebAudio di kode ini: tidak ada file suara,
// tidak ada network. AudioContext dibuat saat interaksi pertama pengguna
// (aturan autoplay browser); sebelum itu semua panggilan jadi no-op aman.
'use strict';

var EMBER = EMBER || {};

// Pabrik suara: osc/noise pendek dengan envelope. Satu AudioContext dipakai ulang.
EMBER.makeAudio = function makeAudio() {
  var ctx = null;
  var master = null;
  var muted = false;

  function ensureContext() {
    if (ctx) return true;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.25;
      master.connect(ctx.destination);
    } catch (e) {
      return false;
    }
    return true;
  }

  // Satu nada oscillator dengan pitch slide dan decay.
  function tone(freqStart, freqEnd, duration, type, volume) {
    if (muted || !ensureContext() || ctx.state === 'suspended') return;
    try {
      if (ctx.resume) ctx.resume();
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      var now = ctx.currentTime;
      osc.type = type || 'square';
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
      gain.gain.setValueAtTime(volume || 0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) { /* suara tidak pernah boleh mematikan game */ }
  }

  // Desis noise (untuk pukulan dan ledakan) dari buffer acak.
  function noise(duration, volume, lowpass) {
    if (muted || !ensureContext() || ctx.state === 'suspended') return;
    try {
      if (ctx.resume) ctx.resume();
      var len = Math.floor(ctx.sampleRate * duration);
      var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource();
      src.buffer = buffer;
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass || 1200;
      var gain = ctx.createGain();
      gain.gain.value = volume || 0.5;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start();
    } catch (e) { /* abaikan */ }
  }

  return {
    // Dipanggil dari handler keydown/click pertama supaya konteks terbuka.
    unlock: function unlock() { ensureContext(); },
    // M = mute/unmute. Mengembalikan status mute baru.
    toggleMute: function toggleMute() { muted = !muted; return muted; },
    isMuted: function isMuted() { return muted; },
    swing: function swing() { noise(0.08, 0.25, 2500); },
    hit: function hit() { noise(0.12, 0.6, 900); tone(180, 60, 0.12, 'square', 0.4); },
    heavyHit: function heavyHit() { noise(0.2, 0.8, 600); tone(120, 40, 0.22, 'sawtooth', 0.5); },
    block: function block() { tone(420, 300, 0.08, 'triangle', 0.4); noise(0.05, 0.2, 3000); },
    jump: function jump() { tone(280, 520, 0.12, 'sine', 0.3); },
    dash: function dash() { noise(0.1, 0.3, 1800); },
    special: function special() { tone(200, 900, 0.3, 'sawtooth', 0.4); noise(0.25, 0.5, 1500); },
    ko: function ko() { tone(90, 30, 0.7, 'sawtooth', 0.6); noise(0.5, 0.7, 400); },
    roundStart: function roundStart() { tone(440, 440, 0.1, 'square', 0.35); tone(660, 660, 0.18, 'square', 0.35); },
    select: function select() { tone(520, 780, 0.09, 'triangle', 0.4); },
    move: function move() { tone(300, 380, 0.05, 'triangle', 0.25); }
  };
};
