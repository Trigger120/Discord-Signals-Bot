// Format Date/Time helpers
function toLocalDateTimeInput(isoStr) {
  var d = isoStr ? new Date(isoStr) : new Date();
  if (isNaN(d.getTime())) d = new Date();
  var pad = function(n) { return String(n).padStart(2, '0'); };
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
    'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function formatShortDate(isoStr) {
  var d = new Date(isoStr);
  if (isNaN(d.getTime())) return 'N/A';
  return String(d.getDate()).padStart(2, '0') + '/' +
    String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
}

function formatFullDateTime(isoStr) {
  if (!isoStr) return '-';
  var d = new Date(isoStr);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleString(undefined, {
    year: 'numeric', month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit'
  });
}

// Populate month dropdowns across Dashboard, Journal, and Reports
function populateMonths() {
  var months = {};
  var marketTrades = getMarketTrades();
  marketTrades.forEach(function(t) {
    var d = new Date(t.date);
    if (isNaN(d.getTime())) return;
    var k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    months[k] = true;
  });

  var now = new Date();
  var cur = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  if (!months[cur]) months[cur] = true;

  var keys = Object.keys(months).sort().reverse();

  ['monthFilter', 'dashMonth', 'reportMonth'].forEach(function(id) {
    var sel = document.getElementById(id);
    if (!sel) return;
    var prev = sel.value || cur;

    var opts = keys.map(function(k) {
      var parts = k.split('-');
      var lbl = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, 1)
        .toLocaleString('default', { month: 'long', year: 'numeric' });
      return '<option value="' + k + '"' + (k === prev ? ' selected' : '') + '>' + escHtml(lbl) + '</option>';
    });

    if (id !== 'reportMonth') {
      opts.push('<option value="ALL"' + (prev === 'ALL' ? ' selected' : '') + '>All Time</option>');
    }

    sel.innerHTML = opts.join('');
    if (!sel.value && keys.length) sel.value = keys[0];
  });
}

function getMonthTrades(selId) {
  var marketTrades = getMarketTrades();
  var sel = document.getElementById(selId);
  if (!sel || !sel.value || sel.value === 'ALL') return marketTrades;

  var month = sel.value;
  return marketTrades.filter(function(t) {
    var d = new Date(t.date);
    if (isNaN(d.getTime())) return false;
    var k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    return k === month;
  });
}

function getSelectedPeriodLabel(selId) {
  var sel = document.getElementById(selId);
  if (!sel || sel.selectedIndex < 0) return 'ALL DATA';
  return sel.options[sel.selectedIndex].text;
}

// Directional RR Calculator
function calcRR(entry, sl, target, dir) {
  if (isNaN(entry) || isNaN(sl) || isNaN(target)) return null;
  var riskDist = Math.abs(entry - sl);
  if (riskDist === 0) return null;
  if (dir === 'SHORT') {
    return (entry - target) / riskDist;
  }
  if (dir === 'LONG') {
    return (target - entry) / riskDist;
  }
  return Math.abs(target - entry) / riskDist;
}

// Initialize clickable tag chips inside Trade Modal
function initTradeFormChips() {
  var setupBox = document.getElementById('setupChips');
  if (setupBox) {
    setupBox.innerHTML = (S.settings.setups || []).map(function(name) {
      return '<button type="button" class="chip" data-val="' + escHtml(name) + '" onclick="pickSingleChip(this, \'setupChips\', \'mSetup\')">' + escHtml(name) + '</button>';
    }).join('');
  }

  var confBox = document.getElementById('confluenceChips');
  if (confBox) {
    confBox.innerHTML = (S.settings.confluences || []).map(function(name) {
      return '<button type="button" class="chip" data-val="' + escHtml(name) + '" onclick="this.classList.toggle(\'active\')">' + escHtml(name) + '</button>';
    }).join('');
  }

  var emoBox = document.getElementById('emotionChips');
  if (emoBox) {
    emoBox.innerHTML = (S.settings.emotions || []).map(function(name) {
      return '<button type="button" class="chip" data-val="' + escHtml(name) + '" onclick="this.classList.toggle(\'active\')">' + escHtml(name) + '</button>';
    }).join('');
  }

  var misBox = document.getElementById('mistakeChips');
  if (misBox) {
    misBox.innerHTML = (S.settings.mistakes || []).map(function(name) {
      var extraCls = name.indexOf('None') === 0 ? '' : ' neg-chip';
      return '<button type="button" class="chip' + extraCls + '" data-val="' + escHtml(name) + '" onclick="this.classList.toggle(\'active\')">' + escHtml(name) + '</button>';
    }).join('');
  }
}

function pickSingleChip(btn, groupId, inputId) {
  var wasActive = btn.classList.contains('active');
  document.querySelectorAll('#' + groupId + ' .chip').forEach(function(c) {
    c.classList.remove('active');
  });
  if (!wasActive) {
    btn.classList.add('active');
    document.getElementById(inputId).value = btn.dataset.val;
  } else {
    document.getElementById(inputId).value = '';
  }
}

function getActiveChips(groupId) {
  return Array.from(document.querySelectorAll('#' + groupId + ' .chip.active')).map(function(c) {
    return c.dataset.val;
  });
}

function setActiveChips(groupId, values) {
  var map = {};
  (values || []).forEach(function(v) { map[v] = true; });
  document.querySelectorAll('#' + groupId + ' .chip').forEach(function(c) {
    c.classList.toggle('active', Boolean(map[c.dataset.val]));
  });
}

// Form Quick Controls
function pickPairChip(btn, pair) {
  document.querySelectorAll('#pairPresetChips .chip').forEach(function(c) {
    c.classList.remove('active');
  });
  btn.classList.add('active');
  document.getElementById('mPair').value = pair;
}

