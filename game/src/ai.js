// Ember Clash — ai.js
// Lawan CPU: tiga level kesulitan yang benar-benar berbeda perilakunya.
// Easy: lamban bereaksi, jarang block, sering diam. Normal: mendekat,
// menyerang dalam jangkauan, block kadang-kadang. Hard: menjaga jarak ideal,
// menghukum whiff, block dan dash tepat waktu, memakai spesial saat meter penuh.
'use strict';

var EMBER = EMBER || {};

// Profil tiap level: seberapa sering AI "berpikir" (reactionFrames),
// seberapa agresif, dan seberapa sering block / pakai spesial.
EMBER.AI_LEVELS = {
  easy:   { label: 'EASY',   reactionFrames: 26, aggression: 0.25, blockChance: 0.10, specialChance: 0.15, mistake: 0.35 },
  normal: { label: 'NORMAL', reactionFrames: 14, aggression: 0.55, blockChance: 0.30, specialChance: 0.35, mistake: 0.15 },
  hard:   { label: 'HARD',   reactionFrames: 7,  aggression: 0.85, blockChance: 0.55, specialChance: 0.60, mistake: 0.04 }
};

EMBER.makeAi = function makeAi(levelId, rng) {
  var profile = EMBER.AI_LEVELS[levelId] || EMBER.AI_LEVELS.normal;
  var ai = {
    levelId: levelId,
    profile: profile,
    thinkFrame: 0,
    plan: { move: 0, jump: false, block: false, light: false, heavy: false, special: false },
    blockUntil: 0
  };

  // Hitung perintah untuk frame ini. Dipanggil tiap tick; rencana hanya
  // diperbarui tiap reactionFrames supaya AI terasa punya waktu reaksi.
  ai.decide = function decide(me, foe, frame) {
    var cmd = { move: 0, jump: false, block: false, light: false, heavy: false, special: false };
    if (me.state === 'ko' || foe.state === 'ko') return cmd;
    if (me.isBusy()) return cmd;

    if (frame - ai.thinkFrame < profile.reactionFrames) {
      // Pertahankan rencana lama, tapi block yang dijadwalkan tetap jalan.
      cmd.move = ai.plan.move;
      cmd.block = frame < ai.blockUntil;
      return cmd;
    }
    ai.thinkFrame = frame;

    var dist = Math.abs(foe.x - me.x);
    var toward = foe.x > me.x ? 1 : -1;
    var lightReach = me.def.light.reach;
    var heavyReach = me.def.heavy.reach;
    var foeAttacking = foe.state === 'attack';
    var foeStartup = foe.state === 'attack' && foe.stateFrame <= (foe.attackMove ? foe.attackMove.startup : 99);

    // Salah langkah acak (lebih sering di Easy): diam atau jalan menjauh.
    if (rng() < profile.mistake) {
      ai.plan = { move: rng() < 0.5 ? 0 : -toward, jump: false, block: false, light: false, heavy: false, special: false };
      return ai.plan;
    }

    // Lawan sedang wind-up serangan dan kita dekat: coba block.
    if (foeAttacking && foeStartup && dist < heavyReach + 30 && rng() < profile.blockChance + 0.3) {
      ai.blockUntil = frame + 18;
      ai.plan = { move: 0, jump: false, block: true, light: false, heavy: false, special: false };
      return ai.plan;
    }

    // Whiff punish (terutama Hard): lawan selesai menyerang tanpa kena dan
    // kita dalam jangkauan — balas dengan heavy.
    var foeWhiffed = foeAttacking && foe.attackMove &&
      foe.stateFrame > foe.attackMove.startup + foe.attackMove.active && !foe.attackHasHit;
    if (foeWhiffed && dist <= heavyReach && rng() < profile.aggression) {
      ai.plan = { move: 0, jump: false, block: false, light: false, heavy: true, special: false };
      return ai.plan;
    }

    // Dalam jangkauan: serang. Spesial kalau meter cukup dan lawan rentan.
    if (dist <= lightReach) {
      if (me.meter >= EMBER.SPECIAL_COST && rng() < profile.specialChance) {
        ai.plan = { move: 0, jump: false, block: false, light: false, heavy: false, special: true };
      } else if (dist <= heavyReach * 0.6 && rng() < profile.aggression) {
        ai.plan = { move: 0, jump: false, block: false, light: false, heavy: true, special: false };
      } else {
        ai.plan = { move: 0, jump: false, block: false, light: true, heavy: false, special: false };
      }
      return ai.plan;
    }

    // Di luar jangkauan: mendekat; kadang lompat masuk (Hard lebih sering).
    var wantJump = dist > 320 && rng() < profile.aggression * 0.4;
    ai.plan = {
      move: toward,
      jump: wantJump,
      block: false,
      light: false,
      heavy: false,
      special: false
    };
    // Kalau meter penuh dan jarak menengah: spesial jarak jauh (Nyx).
    if (me.meter >= EMBER.SPECIAL_COST && dist < me.def.special.reach + 40 && rng() < profile.specialChance) {
      ai.plan.special = true;
      ai.plan.move = 0;
    }
    return ai.plan;
  };

  return ai;
};
