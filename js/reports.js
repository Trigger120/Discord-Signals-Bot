// Jump to Reports page synced to a specific month selector
function openReportsForMonth(sourceSelId) {
  var src = document.getElementById(sourceSelId);
  var rep = document.getElementById('reportMonth');
  if (src && rep && src.value && src.value !== 'ALL') {
    rep.value = src.value;
  }
  navigate('reports');
}

function syncPeriodAndExportPDF() {
  var mf = document.getElementById('monthFilter');
  exportPDF(mf ? 'monthFilter' : 'reportMonth');
}

function syncPeriodAndExportCSV() {
  var mf = document.getElementById('monthFilter');
  exportCSV(mf ? 'monthFilter' : 'reportMonth');
}

function syncPngControlsFromSettings() {
  var h = document.getElementById('pngHandle');
  var tag = document.getElementById('pngTagline');
  var sp = document.getElementById('pngShowPct');
  var sc = document.getElementById('pngShowCurve');
  var sCnt = document.getElementById('pngShowCount');
  var sDD = document.getElementById('pngShowDD');
  var sCal = document.getElementById('pngShowCalendar');
  var sTop3 = document.getElementById('pngShowTop3');
  var st = document.getElementById('pngShowTop');

  if (h) h.value = S.settings.handle || 'TRIGGERXBT';
  if (tag) tag.value = S.settings.tagline || 'MONTHLY PERFORMANCE RECAP';
  if (sp) sp.checked = S.settings.pngShowPct !== false;
  if (sc) sc.checked = S.settings.pngShowCurve !== false;
  if (sCnt) sCnt.checked = S.settings.pngShowCount !== false;
  if (sDD) sDD.checked = S.settings.pngShowDD !== false;
  if (sCal) sCal.checked = S.settings.pngShowCalendar !== false;
  if (sTop3) sTop3.checked = Boolean(S.settings.pngShowTop3);
  if (st) st.checked = S.settings.pngShowTop !== false;

  var aspect = S.settings.pngAspect || 'wide';
  document.querySelectorAll('#pngAspectGrp .seg-btn').forEach(function(b) {
    b.classList.toggle('active', b.dataset.val === aspect);
  });

  var theme = S.settings.pngTheme || 'emerald';
  document.querySelectorAll('#pngThemeGrp .seg-btn').forEach(function(b) {
    b.classList.toggle('active', b.dataset.val === theme);
  });
}

function setPngOption(key, val, btn) {
  if (key === 'aspect') {
    S.settings.pngAspect = val;
    document.querySelectorAll('#pngAspectGrp .seg-btn').forEach(function(b) {
      b.classList.toggle('active', b === btn);
    });
  } else if (key === 'theme') {
    S.settings.pngTheme = val;
    document.querySelectorAll('#pngThemeGrp .seg-btn').forEach(function(b) {
      b.classList.toggle('active', b === btn);
    });
  }
  saveSettingsState();
  renderReportStudio();
}

function onPngSettingChange() {
  S.settings.handle = (document.getElementById('pngHandle').value || 'TRIGGERXBT').trim();
  S.settings.tagline = (document.getElementById('pngTagline').value || 'MONTHLY PERFORMANCE RECAP').trim();
  S.settings.pngShowPct = document.getElementById('pngShowPct').checked;
  S.settings.pngShowCurve = document.getElementById('pngShowCurve').checked;
  S.settings.pngShowCount = document.getElementById('pngShowCount').checked;
  S.settings.pngShowDD = document.getElementById('pngShowDD').checked;
  S.settings.pngShowCalendar = document.getElementById('pngShowCalendar').checked;
  S.settings.pngShowTop3 = document.getElementById('pngShowTop3').checked;
  S.settings.pngShowTop = document.getElementById('pngShowTop').checked;
  saveSettingsState();
  renderReportStudio();
}