function onManualPairType(val) {
  var up = String(val || '').trim().toUpperCase();
  document.querySelectorAll('#pairPresetChips .chip').forEach(function(c) {
    c.classList.toggle('active', c.textContent.trim() === up);
  });
}

function setFormDir(dir) {
  document.getElementById('mDir').value = dir;
  document.getElementById('mDirLong').classList.toggle('active', dir === 'LONG');
  document.getElementById('mDirShort').classList.toggle('active', dir === 'SHORT');
  recalcFormMetrics();
}

function setFormRisk(risk) {
  document.getElementById('mRisk').value = risk;
  recalcFormMetrics();
}

function setFormRating(stars) {
  document.getElementById('mRating').value = String(stars);
  document.querySelectorAll('#mStarRating .star-btn').forEach(function(btn) {
    btn.classList.toggle('active', parseInt(btn.dataset.star, 10) <= stars);
  });
  var labels = ['Unrated', '1/5 Poor', '2/5 Subpar', '3/5 Decent', '4/5 Solid', '5/5 A+ Exec'];
  document.getElementById('mRatingLabel').textContent = labels[stars] || 'Unrated';
}

function setUpRating(stars) {
  document.getElementById('upRating').value = String(stars);
  document.querySelectorAll('#upStarRating .star-btn').forEach(function(btn) {
    btn.classList.toggle('active', parseInt(btn.dataset.star, 10) <= stars);
  });
}

function syncResultFromStatus() {
  var st = document.getElementById('mStatus').value;
  var res = document.getElementById('mResult');
  if (!res) return;
  if (st === 'OPEN') res.value = 'RUNNING';
  else if (st === 'WIN') res.value = 'FULL TP';
  else if (st === 'LOSS') res.value = 'SL HIT';
  else if (st === 'BE') res.value = 'BREAKEVEN';
  recalcFormMetrics();
}

function syncStatusFromResult() {
  var res = document.getElementById('mResult').value;
  var st = document.getElementById('mStatus');
  if (!st) return;
  if (res.indexOf('TP') !== -1 || res === 'PARTIAL WIN' || res === 'FULL TP') st.value = 'WIN';
  else if (res === 'SL HIT' || res === 'CLOSED') st.value = 'LOSS';
  else if (res === 'BREAKEVEN') st.value = 'BE';
  else if (res === 'RUNNING') st.value = 'OPEN';
  recalcFormMetrics();
}

function recalcFormMetrics() {
  var dir = document.getElementById('mDir').value || 'LONG';
  var e = parseFloat(document.getElementById('mEntry').value);
  var s = parseFloat(document.getElementById('mSL').value);
  var exitP = parseFloat(document.getElementById('mExitPrice').value);

  var tps = [1, 2, 3].map(function(i) {
    var p = parseFloat(document.getElementById('mTP' + i).value);
    var alloc = parseFloat(document.getElementById('mTP' + i + 'Alloc').value);
    var hit = document.getElementById('mTP' + i + 'Hit').checked;
    var rr = calcRR(e, s, p, dir);
    var outEl = document.getElementById('mTP' + i + 'RR');
    if (outEl) {
      outEl.textContent = rr !== null ? (rr >= 0 ? '+' : '') + rr.toFixed(2) + 'R' : '-';
    }
    return { price: p, alloc: alloc, hit: hit, rr: rr };
  });

  var planned = null;
  // Weighted planned RR if allocations exist, else max TP RR
  var totalAlloc = 0;
  var weightedRR = 0;
  tps.forEach(function(tp) {
    if (tp.rr !== null && !isNaN(tp.alloc) && tp.alloc > 0) {
      weightedRR += tp.rr * (tp.alloc / 100);
      totalAlloc += tp.alloc;
    }
  });

  if (totalAlloc > 0) {
    planned = weightedRR;
  } else {
    var validRRs = tps.filter(function(tp) { return tp.rr !== null; }).map(function(tp) { return tp.rr; });
    if (validRRs.length) planned = validRRs[validRRs.length - 1];
  }

  var previewEl = document.getElementById('liveFormRRPreview');
  if (previewEl) {
    if (!isNaN(exitP) && !isNaN(e) && !isNaN(s)) {
      var exitRR = calcRR(e, s, exitP, dir);
      previewEl.textContent = 'Exit RR: ' + (exitRR !== null ? (exitRR >= 0 ? '+' : '') + exitRR.toFixed(2) + 'R' : '-') +
        (planned !== null ? ' | Planned: ' + planned.toFixed(2) + 'R' : '');
    } else {
      previewEl.textContent = 'Planned RR: ' + (planned !== null ? planned.toFixed(2) + 'R' : '-');
    }
  }
}

// Chart Image Upload & Removal
function handleChartUpload(input, slot) {
  var file = input.files && input.files[0];
  if (!file) return;
  compressChartImage(file, function(dataUrl) {
    if (slot === 'before') {
      S.formBeforeImg = dataUrl;
      showChartImgPreview('before', dataUrl);
    } else {
      S.formAfterImg = dataUrl;
      showChartImgPreview('after', dataUrl);
    }
  });
}

function setPasteSlot(slot) {
  S.activePasteSlot = slot === 'after' ? 'after' : 'before';
  var bBtn = document.getElementById('pasteTargetBefore');
  var aBtn = document.getElementById('pasteTargetAfter');
  var bZone = document.getElementById('beforeDropZone');
  var aZone = document.getElementById('afterDropZone');
  if (bBtn) bBtn.classList.toggle('active', S.activePasteSlot === 'before');
  if (aBtn) aBtn.classList.toggle('active', S.activePasteSlot === 'after');
  if (bZone) bZone.classList.toggle('active-paste', S.activePasteSlot === 'before');
  if (aZone) aZone.classList.toggle('active-paste', S.activePasteSlot === 'after');
}

