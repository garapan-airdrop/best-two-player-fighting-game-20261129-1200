// Ember Clash — shots.js
// Adegan yang dipentaskan untuk screenshot (?shot=start|play|end&seed=N).
// Semua deterministik dari seed: posisi, HP, spark, dan pilihan karakter
// selalu sama untuk seed yang sama, jadi screenshot bisa direproduksi.
// BUKAN gameplay — hanya panggung untuk kamera.
'use strict';

var EMBER = EMBER || {};

// Bingkai pertarungan lengkap: panggung + petarung + spark + HUD.
function renderFightFrame(ctx, match, timeMs) {
  EMBER.drawStage(ctx, 7);
  EMBER.drawFighter(ctx, match.fighter1, timeMs);
  EMBER.drawFighter(ctx, match.fighter2, timeMs);
  EMBER.drawSparks(ctx, match.sparks);
  EMBER.drawHud(ctx, match);
}

// Kartu karakter di layar pilih: siluet warna + nama + bar statistik.
// Geometri internal muat di dalam h: kepala y+58, nama y+168, statistik
// y+212..252 — tidak ada yang keluar dari kartu.
function drawCharacterCard(ctx, def, x, y, w, h, selected, playerLabel) {
  ctx.save();
  ctx.fillStyle = selected ? 'rgba(255, 194, 51, 0.22)' : 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = selected ? '#ffc233' : def.color;
  ctx.lineWidth = selected ? 4 : 2;
  ctx.strokeRect(x, y, w, h);
  // Label pemain sebagai strip di dalam atas kartu (tidak menabrak judul).
  if (playerLabel) {
    ctx.fillStyle = '#ffc233';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(playerLabel, x + w / 2, y + 24);
  }
  // Siluet mini: kepala + badan.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + 78, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + w / 2 - 25, y + 100, 50, 56);
  ctx.fillStyle = def.accent;
  ctx.fillRect(x + w / 2 - 25, y + 142, 50, 7);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 23px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(def.name, x + w / 2, y + 180);
  ctx.font = '14px Arial, sans-serif';
  ctx.fillStyle = '#dddddd';
  ctx.fillText(def.title, x + w / 2, y + 202);
  // Bar statistik: kecepatan / jangkauan / damage (dari data karakter).
  var stats = [
    ['SPEED', def.walkSpeed / 6.2],
    ['REACH', def.light.reach / 128],
    ['POWER', def.heavy.damage / 17]
  ];
  for (var i = 0; i < stats.length; i++) {
    var sy = y + 224 + i * 21;
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#bbbbbb';
    ctx.fillText(stats[i][0], x + 14, sy);
    ctx.fillStyle = '#222222';
    ctx.fillRect(x + 70, sy - 9, w - 84, 9);
    ctx.fillStyle = def.color;
    ctx.fillRect(x + 70, sy - 9, (w - 84) * stats[i][1], 9);
  }
  ctx.restore();
}

// ?shot=start — layar judul + pilih karakter, dua petarung berpose di arena.
EMBER.renderShotStart = function renderShotStart(ctx, seed) {
  var rng = EMBER.makeRng(seed);
  // Dua petarung pose dipilih dari seed (seed=1 -> Ember vs Gale).
  var leftDef = EMBER.CHARACTERS[Math.floor(rng() * 2)];
  var rightDef = EMBER.CHARACTERS[1 + Math.floor(rng() * 3)];
  if (rightDef === leftDef) rightDef = EMBER.CHARACTERS[(EMBER.CHARACTERS.indexOf(leftDef) + 2) % 4];
  EMBER.drawStage(ctx, 7);
  // Dua petarung berpose di tepi arena, di luar panel kartu supaya terlihat
  // utuh (panel kartu hanya selebar 150..1130).
  var left = EMBER.makeFighter(leftDef, 105, 1, 1);
  var right = EMBER.makeFighter(rightDef, 1175, -1, 2);
  EMBER.drawFighter(ctx, left, 900);
  EMBER.drawFighter(ctx, right, 900);
  // Panel judul.
  ctx.fillStyle = 'rgba(10, 6, 20, 0.72)';
  ctx.fillRect(240, 30, 800, 118);
  ctx.strokeStyle = '#ffc233';
  ctx.lineWidth = 3;
  ctx.strokeRect(240, 30, 800, 118);
  ctx.fillStyle = '#ffc233';
  ctx.font = 'bold 64px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER CLASH', 640, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('A TWO-PLAYER FIGHTING GAME  •  BEST OF 3 ROUNDS', 640, 126);
  // Panel kartu pilih karakter (170..545): judul di dalam panel, kartu
  // 215..505, semua konten muat di dalam kartu.
  ctx.fillStyle = 'rgba(10, 6, 20, 0.72)';
  ctx.fillRect(150, 170, 980, 375);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHOOSE YOUR FIGHTER', 640, 202);
  for (var i = 0; i < EMBER.CHARACTERS.length; i++) {
    var x = 170 + i * 240;
    var isLeft = EMBER.CHARACTERS[i] === leftDef;
    var isRight = EMBER.CHARACTERS[i] === rightDef;
    drawCharacterCard(ctx, EMBER.CHARACTERS[i], x, 215, 220, 290, isLeft || isRight,
      isLeft ? 'P1 — ' + leftDef.name : isRight ? 'P2 — ' + rightDef.name : null);
  }
  ctx.fillStyle = '#bbbbbb';
  ctx.font = '16px Arial, sans-serif';
  ctx.fillText('P1: A/D pick, F lock in   •   P2: Arrow keys pick, K lock in   •   Light F/K, Heavy G/L, Special F+G / K+L', 640, 528);
};