// Canvas roundRect helper
function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function renderReportStudio() {
  var canvas = document.getElementById('perfCardCanvas');
  if (!canvas) return;

  var aspect = S.settings.pngAspect || 'wide';
  var isWide = aspect === 'wide';
  var W = isWide ? 1600 : 1080;
  var H = isWide ? 900 : 1350;

  canvas.width = W;
  canvas.height = H;

  var resLbl = document.getElementById('pngResolutionLabel');
  if (resLbl) {
    resLbl.textContent = W + ' \u00D7 ' + H + ' px \u2022 ' + (isWide ? '16:9 Social Wide' : '4:5 Portrait Card');
  }

  var trades = getMonthTrades('reportMonth');
  var st = computePeriodStats(trades);
  var periodLabel = getSelectedPeriodLabel('reportMonth').toUpperCase();

  var themeName = S.settings.pngTheme || 'emerald';
  var themes = {
    emerald: { accent: '#10b981', glow: 'rgba(16, 185, 129, 0.22)', soft: 'rgba(16, 185, 129, 0.10)', badgeTxt: '#052e16' },
    gold:    { accent: '#f59e0b', glow: 'rgba(245, 158, 11, 0.22)', soft: 'rgba(245, 158, 11, 0.10)', badgeTxt: '#271702' },
    cyan:    { accent: '#38bdf8', glow: 'rgba(56, 189, 248, 0.22)', soft: 'rgba(56, 189, 248, 0.10)', badgeTxt: '#082f49' }
  };
  var T = themes[themeName] || themes.emerald;

  var handle = (S.settings.handle || 'TRIGGERXBT').toUpperCase();
  var tagline = (S.settings.tagline || 'MONTHLY PERFORMANCE RECAP').toUpperCase();
  var showPct = S.settings.pngShowPct !== false;
  var showCurve = S.settings.pngShowCurve !== false;
  var showCount = S.settings.pngShowCount !== false;
  var showDD = S.settings.pngShowDD !== false;
  var showCal = S.settings.pngShowCalendar !== false;
  var showTop3 = Boolean(S.settings.pngShowTop3);
  var showTop = S.settings.pngShowTop !== false;

  var ctx = canvas.getContext('2d');

  // 1. Base Obsidian Background
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
  ctx.lineWidth = 1;
  var step = 48;
  for (var gx = 0; gx < W; gx += step) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
  }
  for (var gy = 0; gy < H; gy += step) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
  }

  // Ambient Radial Glows
  var g1 = ctx.createRadialGradient(W * 0.18, H * 0.14, 20, W * 0.18, H * 0.14, W * 0.55);
  g1.addColorStop(0, T.glow);
  g1.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  var g2 = ctx.createRadialGradient(W * 0.85, H * 0.85, 20, W * 0.85, H * 0.85, W * 0.45);
  g2.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
  g2.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  var pad = isWide ? 60 : 52;
  var innerW = W - pad * 2;

  // Outer Frame Border
  drawRoundRect(ctx, 20, 20, W - 40, H - 40, 24);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 2. Top Header
  var hdrY = pad;
  // Logo Badge
  drawRoundRect(ctx, pad, hdrY, 54, 54, 14);
  var logoGrad = ctx.createLinearGradient(pad, hdrY, pad + 54, hdrY + 54);
  logoGrad.addColorStop(0, T.accent);
  logoGrad.addColorStop(1, '#059669');
  if (themeName === 'gold') logoGrad = T.accent;
  if (themeName === 'cyan') logoGrad = T.accent;
  ctx.fillStyle = logoGrad;
  ctx.fill();

  ctx.fillStyle = '#09090b';
  ctx.font = '800 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TX', pad + 27, hdrY + 28);

  // Brand & Subtitle
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f4f4f5';
  ctx.font = '800 28px "Inter", sans-serif';
  ctx.fillText(handle, pad + 72, hdrY + 26);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(tagline, pad + 72, hdrY + 48);

  // Period & Market Pills on Right
  ctx.font = '700 16px "JetBrains Mono", monospace';
  var pillTxt = periodLabel;
  var pillW = ctx.measureText(pillTxt).width + 44;
  var pillX = W - pad - pillW;

  var mktLabel = typeof getMarketLabel === 'function' ? getMarketLabel() : 'CRYPTO';
  var mktW = ctx.measureText(mktLabel).width + 36;
  var mktX = pillX - mktW - 12;

  drawRoundRect(ctx, mktX, hdrY + 6, mktW, 42, 21);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  ctx.fillStyle = '#e4e4e7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(mktLabel, mktX + mktW / 2, hdrY + 28);

  drawRoundRect(ctx, pillX, hdrY + 6, pillW, 42, 21);
  ctx.fillStyle = T.soft;
  ctx.fill();
  ctx.strokeStyle = T.accent;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = T.accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillTxt, pillX + pillW / 2, hdrY + 28);

  // Helper to draw glass card
  var drawGlassCard = function(x, y, w, h, accentBorder) {
    drawRoundRect(ctx, x, y, w, h, 18);
    ctx.fillStyle = 'rgba(18, 18, 22, 0.9)';
    ctx.fill();
    ctx.strokeStyle = accentBorder || 'rgba(255, 255, 255, 0.09)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
  };

  // Helper to draw Equity Curve inside a bounding box
  var drawEquitySection = function(x, y, w, h) {
    drawGlassCard(x, y, w, h);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText('CUMULATIVE EQUITY CURVE (R-MULTIPLES)', x + 26, y + 34);

    var pts = [0].concat(st.equityPoints.map(function(p) { return p.cumRR; }));
    var plotX = x + 32;
    var plotY = y + 58;
    var plotW = w - 64;
    var plotH = h - 92;

    if (pts.length <= 1) {
      ctx.fillStyle = '#52525b';
      ctx.font = '500 16px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Log closed trades in this period to render equity progression', x + w / 2, y + h / 2 + 10);
      return;
    }

    var minV = Math.min.apply(null, pts.concat([0]));
    var maxV = Math.max.apply(null, pts.concat([0]));
    if (maxV === minV) { maxV += 1; minV -= 1; }
    var padRange = (maxV - minV) * 0.14;
    minV -= padRange;
    maxV += padRange;

    var getX = function(idx) {
      return plotX + (idx / (pts.length - 1)) * plotW;
    };
    var getY = function(val) {
      return plotY + plotH - ((val - minV) / (maxV - minV)) * plotH;
    };

    // Zero baseline
    var zeroY = getY(0);
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotX, zeroY);
    ctx.lineTo(plotX + plotW, zeroY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#71717a';
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('0R', plotX - 8, zeroY + 4);

    var finalRR = pts[pts.length - 1];
    var strokeColor = finalRR >= 0 ? T.accent : '#f43f5e';

    // Area Fill
    ctx.beginPath();
    ctx.moveTo(getX(0), getY(pts[0]));
    for (var i = 1; i < pts.length; i++) {
      var px0 = getX(i - 1);
      var py0 = getY(pts[i - 1]);
      var px1 = getX(i);
      var py1 = getY(pts[i]);
      var mx = (px0 + px1) / 2;
      ctx.bezierCurveTo(mx, py0, mx, py1, px1, py1);
    }
    ctx.lineTo(getX(pts.length - 1), plotY + plotH);
    ctx.lineTo(getX(0), plotY + plotH);
    ctx.closePath();

    var areaGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
    areaGrad.addColorStop(0, finalRR >= 0 ? T.glow : 'rgba(244, 63, 94, 0.24)');
    areaGrad.addColorStop(1, 'rgba(9, 9, 11, 0)');
    ctx.fillStyle = areaGrad;
    ctx.fill();

    // Glowing Line
    ctx.save();
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(getX(0), getY(pts[0]));
    for (var j = 1; j < pts.length; j++) {
      var x0 = getX(j - 1);
      var y0 = getY(pts[j - 1]);
      var x1 = getX(j);
      var y1 = getY(pts[j]);
      var midX = (x0 + x1) / 2;
      ctx.bezierCurveTo(midX, y0, midX, y1, x1, y1);
    }
    ctx.stroke();
    ctx.restore();

    // End dot
    var endX = getX(pts.length - 1);
    var endY = getY(finalRR);
    ctx.beginPath();
    ctx.arc(endX, endY, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#09090b';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();
  };

  var drawStatBox = function(x, y, w, h, label, value, valColor, sub) {
    drawGlassCard(x, y, w, h);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#71717a';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText(label, x + 20, y + 28);

    ctx.fillStyle = valColor || '#f4f4f5';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(value, x + 20, y + 63);

    if (sub) {
      ctx.fillStyle = '#a1a1aa';
      ctx.font = '500 12.5px "Inter", sans-serif';
      ctx.fillText(sub, x + 20, y + 88);
    }
  };

  var repSel = document.getElementById('reportMonth');
  var calData = typeof buildMonthDailyMap === 'function' ? buildMonthDailyMap(repSel ? repSel.value : '') : null;

  var drawMiniCalendar = function(x, y, w, h) {
    drawGlassCard(x, y, w, h);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '600 12.5px "JetBrains Mono", monospace';
    ctx.fillText('DAILY PNL HEATMAP', x + 22, y + 32);

    if (!calData) return;
    var padX = 22;
    var padTop = 48;
    var gridW = w - padX * 2;
    var gridH = h - padTop - 16;
    var cols = 7;
    var totalCells = calData.mondayOffset + calData.daysInMonth;
    var rows = Math.ceil(totalCells / 7);
    var gap = 5;
    var dowH = 16;
    var cellW = (gridW - gap * (cols - 1)) / cols;
    var cellH = Math.min(44, (gridH - dowH - gap * rows) / rows);

    var dows = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#52525b';
    ctx.textAlign = 'center';
    for (var di = 0; di < 7; di++) {
      ctx.fillText(dows[di], x + padX + di * (cellW + gap) + cellW / 2, y + padTop + 10);
    }

    for (var day = 1; day <= calData.daysInMonth; day++) {
      var idx = calData.mondayOffset + (day - 1);
      var col = idx % 7;
      var row = Math.floor(idx / 7);
      var cx = x + padX + col * (cellW + gap);
      var cy = y + padTop + dowH + row * (cellH + gap);

      var info = calData.dayMap[day];
      var fill = 'rgba(255, 255, 255, 0.035)';
      var stroke = 'rgba(255, 255, 255, 0.06)';
      var numCol = '#52525b';

      if (info) {
        if (info.closed === 0 || Math.abs(info.netRR) < 0.005) {
          fill = 'rgba(245, 158, 11, 0.16)';
          stroke = 'rgba(245, 158, 11, 0.45)';
          numCol = '#fcd34d';
        } else if (info.netRR > 0) {
          fill = 'rgba(16, 185, 129, 0.22)';
          stroke = 'rgba(16, 185, 129, 0.55)';
          numCol = '#6ee7b7';
        } else {
          fill = 'rgba(244, 63, 94, 0.22)';
          stroke = 'rgba(244, 63, 94, 0.55)';
          numCol = '#fda4af';
        }
      }

      drawRoundRect(ctx, cx, cy, cellW, cellH, 6);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = numCol;
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      if (info && info.closed > 0 && cellH >= 32) {
        ctx.fillText(String(day), cx + cellW / 2, cy + 13);
        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        ctx.fillText((info.netRR >= 0 ? '+' : '') + info.netRR.toFixed(1) + 'R', cx + cellW / 2, cy + cellH - 6);
      } else {
        ctx.fillText(String(day), cx + cellW / 2, cy + cellH / 2 + 4);
      }
    }
  };

  var top3Trades = st.sorted
    .filter(function(t) { return t.status !== 'OPEN' && !isNaN(parseFloat(t.rr)); })
    .slice()
    .sort(function(a, b) { return parseFloat(b.rr) - parseFloat(a.rr); })
    .slice(0, 3);

  var drawTop3Strip = function(x, y, w, h) {
    var g = 14;
    var cw = (w - g * 2) / 3;
    for (var i = 0; i < 3; i++) {
      var bx = x + i * (cw + g);
      drawGlassCard(bx, y, cw, h);
      var tr = top3Trades[i];
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#71717a';
      ctx.font = '600 11.5px "JetBrains Mono", monospace';
      ctx.fillText('TOP TRADE #' + (i + 1), bx + 18, y + 26);
      if (tr) {
        var rVal = parseFloat(tr.rr);
        ctx.fillStyle = rVal >= 0 ? T.accent : '#f43f5e';
        ctx.font = '700 22px "JetBrains Mono", monospace';
        ctx.fillText((rVal >= 0 ? '+' : '') + rVal.toFixed(2) + 'R  \u2022  ' + tr.pair, bx + 18, y + 58);

        ctx.fillStyle = '#a1a1aa';
        ctx.font = '500 12px "Inter", sans-serif';
        ctx.fillText(tr.dir + (tr.setup ? (' \u2022 ' + tr.setup) : ''), bx + 18, y + 80);
      } else {
        ctx.fillStyle = '#52525b';
        ctx.font = '600 18px "JetBrains Mono", monospace';
        ctx.fillText('-', bx + 18, y + 58);
      }
    }
  };

  var netRRStr = (st.totalRR >= 0 ? '+' : '') + st.totalRR.toFixed(2) + 'R';
  var netPctStr = (st.totalPct >= 0 ? '+' : '') + st.totalPct.toFixed(2) + '%';
  var pfStr = st.profitFactor === Infinity ? '\u221E' : st.profitFactor.toFixed(2);
  var expStr = (st.expectancy >= 0 ? '+' : '') + st.expectancy.toFixed(2) + 'R';
  var ddStr = '-' + st.maxDrawdownRR.toFixed(2) + 'R';
  var bestStr = st.bestTrade ? ((st.bestTrade.rrVal >= 0 ? '+' : '') + st.bestTrade.rrVal.toFixed(2) + 'R (' + st.bestTrade.pair + ')') : '-';
  var topPairStr = st.topPair ? (st.topPair.name + ' (' + (st.topPair.netRR >= 0 ? '+' : '') + st.topPair.netRR.toFixed(1) + 'R)') : '-';
  var topSetupStr = st.topSetup ? (st.topSetup.name + ' (' + st.topSetup.winRate.toFixed(0) + '% WR)') : '-';

  if (isWide) {
    // ===== 16:9 WIDE LAYOUT (1600 x 900) =====
    var row1Y = 140;
    var heroW = 460;
    var heroH = 212;
    var statsGap = 16;

    // Hero Net Return Card
    drawGlassCard(pad, row1Y, heroW, heroH, st.totalRR >= 0 ? T.accent : 'rgba(244,63,94,0.5)');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText('NET MONTHLY RETURN', pad + 26, row1Y + 34);

    ctx.fillStyle = st.totalRR >= 0 ? T.accent : '#f43f5e';
    ctx.font = '800 62px "JetBrains Mono", monospace';
    ctx.fillText(netRRStr, pad + 26, row1Y + 108);

    if (showPct) {
      ctx.fillStyle = st.totalPct >= 0 ? '#d1fae5' : '#ffe4e6';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(netPctStr + ' Account Growth', pad + 26, row1Y + 148);
    }

    if (showCount) {
      ctx.fillStyle = '#71717a';
      ctx.font = '500 13.5px "Inter", sans-serif';
      ctx.fillText(st.total + ' Trades Logged  \u2022  ' + st.wins + 'W / ' + st.losses + 'L / ' + st.bes + 'BE', pad + 26, row1Y + 184);
    }

    // 2x2 KPI Grid beside Hero
    var rightX = pad + heroW + statsGap;
    var rightW = innerW - heroW - statsGap;
    var boxW = (rightW - statsGap) / 2;
    var boxH = (heroH - statsGap) / 2;

    drawStatBox(rightX, row1Y, boxW, boxH, 'WIN RATE', st.winRate.toFixed(1) + '%', '#f4f4f5', showCount ? (st.closed + ' closed positions') : null);
    drawStatBox(rightX + boxW + statsGap, row1Y, boxW, boxH, 'PROFIT FACTOR', pfStr, T.accent, 'Expectancy: ' + expStr + ' / trade');
    drawStatBox(rightX, row1Y + boxH + statsGap, boxW, boxH, 'AVG WIN / AVG LOSS', '+' + st.avgWinRR.toFixed(2) + 'R / ' + st.avgLossRR.toFixed(2) + 'R', '#f4f4f5');
    if (showDD) {
      drawStatBox(rightX + boxW + statsGap, row1Y + boxH + statsGap, boxW, boxH, 'MAX DRAWDOWN', ddStr, '#f43f5e');
    } else {
      drawStatBox(rightX + boxW + statsGap, row1Y + boxH + statsGap, boxW, boxH, 'EXPECTANCY / TRADE', expStr, T.accent);
    }

    // Middle: Equity Curve &/or Mini Calendar Heatmap
    var midY = row1Y + heroH + 16;
    var bottomBlocks = (showTop ? 1 : 0) + (showTop3 ? 1 : 0);
    var botReserve = bottomBlocks === 2 ? 208 : bottomBlocks === 1 ? 106 : 0;
    var midH = (H - 58) - midY - botReserve - (botReserve > 0 ? 16 : 0);

    if (showCurve && showCal) {
      var curveW = Math.round(innerW * 0.61);
      var calW = innerW - curveW - statsGap;
      drawEquitySection(pad, midY, curveW, midH);
      drawMiniCalendar(pad + curveW + statsGap, midY, calW, midH);
    } else if (showCurve) {
      drawEquitySection(pad, midY, innerW, midH);
    } else if (showCal) {
      drawMiniCalendar(pad, midY, innerW, midH);
    }

    // Bottom Strips
    var curBotY = (showCurve || showCal) ? (midY + midH + 16) : midY;
    if (showTop3) {
      drawTop3Strip(pad, curBotY, innerW, 94);
      curBotY += 106;
    }
    if (showTop) {
      var col3W = (innerW - statsGap * 2) / 3;
      drawStatBox(pad, curBotY, col3W, 94, 'BEST SINGLE TRADE', bestStr, T.accent);
      drawStatBox(pad + col3W + statsGap, curBotY, col3W, 94, 'TOP PERFORMING PAIR', topPairStr, '#f4f4f5');
      drawStatBox(pad + (col3W + statsGap) * 2, curBotY, col3W, 94, 'TOP STRATEGY SETUP', topSetupStr, '#f59e0b');
    }
  } else {
    // ===== 4:5 PORTRAIT LAYOUT (1080 x 1350) =====
    var pRow1Y = 140;
    var pHeroH = 205;
    var pGap = 14;

    drawGlassCard(pad, pRow1Y, innerW, pHeroH, st.totalRR >= 0 ? T.accent : 'rgba(244,63,94,0.5)');
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '600 13.5px "JetBrains Mono", monospace';
    ctx.fillText('NET MONTHLY PERFORMANCE', pad + 28, pRow1Y + 38);

    ctx.fillStyle = st.totalRR >= 0 ? T.accent : '#f43f5e';
    ctx.font = '800 72px "JetBrains Mono", monospace';
    ctx.fillText(netRRStr, pad + 28, pRow1Y + 118);

    var subParts = [];
    if (showPct) subParts.push(netPctStr + ' Growth');
    if (showCount) subParts.push(st.wins + 'W - ' + st.losses + 'L - ' + st.bes + 'BE');
    if (subParts.length) {
      ctx.fillStyle = '#e4e4e7';
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.fillText(subParts.join('  \u2022  '), pad + 28, pRow1Y + 164);
    }

    var pGridY = pRow1Y + pHeroH + pGap;
    var pBoxW = (innerW - pGap) / 2;
    var pBoxH = 104;

    drawStatBox(pad, pGridY, pBoxW, pBoxH, 'WIN RATE', st.winRate.toFixed(1) + '%', '#f4f4f5', showCount ? (st.closed + ' closed trades') : null);
    drawStatBox(pad + pBoxW + pGap, pGridY, pBoxW, pBoxH, 'PROFIT FACTOR', pfStr, T.accent, 'Expectancy: ' + expStr);
    drawStatBox(pad, pGridY + pBoxH + pGap, pBoxW, pBoxH, 'AVG WIN / LOSS', '+' + st.avgWinRR.toFixed(1) + 'R / ' + st.avgLossRR.toFixed(1) + 'R', '#f4f4f5');
    if (showDD) {
      drawStatBox(pad + pBoxW + pGap, pGridY + pBoxH + pGap, pBoxW, pBoxH, 'MAX DRAWDOWN', ddStr, '#f43f5e');
    } else {
      drawStatBox(pad + pBoxW + pGap, pGridY + pBoxH + pGap, pBoxW, pBoxH, 'EXPECTANCY / TRADE', expStr, T.accent);
    }

    var pMidY = pGridY + (pBoxH + pGap) * 2;
    var pBotBlocks = (showTop ? 1 : 0) + (showTop3 ? 1 : 0);
    var pBotH = pBotBlocks === 2 ? 210 : pBotBlocks === 1 ? 100 : 0;
    var pMidTotalH = (H - 60) - pMidY - pBotH - (pBotH > 0 ? pGap : 0);

    if (showCurve && showCal) {
      var cH = Math.round(pMidTotalH * 0.48);
      var mH = pMidTotalH - cH - pGap;
      drawEquitySection(pad, pMidY, innerW, cH);
      drawMiniCalendar(pad, pMidY + cH + pGap, innerW, mH);
    } else if (showCurve) {
      drawEquitySection(pad, pMidY, innerW, pMidTotalH);
    } else if (showCal) {
      drawMiniCalendar(pad, pMidY, innerW, pMidTotalH);
    }

    var pCurBotY = (showCurve || showCal) ? (pMidY + pMidTotalH + pGap) : pMidY;
    if (showTop3) {
      drawTop3Strip(pad, pCurBotY, innerW, 94);
      pCurBotY += 106;
    }
    if (showTop) {
      var col3PW = (innerW - pGap * 2) / 3;
      drawStatBox(pad, pCurBotY, col3PW, 94, 'BEST TRADE', bestStr, T.accent);
      drawStatBox(pad + col3PW + pGap, pCurBotY, col3PW, 94, 'TOP PAIR', topPairStr, '#f4f4f5');
      drawStatBox(pad + (col3PW + pGap) * 2, pCurBotY, col3PW, 94, 'TOP SETUP', topSetupStr, '#f59e0b');
    }
  }

  // Footer
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#52525b';
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('VERIFIED JOURNAL ANALYTICS  \u2022  ' + handle, pad, H - 36);

  ctx.textAlign = 'right';
  ctx.fillText('GENERATED ' + new Date().toISOString().slice(0, 10), W - pad, H - 36);
}