function showChartImgPreview(slot, dataUrl) {
  var img = document.getElementById(slot + 'ImgPreview');
  var rm = document.getElementById(slot + 'ImgRm');
  var lbl = document.getElementById(slot + 'FileLbl');
  if (img && dataUrl) {
    img.src = dataUrl;
    img.style.display = 'block';
    if (rm) rm.style.display = 'inline-block';
    if (lbl) lbl.textContent = 'Screenshot attached (click image to zoom)';
  } else if (img) {
    img.src = '';
    img.style.display = 'none';
    if (rm) rm.style.display = 'none';
    if (lbl) lbl.textContent = slot === 'before'
      ? 'Upload or press Ctrl+V to paste before-entry chart'
      : 'Upload or press Ctrl+V to paste after-exit chart';
  }
}

function removeChartImg(slot, evt) {
  if (evt) {
    evt.preventDefault();
    evt.stopPropagation();
  }
  if (slot === 'before') {
    S.formBeforeImg = '';
    var bf = document.getElementById('mBeforeFile');
    if (bf) bf.value = '';
    showChartImgPreview('before', '');
  } else {
    S.formAfterImg = '';
    var af = document.getElementById('mAfterFile');
    if (af) af.value = '';
    showChartImgPreview('after', '');
  }
}

function renderPairPresetsForMarket(mkt, currentPair) {
  var list = (typeof MARKET_PAIRS !== 'undefined' && MARKET_PAIRS[mkt]) ? MARKET_PAIRS[mkt] : MARKET_PAIRS.CRYPTO;
  var box = document.getElementById('pairPresetChips');
  if (!box) return;
  box.innerHTML = list.map(function(p) {
    var act = currentPair === p ? ' active' : '';
    return '<button type="button" class="chip' + act + '" onclick="pickPairChip(this, \'' + p + '\')">' + p + '</button>';
  }).join('');
}

function setFormMarket(mkt, keepExistingPair) {
  var market = mkt === 'FOREX' ? 'FOREX' : 'CRYPTO';
  var inp = document.getElementById('mMarket');
  if (inp) inp.value = market;

  var cBtn = document.getElementById('mMarketCrypto');
  var fBtn = document.getElementById('mMarketForex');
  if (cBtn) cBtn.classList.toggle('active', market === 'CRYPTO');
  if (fBtn) fBtn.classList.toggle('active', market === 'FOREX');

  var pairInput = document.getElementById('mPair');
  if (!keepExistingPair && pairInput) {
    pairInput.value = market === 'FOREX' ? 'XAUUSD' : 'BTCUSDT';
    var sessEl = document.getElementById('mSession');
    if (sessEl) sessEl.value = market === 'FOREX' ? 'New York' : 'Crypto 24/7';
  }
  renderPairPresetsForMarket(market, pairInput ? pairInput.value.trim().toUpperCase() : '');
}

// Open Add or Edit Trade Modal
function openAddTradeModal(tradeId) {
  initTradeFormChips();
  var t = tradeId ? S.trades.find(function(x) { return String(x.id) === String(tradeId); }) : null;

  document.getElementById('editTradeId').value = t ? String(t.id) : '';
  document.getElementById('tradeModalTitle').textContent = t ? 'Edit Trade — ' + t.pair : 'Log New Trade';
  document.getElementById('saveTradeBtn').textContent = t ? 'Update Trade' : 'Save Trade to Journal';

  var defaultMkt = t ? (t.market || 'CRYPTO') : (S.activeMarket === 'FOREX' ? 'FOREX' : 'CRYPTO');
  var defaultPair = t ? t.pair : (defaultMkt === 'FOREX' ? 'XAUUSD' : 'BTCUSDT');

  document.getElementById('mPair').value = defaultPair;
  setFormMarket(defaultMkt, true);
  onManualPairType(defaultPair);
  setFormDir(t ? t.dir : 'LONG');
  document.getElementById('mDate').value = toLocalDateTimeInput(t ? t.date : null);
  document.getElementById('mExitDate').value = t && t.exitDate ? toLocalDateTimeInput(t.exitDate) : '';

  document.getElementById('mSession').value = (t && t.session) ? t.session : (defaultMkt === 'FOREX' ? 'New York' : 'Crypto 24/7');
  document.getElementById('mTimeframe').value = (t && t.timeframe) ? t.timeframe : '15m';
  document.getElementById('mOrderType').value = (t && t.orderType) ? t.orderType : 'Market';
  document.getElementById('mCondition').value = (t && t.condition) ? t.condition : 'Trending';

  document.getElementById('mEntry').value = t ? t.entry : '';
  document.getElementById('mSL').value = t ? t.sl : '';
  document.getElementById('mExitPrice').value = t ? t.exitPrice : '';
  document.getElementById('mRisk').value = t ? (t.risk || '1R') : '1R';

  [1, 2, 3].forEach(function(i) {
    document.getElementById('mTP' + i).value = t ? (t['tp' + i] || '') : '';
    document.getElementById('mTP' + i + 'Alloc').value = t ? (t['tp' + i + 'Alloc'] || '') : '';
    document.getElementById('mTP' + i + 'Hit').checked = t ? Boolean(t['tp' + i + 'Hit']) : false;
  });

  document.getElementById('mStatus').value = t ? t.status : 'OPEN';
  document.getElementById('mResult').value = t ? (t.result || 'RUNNING') : 'RUNNING';
  document.getElementById('mRR').value = t && t.rr !== null ? t.rr : '';
  document.getElementById('mFees').value = t ? (t.fees || '') : '';
  document.getElementById('mPnL').value = t && t.pnl !== null ? t.pnl : '';

  document.getElementById('mSetup').value = t ? (t.setup || '') : '';
  setActiveChips('setupChips', t && t.setup ? [t.setup] : []);
  setActiveChips('confluenceChips', t ? t.confluences : []);
  setActiveChips('emotionChips', t ? t.emotions : []);
  setActiveChips('mistakeChips', t ? t.mistakes : []);
  setFormRating(t ? (t.rating || 0) : 0);

  document.getElementById('mPreNote').value = t ? (t.preNote || '') : '';
  document.getElementById('mNote').value = t ? (t.note || '') : '';
  document.getElementById('mBeforeUrl').value = t ? (t.beforeUrl || '') : '';
  document.getElementById('mAfterUrl').value = t ? (t.afterUrl || '') : '';

  S.formBeforeImg = t ? (t.beforeImg || '') : '';
  S.formAfterImg = t ? (t.afterImg || '') : '';
  showChartImgPreview('before', S.formBeforeImg);
  showChartImgPreview('after', S.formAfterImg);

  recalcFormMetrics();
  openModal('addTradeModal');
}

