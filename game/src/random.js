// Ember Clash — random.js
// RNG seeded (mulberry32) supaya adegan shot dan perilaku acak yang
// dipentaskan deterministik: seed yang sama selalu menghasilkan urutan sama.
'use strict';

var EMBER = EMBER || {};

// Membuat generator mulberry32 dari seed bilangan bulat 32-bit.
EMBER.makeRng = function makeRng(seed) {
  var state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6D2B79F5) >>> 0;
    var t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Bilangan bulat acak dalam [min, max] dari generator rng yang diberikan.
// Bila min > max, batas ditukar supaya tidak pernah menghasilkan NaN.
EMBER.randomInt = function randomInt(rng, min, max) {
  if (max < min) { var tmp = min; min = max; max = tmp; }
  return min + Math.floor(rng() * (max - min + 1));
};

// Bilangan desimal acak dalam [min, max).
EMBER.randomFloat = function randomFloat(rng, min, max) {
  return min + rng() * (max - min);
};

// Satu nilai dari array, memakai rng yang diberikan.
EMBER.randomPick = function randomPick(rng, list) {
  return list[Math.floor(rng() * list.length)];
};