function downloadPerformancePNG() {
  renderReportStudio();
  var canvas = document.getElementById('perfCardCanvas');
  if (!canvas) return;

  var period = getSelectedPeriodLabel('reportMonth').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  var handle = (S.settings.handle || 'triggerxbt').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  var mktSlug = (typeof getMarketLabel === 'function' ? getMarketLabel() : 'crypto').toLowerCase();
  var filename = handle + '_' + mktSlug + '_performance_' + period + '.png';

  var link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  toast('Performance PNG downloaded!', 'ok');
}

// Upgraded Landscape A4 PDF Journal Export
function exportPDF(selId) {
  var jsPDFClass = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
  if (!jsPDFClass) {
    toast('PDF library not loaded. Check internet connection and refresh.', 'err');
    return;
  }

  var sourceSel = selId || 'reportMonth';
  var trades = getMonthTrades(sourceSel);
  if (!trades || trades.length === 0) {
    toast('No trades to export for this period!', 'err');
    return;
  }

  var st = computePeriodStats(trades);
  var doc = new jsPDFClass('l', 'mm', 'a4');
  if (typeof doc.autoTable !== 'function') {
    toast('AutoTable plugin still loading. Please retry.', 'err');
    return;
  }

  var cBg = [9, 9, 11];
  var cDark = [24, 24, 27];
  var cGreen = [16, 185, 129];
  var cRed = [244, 63, 94];
  var cAmber = [245, 158, 11];
  var cSky = [56, 189, 248];
  var cMuted = [113, 113, 122];

  var handle = (S.settings.handle || 'TRIGGERXBT').toUpperCase();
  var monthText = getSelectedPeriodLabel(sourceSel);

  // Header Banner
  doc.setFillColor(cBg[0], cBg[1], cBg[2]);
  doc.rect(0, 0, 297, 28, 'F');
  doc.setFillColor(cGreen[0], cGreen[1], cGreen[2]);
  doc.rect(0, 28, 297, 1.4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(handle, 14, 14);

  var mktLabel = typeof getMarketLabel === 'function' ? getMarketLabel() : 'CRYPTO';

  doc.setFontSize(8.5);
  doc.setTextColor(cGreen[0], cGreen[1], cGreen[2]);
  doc.setFont('Helvetica', 'normal');
  doc.text(mktLabel + ' TRADING PERFORMANCE JOURNAL & EXECUTION LEDGER', 14, 20);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text('PERIOD: ' + monthText.toUpperCase(), 283, 13, { align: 'right' });
  doc.setFontSize(8);
  doc.setTextColor(161, 161, 170);
  doc.text('GENERATED: ' + new Date().toLocaleDateString(), 283, 19, { align: 'right' });

  // 5 Summary KPI Cards
  var drawCard = function(x, y, w, h, label, value, valColor) {
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(x, y, w, h, 2, 2, 'F');
    doc.setDrawColor(228, 228, 231);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, y, w, h, 2, 2, 'D');

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(cMuted[0], cMuted[1], cMuted[2]);
    doc.text(label.toUpperCase(), x + 3.5, y + 5.5);

    doc.setFontSize(13.5);
    doc.setTextColor(valColor[0], valColor[1], valColor[2]);
    doc.text(value, x + 3.5, y + 13);
  };

  var cardY = 35;
  var cardW = 51;
  var gap = 3.5;

  drawCard(14, cardY, cardW, 17, 'Total Trades', st.total + ' (' + st.open + ' Open)', cDark);
  drawCard(14 + (cardW + gap), cardY, cardW, 17, 'Win Rate (Closed)', st.winRate.toFixed(1) + '%', cGreen);
  drawCard(14 + (cardW + gap) * 2, cardY, cardW, 17, 'Net Return (RR)', (st.totalRR >= 0 ? '+' : '') + st.totalRR.toFixed(2) + 'R', st.totalRR >= 0 ? cGreen : cRed);
  drawCard(14 + (cardW + gap) * 3, cardY, cardW, 17, 'Net Gain %', (st.totalPct >= 0 ? '+' : '') + st.totalPct.toFixed(2) + '%', st.totalPct >= 0 ? cGreen : cRed);
  drawCard(14 + (cardW + gap) * 4, cardY, cardW, 17, 'Profit Factor / Max DD', (st.profitFactor === Infinity ? 'INF' : st.profitFactor.toFixed(2)) + ' / -' + st.maxDrawdownRR.toFixed(1) + 'R', cAmber);

  // Full Trade Table
  var headers = [
    'Date', 'Pair', 'Dir', 'Session / TF', 'Setup', 'Entry', 'SL', 'TPs', 'Risk', 'Net RR', 'Gain %', 'Rating', 'Status', 'Notes'
  ];

  var body = st.sorted.map(function(t) {
    var ds = formatShortDate(t.date);
    var tps = [t.tp1, t.tp2, t.tp3].filter(Boolean).join(' / ') || '-';
    var sessTf = [t.session, t.timeframe].filter(Boolean).join(' ') || '-';

    var rrNum = parseFloat(t.rr);
    var rrTxt = !isNaN(rrNum) ? ((rrNum > 0 ? '+' : '') + rrNum.toFixed(2) + 'R') : '-';

    var pnlTxt = '-';
    if (t.pnl !== null && t.pnl !== '') {
      var pv = parseFloat(t.pnl);
      pnlTxt = !isNaN(pv) ? ((pv > 0 ? '+' : '') + pv.toFixed(2) + '%') : t.pnl;
    }

    var notesMerged = [t.setup && t.confluences && t.confluences.length ? ('[' + t.confluences.join(', ') + ']') : '', t.note || t.preNote || '']
      .filter(Boolean).join(' ');

    return [
      ds,
      t.pair || '-',
      t.dir || '-',
      sessTf,
      t.setup || '-',
      t.entry || '-',
      t.sl || '-',
      tps,
      t.risk || '1R',
      rrTxt,
      pnlTxt,
      t.rating ? (t.rating + '/5') : '-',
      t.status || '-',
      notesMerged
    ];
  });

  doc.autoTable({
    startY: 58,
    head: [headers],
    body: body,
    theme: 'grid',
    headStyles: {
      fillColor: cBg,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
      halign: 'center',
      valign: 'middle'
    },
    bodyStyles: {
      fontSize: 7,
      textColor: [24, 24, 27],
      valign: 'middle'
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 16 },
      1: { halign: 'center', cellWidth: 16, fontStyle: 'bold' },
      2: { halign: 'center', cellWidth: 11 },
      3: { halign: 'center', cellWidth: 18 },
      4: { halign: 'left', cellWidth: 22 },
      5: { halign: 'right', cellWidth: 15 },
      6: { halign: 'right', cellWidth: 15 },
      7: { halign: 'right', cellWidth: 24 },
      8: { halign: 'center', cellWidth: 11 },
      9: { halign: 'center', cellWidth: 14, fontStyle: 'bold' },
      10: { halign: 'center', cellWidth: 15 },
      11: { halign: 'center', cellWidth: 11 },
      12: { halign: 'center', cellWidth: 13, fontStyle: 'bold' },
      13: { halign: 'left' }
    },
    didParseCell: function(data) {
      if (data.section !== 'body') return;
      if (data.column.index === 2) {
        data.cell.styles.textColor = data.cell.raw === 'LONG' ? cGreen : cRed;
        data.cell.styles.fontStyle = 'bold';
      }
      if (data.column.index === 9 && data.cell.raw !== '-') {
        data.cell.styles.textColor = String(data.cell.raw).charAt(0) === '-' ? cRed : cGreen;
      }
      if (data.column.index === 10 && data.cell.raw !== '-') {
        data.cell.styles.textColor = String(data.cell.raw).charAt(0) === '-' ? cRed : cGreen;
        data.cell.styles.fontStyle = 'bold';
      }
      if (data.column.index === 12) {
        var stVal = data.cell.raw;
        if (stVal === 'WIN') data.cell.styles.textColor = cGreen;
        else if (stVal === 'LOSS') data.cell.styles.textColor = cRed;
        else if (stVal === 'BE') data.cell.styles.textColor = cAmber;
        else if (stVal === 'OPEN') data.cell.styles.textColor = cSky;
      }
    },
    margin: { left: 14, right: 14, bottom: 14 },
    styles: {
      font: 'Helvetica',
      lineWidth: 0.1,
      cellPadding: 1.8
    },
    didDrawPage: function() {
      var str = 'Page ' + doc.internal.getNumberOfPages();
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(cMuted[0], cMuted[1], cMuted[2]);
      doc.text(str, 283, doc.internal.pageSize.height - 7, { align: 'right' });
      doc.text(handle + ' Trading Journal - Monthly Performance Ledger', 14, doc.internal.pageSize.height - 7);
    }
  });

  var slug = monthText.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  var mktSlugPdf = (typeof getMarketLabel === 'function' ? getMarketLabel() : 'crypto').toLowerCase();
  doc.save(handle.toLowerCase() + '_' + mktSlugPdf + '_journal_report_' + slug + '.pdf');
  toast('Journal PDF exported!', 'ok');
}