// Compute smart fallback RR if user left Net RR blank
function inferTradeRR(params) {
  var entry = parseFloat(params.entry);
  var sl = parseFloat(params.sl);
  var exitPrice = parseFloat(params.exitPrice);

  if (params.status === 'BE') return '0.00';

  if (!isNaN(exitPrice) && !isNaN(entry) && !isNaN(sl)) {
    var exRR = calcRR(entry, sl, exitPrice, params.dir);
    if (exRR !== null) return exRR.toFixed(2);
  }

  if (params.status === 'LOSS') {
    var rNum = parseFloat(String(params.risk || '1').replace(/[^0-9.\-]/g, ''));
    return (!isNaN(rNum) && rNum > 0 ? -rNum : -1).toFixed(2);
  }

  // Check if partial TPs were hit
  var hitTotal = 0;
  var hitWeight = 0;
  [1, 2, 3].forEach(function(i) {
    if (params['tp' + i + 'Hit'] && params['tp' + i]) {
      var r = calcRR(entry, sl, parseFloat(params['tp' + i]), params.dir);
      var al = parseFloat(params['tp' + i + 'Alloc']);
      if (r !== null) {
        if (!isNaN(al) && al > 0) {
          hitTotal += r * (al / 100);
          hitWeight += al;
        } else {
          hitTotal = r;
        }
      }
    }
  });
  if (hitWeight > 0) return hitTotal.toFixed(2);
  if (hitTotal !== 0) return hitTotal.toFixed(2);

  // Fallback to TP1/TP2/TP3
  var fallbackTP = params.tp1 || params.tp2 || params.tp3;
  if (fallbackTP && !isNaN(entry) && !isNaN(sl)) {
    var rr = calcRR(entry, sl, parseFloat(fallbackTP), params.dir);
    if (rr !== null) return rr.toFixed(2);
  }
  return null;
}

// Save Trade (Add or Update Existing)
function saveTradeForm() {
  var pairVal = document.getElementById('mPair').value.trim().toUpperCase();
  var entryVal = document.getElementById('mEntry').value.trim();

  if (!pairVal) {
    toast('Please enter a trading pair!', 'err');
    return;
  }
  if (!entryVal) {
    toast('Please enter the entry price!', 'err');
    return;
  }

  var editId = document.getElementById('editTradeId').value;
  var dateInput = document.getElementById('mDate').value;
  var exitDateInput = document.getElementById('mExitDate').value;

  var tradeObj = {
    id: editId ? (isNaN(Number(editId)) ? editId : Number(editId)) : Date.now(),
    market: document.getElementById('mMarket') ? document.getElementById('mMarket').value : 'CRYPTO',
    date: dateInput ? new Date(dateInput).toISOString() : new Date().toISOString(),
    exitDate: exitDateInput ? new Date(exitDateInput).toISOString() : '',
    pair: pairVal,
    dir: document.getElementById('mDir').value || 'LONG',
    session: document.getElementById('mSession').value,
    timeframe: document.getElementById('mTimeframe').value,
    orderType: document.getElementById('mOrderType').value,
    condition: document.getElementById('mCondition').value,

    entry: entryVal,
    sl: document.getElementById('mSL').value.trim(),
    exitPrice: document.getElementById('mExitPrice').value.trim(),
    risk: document.getElementById('mRisk').value.trim() || '1R',

    tp1: document.getElementById('mTP1').value.trim(),
    tp2: document.getElementById('mTP2').value.trim(),
    tp3: document.getElementById('mTP3').value.trim(),
    tp1Alloc: document.getElementById('mTP1Alloc').value.trim(),
    tp2Alloc: document.getElementById('mTP2Alloc').value.trim(),
    tp3Alloc: document.getElementById('mTP3Alloc').value.trim(),
    tp1Hit: document.getElementById('mTP1Hit').checked,
    tp2Hit: document.getElementById('mTP2Hit').checked,
    tp3Hit: document.getElementById('mTP3Hit').checked,

    status: document.getElementById('mStatus').value,
    result: document.getElementById('mResult').value,
    fees: document.getElementById('mFees').value.trim(),
    pnl: document.getElementById('mPnL').value.trim() || null,

    setup: document.getElementById('mSetup').value.trim(),
    confluences: getActiveChips('confluenceChips'),
    emotions: getActiveChips('emotionChips'),
    mistakes: getActiveChips('mistakeChips'),
    rating: parseInt(document.getElementById('mRating').value || '0', 10) || 0,

    preNote: document.getElementById('mPreNote').value.trim(),
    note: document.getElementById('mNote').value.trim(),
    beforeUrl: document.getElementById('mBeforeUrl').value.trim(),
    beforeImg: S.formBeforeImg || '',
    afterUrl: document.getElementById('mAfterUrl').value.trim(),
    afterImg: S.formAfterImg || ''
  };

  var manualRR = document.getElementById('mRR').value.trim();
  if (manualRR !== '' && !isNaN(parseFloat(manualRR))) {
    tradeObj.rr = parseFloat(manualRR).toFixed(2);
  } else {
    tradeObj.rr = inferTradeRR(tradeObj);
  }

  var normalized = normalizeTrade(tradeObj);

  if (editId) {
    var idx = S.trades.findIndex(function(x) { return String(x.id) === String(editId); });
    if (idx !== -1) {
      S.trades[idx] = normalized;
    } else {
      S.trades.unshift(normalized);
    }
    toast('Trade updated!', 'ok');
  } else {
    S.trades.unshift(normalized);
    toast('Trade logged to journal!', 'ok');
  }

  S.trades.sort(function(a, b) { return new Date(b.date) - new Date(a.date); });
  saveTrades();
  closeModal('addTradeModal');
  refreshAllViews();
}

