// Shared analytics computation used by Dashboard, PDF, and PNG Studio
function computePeriodStats(trades) {
  var sorted = (trades || []).slice().sort(function(a, b) {
    return new Date(a.date) - new Date(b.date);
  });

  var total = sorted.length;
  var wins = 0;
  var losses = 0;
  var bes = 0;
  var open = 0;

  var totalRR = 0;
  var rrCount = 0;
  var totalPct = 0;
  var grossWinRR = 0;
  var grossLossRR = 0;
  var winRRs = [];
  var lossRRs = [];
  var ratedSum = 0;
  var ratedCount = 0;

  var bestTrade = null;
  var worstTrade = null;

  var cumRR = 0;
  var cumPct = 0;
  var peakRR = 0;
  var maxDrawdownRR = 0;
  var equityPoints = [];

  var streakType = '';
  var streakCount = 0;

  var groupAgg = { pair: {}, setup: {}, session: {}, dir: {} };

  var addGroup = function(cat, key, t, rrNum) {
    var k = key || 'Untagged';
    if (!groupAgg[cat][k]) {
      groupAgg[cat][k] = { name: k, total: 0, closed: 0, wins: 0, netRR: 0 };
    }
    var g = groupAgg[cat][k];
    g.total++;
    if (t.status !== 'OPEN') {
      g.closed++;
      if (t.status === 'WIN') g.wins++;
    }
    if (!isNaN(rrNum)) g.netRR += rrNum;
  };

  sorted.forEach(function(t) {
    if (t.status === 'WIN') wins++;
    else if (t.status === 'LOSS') losses++;
    else if (t.status === 'BE') bes++;
    else open++;

    if (t.rating && t.rating > 0) {
      ratedSum += t.rating;
      ratedCount++;
    }

    var rrNum = parseFloat(t.rr);
    if (isNaN(rrNum) && t.status === 'LOSS') {
      var rParsed = parseFloat(String(t.risk || '1').replace(/[^0-9.\-]/g, ''));
      rrNum = !isNaN(rParsed) && rParsed > 0 ? -rParsed : -1;
    } else if (isNaN(rrNum) && t.status === 'BE') {
      rrNum = 0;
    }

    var pctNum = parseFloat(t.pnl);

    if (!isNaN(rrNum) && t.status !== 'OPEN') {
      totalRR += rrNum;
      rrCount++;

      if (rrNum > 0) {
        grossWinRR += rrNum;
        winRRs.push(rrNum);
      } else if (rrNum < 0) {
        grossLossRR += Math.abs(rrNum);
        lossRRs.push(rrNum);
      }

      if (!bestTrade || rrNum > bestTrade.rrVal) bestTrade = { pair: t.pair, rrVal: rrNum, trade: t };
      if (!worstTrade || rrNum < worstTrade.rrVal) worstTrade = { pair: t.pair, rrVal: rrNum, trade: t };
    }

    if (!isNaN(pctNum) && t.status !== 'OPEN') {
      totalPct += pctNum;
    }

    if (t.status !== 'OPEN') {
      var stepRR = !isNaN(rrNum) ? rrNum : 0;
      var stepPct = !isNaN(pctNum) ? pctNum : 0;
      cumRR += stepRR;
      cumPct += stepPct;

      if (cumRR > peakRR) peakRR = cumRR;
      var dd = peakRR - cumRR;
      if (dd > maxDrawdownRR) maxDrawdownRR = dd;

      equityPoints.push({
        label: formatShortDate(t.date).slice(0, 5) + ' ' + t.pair,
        rr: stepRR,
        pct: stepPct,
        cumRR: Number(cumRR.toFixed(2)),
        cumPct: Number(cumPct.toFixed(2)),
        trade: t
      });

      if (t.status === 'WIN' || t.status === 'LOSS') {
        var stChar = t.status === 'WIN' ? 'W' : 'L';
        if (streakType === stChar) {
          streakCount++;
        } else {
          streakType = stChar;
          streakCount = 1;
        }
      }
    }

    addGroup('pair', t.pair, t, t.status !== 'OPEN' ? rrNum : NaN);
    addGroup('setup', t.setup || 'Untagged', t, t.status !== 'OPEN' ? rrNum : NaN);
    addGroup('session', t.session || 'Unspecified', t, t.status !== 'OPEN' ? rrNum : NaN);
    addGroup('dir', t.dir, t, t.status !== 'OPEN' ? rrNum : NaN);
  });

  var closed = wins + losses + bes;
  var winRate = closed > 0 ? (wins / closed) * 100 : 0;
  var expectancy = rrCount > 0 ? totalRR / rrCount : 0;
  var profitFactor = grossLossRR > 0 ? grossWinRR / grossLossRR : (grossWinRR > 0 ? Infinity : 0);
  var avgWinRR = winRRs.length > 0 ? (winRRs.reduce(function(a, b) { return a + b; }, 0) / winRRs.length) : 0;
  var avgLossRR = lossRRs.length > 0 ? (lossRRs.reduce(function(a, b) { return a + b; }, 0) / lossRRs.length) : 0;
  var avgRating = ratedCount > 0 ? (ratedSum / ratedCount) : 0;

  var sortGroups = function(obj) {
    return Object.keys(obj).map(function(k) {
      var g = obj[k];
      g.winRate = g.closed > 0 ? (g.wins / g.closed) * 100 : 0;
      return g;
    }).sort(function(a, b) { return b.netRR - a.netRR; });
  };

  var byPair = sortGroups(groupAgg.pair);
  var bySetup = sortGroups(groupAgg.setup);
  var bySession = sortGroups(groupAgg.session);
  var byDir = sortGroups(groupAgg.dir);

  return {
    sorted: sorted,
    total: total,
    wins: wins,
    losses: losses,
    bes: bes,
    open: open,
    closed: closed,
    winRate: winRate,
    totalRR: totalRR,
    totalPct: totalPct,
    expectancy: expectancy,
    profitFactor: profitFactor,
    avgWinRR: avgWinRR,
    avgLossRR: avgLossRR,
    maxDrawdownRR: maxDrawdownRR,
    avgRating: avgRating,
    streak: streakCount > 0 ? (streakCount + streakType) : '-',
    bestTrade: bestTrade,
    worstTrade: worstTrade,
    equityPoints: equityPoints,
    byPair: byPair,
    bySetup: bySetup,
    bySession: bySession,
    byDir: byDir,
    topPair: byPair.length ? byPair[0] : null,
    topSetup: bySetup.filter(function(x) { return x.name !== 'Untagged'; })[0] || null
  };
}

