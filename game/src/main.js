// Ember Clash — main.js
// Titik masuk game: loop 60fps, mesin layar (title → pilih mode & karakter
// → bertarung → pemenang), wiring input keyboard/mouse, dan mode shot
// (?shot=start|play|end) yang merender adegan panggung untuk screenshot.
'use strict';

(function main() {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var audio = EMBER.makeAudio();
  var rng = EMBER.makeRng(20261129);

  // ---- mode shot: render adegan panggung, tanpa gameplay ----
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  var seed = parseInt(params.get('seed') || '1', 10) || 1;
  if (shot === 'start' || shot === 'play' || shot === 'end') {
    var renderShot = shot === 'start' ? EMBER.renderShotStart :
      shot === 'play' ? EMBER.renderShotPlay : EMBER.renderShotEnd;
    var shotTime = shot === 'start' ? 900 : shot === 'play' ? 1200 : 2400;
    void shotTime;
    (function shotLoop() {
      ctx.save();
      ctx.clearRect(0, 0, EMBER.CANVAS_W, EMBER.CANVAS_H);
      renderShot(ctx, seed);
      ctx.restore();
      window.requestAnimationFrame(shotLoop);
    })();
    return;
  }

  // ---- status layar ----
  var screen = 'title'; // title | select | fight | end
  var mode = 'versus';
  var aiLevel = 'normal';
  var p1Pick = 0;
  var p2Pick = 1;
  var p1Locked = false;
  var p2Locked = false;
  var match = null;
  var lastTime = 0;
  var accumulator = 0;
  var buttons = [ // tombol layar judul (diisi ulang tiap layar; nilai awal
    { x: 340, y: 330, w: 600, h: 66, action: 'versus' }, // supaya frame pertama
    { x: 340, y: 408, w: 600, h: 66, action: 'cpu-easy' }, // sudah bisa digambar
    { x: 340, y: 486, w: 600, h: 66, action: 'cpu-normal' }, // sebelum update
    { x: 340, y: 564, w: 600, h: 66, action: 'cpu-hard' } // pertama berjalan
  ];

  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
    if (e.code === 'KeyM') audio.toggleMute();
    EMBER.Input.onKeyDown(e.code);
    audio.unlock();
  });
  window.addEventListener('keyup', function (e) { EMBER.Input.onKeyUp(e.code); });
  canvas.addEventListener('mousedown', function (e) {
    var rect = canvas.getBoundingClientRect();
    EMBER.Input.mouseX = (e.clientX - rect.left) * (EMBER.CANVAS_W / rect.width);
    EMBER.Input.mouseY = (e.clientY - rect.top) * (EMBER.CANVAS_H / rect.height);
    EMBER.Input.mouseClicked = true;
    audio.unlock();
  });

  function clickedButton() {
    if (!EMBER.Input.mouseClicked) return null;
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      if (EMBER.Input.mouseX >= b.x && EMBER.Input.mouseX <= b.x + b.w &&
        EMBER.Input.mouseY >= b.y && EMBER.Input.mouseY <= b.y + b.h) return b.action;
    }
    return null;
  }

  function startMatch() {
    match = EMBER.makeMatch(EMBER.CHARACTERS[p1Pick], EMBER.CHARACTERS[p2Pick], mode, aiLevel, EMBER.makeRng((seed * 7919 + p1Pick * 131 + p2Pick * 17) >>> 0));
    screen = 'fight';
  }

  // ---- layar judul ----
  function drawButton(b, label, sub) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#ffc233';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, b.x + b.w / 2, b.y + 34);
    if (sub) {
      ctx.font = '15px Arial, sans-serif';
      ctx.fillStyle = '#cccccc';
      ctx.fillText(sub, b.x + b.w / 2, b.y + 58);
    }
  }

  function updateTitle() {
    buttons = [
      { x: 340, y: 330, w: 600, h: 66, action: 'versus' },
      { x: 340, y: 408, w: 600, h: 66, action: 'cpu-easy' },
      { x: 340, y: 486, w: 600, h: 66, action: 'cpu-normal' },
      { x: 340, y: 564, w: 600, h: 66, action: 'cpu-hard' }
    ];
    var action = clickedButton();
    if (EMBER.Input.wasPressed('Digit1') || action === 'versus') { mode = 'versus'; screen = 'select'; p1Locked = false; p2Locked = false; audio.select(); }
    if (EMBER.Input.wasPressed('Digit2') || action === 'cpu-easy') { mode = 'cpu'; aiLevel = 'easy'; screen = 'select'; p1Locked = false; p2Locked = false; audio.select(); }
    if (EMBER.Input.wasPressed('Digit3') || action === 'cpu-normal') { mode = 'cpu'; aiLevel = 'normal'; screen = 'select'; p1Locked = false; p2Locked = false; audio.select(); }
    if (EMBER.Input.wasPressed('Digit4') || action === 'cpu-hard') { mode = 'cpu'; aiLevel = 'hard'; screen = 'select'; p1Locked = false; p2Locked = false; audio.select(); }
    if (EMBER.Input.wasPressed('Enter')) { mode = 'versus'; screen = 'select'; p1Locked = false; p2Locked = false; audio.select(); }
  }

  function drawTitle(timeMs) {
    EMBER.drawStage(ctx, 7);
    var ember = EMBER.makeFighter(EMBER.CHARACTERS[0], 300, 1, 1);
    var nyx = EMBER.makeFighter(EMBER.CHARACTERS[3], 980, -1, 2);
    EMBER.drawFighter(ctx, ember, timeMs);
    EMBER.drawFighter(ctx, nyx, timeMs);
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
    drawButton(buttons[0], '1 — VERSUS  (2 PLAYERS)', 'Same keyboard: P1 WASD + F/G, P2 Arrows + K/L');
    drawButton(buttons[1], '2 — VS CPU: EASY', 'A slow, forgiving opponent');
    drawButton(buttons[2], '3 — VS CPU: NORMAL', 'A fair fight');
    drawButton(buttons[3], '4 — VS CPU: HARD', 'Reads your moves — good luck');
    ctx.fillStyle = '#bbbbbb';
    ctx.font = '15px Arial, sans-serif';
    ctx.fillText('Light = F / K    Heavy = G / L    Special = F+G / K+L    Block = hold S / Down    Dash = double-tap forward    M = mute', 640, 668);
  }

  // ---- layar pilih karakter ----
  function updateSelect() {
    buttons = [{ x: 490, y: 620, w: 300, h: 56, action: 'fight' }];
    if (!p1Locked) {
      if (EMBER.Input.wasPressed('KeyA')) { p1Pick = (p1Pick + 3) % 4; audio.move(); }
      if (EMBER.Input.wasPressed('KeyD')) { p1Pick = (p1Pick + 1) % 4; audio.move(); }
      if (EMBER.Input.wasPressed('KeyF') || EMBER.Input.wasPressed('Enter')) { p1Locked = true; audio.select(); }
    }
    if (mode === 'cpu') {
      if (p1Locked && !p2Locked) {
        // CPU memilih karakter acak yang berbeda dari P1.
        do { p2Pick = Math.floor(rng() * 4); } while (p2Pick === p1Pick);
        p2Locked = true;
      }
    } else if (!p2Locked) {
      if (EMBER.Input.wasPressed('ArrowLeft')) { p2Pick = (p2Pick + 3) % 4; audio.move(); }
      if (EMBER.Input.wasPressed('ArrowRight')) { p2Pick = (p2Pick + 1) % 4; audio.move(); }
      if (EMBER.Input.wasPressed('KeyK')) { p2Locked = true; audio.select(); }
    }
    // Klik kartu = pilih untuk P1 (lalu kunci dengan tombol FIGHT).
    if (EMBER.Input.mouseClicked) {
      for (var i = 0; i < 4; i++) {
        var cx = 120 + i * 268;
        if (EMBER.Input.mouseX >= cx && EMBER.Input.mouseX <= cx + 240 &&
          EMBER.Input.mouseY >= 250 && EMBER.Input.mouseY <= 486) { p1Pick = i; audio.move(); }
      }
    }
    if (p1Locked && p2Locked && (EMBER.Input.wasPressed('Enter') || clickedButton() === 'fight')) {
      audio.select();
      startMatch();
    }
    if (EMBER.Input.wasPressed('Escape')) screen = 'title';
  }

  function drawSelect() {
    EMBER.drawStage(ctx, 7);
    ctx.fillStyle = 'rgba(10, 6, 20, 0.72)';
    ctx.fillRect(90, 30, 1100, 84);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(mode === 'cpu' ? 'CHOOSE YOUR FIGHTER — VS CPU (' + aiLevel.toUpperCase() + ')' : 'CHOOSE YOUR FIGHTERS', 640, 82);
    ctx.font = '17px Arial, sans-serif';
    ctx.fillStyle = '#cccccc';
    ctx.fillText('P1: A/D to pick, F to lock in' + (mode === 'cpu' ? '  •  CPU picks at random' : '   •   P2: Arrow keys to pick, K to lock in'), 640, 104);
    for (var i = 0; i < 4; i++) {
      var x = 120 + i * 268;
      var selected = i === p1Pick || i === p2Pick;
      var label = i === p1Pick && i === p2Pick ? 'P1 + P2' : i === p1Pick ? 'P1' + (p1Locked ? ' ✓' : '') : i === p2Pick ? (mode === 'cpu' ? 'CPU' : 'P2') + (p2Locked ? ' ✓' : '') : null;
      drawSelectCard(ctx, EMBER.CHARACTERS[i], x, 250, 240, 236, selected, label);
    }
    // Deskripsi petarung P1 yang dipilih.
    var picked = EMBER.CHARACTERS[p1Pick];
    ctx.fillStyle = 'rgba(10, 6, 20, 0.72)';
    ctx.fillRect(340, 510, 600, 92);
    ctx.fillStyle = picked.accent;
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(picked.name + ' — ' + picked.title, 640, 542);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px Arial, sans-serif';
    ctx.fillText(picked.blurb, 640, 570);
    ctx.fillStyle = '#bbbbbb';
    ctx.font = '15px Arial, sans-serif';
    ctx.fillText('Special: ' + picked.special.name + '  •  Costs 50 meter', 640, 592);
    if (p1Locked && p2Locked) drawButton(buttons[0], 'FIGHT!', 'Press Enter or click');
    else {
      ctx.fillStyle = '#bbbbbb';
      ctx.font = '17px Arial, sans-serif';
      ctx.fillText(p1Locked ? 'Waiting for P2…' : 'Pick your fighter, then press F to lock in.  Esc = back.', 640, 648);
    }
  }

  // Kartu karakter (versi layar pilih; label P1/P2 di atas kartu).
  function drawSelectCard(ctx2, def, x, y, w, h, selected, playerLabel) {
    ctx2.save();
    ctx2.fillStyle = selected ? 'rgba(255, 194, 51, 0.22)' : 'rgba(0, 0, 0, 0.45)';
    ctx2.fillRect(x, y, w, h);
    ctx2.strokeStyle = selected ? '#ffc233' : def.color;
    ctx2.lineWidth = selected ? 4 : 2;
    ctx2.strokeRect(x, y, w, h);
    ctx2.fillStyle = def.color;
    ctx2.beginPath();
    ctx2.arc(x + w / 2, y + 62, 22, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillRect(x + w / 2 - 26, y + 86, 52, 64);
    ctx2.fillStyle = def.accent;
    ctx2.fillRect(x + w / 2 - 26, y + 132, 52, 8);
    ctx2.fillStyle = '#ffffff';
    ctx2.font = 'bold 24px Arial, sans-serif';
    ctx2.textAlign = 'center';
    ctx2.fillText(def.name, x + w / 2, y + 178);
    ctx2.font = '15px Arial, sans-serif';
    ctx2.fillStyle = '#dddddd';
    ctx2.fillText(def.title, x + w / 2, y + 202);
    if (playerLabel) {
      ctx2.fillStyle = '#ffc233';
      ctx2.font = 'bold 18px Arial, sans-serif';
      ctx2.fillText(playerLabel, x + w / 2, y - 12);
    }
    ctx2.restore();
  }

  // ---- pertarungan ----
  function updateFight() {
    var cmd1 = EMBER.readPlayerInput(EMBER.KEYS.p1, EMBER.Input);
    var cmd2 = EMBER.readPlayerInput(EMBER.KEYS.p2, EMBER.Input);
    match.update(cmd1, cmd2, audio);
    if (match.phase === 'matchEnd' && (EMBER.Input.wasPressed('Enter') || EMBER.Input.anyPressed() && match.phaseFrame > 120)) {
      screen = 'end';
    }
    if (EMBER.Input.wasPressed('Escape')) { screen = 'title'; match = null; }
  }

  function drawFight(timeMs) {
    var shakeX = 0;
    var shakeY = 0;
    if (match.shake > 0) {
      shakeX = (Math.random() - 0.5) * match.shake;
      shakeY = (Math.random() - 0.5) * match.shake;
    }
    ctx.save();
    ctx.translate(shakeX, shakeY);
    EMBER.drawStage(ctx, 7);
    EMBER.drawFighter(ctx, match.fighter1, timeMs);
    EMBER.drawFighter(ctx, match.fighter2, timeMs);
    EMBER.drawSparks(ctx, match.sparks);
    EMBER.drawHud(ctx, match);
    ctx.restore();

    // Teks fase: intro, KO, seri, pemenang ronde.
    ctx.textAlign = 'center';
    if (match.phase === 'intro') {
      ctx.fillStyle = 'rgba(10, 6, 20, 0.5)';
      ctx.fillRect(0, 250, 1280, 120);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 54px Arial, sans-serif';
      ctx.fillText('ROUND ' + match.round, 640, 310);
      ctx.fillStyle = '#ffc233';
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.fillText(match.fighter1.name + '  VS  ' + match.fighter2.name, 640, 350);
    } else if (match.phase === 'ko') {
      ctx.fillStyle = 'rgba(10, 6, 20, 0.45)';
      ctx.fillRect(0, 220, 1280, 150);
      ctx.fillStyle = '#ff2e2e';
      ctx.font = 'bold 96px Arial, sans-serif';
      ctx.shadowColor = '#ff2e2e';
      ctx.shadowBlur = 30;
      ctx.fillText('K.O.!', 640, 320);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.fillText(match.winner.name + ' TAKES ROUND ' + match.round, 640, 356);
    } else if (match.phase === 'roundEnd') {
      ctx.fillStyle = 'rgba(10, 6, 20, 0.5)';
      ctx.fillRect(0, 250, 1280, 110);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 54px Arial, sans-serif';
      ctx.fillText('DRAW — NO POINT', 640, 318);
    }
    // Petunjuk kontrol kecil di bawah.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.font = '14px Arial, sans-serif';
    ctx.fillText('P1: A/D move · W jump · S block · F light · G heavy · F+G special      P2: Arrows · K light · L heavy · K+L special      Esc: quit', 640, 706);
  }

  // ---- layar akhir pertandingan ----
  function updateEnd() {
    if (EMBER.Input.wasPressed('Enter')) {
      p1Pick = EMBER.CHARACTERS.indexOf(match.fighter1.def);
      p2Pick = EMBER.CHARACTERS.indexOf(match.fighter2.def);
      startMatch();
    }
    if (EMBER.Input.wasPressed('Escape')) screen = 'title';
  }

  function drawEnd() {
    EMBER.drawStage(ctx, 7);
    var winner = match.winner;
    var winFighter = EMBER.makeFighter(winner.def, 640, 1, winner.side);
    EMBER.drawFighter(ctx, winFighter, 2000);
    ctx.fillStyle = 'rgba(10, 6, 20, 0.72)';
    ctx.fillRect(240, 90, 800, 150);
    ctx.strokeStyle = '#ffc233';
    ctx.lineWidth = 3;
    ctx.strokeRect(240, 90, 800, 150);
    ctx.fillStyle = '#ffc233';
    ctx.font = 'bold 56px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(winner.name + ' WINS!', 640, 160);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px Arial, sans-serif';
    var score = match.fighter1.wins + ' — ' + match.fighter2.wins;
    ctx.fillText(match.fighter1.name + ' ' + score + ' ' + match.fighter2.name, 640, 200);
    ctx.font = '17px Arial, sans-serif';
    ctx.fillStyle = '#cccccc';
    ctx.fillText('Press Enter for a rematch — or Esc for the title screen.', 640, 224);
  }

  // ---- loop utama: fixed timestep 60fps, render tiap frame ----
  function loop(timeMs) {
    window.requestAnimationFrame(loop);
    if (!lastTime) lastTime = timeMs;
    var dt = Math.min(100, timeMs - lastTime);
    lastTime = timeMs;
    accumulator += dt;
    var step = 1000 / 60;
    var guard = 0;
    while (accumulator >= step && guard < 5) {
      accumulator -= step;
      guard++;
      if (screen === 'title') updateTitle();
      else if (screen === 'select') updateSelect();
      else if (screen === 'fight' && match) updateFight();
      else if (screen === 'end' && match) updateEnd();
      EMBER.Input.endFrame();
    }
    ctx.clearRect(0, 0, EMBER.CANVAS_W, EMBER.CANVAS_H);
    if (screen === 'title') drawTitle(timeMs);
    else if (screen === 'select') drawSelect();
    else if (screen === 'fight' && match) drawFight(timeMs);
    else if (screen === 'end' && match) drawEnd();
  }

  window.requestAnimationFrame(loop);
})();
