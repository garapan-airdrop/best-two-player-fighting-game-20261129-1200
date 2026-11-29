// Ember Clash — input.js
// Status keyboard mentah + edge detection (baru ditekan di frame ini).
// Dua skema kontrol: P1 WASD + F/G, P2 panah + K/L. Spesial = light+heavy
// ditekan bersamaan. Mouse dipakai untuk klik tombol menu.
'use strict';

var EMBER = EMBER || {};

// Set tombol yang sedang ditahan (pakai e.code supaya layout keyboard bebas).
EMBER.Input = {
  held: {},
  pressed: {},
  mouseX: -1,
  mouseY: -1,
  mouseClicked: false,

  // Catat keydown/keyup; abaikan repeat dari OS (e.repeat).
  onKeyDown: function onKeyDown(code) {
    if (!EMBER.Input.held[code]) EMBER.Input.pressed[code] = true;
    EMBER.Input.held[code] = true;
  },

  onKeyUp: function onKeyUp(code) {
    EMBER.Input.held[code] = false;
  },

  // Dipanggil sekali tiap frame oleh main loop, sesudah logika membaca input.
  endFrame: function endFrame() {
    EMBER.Input.pressed = {};
    EMBER.Input.mouseClicked = false;
  },

  isHeld: function isHeld(code) {
    return !!EMBER.Input.held[code];
  },

  // True hanya di frame pertama tombol ditekan.
  wasPressed: function wasPressed(code) {
    return !!EMBER.Input.pressed[code];
  },

  // True bila salah satu dari daftar tombol baru ditekan frame ini.
  wasPressedAny: function wasPressedAny(codes) {
    for (var i = 0; i < codes.length; i++) {
      if (EMBER.Input.pressed[codes[i]]) return true;
    }
    return false;
  },

  // Apakah tombol apa pun baru ditekan (untuk "press any key").
  anyPressed: function anyPressed() {
    for (var code in EMBER.Input.pressed) {
      if (EMBER.Input.pressed[code]) return true;
    }
    return EMBER.Input.mouseClicked;
  }
};

// Membaca satu pemain dari skema kuncinya. Mengembalikan perintah frame ini:
// { move: -1|0|1, jump, block, light, heavy, special }.
EMBER.readPlayerInput = function readPlayerInput(scheme, input) {
  var left = input.isHeld(scheme.left);
  var right = input.isHeld(scheme.right);
  var light = input.wasPressed(scheme.light);
  var heavy = input.wasPressed(scheme.heavy);
  return {
    move: (right ? 1 : 0) - (left ? 1 : 0),
    jump: input.wasPressed(scheme.jump),
    block: input.isHeld(scheme.block),
    light: light,
    heavy: heavy,
    // Spesial: kedua tombol serang ditekan pada frame yang sama.
    special: light && heavy
  };
};