function setEquityMode(mode, btn) {
  S.equityMode = mode;
  document.querySelectorAll('#equityModeToggle .seg-btn').forEach(function(b) {
    b.classList.remove('active');
  });
  if (btn) btn.classList.add('active');
  renderDashboard();
}

function setAttrTab(tab, btn) {
  S.attrTab = tab;
  document.querySelectorAll('#attrTabToggle .seg-btn').forEach(function(b) {
    b.classList.remove('active');
  });
  if (btn) btn.classList.add('active');
  renderDashboard();
}

function renderDashboard() {
  var trades = getMonthTrades('dashMonth');
  var st = computePeriodStats(trades);

  // KPI Cards
  var netRREl = document.getElementById('dTotalRR');
  var netCard = document.getElementById('kpiNetRRCard');
  if (netRREl) {
    netRREl.textContent = (st.totalRR >= 0 ? '+' : '') + st.totalRR.toFixed(2) + 'R';
    netRREl.className = 'kpi-val mono ' + (st.totalRR >= 0 ? 'pos' : 'neg');
  }
  if (netCard) {
    netCard.className = 'kpi-card ' + (st.totalRR >= 0 ? 'highlight-green' : 'highlight-red');
  }

  var pctBadge = document.getElementById('dNetPctBadge');
  if (pctBadge) {
    pctBadge.textContent = (st.totalPct >= 0 ? '+' : '') + st.totalPct.toFixed(2) + '%';
    pctBadge.className = 'kpi-pill ' + (st.totalPct >= 0 ? '' : 'neg');
  }

  document.getElementById('dAvgRRSub').textContent =
    'Expectancy: ' + (st.expectancy >= 0 ? '+' : '') + st.expectancy.toFixed(2) + 'R / trade';

  document.getElementById('dWinRate').textContent = st.winRate.toFixed(1) + '%';
  document.getElementById('dRecordBadge').textContent = st.wins + 'W - ' + st.losses + 'L - ' + st.bes + 'BE';
  document.getElementById('dClosedSub').textContent = st.closed + ' closed \u2022 ' + st.open + ' open';

  var pfEl = document.getElementById('dProfitFactor');
  if (pfEl) {
    pfEl.textContent = st.profitFactor === Infinity ? '\u221E' : st.profitFactor.toFixed(2);
    pfEl.className = 'kpi-val mono ' + (st.profitFactor >= 1.5 ? 'pos' : st.profitFactor >= 1 ? 'warn' : 'neg');
  }
  document.getElementById('dStreakBadge').textContent = 'Streak: ' + st.streak;
  document.getElementById('dAvgWLSub').textContent =
    'Avg Win: +' + st.avgWinRR.toFixed(2) + 'R \u2022 Avg Loss: ' + st.avgLossRR.toFixed(2) + 'R';

  document.getElementById('dMaxDD').textContent = '-' + st.maxDrawdownRR.toFixed(2) + 'R';
  document.getElementById('dBestPairBadge').textContent = st.topPair ? ('Top: ' + st.topPair.name) : 'Top: -';
  document.getElementById('dBestTradeSub').textContent = st.bestTrade
    ? ('Best: ' + (st.bestTrade.rrVal >= 0 ? '+' : '') + st.bestTrade.rrVal.toFixed(2) + 'R (' + st.bestTrade.pair + ')')
    : 'Best trade: -';

  // Mini stats
  document.getElementById('dTotal').textContent = st.total;
  document.getElementById('dWins').textContent = st.wins;
  document.getElementById('dLosses').textContent = st.losses;
  document.getElementById('dBE').textContent = st.bes;
  document.getElementById('dOpen').textContent = st.open;
  var netPctEl = document.getElementById('dNetPct');
  netPctEl.textContent = (st.totalPct >= 0 ? '+' : '') + st.totalPct.toFixed(2) + '%';
  netPctEl.className = 'mini-v mono ' + (st.totalPct >= 0 ? 'pos' : 'neg');
  document.getElementById('dAvgRating').textContent = st.avgRating > 0 ? (st.avgRating.toFixed(1) + '\u2605') : '-';

  // Attribution Breakdown List
  var attrEl = document.getElementById('attrList');
  if (attrEl) {
    var groups = S.attrTab === 'setup' ? st.bySetup :
                 S.attrTab === 'session' ? st.bySession :
                 S.attrTab === 'dir' ? st.byDir : st.byPair;

    if (!groups.length) {
      attrEl.innerHTML = '<div class="no-data">Log trades to see attribution breakdown.</div>';
    } else {
      var maxAbsRR = Math.max.apply(null, groups.map(function(g) { return Math.abs(g.netRR); }).concat([1]));
      attrEl.innerHTML = groups.map(function(g) {
        var widthPct = Math.max(6, Math.round((Math.abs(g.netRR) / maxAbsRR) * 100));
        var color = g.netRR >= 0 ? 'var(--green)' : 'var(--red)';
        var rrTxt = (g.netRR >= 0 ? '+' : '') + g.netRR.toFixed(2) + 'R';
        return '<div class="attr-row">' +
          '<div class="attr-row-top">' +
            '<span class="attr-name">' + escHtml(g.name) + '</span>' +
            '<span class="attr-meta">' + g.total + ' trades &bull; ' + g.winRate.toFixed(0) + '% WR &bull; ' +
              '<strong style="color:' + color + '">' + rrTxt + '</strong>' +
            '</span>' +
          '</div>' +
          '<div class="attr-bar-bg"><div class="attr-bar-fill" style="width:' + widthPct + '%; background:' + color + ';"></div></div>' +
        '</div>';
      }).join('');
    }
  }

  // Active Open Positions
  var openList = getMarketTrades().filter(function(t) { return t.status === 'OPEN'; });
  var atContainer = document.getElementById('activeTrades');
  if (atContainer) {
    if (!openList.length) {
      atContainer.innerHTML = '<div class="no-data">No open positions active.</div>';
    } else {
      atContainer.innerHTML = openList.map(function(t) {
        var dc = t.dir === 'LONG' ? 'long' : 'short';
        return '<div class="open-card">' +
          '<div class="open-card-top">' +
            '<div class="open-card-pair">' + escHtml(t.pair) + ' <span class="dir-badge ' + dc + '">' + escHtml(t.dir) + '</span></div>' +
            '<span class="setup-pill">' + escHtml(t.setup || t.timeframe || 'Open') + '</span>' +
          '</div>' +
          '<div class="open-card-meta">' +
            '<div>Entry<strong>' + escHtml(t.entry || '-') + '</strong></div>' +
            '<div>Stop Loss<strong>' + escHtml(t.sl || '-') + '</strong></div>' +
            '<div>TP1 / Risk<strong>' + escHtml(t.tp1 || '-') + ' (' + escHtml(t.risk) + ')</strong></div>' +
          '</div>' +
          '<div class="open-card-actions">' +
            '<button class="act-btn primary" style="flex:1;" onclick="openUpdate(' + JSON.stringify(t.id) + ')">Quick Status</button>' +
            '<button class="act-btn" onclick="openAddTradeModal(' + JSON.stringify(t.id) + ')">Edit</button>' +
            '<button class="act-btn" onclick="openDetailModal(' + JSON.stringify(t.id) + ')">Inspect</button>' +
          '</div>' +
        '</div>';
      }).join('');
    }
  }

  if (typeof Chart === 'undefined') return;

  // 1. Equity Curve Chart
  var eqCanvas = document.getElementById('chartEquity');
  if (eqCanvas) {
    var eqCtx = eqCanvas.getContext('2d');
    if (S.equityChart) S.equityChart.destroy();

    var isPct = S.equityMode === 'pct';
    var labels = ['Start'].concat(st.equityPoints.map(function(p) { return p.label; }));
    var values = [0].concat(st.equityPoints.map(function(p) { return isPct ? p.cumPct : p.cumRR; }));
    var lastVal = values[values.length - 1] || 0;
    var lineColor = lastVal >= 0 ? '#10b981' : '#f43f5e';

    var grad = eqCtx.createLinearGradient(0, 0, 0, 260);
    grad.addColorStop(0, lastVal >= 0 ? 'rgba(16, 185, 129, 0.28)' : 'rgba(244, 63, 94, 0.28)');
    grad.addColorStop(1, 'rgba(9, 9, 11, 0)');

    S.equityChart = new Chart(eqCtx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          data: values,
          borderColor: lineColor,
          backgroundColor: grad,
          borderWidth: 2.2,
          fill: true,
          tension: 0.28,
          pointRadius: values.length > 25 ? 2 : 3.5,
          pointBackgroundColor: lineColor
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#18181b',
            borderColor: 'rgba(255,255,255,0.12)',
            borderWidth: 1,
            callbacks: {
              label: function(ctx) {
                var v = ctx.parsed.y;
                return (v >= 0 ? '+' : '') + v.toFixed(2) + (isPct ? '%' : 'R');
              }
            }
          }
        },
        scales: {
          x: {
            ticks: { color: '#71717a', maxTicksLimit: 8, font: { family: 'JetBrains Mono', size: 10 } },
            grid: { color: 'rgba(255,255,255,0.04)' }
          },
          y: {
            ticks: {
              color: '#71717a',
              font: { family: 'JetBrains Mono', size: 10 },
              callback: function(v) { return (v >= 0 ? '+' : '') + v + (isPct ? '%' : 'R'); }
            },
            grid: { color: 'rgba(255,255,255,0.05)' }
          }
        }
      }
    });
  }

  // 2. Outcome Donut Chart
  var wlCanvas = document.getElementById('chartWL');
  if (wlCanvas) {
    var wlCtx = wlCanvas.getContext('2d');
    if (S.wlChart) S.wlChart.destroy();

    S.wlChart = new Chart(wlCtx, {
      type: 'doughnut',
      data: {
        labels: ['Wins', 'Losses', 'Breakeven', 'Open'],
        datasets: [{
          data: [st.wins, st.losses, st.bes, st.open],
          backgroundColor: [
            'rgba(16, 185, 129, 0.78)',
            'rgba(244, 63, 94, 0.78)',
            'rgba(245, 158, 11, 0.78)',
            'rgba(56, 189, 248, 0.65)'
          ],
          borderColor: '#131317',
          borderWidth: 2,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#a1a1aa', font: { family: 'Inter', size: 11 }, padding: 14, boxWidth: 10 }
          }
        }
      }
    });
  }

  // 3. Per-Trade RR Bar Chart
  var rrCanvas = document.getElementById('chartRR');
  if (rrCanvas) {
    var rrCtx = rrCanvas.getContext('2d');
    if (S.rrChart) S.rrChart.destroy();

    var rrPoints = st.equityPoints.slice(-18);

    S.rrChart = new Chart(rrCtx, {
      type: 'bar',
      data: {
        labels: rrPoints.map(function(p) { return p.trade.pair; }),
        datasets: [{
          data: rrPoints.map(function(p) { return p.rr; }),
          backgroundColor: rrPoints.map(function(p) {
            return p.rr > 0 ? 'rgba(16, 185, 129, 0.72)' : p.rr < 0 ? 'rgba(244, 63, 94, 0.72)' : 'rgba(245, 158, 11, 0.72)';
          }),
          borderRadius: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: {
            ticks: { color: '#71717a', font: { family: 'JetBrains Mono', size: 10 } },
            grid: { display: false }
          },
          y: {
            ticks: {
              color: '#71717a',
              font: { family: 'JetBrains Mono', size: 10 },
              callback: function(v) { return (v >= 0 ? '+' : '') + v + 'R'; }
            },
            grid: { color: 'rgba(255,255,255,0.05)' }
          }
        }
      }
    });
  }

  renderCalendarHeatmap();
}