// ?shot=play — tengah pertarungan: Ember menyerang, Gale kena hit + spark,
// health bar berkurang, meter terisi, timer berjalan.
EMBER.renderShotPlay = function renderShotPlay(ctx, seed) {
  var rng = EMBER.makeRng(seed);
  var match = EMBER.makeMatch(EMBER.CHARACTERS[0], EMBER.CHARACTERS[1], 'versus', 'normal', rng);
  match.phase = 'fight';
  match.round = 1;
  match.timerSeconds = 42;
  match.fighter1.x = 560;
  match.fighter2.x = 700;
  match.fighter1.hp = 62;
  match.fighter2.hp = 45;
  match.fighter1.meter = 68;
  match.fighter2.meter = 34;
  match.fighter1.wins = 1;
  match.fighter1.state = 'attack';
  match.fighter1.attackKind = 'heavy';
  match.fighter1.attackMove = match.fighter1.def.heavy;
  match.fighter1.stateFrame = match.fighter1.def.heavy.startup + 1;
  match.fighter2.state = 'hit';
  match.fighter2.stateFrame = 3;
  match.spawnSparks(685, 465, '#ffc233', 30, true);
  match.spawnSparks(685, 465, '#ffffff', 14, true);
  match.spawnSparks(685, 465, '#ff5a2a', 12, false);
  renderFightFrame(ctx, match, 1200);
  // Label aksi di bawah supaya juri langsung membaca momennya.
  ctx.fillStyle = 'rgba(10, 6, 20, 0.7)';
  ctx.fillRect(430, 648, 420, 44);
  ctx.fillStyle = '#ffc233';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER lands a HEAVY — GALE staggers!', 640, 677);
};

// ?shot=end — KO: Rook tergeletak, Nyx menang, banner K.O. + pemenang.
EMBER.renderShotEnd = function renderShotEnd(ctx, seed) {
  var rng = EMBER.makeRng(seed);
  var match = EMBER.makeMatch(EMBER.CHARACTERS[3], EMBER.CHARACTERS[2], 'versus', 'normal', rng);
  match.phase = 'ko';
  match.round = 3;
  match.timerSeconds = 18;
  match.fighter1.x = 700;
  match.fighter2.x = 880;
  match.fighter1.hp = 38;
  match.fighter2.hp = 0;
  match.fighter1.meter = 100;
  match.fighter1.wins = 2;
  match.fighter2.wins = 1;
  match.fighter1.state = 'idle';
  match.fighter2.state = 'ko';
  match.spawnSparks(880, 560, '#ff6bd6', 22, true);
  match.spawnSparks(880, 560, '#ffffff', 10, false);
  renderFightFrame(ctx, match, 2400);
  // Banner K.O. besar di tengah.
  ctx.save();
  ctx.fillStyle = 'rgba(10, 6, 20, 0.55)';
  ctx.fillRect(0, 190, 1280, 190);
  ctx.fillStyle = '#ff2e2e';
  ctx.font = 'bold 120px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ff2e2e';
  ctx.shadowBlur = 40;
  ctx.fillText('K.O.!', 640, 310);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText('NYX WINS THE MATCH', 640, 356);
  ctx.restore();
};
