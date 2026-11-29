// Ember Clash — config.js
// Satu-satunya tempat angka tuning game tinggal: ukuran arena, aturan ronde,
// dan data keempat petarung orisinal. Tidak ada impor; file ini dimuat pertama.
'use strict';

var EMBER = {};

EMBER.CANVAS_W = 1280;
EMBER.CANVAS_H = 720;
EMBER.GROUND_Y = 600;
EMBER.ARENA_LEFT = 70;
EMBER.ARENA_RIGHT = 1210;
EMBER.GRAVITY = 0.9;
EMBER.ROUND_TIME = 60;
EMBER.ROUNDS_TO_WIN = 2;
EMBER.MAX_HP = 100;
EMBER.MAX_METER = 100;
EMBER.SPECIAL_COST = 50;
EMBER.CHIP_FRACTION = 0.15;
EMBER.COMEBACK_HP = 30;
EMBER.COMEBACK_METER_MULT = 2;
EMBER.DASH_SPEED = 13;
EMBER.DASH_FRAMES = 20;
EMBER.DASH_COOLDOWN = 40;
EMBER.DOUBLE_TAP_WINDOW = 18;

// Petarung orisinal Ember Clash. Tiap entri: siluet dan warna beda, statistik
// dan gerakan beda — light/heavy punya reach dan recovery yang berbeda-beda.
EMBER.CHARACTERS = [
  {
    id: 'ember',
    name: 'EMBER',
    title: 'Si Tinju Api',
    color: '#ff5a2a',
    dark: '#8f1d05',
    accent: '#ffc233',
    walkSpeed: 4.6,
    jumpVel: -15.5,
    height: 150,
    width: 52,
    silhouette: 'brawler',
    light: { damage: 6, reach: 78, startup: 5, active: 3, recovery: 9, knockback: 3, hitstop: 4 },
    heavy: { damage: 12, reach: 96, startup: 11, active: 4, recovery: 19, knockback: 8, hitstop: 7 },
    special: { name: 'Cinder Rush', damage: 20, reach: 150, startup: 9, active: 6, recovery: 24, knockback: 13, hitstop: 9 },
    blurb: 'Seimbang. Tinju api cepat dengan rush spesial jarak jauh.'
  },
  {
    id: 'gale',
    name: 'GALE',
    title: 'Penari Angin',
    color: '#37c8e8',
    dark: '#0b5a73',
    accent: '#e8fbff',
    walkSpeed: 6.2,
    jumpVel: -17,
    height: 138,
    width: 46,
    silhouette: 'swift',
    light: { damage: 4, reach: 104, startup: 4, active: 3, recovery: 7, knockback: 2, hitstop: 3 },
    heavy: { damage: 9, reach: 128, startup: 13, active: 4, recovery: 22, knockback: 6, hitstop: 6 },
    special: { name: 'Cyclone Kick', damage: 16, reach: 132, startup: 8, active: 8, recovery: 26, knockback: 11, hitstop: 8 },
    blurb: 'Paling cepat dan jangkauan terpanjang, tapi pukulan ringan.'
  },
  {
    id: 'rook',
    name: 'ROOK',
    title: 'Benteng Batu',
    color: '#9aa5b1',
    dark: '#3c4450',
    accent: '#ffd166',
    walkSpeed: 3.4,
    jumpVel: -13.5,
    height: 168,
    width: 66,
    silhouette: 'heavy',
    light: { damage: 8, reach: 66, startup: 7, active: 3, recovery: 13, knockback: 4, hitstop: 5 },
    heavy: { damage: 17, reach: 88, startup: 16, active: 5, recovery: 28, knockback: 12, hitstop: 9 },
    special: { name: 'Quake Slam', damage: 26, reach: 110, startup: 14, active: 6, recovery: 32, knockback: 17, hitstop: 11 },
    blurb: 'Lambat dan pendek jangkauannya, tapi satu pukulan terasa seperti batu.'
  },
  {
    id: 'nyx',
    name: 'NYX',
    title: 'Bayangan Senja',
    color: '#a06be8',
    dark: '#3d1a6e',
    accent: '#ff6bd6',
    walkSpeed: 5.2,
    jumpVel: -16,
    height: 144,
    width: 48,
    silhouette: 'tricky',
    light: { damage: 5, reach: 84, startup: 4, active: 3, recovery: 8, knockback: 3, hitstop: 4 },
    heavy: { damage: 11, reach: 92, startup: 10, active: 4, recovery: 17, knockback: 7, hitstop: 6 },
    special: { name: 'Umbra Dash', damage: 18, reach: 210, startup: 12, active: 5, recovery: 22, knockback: 10, hitstop: 8 },
    blurb: 'Spesialnya melesat jauh menembus jarak — ahli membaca lawan.'
  }
];

EMBER.STAGE = {
  name: 'EMBER ARENA',
  skyTop: '#1b1035',
  skyMid: '#3d1c4d',
  skyLow: '#7a2d3f',
  floor: '#241a2e',
  floorLine: '#ff5a2a',
  glow: '#ff8c42'
};

// Kontrol keyboard. P1: WASD + F/G. P2: panah + K/L.
EMBER.KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'KeyK', heavy: 'KeyL' }
};
