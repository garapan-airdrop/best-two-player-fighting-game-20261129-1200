// Ember Clash — world.js
// Pertandingan: best-of-3, timer 60 detik, ronde (intro → fight → KO →
// jeda → ronde berikut / layar menang). Menangani hitstop, screen shake,
// slow-mo KO, partikel spark, dan skor ronde kedua pemain.
'use strict';

var EMBER = EMBER || {};

EMBER.makeMatch = function makeMatch(def1, def2, mode, aiLevel, rng) {
  var m = {
    mode: mode, // 'versus' (2 pemain) atau 'cpu'
    aiLevel: aiLevel || 'normal',
    rng: rng,
    fighter1: EMBER.makeFighter(def1, 420, 1, 1),
    fighter2: EMBER.makeFighter(def2, 860, -1, 2),
    ai: null,
    phase: 'intro', // intro | fight | ko | roundEnd | matchEnd
    phaseFrame: 0,
    round: 1,
    timer: EMBER.ROUND_TIME * 60,
    timerSeconds: EMBER.ROUND_TIME,
    hitstop: 0,
    shake: 0,
    slowmo: 0,
    timeScale: 1,
    winner: null,
    loser: null,
    sparks: [],
    frame: 0
  };
  if (mode === 'cpu') m.ai = EMBER.makeAi(aiLevel || 'normal', rng);

  m.startRound = function startRound() {
    m.fighter1.resetRound(420, 1);
    m.fighter2.resetRound(860, -1);
    m.phase = 'intro';
    m.phaseFrame = 0;
    m.timer = EMBER.ROUND_TIME * 60;
    m.timerSeconds = EMBER.ROUND_TIME;
    m.hitstop = 0;
    m.shake = 0;
    m.slowmo = 0;
    m.timeScale = 1;
    m.winner = null;
    m.loser = null;
    m.sparks = [];
  };

  // Partikel spark di titik hit: dipakai render.js.
  m.spawnSparks = function spawnSparks(x, y, color, count, big) {
    for (var i = 0; i < count; i++) {
      var angle = m.rng() * Math.PI * 2;
      var speed = (big ? 7 : 4) * (0.4 + m.rng());
      m.sparks.push({
        x: x, y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        life: 14 + Math.floor(m.rng() * 10),
        maxLife: 24,
        color: color,
        size: big ? 5 : 3
      });
    }
  };

  m.updateSparks = function updateSparks() {
    for (var i = m.sparks.length - 1; i >= 0; i--) {
      var s = m.sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.25;
      s.life--;
      if (s.life <= 0) m.sparks.splice(i, 1);
    }
  };

  // Resolusi serangan kedua petarung sesudah update. Mengatur hitstop,
  // shake, dan spark. Mengembalikan true bila ada yang KO.
  m.resolveHits = function resolveHits(audio) {
    var f1 = m.fighter1;
    var f2 = m.fighter2;
    var hits = [];
    var koHits = [];
    var h1 = f1.checkHit(f2);
    if (h1) hits.push({ attacker: f1, defender: f2, hit: h1 });
    var h2 = f2.checkHit(f1);
    if (h2) hits.push({ attacker: f2, defender: f1, hit: h2 });
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      var result = h.defender.takeHit(h.hit.move, h.attacker, audio);
      var cx = h.hit.box.x + h.hit.box.w / 2;
      var cy = h.hit.box.y + h.hit.box.h / 2;
      var big = h.hit.kind !== 'light';
      m.spawnSparks(cx, cy, result.blocked ? '#9adcff' : h.attacker.def.accent, big ? 16 : 10, big);
      m.hitstop = Math.max(m.hitstop, h.hit.move.hitstop);
      if (big) m.shake = Math.max(m.shake, h.hit.kind === 'special' ? 10 : 6);
      if (h.defender.hp <= 0) {
        koHits.push(h);
      }
    }
    if (koHits.length === 2) {
      // Double KO di frame yang sama: ronde seri, tidak ada yang dapat poin.
      m.winner = null;
      m.loser = null;
      m.phase = 'roundEnd';
      m.phaseFrame = 0;
      m.slowmo = 50;
      m.shake = 14;
    } else if (koHits.length === 1) {
      var kh = koHits[0];
      m.winner = kh.attacker;
      m.loser = kh.defender;
      m.phase = 'ko';
      m.phaseFrame = 0;
      m.slowmo = 70;
      m.shake = 14;
      m.spawnSparks(kh.hit.box.x + kh.hit.box.w / 2, kh.hit.box.y + kh.hit.box.h / 2, '#ffffff', 30, true);
    }
    return m.phase === 'ko';
  };

  m.endRoundByTimeout = function endRoundByTimeout() {
    var f1 = m.fighter1;
    var f2 = m.fighter2;
    if (f1.hp === f2.hp) {
      // Seri: tidak ada yang dapat poin, ronde diulang.
      m.phase = 'roundEnd';
      m.phaseFrame = 0;
      m.winner = null;
      return;
    }
    m.winner = f1.hp > f2.hp ? f1 : f2;
    m.loser = f1.hp > f2.hp ? f2 : f1;
    m.loser.state = 'ko';
    m.loser.stateFrame = 0;
    m.phase = 'ko';
    m.phaseFrame = 0;
    m.slowmo = 50;
  };

  // Satu tick pertandingan. cmd1/cmd2: perintah pemain (cmd2 diabaikan di mode cpu).
  m.update = function update(cmd1, cmd2, audio) {
    m.frame++;
    if (m.phaseFrame < 100000) m.phaseFrame++;

    if (m.hitstop > 0) {
      m.hitstop--;
      m.updateSparks();
      return;
    }
    m.timeScale = m.slowmo > 0 ? 0.3 : 1;
    if (m.slowmo > 0) m.slowmo--;

    if (m.phase === 'intro') {
      if (m.phaseFrame === 1 && audio) audio.roundStart();
      if (m.phaseFrame > 90) { m.phase = 'fight'; m.phaseFrame = 0; }
      m.updateSparks();
      return;
    }

    if (m.phase === 'ko') {
      m.fighter1.update({ move: 0, jump: false, block: false, light: false, heavy: false, special: false }, m.fighter2, null);
      m.fighter2.update({ move: 0, jump: false, block: false, light: false, heavy: false, special: false }, m.fighter1, null);
      m.updateSparks();
      if (m.phaseFrame > 110) {
        m.winner.wins++;
        if (m.winner.wins >= EMBER.ROUNDS_TO_WIN) {
          m.phase = 'matchEnd';
        } else {
          m.round++;
          m.startRound();
        }
        m.phaseFrame = 0;
      }
      return;
    }

    if (m.phase === 'roundEnd') {
      if (m.phaseFrame > 110) { m.round++; m.startRound(); }
      m.updateSparks();
      return;
    }

    if (m.phase === 'matchEnd') {
      m.updateSparks();
      return;
    }

    // Fase fight.
    if (m.timer > 0) {
      m.timer--;
      m.timerSeconds = Math.ceil(m.timer / 60);
    }
    var effectiveCmd2 = cmd2;
    if (m.mode === 'cpu' && m.ai) {
      effectiveCmd2 = m.ai.decide(m.fighter2, m.fighter1, m.frame);
    }
    m.fighter1.update(cmd1, m.fighter2, audio);
    m.fighter2.update(effectiveCmd2, m.fighter1, audio);

    // Dorong petarung supaya tidak saling tumpang tindih.
    var minGap = (m.fighter1.def.width + m.fighter2.def.width) / 2 - 6;
    var gap = m.fighter2.x - m.fighter1.x;
    if (Math.abs(gap) < minGap) {
      var push = (minGap - Math.abs(gap)) / 2;
      var dir = gap >= 0 ? 1 : -1;
      m.fighter1.x = Math.max(EMBER.ARENA_LEFT, m.fighter1.x - push * dir);
      m.fighter2.x = Math.min(EMBER.ARENA_RIGHT, m.fighter2.x + push * dir);
    }

    m.resolveHits(audio);
    m.updateSparks();
    if (m.shake > 0) m.shake--;
    if (m.timer <= 0 && m.phase === 'fight') m.endRoundByTimeout();
  };

  return m;
};