// Shared helper: map YYYY-MM into daily totals for Calendar Heatmap & PNG Studio
function buildMonthDailyMap(monthKey) {
  var parts = String(monthKey || '').split('-');
  var year = parseInt(parts[0], 10);
  var monthIdx = parseInt(parts[1], 10) - 1; // 0-based
  if (isNaN(year) || isNaN(monthIdx)) {
    var now = new Date();
    year = now.getFullYear();
    monthIdx = now.getMonth();
  }

  var daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  var firstDow = new Date(year, monthIdx, 1).getDay(); // 0=Sun..6=Sat
  var mondayOffset = (firstDow + 6) % 7; // Mon=0..Sun=6

  var dayMap = {};
  getMarketTrades().forEach(function(t) {
    var d = new Date(t.date);
    if (isNaN(d.getTime())) return;
    if (d.getFullYear() !== year || d.getMonth() !== monthIdx) return;
    var dayNum = d.getDate();
    if (!dayMap[dayNum]) {
      dayMap[dayNum] = { count: 0, closed: 0, netRR: 0, netPct: 0, wins: 0, losses: 0, open: 0 };
    }
    var cell = dayMap[dayNum];
    cell.count++;
    if (t.status === 'OPEN') {
      cell.open++;
      return;
    }
    cell.closed++;
    if (t.status === 'WIN') cell.wins++;
    if (t.status === 'LOSS') cell.losses++;

    var rrNum = parseFloat(t.rr);
    if (isNaN(rrNum) && t.status === 'LOSS') {
      var rParsed = parseFloat(String(t.risk || '1').replace(/[^0-9.\-]/g, ''));
      rrNum = !isNaN(rParsed) && rParsed > 0 ? -rParsed : -1;
    } else if (isNaN(rrNum) && t.status === 'BE') {
      rrNum = 0;
    }
    if (!isNaN(rrNum)) cell.netRR += rrNum;

    var pctNum = parseFloat(t.pnl);
    if (!isNaN(pctNum)) cell.netPct += pctNum;
  });

  var label = new Date(year, monthIdx, 1).toLocaleString('default', { month: 'long', year: 'numeric' });
  return {
    year: year,
    monthIdx: monthIdx,
    monthKey: year + '-' + String(monthIdx + 1).padStart(2, '0'),
    label: label,
    daysInMonth: daysInMonth,
    mondayOffset: mondayOffset,
    dayMap: dayMap
  };
}