// Filtering & Rendering Journal Table
function setFilter(el, f) {
  S.jFilter = f;
  document.querySelectorAll('.fbtn').forEach(function(b) {
    b.classList.remove('active');
  });
  if (el) el.classList.add('active');
  renderJournal();
}

function getFilteredJournalTrades() {
  var trades = getMonthTrades('monthFilter');

  if (S.jFilter !== 'ALL') {
    trades = trades.filter(function(t) { return t.status === S.jFilter; });
  }

  var dirFilter = document.getElementById('jDirFilter') ? document.getElementById('jDirFilter').value : 'ALL';
  if (dirFilter !== 'ALL') {
    trades = trades.filter(function(t) { return t.dir === dirFilter; });
  }

  var sessFilter = document.getElementById('jSessionFilter') ? document.getElementById('jSessionFilter').value : 'ALL';
  if (sessFilter !== 'ALL') {
    trades = trades.filter(function(t) { return t.session === sessFilter; });
  }

  var q = document.getElementById('jSearch') ? document.getElementById('jSearch').value.trim().toLowerCase() : '';
  if (q) {
    trades = trades.filter(function(t) {
      var haystack = [
        t.pair, t.dir, t.setup, t.session, t.timeframe, t.result, t.note, t.preNote,
        (t.confluences || []).join(' '),
        (t.emotions || []).join(' '),
        (t.mistakes || []).join(' ')
      ].join(' ').toLowerCase();
      return haystack.indexOf(q) !== -1;
    });
  }

  return trades;
}

function renderJournal() {
  var trades = getFilteredJournalTrades();

  // Summary strip
  var strip = document.getElementById('journalSummaryStrip');
  if (strip) {
    var wins = trades.filter(function(t) { return t.status === 'WIN'; }).length;
    var losses = trades.filter(function(t) { return t.status === 'LOSS'; }).length;
    var bes = trades.filter(function(t) { return t.status === 'BE'; }).length;
    var closed = wins + losses + bes;
    var wr = closed > 0 ? ((wins / closed) * 100).toFixed(1) + '%' : '0%';
    var netRR = trades.reduce(function(acc, t) {
      var v = parseFloat(t.rr);
      return acc + (!isNaN(v) ? v : 0);
    }, 0);
    var netPct = trades.reduce(function(acc, t) {
      var v = parseFloat(t.pnl);
      return acc + (!isNaN(v) ? v : 0);
    }, 0);

    strip.innerHTML =
      '<span>Showing<strong>' + trades.length + '</strong></span>' +
      '<span>Record<strong>' + wins + 'W / ' + losses + 'L / ' + bes + 'BE</strong></span>' +
      '<span>Win Rate<strong>' + wr + '</strong></span>' +
      '<span>Net RR<strong class="' + (netRR >= 0 ? 'pos' : 'neg') + '">' + (netRR >= 0 ? '+' : '') + netRR.toFixed(2) + 'R</strong></span>' +
      '<span>Net Gain %<strong class="' + (netPct >= 0 ? 'pos' : 'neg') + '">' + (netPct >= 0 ? '+' : '') + netPct.toFixed(2) + '%</strong></span>';
  }

  var tbody = document.getElementById('journalBody');
  if (!tbody) return;

  if (trades.length === 0) {
    tbody.innerHTML = '<tr><td colspan="14" class="no-data">No trades match this selection.</td></tr>';
    return;
  }

  tbody.innerHTML = trades.map(function(t, i) {
    var bc = t.status === 'WIN' ? 'b-win' : t.status === 'LOSS' ? 'b-loss' : t.status === 'BE' ? 'b-be' : 'b-open';
    var dc = t.dir === 'LONG' ? 'long' : 'short';
    var ds = formatShortDate(t.date);

    var rrNum = parseFloat(t.rr);
    var rrText = '-';
    var rrCls = '';
    if (!isNaN(rrNum)) {
      rrText = (rrNum > 0 ? '+' : '') + rrNum.toFixed(2) + 'R';
      rrCls = rrNum > 0 ? 'pos' : rrNum < 0 ? 'neg' : 'warn';
    }

    var pnlText = '-';
    var pnlCls = '';
    if (t.pnl !== null && t.pnl !== '') {
      var pv = parseFloat(t.pnl);
      if (!isNaN(pv)) {
        pnlText = (pv > 0 ? '+' : '') + pv.toFixed(2) + '%';
        pnlCls = pv >= 0 ? 'pos' : 'neg';
      } else {
        pnlText = escHtml(t.pnl);
      }
    }

    var tpSummary = [t.tp1, t.tp2, t.tp3].filter(Boolean).join(' / ') || '-';
    var sessTf = [t.session, t.timeframe].filter(Boolean).join(' &bull; ') || '-';
    var stars = t.rating ? ('<span class="warn">' + '&#9733;'.repeat(t.rating) + '</span>') : '<span style="color:var(--text-muted)">-</span>';
    var hasChart = Boolean(t.beforeImg || t.afterImg || t.beforeUrl || t.afterUrl);
    var mktTag = S.activeMarket === 'ALL'
      ? '<span class="mkt-tag ' + ((t.market || 'CRYPTO') === 'FOREX' ? 'forex' : 'crypto') + '">' + escHtml(t.market || 'CRYPTO') + '</span>'
      : '';

    return '<tr onclick="openDetailModal(' + JSON.stringify(t.id) + ')">' +
      '<td class="mono" style="color:var(--text-muted)">' + (i + 1) + '</td>' +
      '<td class="mono">' + ds + '</td>' +
      '<td style="font-weight:700;">' + escHtml(t.pair) + mktTag + (hasChart ? ' <span title="Has chart attachment" style="color:var(--sky);font-size:11px;">&#9635;</span>' : '') + '</td>' +
      '<td><span class="dir-badge ' + dc + '">' + escHtml(t.dir) + '</span></td>' +
      '<td style="color:var(--text-sec);font-size:11.5px;">' + sessTf + '</td>' +
      '<td>' + (t.setup ? '<span class="setup-pill">' + escHtml(t.setup) + '</span>' : '<span style="color:var(--text-muted)">-</span>') + '</td>' +
      '<td class="mono" style="font-size:11.5px;">' + escHtml(t.entry || '-') + ' <span style="color:var(--text-muted)">/</span> ' + escHtml(t.sl || '-') + '</td>' +
      '<td class="mono" style="font-size:11.5px;color:var(--text-sec)">' + escHtml(tpSummary) + '</td>' +
      '<td class="mono">' + escHtml(t.risk || '1R') + '</td>' +
      '<td class="mono ' + rrCls + '" style="font-weight:700;">' + rrText + '</td>' +
      '<td class="mono ' + pnlCls + '" style="font-weight:700;">' + pnlText + '</td>' +
      '<td>' + stars + '</td>' +
      '<td><span class="badge ' + bc + '">' + escHtml(t.status) + '</span></td>' +
      '<td onclick="event.stopPropagation()">' +
        '<div class="tbl-actions">' +
          '<button class="act-btn primary" onclick="openUpdate(' + JSON.stringify(t.id) + ')">Status</button>' +
          '<button class="act-btn" onclick="openAddTradeModal(' + JSON.stringify(t.id) + ')">Edit</button>' +
          '<button class="act-btn danger" onclick="deleteTrade(' + JSON.stringify(t.id) + ', event)">Del</button>' +
        '</div>' +
      '</td>' +
    '</tr>';
  }).join('');
}

