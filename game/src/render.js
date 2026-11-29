// Ember Clash — render.js
// Semua gambar prosedural di canvas 2D: panggung arena, petarung vektor
// (siluet berbeda per karakter), HUD (health bar, meter, timer, pip ronde),
// spark, dan layar title / pilih karakter / menang. Tanpa aset eksternal.
'use strict';

var EMBER = EMBER || {};

// Menggambar petarung sebagai figur vektor: kepala, badan, lengan, kaki.
// Pose berubah menurut state (idle bergoyang, walk melangkah, attack
// mengayun, block berjongkok di balik lengan, hit terhuyung, ko tergeletak).
EMBER.drawFighter = function drawFighter(ctx, f, timeMs) {
  var def = f.def;
  var h = def.height;
  var w = def.width;
  var bob = f.state === 'idle' ? Math.sin(timeMs / 300 + f.side) * 3 : 0;
  var lean = 0;
  var crouch = 0;
  if (f.state === 'walk') lean = 0.12 * f.facing;
  if (f.state === 'block') { crouch = 14; lean = -0.1 * f.facing; }
  if (f.state === 'hit') lean = -0.25 * f.facing;
  if (f.state === 'attack') lean = 0.22 * f.facing;
  if (f.state === 'jump') lean = 0.08 * f.facing;

  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === 'ko') {
    // Tergeletak: gambar menyamping di tanah.
    ctx.rotate(f.facing > 0 ? -Math.PI / 2 * 0.92 : Math.PI / 2 * 0.92);
    ctx.translate(0, -10);
  } else {
    ctx.scale(f.facing, 1);
    ctx.rotate(lean);
    ctx.translate(0, -crouch + bob * 0.3);
  }

  var bodyTop = -h + bob;
  var legLen = 46;
  var armSwing = 0;
  if (f.state === 'attack' && f.attackMove) {
    var total = f.attackMove.startup + f.attackMove.active + f.attackMove.recovery;
    var p = Math.min(1, f.stateFrame / total);
    armSwing = Math.sin(p * Math.PI) * (f.attackKind === 'heavy' ? 1.5 : 1.1);
  }
  if (f.state === 'walk') armSwing = Math.sin(timeMs / 110 + f.side * 2) * 0.35;

  // Kaki (dua garis tebal, bergantian saat jalan).
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  var step = f.state === 'walk' ? Math.sin(timeMs / 110 + f.side * 2) * 16 : 0;
  ctx.beginPath();
  ctx.moveTo(-6, bodyTop + h - legLen);
  ctx.lineTo(-10 + step, 0);
  ctx.moveTo(8, bodyTop + h - legLen);
  ctx.lineTo(12 - step, 0);
  ctx.stroke();

  // Badan: bentuk berbeda per siluet.
  ctx.fillStyle = def.color;
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (def.silhouette === 'heavy') {
    // Rook: bahu lebar, badan kotak besar.
    ctx.moveTo(-w / 2 - 6, bodyTop + 18);
    ctx.lineTo(w / 2 + 6, bodyTop + 18);
    ctx.lineTo(w / 2 + 2, bodyTop + h - legLen + 4);
    ctx.lineTo(-w / 2 - 2, bodyTop + h - legLen + 4);
  } else if (def.silhouette === 'swift') {
    // Gale: badan ramping miring seperti penari.
    ctx.moveTo(-w / 2 + 4, bodyTop + 12);
    ctx.quadraticCurveTo(w / 2 + 8, bodyTop + 30, w / 2 - 2, bodyTop + h - legLen + 4);
    ctx.lineTo(-w / 2 + 2, bodyTop + h - legLen + 4);
  } else if (def.silhouette === 'tricky') {
    // Nyx: jubah meruncing ke bawah.
    ctx.moveTo(-w / 2, bodyTop + 14);
    ctx.lineTo(w / 2, bodyTop + 14);
    ctx.lineTo(w / 2 + 12, bodyTop + h - legLen + 8);
    ctx.lineTo(0, bodyTop + h - legLen - 6);
    ctx.lineTo(-w / 2 - 12, bodyTop + h - legLen + 8);
  } else {
    // Ember: badan atletis dengan sabuk.
    ctx.moveTo(-w / 2, bodyTop + 14);
    ctx.lineTo(w / 2, bodyTop + 14);
    ctx.lineTo(w / 2 - 4, bodyTop + h - legLen + 4);
    ctx.lineTo(-w / 2 + 4, bodyTop + h - legLen + 4);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sabuk / aksen dada.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-w / 2 + 2, bodyTop + h - legLen - 8, w - 4, 6);

  // Lengan: lengan depan mengayun saat menyerang (reach terlihat).
  var armLen = 34 + armSwing * 26;
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(4, bodyTop + 26);
  ctx.lineTo(14 + armLen, bodyTop + 22 - armSwing * 8);
  ctx.moveTo(-4, bodyTop + 26);
  ctx.lineTo(-14 - armSwing * 10, bodyTop + 30);
  ctx.stroke();
  // Sarung tinju / kepalan.
  ctx.fillStyle = def.accent;
  ctx.beginPath();
  ctx.arc(14 + armLen, bodyTop + 22 - armSwing * 8, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-14 - armSwing * 10, bodyTop + 30, 7, 0, Math.PI * 2);
  ctx.fill();

  // Kepala + ciri khas tiap karakter.
  var headY = bodyTop + 2;
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(2, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Mata menatap ke arah hadap.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(9, headY - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  if (def.id === 'ember') {
    // Api di kepala.
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 10);
    ctx.quadraticCurveTo(-16, headY - 30, -2, headY - 26);
    ctx.quadraticCurveTo(6, headY - 38, 10, headY - 22);
    ctx.quadraticCurveTo(16, headY - 12, 12, headY - 8);
    ctx.closePath();
    ctx.fill();
  } else if (def.id === 'gale') {
    // Ikat kepala + ekor angin.
    ctx.fillStyle = def.accent;
    ctx.fillRect(-16, headY - 12, 34, 5);
    ctx.beginPath();
    ctx.moveTo(-16, headY - 10);
    ctx.quadraticCurveTo(-34, headY - 4, -30, headY + 8);
    ctx.quadraticCurveTo(-20, headY, -16, headY - 4);
    ctx.closePath();
    ctx.fill();
  } else if (def.id === 'rook') {
    // Helm batu bertanduk.
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.arc(2, headY - 2, 18, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, headY - 12);
    ctx.lineTo(-24, headY - 26);
    ctx.lineTo(-8, headY - 16);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(18, headY - 12);
    ctx.lineTo(28, headY - 26);
    ctx.lineTo(12, headY - 16);
    ctx.closePath();
    ctx.fill();
  } else if (def.id === 'nyx') {
    // Tudung bayangan + mata bercahaya.
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.arc(2, headY - 2, 19, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineTo(2, headY - 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(9, headY - 2, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Perisai block: busur tembus pandang di depan badan.
  if (f.state === 'block' || f.blocking) {
    ctx.strokeStyle = 'rgba(154, 220, 255, 0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(w / 2 + 14, bodyTop + h / 2, 44, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  }
  ctx.restore();
};

// Panggung: langit senja, kota siluet, bulan, lantai arena dengan garis api.
EMBER.drawStage = function drawStage(ctx, rngSeed) {
  var W = EMBER.CANVAS_W;
  var H = EMBER.CANVAS_H;
  var g = ctx.createLinearGradient(0, 0, 0, EMBER.GROUND_Y);
  g.addColorStop(0, EMBER.STAGE.skyTop);
  g.addColorStop(0.55, EMBER.STAGE.skyMid);
  g.addColorStop(1, EMBER.STAGE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, EMBER.GROUND_Y + 2);

  // Bulan besar.
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(1060, 120, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 233, 176, 0.25)';
  ctx.beginPath();
  ctx.arc(1060, 120, 74, 0, Math.PI * 2);
  ctx.fill();

  // Siluet kota (deterministik dari seed panggung).
  var rng = EMBER.makeRng(rngSeed);
  ctx.fillStyle = '#170d26';
  var x = 0;
  while (x < W) {
    var bw = 46 + Math.floor(rng() * 70);
    var bh = 90 + Math.floor(rng() * 170);
    ctx.fillRect(x, EMBER.GROUND_Y - bh, bw, bh);
    // Jendela menyala.
    ctx.fillStyle = 'rgba(255, 200, 90, 0.55)';
    for (var wy = EMBER.GROUND_Y - bh + 14; wy < EMBER.GROUND_Y - 20; wy += 26) {
      for (var wx = x + 8; wx < x + bw - 10; wx += 20) {
        if (rng() < 0.4) ctx.fillRect(wx, wy, 7, 10);
      }
    }
    ctx.fillStyle = '#170d26';
    x += bw + 8;
  }

  // Obor di kedua sisi arena.
  for (var i = 0; i < 2; i++) {
    var tx = i === 0 ? 52 : W - 52;
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(tx - 5, EMBER.GROUND_Y - 96, 10, 96);
    ctx.fillStyle = '#ff8c42';
    ctx.beginPath();
    ctx.arc(tx, EMBER.GROUND_Y - 102, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffc233';
    ctx.beginPath();
    ctx.arc(tx, EMBER.GROUND_Y - 102, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lantai.
  ctx.fillStyle = EMBER.STAGE.floor;
  ctx.fillRect(0, EMBER.GROUND_Y, W, H - EMBER.GROUND_Y);
  ctx.fillStyle = EMBER.STAGE.floorLine;
  ctx.fillRect(0, EMBER.GROUND_Y, W, 4);
  ctx.fillStyle = 'rgba(255, 140, 66, 0.16)';
  ctx.fillRect(0, EMBER.GROUND_Y + 4, W, 26);
  // Garis tengah arena.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 14]);
  ctx.beginPath();
  ctx.moveTo(W / 2, EMBER.GROUND_Y + 8);
  ctx.lineTo(W / 2, H - 12);
  ctx.stroke();
  ctx.setLineDash([]);
};

// Satu health bar + meter + pip ronde. mirror=true untuk pemain kanan.
EMBER.drawPlayerHud = function drawPlayerHud(ctx, f, x, mirror) {
  var barW = 470;
  var barH = 26;
  var y = 26;
  ctx.save();
  // Nama + pip ronde.
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.textAlign = mirror ? 'right' : 'left';
  ctx.fillStyle = '#ffffff';
  var nameX = mirror ? x + barW : x;
  ctx.fillText(f.name, nameX, y + 22);
  ctx.fillStyle = f.def.accent;
  for (var i = 0; i < EMBER.ROUNDS_TO_WIN; i++) {
    var px = mirror ? x + barW - i * 26 - 14 : x + i * 26 + 8;
    ctx.beginPath();
    ctx.arc(px, y + 44, 8, 0, Math.PI * 2);
    if (i < f.wins) ctx.fill();
    else { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke(); }
  }
  // Bingkai health bar.
  var barY = y + 56;
  ctx.fillStyle = '#111111';
  ctx.fillRect(x - 3, barY - 3, barW + 6, barH + 6);
  ctx.fillStyle = '#5a1010';
  ctx.fillRect(x, barY, barW, barH);
  var hpW = Math.max(0, barW * f.hp / EMBER.MAX_HP);
  var hpGrad = ctx.createLinearGradient(x, 0, x + barW, 0);
  if (f.hp > 50) { hpGrad.addColorStop(0, '#ffe14d'); hpGrad.addColorStop(1, '#7ee081'); }
  else if (f.hp > 25) { hpGrad.addColorStop(0, '#ff9d2e'); hpGrad.addColorStop(1, '#ffc233'); }
  else { hpGrad.addColorStop(0, '#ff2e2e'); hpGrad.addColorStop(1, '#ff7a2e'); }
  // HP rendah: bar berkedip supaya bahaya terbaca sekilas.
  var pulse = f.hp <= EMBER.COMEBACK_HP && f.hp > 0 ? 0.65 + 0.35 * Math.sin(Date.now() / 130) : 1;
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = hpGrad;
  if (mirror) ctx.fillRect(x + barW - hpW, barY, hpW, barH);
  else ctx.fillRect(x, barY, hpW, barH);
  ctx.restore();
  // Meter spesial.
  var meterY = barY + barH + 8;
  ctx.fillStyle = '#111111';
  ctx.fillRect(x - 3, meterY - 3, barW + 6, 12);
  ctx.fillStyle = '#1d2f57';
  ctx.fillRect(x, meterY, barW, 6);
  var meterW = barW * f.meter / EMBER.MAX_METER;
  ctx.fillStyle = f.meter >= EMBER.SPECIAL_COST ? f.def.accent : '#4d7dd1';
  if (mirror) ctx.fillRect(x + barW - meterW, meterY, meterW, 6);
  else ctx.fillRect(x, meterY, meterW, 6);
  if (f.meter >= EMBER.SPECIAL_COST) {
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillStyle = f.def.accent;
    ctx.fillText('SPECIAL READY — ' + f.def.special.name.toUpperCase(), nameX, meterY + 26);
  }
  // Label comeback saat HP rendah.
  if (f.hp <= EMBER.COMEBACK_HP && f.hp > 0) {
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillStyle = '#ff6b6b';
    ctx.fillText('COMEBACK x2 METER', nameX, meterY + 46);
  }
  ctx.restore();
};

// HUD lengkap pertarungan: dua health bar + timer di tengah.
EMBER.drawHud = function drawHud(ctx, match) {
  EMBER.drawPlayerHud(ctx, match.fighter1, 40, false);
  EMBER.drawPlayerHud(ctx, match.fighter2, EMBER.CANVAS_W - 40 - 470, true);
  // Timer bundar di tengah.
  ctx.save();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.arc(EMBER.CANVAS_W / 2, 66, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffc233';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(match.timerSeconds), EMBER.CANVAS_W / 2, 68);
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillText('ROUND ' + match.round, EMBER.CANVAS_W / 2, 116);
  ctx.restore();
};

// Spark partikel.
EMBER.drawSparks = function drawSparks(ctx, sparks) {
  for (var i = 0; i < sparks.length; i++) {
    var s = sparks[i];
    var alpha = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * (0.5 + alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.x - s.size * 2, s.y);
    ctx.lineTo(s.x + s.size * 2, s.y);
    ctx.moveTo(s.x, s.y - s.size * 2);
    ctx.lineTo(s.x, s.y + s.size * 2);
    ctx.stroke();
    ctx.restore();
  }
};
