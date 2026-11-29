// Ember Clash — fighter.js
// Satu petarung: posisi, fisika, state machine (idle/walk/jump/attack/block/
// hit/ko), serangan light/heavy/special dengan startup–active–recovery,
// block + chip damage, meter + comeback, dash, dan deteksi hit antar petarung.
'use strict';

var EMBER = EMBER || {};

// Frame data satu serangan: startup (belum bisa kena), active (kotak serang
// hidup), recovery (tidak bisa bergerak). damage, reach, knockback, hitstop.
function makeAttackBox(fighter, move) {
  var dir = fighter.facing;
  return {
    x: dir > 0 ? fighter.x : fighter.x - move.reach,
    y: fighter.y - fighter.def.height - 18,
    w: move.reach,
    h: 52
  };
}

// Apakah kotak serang a menyentuh badan b (kotak badan b)?
function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

EMBER.makeFighter = function makeFighter(def, x, facing, side) {
  var f = {
    def: def,
    name: def.name,
    x: x,
    y: EMBER.GROUND_Y,
    vx: 0,
    vy: 0,
    facing: facing,
    side: side, // 1 = kiri (P1), 2 = kanan (P2)
    hp: EMBER.MAX_HP,
    meter: 0,
    wins: 0,
    state: 'idle',
    stateFrame: 0,
    attackKind: null,
    attackMove: null,
    attackHasHit: false,
    blocking: false,
    onGround: true,
    dashCooldown: 0,
    dashDirection: 0,
    dashFramesLeft: 0,
    lastTapFrame: -1000,
    lastTapDir: 0,
    prevMove: 0,
    frame: 0 // frame global petarung, dipakai animasi idle
  };

  f.bodyBox = function bodyBox() {
    return { x: f.x - f.def.width / 2, y: f.y - f.def.height, w: f.def.width, h: f.def.height };
  };

  f.isBusy = function isBusy() {
    return f.state === 'attack' || f.state === 'hit' || f.state === 'ko';
  };

  f.isVulnerable = function isVulnerable() {
    return f.state !== 'ko';
  };

  // Memulai serangan; false bila sedang tidak bisa (sibuk / di udara untuk heavy).
  f.startAttack = function startAttack(kind, audio) {
    if (f.state === 'ko' || f.state === 'attack' || f.state === 'hit') return false;
    var move = kind === 'light' ? f.def.light : kind === 'heavy' ? f.def.heavy : f.def.special;
    if (kind === 'special') {
      if (f.meter < EMBER.SPECIAL_COST) return false;
      f.meter -= EMBER.SPECIAL_COST;
    }
    f.state = 'attack';
    f.stateFrame = 0;
    f.attackKind = kind;
    f.attackMove = move;
    f.attackHasHit = false;
    f.vx = 0;
    if (audio) {
      if (kind === 'special') audio.special();
      else audio.swing();
    }
    return true;
  };

  // Meter naik saat menyerang/mengenai/dipukul; di bawah 30% HP naik 2x.
  f.gainMeter = function gainMeter(amount) {
    var mult = f.hp <= EMBER.COMEBACK_HP ? EMBER.COMEBACK_METER_MULT : 1;
    f.meter = Math.min(EMBER.MAX_METER, f.meter + amount * mult);
  };

  // Menerima serangan: block mengurangi jadi chip damage, sisanya full.
  // Mengembalikan { blocked, damage } untuk efek (spark/shake/suara).
  f.takeHit = function takeHit(move, attacker, audio) {
    if (f.state === 'ko') return { blocked: false, damage: 0 };
    var blocked = f.blocking && f.onGround && f.facing !== attacker.facing;
    var damage = blocked ? Math.max(1, Math.round(move.damage * EMBER.CHIP_FRACTION)) : move.damage;
    f.hp = Math.max(0, f.hp - damage);
    f.gainMeter(blocked ? 6 : 4);
    attacker.gainMeter(blocked ? 3 : 8);
    if (f.hp <= 0) {
      f.state = 'ko';
      f.stateFrame = 0;
      f.vx = attacker.facing * 4;
      f.vy = -6;
      if (audio) audio.ko();
    } else if (blocked) {
      f.state = 'hit';
      f.stateFrame = 0;
      f.attackKind = null;
      f.vx = attacker.facing * 2;
      if (audio) audio.block();
    } else {
      f.state = 'hit';
      f.stateFrame = 0;
      f.attackKind = null;
      f.vx = attacker.facing * move.knockback * 0.7;
      f.vy = move.knockback > 10 ? -3 : 0;
      if (audio) audio.hit();
    }
    return { blocked: blocked, damage: damage };
  };

  // Satu tick logika (60 fps). cmd: hasil readPlayerInput / AI. foe: lawan.
  f.update = function update(cmd, foe, audio) {
    f.frame++;
    if (f.dashCooldown > 0) f.dashCooldown--;
    if (f.stateFrame < 100000) f.stateFrame++;

    if (f.state === 'ko') {
      f.vy += EMBER.GRAVITY;
      f.y += f.vy;
      f.x += f.vx;
      f.vx *= 0.9;
      if (f.y >= EMBER.GROUND_Y) { f.y = EMBER.GROUND_Y; f.vy = 0; }
      return;
    }

    if (f.state === 'hit') {
      // Stun singkat: 9 frame untuk semua pukulan (block lebih cepat pulih).
      var stun = f.blocking ? 7 : 9;
      if (f.stateFrame >= stun) { f.state = 'idle'; f.stateFrame = 0; f.blocking = false; }
    } else if (f.state === 'attack') {
      var total = f.attackMove.startup + f.attackMove.active + f.attackMove.recovery;
      // Gerak maju kecil saat special (Nyx melesat jauh).
      if (f.attackKind === 'special') f.x += f.facing * (f.def.id === 'nyx' ? 7 : 3);
      if (f.stateFrame >= total) {
        f.state = 'idle';
        f.stateFrame = 0;
        f.attackKind = null;
      }
    } else {
      // Idle / walk / jump / block: terima perintah.
      f.blocking = !!cmd.block && f.onGround;
      if (cmd.special) {
        f.startAttack('special', audio);
      } else if (cmd.light) {
        f.startAttack('light', audio);
      } else if (cmd.heavy) {
        f.startAttack('heavy', audio);
      } else if (cmd.jump && f.onGround) {
        f.vy = f.def.jumpVel;
        f.onGround = false;
        f.state = 'jump';
        f.stateFrame = 0;
        if (audio) audio.jump();
      } else if (cmd.move !== 0 && !f.blocking) {
        // Double-tap arah yang sama (tekan lepas tekan, bukan tahan) = dash.
        var freshPress = f.prevMove === 0;
        if (freshPress) {
          if (f.lastTapDir === cmd.move && f.frame - f.lastTapFrame < EMBER.DOUBLE_TAP_WINDOW && f.dashCooldown === 0) {
            f.dashDirection = cmd.move;
            f.dashFramesLeft = EMBER.DASH_FRAMES;
            f.dashCooldown = EMBER.DASH_COOLDOWN;
            if (audio) audio.dash();
          }
          f.lastTapFrame = f.frame;
          f.lastTapDir = cmd.move;
        }
        f.x += cmd.move * f.def.walkSpeed;
        f.state = 'walk';
        f.vx = 0;
      } else {
        f.state = f.blocking ? 'block' : 'idle';
        f.vx = 0;
      }
      f.prevMove = cmd.move;
    }

    // Fisika vertikal + batas arena.
    if (!f.onGround || f.vy !== 0) {
      f.vy += EMBER.GRAVITY;
      f.y += f.vy;
      if (f.y >= EMBER.GROUND_Y) { f.y = EMBER.GROUND_Y; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateFrame = 0; } }
    }
    if (f.dashFramesLeft > 0 && f.dashDirection !== 0) {
      f.x += f.dashDirection * EMBER.DASH_SPEED;
      f.dashFramesLeft--;
      if (f.dashFramesLeft === 0) f.dashDirection = 0;
    }
    if (f.state === 'hit' || f.state === 'ko') f.x += f.vx;
    f.x = Math.max(EMBER.ARENA_LEFT, Math.min(EMBER.ARENA_RIGHT, f.x));

    // Selalu menghadap lawan (kecuali sedang menyerang / KO).
    if (foe && f.state !== 'attack' && f.state !== 'ko') {
      f.facing = foe.x >= f.x ? 1 : -1;
    }
  };

  // Cek apakah serangan aktif frame ini mengenai lawan. Dipanggil tiap tick
  // sesudah kedua petarung update; mengembalikan info hit atau null.
  f.checkHit = function checkHit(foe) {
    if (f.state !== 'attack' || f.attackHasHit || !f.attackMove) return null;
    var inActive = f.stateFrame > f.attackMove.startup &&
      f.stateFrame <= f.attackMove.startup + f.attackMove.active;
    if (!inActive || !foe.isVulnerable()) return null;
    var box = makeAttackBox(f, f.attackMove);
    if (!boxesOverlap(box, foe.bodyBox())) return null;
    f.attackHasHit = true;
    return { move: f.attackMove, kind: f.attackKind, box: box };
  };

  // Reset untuk ronde baru (posisi, HP, meter, state).
  f.resetRound = function resetRound(x, facing) {
    f.x = x;
    f.y = EMBER.GROUND_Y;
    f.vx = 0;
    f.vy = 0;
    f.facing = facing;
    f.hp = EMBER.MAX_HP;
    f.meter = 0;
    f.state = 'idle';
    f.stateFrame = 0;
    f.attackKind = null;
    f.attackMove = null;
    f.attackHasHit = false;
    f.blocking = false;
    f.onGround = true;
    f.dashCooldown = 0;
    f.dashDirection = 0;
    f.dashFramesLeft = 0;
    f.lastTapFrame = -1000;
    f.lastTapDir = 0;
    f.prevMove = 0;
  };

  return f;
};