// Detailed Trade Inspector Modal
function openDetailModal(id) {
  var t = S.trades.find(function(x) { return String(x.id) === String(id); });
  if (!t) return;

  var bc = t.status === 'WIN' ? 'b-win' : t.status === 'LOSS' ? 'b-loss' : t.status === 'BE' ? 'b-be' : 'b-open';
  var dc = t.dir === 'LONG' ? 'long' : 'short';
  var rrNum = parseFloat(t.rr);
  var rrStr = !isNaN(rrNum) ? (rrNum > 0 ? '+' : '') + rrNum.toFixed(2) + 'R' : '-';
  var pv = parseFloat(t.pnl);
  var pnlStr = t.pnl ? (!isNaN(pv) ? (pv > 0 ? '+' : '') + pv.toFixed(2) + '%' : escHtml(t.pnl)) : '-';

  document.getElementById('detailModalTitle').innerHTML =
    escHtml(t.pair) + ' <span class="dir-badge ' + dc + '" style="margin-left:8px;">' + escHtml(t.dir) + '</span>' +
    ' <span class="badge ' + bc + '" style="margin-left:6px;">' + escHtml(t.status) + '</span>';

  var tagList = function(arr, cls) {
    if (!arr || !arr.length) return '<span style="color:var(--text-muted);font-size:12px;">None</span>';
    return '<div class="chip-grid">' + arr.map(function(x) {
      return '<span class="chip active ' + (cls || '') + '">' + escHtml(x) + '</span>';
    }).join('') + '</div>';
  };

  var html =
    '<div class="detail-grid">' +
      '<div class="detail-stat"><span>Entry / Exit Time</span><strong style="font-size:12px;">' + formatFullDateTime(t.date) + '</strong></div>' +
      '<div class="detail-stat"><span>Session &amp; TF</span><strong>' + escHtml(t.session || '-') + ' / ' + escHtml(t.timeframe || '-') + '</strong></div>' +
      '<div class="detail-stat"><span>Net RR</span><strong class="' + (rrNum >= 0 ? 'pos' : 'neg') + '">' + rrStr + '</strong></div>' +
      '<div class="detail-stat"><span>Gain % (Fees)</span><strong class="' + (pv >= 0 ? 'pos' : 'neg') + '">' + pnlStr + (t.fees ? ' <small style="color:var(--text-muted)">(' + escHtml(t.fees) + '% fee)</small>' : '') + '</strong></div>' +
      '<div class="detail-stat"><span>Entry Price</span><strong>' + escHtml(t.entry || '-') + '</strong></div>' +
      '<div class="detail-stat"><span>Stop Loss</span><strong>' + escHtml(t.sl || '-') + '</strong></div>' +
      '<div class="detail-stat"><span>TP1 / TP2 / TP3</span><strong style="font-size:12px;">' + escHtml([t.tp1 || '-', t.tp2 || '-', t.tp3 || '-'].join(' / ')) + '</strong></div>' +
      '<div class="detail-stat"><span>Exit Price &amp; Rating</span><strong>' + escHtml(t.exitPrice || '-') + ' &bull; ' + (t.rating ? '<span class="warn">' + '&#9733;'.repeat(t.rating) + '</span>' : '-') + '</strong></div>' +
    '</div>' +

    '<div class="form-section">' +
      '<div class="g2">' +
        '<div><label style="font-size:11px;color:var(--text-muted);display:block;margin-bottom:6px;">SETUP &amp; RESULT</label>' +
          '<div style="font-size:13px;font-weight:600;">' + escHtml(t.setup || 'Not tagged') + ' <span style="color:var(--text-muted)">&bull;</span> ' + escHtml(t.result || t.status) + '</div>' +
        '</div>' +
        '<div><label style="font-size:11px;color:var(--text-muted);display:block;margin-bottom:6px;">CONFLUENCES</label>' + tagList(t.confluences) + '</div>' +
      '</div>' +
      '<div class="g2" style="margin-top:12px;">' +
        '<div><label style="font-size:11px;color:var(--text-muted);display:block;margin-bottom:6px;">EMOTIONAL STATE</label>' + tagList(t.emotions) + '</div>' +
        '<div><label style="font-size:11px;color:var(--text-muted);display:block;margin-bottom:6px;">MISTAKES</label>' + tagList(t.mistakes, 'neg-chip') + '</div>' +
      '</div>' +
    '</div>' +

    '<div class="g2">' +
      '<div class="form-section"><label style="font-size:11px;color:var(--text-muted);display:block;margin-bottom:6px;">PRE-TRADE THESIS</label><div style="font-size:12.5px;white-space:pre-wrap;">' + escHtml(t.preNote || 'No pre-trade thesis recorded.') + '</div></div>' +
      '<div class="form-section"><label style="font-size:11px;color:var(--text-muted);display:block;margin-bottom:6px;">POST-TRADE REVIEW</label><div style="font-size:12.5px;white-space:pre-wrap;">' + escHtml(t.note || 'No execution notes recorded.') + '</div></div>' +
    '</div>';

  if (t.beforeImg || t.beforeUrl || t.afterImg || t.afterUrl) {
    html += '<div class="detail-charts-grid">' +
      '<div class="detail-chart-card"><strong style="font-size:12px;">Before Entry Chart</strong>' +
        (t.beforeUrl ? '<div style="margin-top:6px;"><a href="' + escHtml(t.beforeUrl) + '" target="_blank" rel="noopener" style="color:var(--sky);font-size:12px;">Open TradingView / Link &rarr;</a></div>' : '') +
        (t.beforeImg ? '<img src="' + t.beforeImg + '" alt="Before entry chart" onclick="openLightbox(this.src, \'' + escHtml(t.pair) + ' — Before Entry\')">' : '') +
      '</div>' +
      '<div class="detail-chart-card"><strong style="font-size:12px;">After Exit Chart</strong>' +
        (t.afterUrl ? '<div style="margin-top:6px;"><a href="' + escHtml(t.afterUrl) + '" target="_blank" rel="noopener" style="color:var(--sky);font-size:12px;">Open TradingView / Link &rarr;</a></div>' : '') +
        (t.afterImg ? '<img src="' + t.afterImg + '" alt="After exit chart" onclick="openLightbox(this.src, \'' + escHtml(t.pair) + ' — After Exit\')">' : '') +
      '</div>' +
    '</div>';
  }

  html += '<div class="modal-footer-actions">' +
    '<button type="button" class="btn-secondary" onclick="closeModal(\'detailModal\'); openUpdate(' + JSON.stringify(t.id) + ');">Quick Status</button>' +
    '<button type="button" class="save-btn" onclick="closeModal(\'detailModal\'); openAddTradeModal(' + JSON.stringify(t.id) + ');">Edit Full Trade</button>' +
  '</div>';

  document.getElementById('detailModalBody').innerHTML = html;
  openModal('detailModal');
}