function renderCalendarHeatmap() {
  var container = document.getElementById('pnlCalendar');
  if (!container) return;

  var sel = document.getElementById('dashMonth');
  var selVal = sel ? sel.value : '';
  if (!selVal || selVal === 'ALL') {
    var now = new Date();
    selVal = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  }

  var cal = buildMonthDailyMap(selVal);
  var sub = document.getElementById('calSubtitle');
  if (sub) {
    sub.textContent = cal.label + ' \u2022 Daily Net R, Gain %, and trade count \u2022 Click any active day to inspect';
  }

  var today = new Date();
  var isCurMonth = today.getFullYear() === cal.year && today.getMonth() === cal.monthIdx;
  var todayDay = today.getDate();

  var dows = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var html = dows.map(function(d) {
    return '<div class="cal-dow">' + d + '</div>';
  }).join('');

  for (var s = 0; s < cal.mondayOffset; s++) {
    html += '<div class="cal-cell empty"></div>';
  }

  for (var day = 1; day <= cal.daysInMonth; day++) {
    var info = cal.dayMap[day];
    var dateKey = cal.monthKey + '-' + String(day).padStart(2, '0');
    var cls = 'cal-cell';
    if (isCurMonth && day === todayDay) cls += ' today';

    if (!info) {
      html += '<div class="' + cls + '">' +
        '<div class="cal-day-top"><span class="cal-day-num">' + day + '</span></div>' +
      '</div>';
    } else {
      cls += ' has-trades';
      if (info.closed === 0 || Math.abs(info.netRR) < 0.005) {
        cls += ' be-day';
      } else if (info.netRR > 0) {
        cls += ' win-day';
      } else {
        cls += ' loss-day';
      }

      var rrTxt = info.closed > 0
        ? ((info.netRR >= 0 ? '+' : '') + info.netRR.toFixed(2) + 'R')
        : (info.open + ' Open');
      var rrColor = info.closed === 0 ? 'info' : info.netRR > 0 ? 'pos' : info.netRR < 0 ? 'neg' : 'warn';
      var pctTxt = info.netPct !== 0 ? ((info.netPct >= 0 ? '+' : '') + info.netPct.toFixed(1) + '%') : '';

      html += '<div class="' + cls + '" onclick="openDayModal(\'' + dateKey + '\')">' +
        '<div class="cal-day-top">' +
          '<span class="cal-day-num">' + day + '</span>' +
          '<span class="cal-trade-cnt">' + info.count + 'T</span>' +
        '</div>' +
        '<div class="cal-day-rr ' + rrColor + '">' + rrTxt + '</div>' +
        (pctTxt ? '<div class="cal-day-pct">' + pctTxt + '</div>' : '<div class="cal-day-pct">&nbsp;</div>') +
      '</div>';
    }
  }

  container.innerHTML = html;
}