// Export filtered/period trades to RFC 4180 CSV for Excel / Google Sheets
function exportCSV(selId) {
  var sourceSel = selId || 'reportMonth';
  var trades = getMonthTrades(sourceSel);
  if (!trades || trades.length === 0) {
    toast('No trades to export for this period!', 'err');
    return;
  }

  var sorted = trades.slice().sort(function(a, b) {
    return new Date(a.date) - new Date(b.date);
  });

  var csvCell = function(val) {
    var s = val === undefined || val === null ? '' : String(val);
    if (s.indexOf('"') !== -1 || s.indexOf(',') !== -1 || s.indexOf('\n') !== -1 || s.indexOf('\r') !== -1) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  };

  var headers = [
    'ID', 'Market', 'Entry Date', 'Exit Date', 'Pair', 'Direction', 'Session', 'Timeframe',
    'Order Type', 'Condition', 'Setup', 'Entry Price', 'Stop Loss', 'TP1', 'TP2', 'TP3',
    'Exit Price', 'Risk', 'Net RR', 'Fees %', 'Gain %', 'Status', 'Result', 'Rating',
    'Confluences', 'Emotions', 'Mistakes', 'Pre-Trade Thesis', 'Post-Trade Notes',
    'Before Chart URL', 'After Chart URL'
  ];

  var rows = [headers.map(csvCell).join(',')];
  sorted.forEach(function(t) {
    rows.push([
      t.id,
      t.market || 'CRYPTO',
      t.date,
      t.exitDate || '',
      t.pair,
      t.dir,
      t.session || '',
      t.timeframe || '',
      t.orderType || '',
      t.condition || '',
      t.setup || '',
      t.entry || '',
      t.sl || '',
      t.tp1 || '',
      t.tp2 || '',
      t.tp3 || '',
      t.exitPrice || '',
      t.risk || '',
      t.rr || '',
      t.fees || '',
      t.pnl || '',
      t.status || '',
      t.result || '',
      t.rating || '',
      (t.confluences || []).join('; '),
      (t.emotions || []).join('; '),
      (t.mistakes || []).join('; '),
      t.preNote || '',
      t.note || '',
      t.beforeUrl || '',
      t.afterUrl || ''
    ].map(csvCell).join(','));
  });

  var csvContent = '\uFEFF' + rows.join('\r\n');
  var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  var handle = (S.settings.handle || 'triggerxbt').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  var slug = getSelectedPeriodLabel(sourceSel).toLowerCase().replace(/[^a-z0-9]+/g, '_');
  var mktSlugCsv = (typeof getMarketLabel === 'function' ? getMarketLabel() : 'crypto').toLowerCase();
  a.href = url;
  a.download = handle + '_' + mktSlugCsv + '_trades_' + slug + '.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast('CSV exported (' + sorted.length + ' trades)!', 'ok');
}