// Quick Update Modal
function openUpdate(id) {
  S.upId = id;
  S.upRes = '';

  document.querySelectorAll('#updateModal .res-btn').forEach(function(b) {
    b.classList.remove('active');
  });

  var t = S.trades.find(function(x) { return String(x.id) === String(id); });
  if (!t) return;

  var dc = t.dir === 'LONG' ? 'long' : 'short';
  var bc = t.status === 'WIN' ? 'b-win' : t.status === 'LOSS' ? 'b-loss' : t.status === 'BE' ? 'b-be' : 'b-open';

  document.getElementById('updateInfo').innerHTML =
    '<strong>' + escHtml(t.pair) + '</strong> <span class="dir-badge ' + dc + '">' + escHtml(t.dir) + '</span> ' +
    '<span class="mono" style="margin-left:8px;">Entry: ' + escHtml(t.entry) + ' &bull; SL: ' + escHtml(t.sl || '-') + '</span><br>' +
    '<span class="mono" style="color:var(--text-sec);">TPs: ' + escHtml([t.tp1 || '-', t.tp2 || '-', t.tp3 || '-'].join(' / ')) + ' &bull; Risk: ' + escHtml(t.risk) + '</span> ' +
    '<span class="badge ' + bc + '" style="margin-left:6px;">' + escHtml(t.status) + '</span>';

  if (t.result) {
    S.upRes = t.result;
    var btn = Array.from(document.querySelectorAll('#updateModal .res-btn')).find(function(b) {
      return b.textContent.trim() === t.result;
    });
    if (btn) btn.classList.add('active');
  }

  document.getElementById('upRR').value = t.rr !== null ? t.rr : '';
  document.getElementById('upPnL').value = t.pnl !== null ? t.pnl : '';
  document.getElementById('upExitPrice').value = t.exitPrice || '';
  document.getElementById('upNote').value = t.note || '';
  setUpRating(t.rating || 0);

  openModal('updateModal');
}

function setUpRes(el, r) {
  S.upRes = r;
  document.querySelectorAll('#updateModal .res-btn').forEach(function(b) {
    b.classList.remove('active');
  });
  el.classList.add('active');
}

function switchUpdateToFullEdit() {
  var id = S.upId;
  closeModal('updateModal');
  if (id) openAddTradeModal(id);
}

function saveUpdate() {
  if (!S.upRes) {
    toast('Select an execution result!', 'err');
    return;
  }

  var t = S.trades.find(function(x) { return String(x.id) === String(S.upId); });
  if (!t) return;

  t.result = S.upRes;
  var rrVal = document.getElementById('upRR').value.trim();
  t.rr = rrVal !== '' && !isNaN(parseFloat(rrVal)) ? parseFloat(rrVal).toFixed(2) : null;

  var pnlVal = document.getElementById('upPnL').value.trim();
  t.pnl = pnlVal || null;
  t.exitPrice = document.getElementById('upExitPrice').value.trim();
  t.rating = parseInt(document.getElementById('upRating').value || '0', 10) || 0;
  t.note = document.getElementById('upNote').value.trim();

  if (S.upRes.indexOf('TP') !== -1 || S.upRes === 'FULL TP' || S.upRes === 'PARTIAL WIN') {
    t.status = 'WIN';
  } else if (S.upRes === 'SL HIT' || S.upRes === 'CLOSED') {
    t.status = 'LOSS';
  } else if (S.upRes === 'BREAKEVEN' || S.upRes === 'TRAILED SL') {
    t.status = S.upRes === 'TRAILED SL' && parseFloat(t.rr) > 0 ? 'WIN' : 'BE';
  } else {
    t.status = 'OPEN';
  }

  if (t.status !== 'OPEN' && !t.exitDate) {
    t.exitDate = new Date().toISOString();
  }

  saveTrades();
  closeModal('updateModal');
  refreshAllViews();
  toast('Trade updated!', 'ok');
}

function deleteTrade(id, event) {
  if (event) event.stopPropagation();
  if (confirm('Delete this trade log permanently?')) {
    S.trades = S.trades.filter(function(t) { return String(t.id) !== String(id); });
    saveTrades();
    refreshAllViews();
    toast('Trade deleted.', 'ok');
  }
}

// Open Day Summary Modal when clicking a calendar heatmap day
function openDayModal(dateKey) {
  var dayTrades = getMarketTrades().filter(function(t) {
    var d = new Date(t.date);
    if (isNaN(d.getTime())) return false;
    var k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return k === dateKey;
  });

  if (!dayTrades.length) return;

  var parts = dateKey.split('-');
  var dObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
  var label = dObj.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  var netRR = dayTrades.reduce(function(acc, t) {
    var v = parseFloat(t.rr);
    return acc + (!isNaN(v) && t.status !== 'OPEN' ? v : 0);
  }, 0);

  document.getElementById('detailModalTitle').innerHTML =
    escHtml(label) + ' <span class="badge ' + (netRR >= 0 ? 'b-win' : 'b-loss') + '" style="margin-left:8px;">' +
    (netRR >= 0 ? '+' : '') + netRR.toFixed(2) + 'R</span>';

  var rows = dayTrades.map(function(t) {
    var dc = t.dir === 'LONG' ? 'long' : 'short';
    var bc = t.status === 'WIN' ? 'b-win' : t.status === 'LOSS' ? 'b-loss' : t.status === 'BE' ? 'b-be' : 'b-open';
    var rrNum = parseFloat(t.rr);
    var rrTxt = !isNaN(rrNum) ? ((rrNum >= 0 ? '+' : '') + rrNum.toFixed(2) + 'R') : '-';
    return '<div class="open-card" style="margin-bottom:10px;">' +
      '<div class="open-card-top">' +
        '<div class="open-card-pair">' + escHtml(t.pair) + ' <span class="dir-badge ' + dc + '">' + escHtml(t.dir) + '</span></div>' +
        '<span class="badge ' + bc + '">' + escHtml(t.status) + ' (' + rrTxt + ')</span>' +
      '</div>' +
      '<div style="font-size:12px; color:var(--text-sec);">' +
        (t.setup ? ('Setup: <strong>' + escHtml(t.setup) + '</strong> &bull; ') : '') +
        'Entry: <span class="mono">' + escHtml(t.entry) + '</span> &bull; SL: <span class="mono">' + escHtml(t.sl || '-') + '</span>' +
      '</div>' +
      (t.note ? '<div style="font-size:12px;color:var(--text-muted);">' + escHtml(t.note) + '</div>' : '') +
      '<div class="open-card-actions">' +
        '<button type="button" class="act-btn primary" onclick="openDetailModal(' + JSON.stringify(t.id) + ')">Inspect</button>' +
        '<button type="button" class="act-btn" onclick="closeModal(\'detailModal\'); openAddTradeModal(' + JSON.stringify(t.id) + ');">Edit</button>' +
      '</div>' +
    '</div>';
  }).join('');

  document.getElementById('detailModalBody').innerHTML = rows;
  openModal('detailModal');
}

// Clipboard Ctrl+V screenshot paste handler inside Add/Edit Trade Modal
window.addEventListener('paste', function(e) {
  var modal = document.getElementById('addTradeModal');
  if (!modal || !modal.classList.contains('open')) return;

  var items = (e.clipboardData && e.clipboardData.items) ? e.clipboardData.items : [];
  for (var i = 0; i < items.length; i++) {
    if (items[i].type && items[i].type.indexOf('image') !== -1) {
      var file = items[i].getAsFile();
      if (!file) continue;
      e.preventDefault();
      var slot = S.activePasteSlot || 'before';
      compressChartImage(file, function(dataUrl) {
        if (slot === 'before') {
          S.formBeforeImg = dataUrl;
          showChartImgPreview('before', dataUrl);
          setPasteSlot('after');
          toast('Chart pasted into Before slot!', 'ok');
        } else {
          S.formAfterImg = dataUrl;
          showChartImgPreview('after', dataUrl);
          toast('Chart pasted into After slot!', 'ok');
        }
      });
      break;
    }
  }
});
