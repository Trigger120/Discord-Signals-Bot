// Default Journal Configuration
var DEFAULT_SETTINGS = {
  handle: 'TRIGGERXBT',
  tagline: 'MONTHLY PERFORMANCE RECAP',
  setups: [
    'Liquidity Sweep',
    'OB + FVG',
    'Breakout Retest',
    'Trend Continuation',
    'Range Reversal',
    'Supply / Demand',
    'SMC BOS'
  ],
  confluences: [
    'HTF Bias Aligned',
    'Liquidity Swept',
    'BOS / CHoCH',
    'FVG / OB Entry',
    'Session Timing',
    'Volume / CVD',
    'News Clear',
    'Clean RR >= 2'
  ],
  emotions: [
    'Disciplined',
    'Confident',
    'Patient',
    'FOMO',
    'Hesitant',
    'Anxious',
    'Revenge',
    'Overconfident'
  ],
  mistakes: [
    'None (Clean)',
    'Early Exit',
    'Moved SL',
    'Late Entry',
    'Oversized',
    'Counter-Trend',
    'No Confirmation'
  ],
  pngAspect: 'wide',
  pngTheme: 'emerald',
  pngShowPct: true,
  pngShowCurve: true,
  pngShowCount: true,
  pngShowDD: true,
  pngShowCalendar: true,
  pngShowTop3: false,
  pngShowTop: true,
  activeMarket: 'CRYPTO'
};

var MARKET_PAIRS = {
  CRYPTO: ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'DOGEUSDT', 'AVAXUSDT', 'SUIUSDT'],
  FOREX: ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'GBPJPY', 'EURJPY', 'AUDUSD', 'USDCAD', 'XAGUSD', 'NAS100', 'US30']
};

// Global Application State Namespace
window.S = {
  trades: [],
  settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
  legacyCloudExtra: {},
  activeMarket: 'CRYPTO',

  // Journal filter & sort state
  jFilter: 'ALL',
  upId: null,
  upRes: '',

  // Trade form state
  formBeforeImg: '',
  formAfterImg: '',
  activePasteSlot: 'before',

  // Dashboard charts & mode
  equityChart: null,
  wlChart: null,
  rrChart: null,
  equityMode: 'rr',
  attrTab: 'pair'
};

var DEF_PW = 'trigger2024';

function getPW() {
  return localStorage.getItem('txbt_pw') || DEF_PW;
}

// Non-destructive normalization so legacy v1 trades work seamlessly in v2
function normalizeTrade(raw) {
  if (!raw || typeof raw !== 'object') return null;
  var t = Object.assign({}, raw);

  t.id = t.id || Date.now() + Math.floor(Math.random() * 1000);
  t.market = (t.market === 'FOREX' || t.market === 'CRYPTO') ? t.market : 'CRYPTO';
  t.date = t.date || new Date().toISOString();
  t.pair = String(t.pair || 'UNKNOWN').toUpperCase();
  t.dir = t.dir === 'SHORT' ? 'SHORT' : 'LONG';
  t.entry = t.entry !== undefined && t.entry !== null ? String(t.entry) : '';
  t.sl = t.sl !== undefined && t.sl !== null ? String(t.sl) : '';
  t.tp1 = t.tp1 !== undefined && t.tp1 !== null ? String(t.tp1) : '';
  t.tp2 = t.tp2 !== undefined && t.tp2 !== null ? String(t.tp2) : '';
  t.tp3 = t.tp3 !== undefined && t.tp3 !== null ? String(t.tp3) : '';
  t.risk = t.risk || '1R';
  t.rr = t.rr !== undefined && t.rr !== null && t.rr !== '' ? String(t.rr) : null;
  t.pnl = t.pnl !== undefined && t.pnl !== null && t.pnl !== '' ? String(t.pnl) : null;
  t.status = ['OPEN', 'WIN', 'LOSS', 'BE'].indexOf(t.status) !== -1 ? t.status : 'OPEN';
  t.result = t.result || (t.status === 'OPEN' ? 'RUNNING' : t.status);
  t.note = t.note || '';

  // Extended v2 fields (with safe defaults)
  t.exitDate = t.exitDate || '';
  t.exitPrice = t.exitPrice !== undefined && t.exitPrice !== null ? String(t.exitPrice) : '';
  t.session = t.session || '';
  t.timeframe = t.timeframe || '';
  t.orderType = t.orderType || '';
  t.condition = t.condition || '';

  t.tp1Alloc = t.tp1Alloc !== undefined ? t.tp1Alloc : '';
  t.tp2Alloc = t.tp2Alloc !== undefined ? t.tp2Alloc : '';
  t.tp3Alloc = t.tp3Alloc !== undefined ? t.tp3Alloc : '';
  t.tp1Hit = Boolean(t.tp1Hit);
  t.tp2Hit = Boolean(t.tp2Hit);
  t.tp3Hit = Boolean(t.tp3Hit);

  t.fees = t.fees !== undefined && t.fees !== null ? String(t.fees) : '';
  t.setup = t.setup || '';
  t.confluences = Array.isArray(t.confluences) ? t.confluences : [];
  t.emotions = Array.isArray(t.emotions) ? t.emotions : [];
  t.mistakes = Array.isArray(t.mistakes) ? t.mistakes : [];
  t.rating = parseInt(t.rating || 0, 10) || 0;
  t.preNote = t.preNote || '';
  t.beforeUrl = t.beforeUrl || '';
  t.beforeImg = t.beforeImg || '';
  t.afterUrl = t.afterUrl || '';
  t.afterImg = t.afterImg || '';

  return t;
}

function normalizeTradesList(list) {
  if (!Array.isArray(list)) return [];
  return list.map(normalizeTrade).filter(Boolean);
}

// Create a one-time local safety snapshot of legacy trades if not already backed up
function ensureLegacySnapshot(rawStr) {
  if (!rawStr) return;
  try {
    if (!localStorage.getItem('txbt_tr_v1_backup')) {
      localStorage.setItem('txbt_tr_v1_backup', rawStr);
    }
  } catch (e) {
    console.warn('Could not store legacy snapshot:', e);
  }
}

// HTML escaping helper for safe rendering
function escHtml(str) {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Save trades and settings to localStorage and sync to Puter Cloud
function saveTrades() {
  localStorage.setItem('txbt_tr', JSON.stringify(S.trades));
  updateTimestampAndPush();
}

function saveSettingsState() {
  localStorage.setItem('txbt_settings', JSON.stringify(S.settings));
  updateTimestampAndPush();
}

function updateTimestampAndPush() {
  var now = Date.now();
  localStorage.setItem('txbt_last_updated', String(now));
  pushData();
}

// Cloud synchronization (Push to Puter) — preserves legacy fields if present
async function pushData() {
  if (typeof puter === 'undefined' || !puter.auth.isSignedIn()) return;

  var payload = Object.assign({}, S.legacyCloudExtra, {
    trades: S.trades,
    settings: S.settings,
    appVersion: '2.0',
    lastUpdated: parseInt(localStorage.getItem('txbt_last_updated') || Date.now(), 10)
  });

  // Also preserve legacy localStorage webhook/template values if they exist so nothing is lost
  try {
    var oldWh = localStorage.getItem('txbt_wh');
    if (oldWh && !payload.webhooks) payload.webhooks = JSON.parse(oldWh);
    var oldFmt = localStorage.getItem('txbt_format');
    if (oldFmt && !payload.format) payload.format = oldFmt;
    var oldTpl = localStorage.getItem('txbt_template');
    if (oldTpl && !payload.template) payload.template = oldTpl;
  } catch (e) {}

  try {
    await puter.kv.set('txbt_data', JSON.stringify(payload));
  } catch (e) {
    console.warn('Cloud sync push failed:', e);
  }
}

// Cloud synchronization (Pull from Puter)
async function pullData() {
  if (typeof puter === 'undefined' || !puter.auth.isSignedIn()) return;
  try {
    var val = await puter.kv.get('txbt_data');
    if (!val) {
      await pushData();
      return;
    }

    var cloud = JSON.parse(val);

    // Preserve any legacy fields from cloud so we never strip them
    if (cloud.webhooks) S.legacyCloudExtra.webhooks = cloud.webhooks;
    if (cloud.format) S.legacyCloudExtra.format = cloud.format;
    if (cloud.template) S.legacyCloudExtra.template = cloud.template;

    var cloudHasTrades = Array.isArray(cloud.trades) && cloud.trades.length > 0;
    var localHasTrades = Array.isArray(S.trades) && S.trades.length > 0;

    // Safety guard: never overwrite non-empty local trades with an empty cloud record
    if (localHasTrades && !cloudHasTrades) {
      await pushData();
      return;
    }

    var localLast = parseInt(localStorage.getItem('txbt_last_updated') || '0', 10);
    var cloudLast = parseInt(cloud.lastUpdated || '0', 10);

    if (cloudLast > localLast || (!localHasTrades && cloudHasTrades)) {
      S.trades = normalizeTradesList(cloud.trades || []);
      if (cloud.settings && typeof cloud.settings === 'object') {
        S.settings = Object.assign({}, DEFAULT_SETTINGS, cloud.settings);
        localStorage.setItem('txbt_settings', JSON.stringify(S.settings));
      }
      localStorage.setItem('txbt_tr', JSON.stringify(S.trades));
      localStorage.setItem('txbt_last_updated', String(cloudLast || Date.now()));

      refreshAllViews();
    } else if (localLast > cloudLast) {
      await pushData();
    }
  } catch (e) {
    console.warn('Cloud sync pull failed:', e);
  }
}

async function connectPuter() {
  if (typeof puter === 'undefined') {
    toast('Puter Cloud SDK is loading, try again in a moment.', 'err');
    return;
  }
  try {
    await puter.auth.signIn();
    var signedIn = puter.auth.isSignedIn();
    updatePuterUI(signedIn);
    if (signedIn) {
      toast('Connected to Puter Cloud! Syncing...', 'ok');
      await pullData();
      updatePuterUI(true);
    }
  } catch (e) {
    console.error('Puter sign-in failed:', e);
    toast('Puter login failed.', 'err');
  }
}

async function disconnectPuter() {
  if (typeof puter === 'undefined') return;
  if (confirm('Disconnect Cloud Sync on this device? Your local trades remain safe.')) {
    puter.auth.signOut();
    updatePuterUI(false);
    toast('Disconnected from Puter Cloud.', 'ok');
  }
}

async function triggerManualSync() {
  toast('Syncing with Puter Cloud...', 'ok');
  localStorage.setItem('txbt_last_updated', String(Date.now()));
  await pushData();
  await pullData();
  if (typeof puter !== 'undefined') {
    updatePuterUI(puter.auth.isSignedIn());
  }
  toast('Cloud sync complete!', 'ok');
}

function updatePuterUI(signedIn) {
  var container = document.getElementById('puterSyncContainer');
  var syncBtn = document.getElementById('syncStatusBtn');
  if (syncBtn) syncBtn.classList.toggle('sync-connected', Boolean(signedIn));
  if (!container) return;

  if (typeof puter === 'undefined') {
    container.innerHTML = '<div class="empty-muted">Initializing Puter Cloud...</div>';
    return;
  }

  if (!signedIn) {
    container.innerHTML =
      '<div style="padding: 8px 0;">' +
        '<button class="pw-btn" onclick="connectPuter()" style="margin-bottom: 12px;">Sign in with Puter</button>' +
        '<div style="font-size: 11px; color: var(--text-muted); text-align:center;">Direct edge sync under your own Puter account.</div>' +
      '</div>';
  } else {
    var user = puter.auth.getUser();
    var username = (user && user.username) ? escHtml(user.username) : 'Connected User';
    var lastUpdated = localStorage.getItem('txbt_last_updated');
    var lastSyncStr = lastUpdated ? new Date(parseInt(lastUpdated, 10)).toLocaleString() : 'Never';

    container.innerHTML =
      '<div style="padding: 6px 0;">' +
        '<div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; padding-bottom:12px; border-bottom:1px solid var(--border);">' +
          '<div>' +
            '<div style="font-size:10px; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.08em;">Connected Account</div>' +
            '<div style="font-size:16px; font-weight:700; color:var(--green);">' + username + '</div>' +
          '</div>' +
          '<span class="badge b-win">ACTIVE</span>' +
        '</div>' +
        '<div style="font-size:12px; color:var(--text-sec); display:flex; justify-content:space-between; margin-bottom:16px;">' +
          '<span>Last Synced</span>' +
          '<strong class="mono">' + lastSyncStr + '</strong>' +
        '</div>' +
        '<button class="pw-btn" onclick="triggerManualSync()" style="margin-bottom:12px;">Sync Now</button>' +
        '<div style="text-align:center;">' +
          '<a href="#" onclick="event.preventDefault(); disconnectPuter();" style="font-size:12px; color:var(--red); text-decoration:none; font-weight:600;">Disconnect Account</a>' +
        '</div>' +
      '</div>';
  }
}

function initPuterCloud() {
  if (typeof puter !== 'undefined') {
    var signedIn = puter.auth.isSignedIn();
    updatePuterUI(signedIn);
    if (signedIn) {
      pullData().then(function() {
        updatePuterUI(true);
      });
    }
  } else {
    setTimeout(initPuterCloud, 500);
  }
}

// Page Router
function navigate(page) {
  document.querySelectorAll('.page').forEach(function(el) {
    el.classList.remove('active');
  });
  document.querySelectorAll('.nav-btn').forEach(function(btn) {
    btn.classList.toggle('active', btn.dataset.page === page);
  });

  var target = document.getElementById('page-' + page);
  if (target) target.classList.add('active');

  if (page === 'dashboard' && typeof renderDashboard === 'function') renderDashboard();
  if (page === 'journal' && typeof renderJournal === 'function') renderJournal();
  if (page === 'reports' && typeof renderReportStudio === 'function') renderReportStudio();
}

function openModal(id) {
  var el = document.getElementById(id);
  if (!el) return;
  el.classList.add('open');
  if (id === 'syncModal' && typeof puter !== 'undefined') {
    updatePuterUI(puter.auth.isSignedIn());
  }
}

function closeModal(id) {
  var el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

function toast(msg, type) {
  var t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = 'toast show ' + (type || 'ok');
  if (t.dataset.timeoutId) {
    clearTimeout(parseInt(t.dataset.timeoutId, 10));
  }
  var id = setTimeout(function() {
    t.classList.remove('show');
  }, 3200);
  t.dataset.timeoutId = String(id);
}

// Market workspace switching & scoped trade retrieval
function getMarketTrades() {
  if (S.activeMarket === 'ALL') return S.trades.slice();
  return S.trades.filter(function(t) {
    return (t.market || 'CRYPTO') === S.activeMarket;
  });
}

function getMarketLabel() {
  if (S.activeMarket === 'FOREX') return 'FOREX';
  if (S.activeMarket === 'ALL') return 'COMBINED';
  return 'CRYPTO';
}

function updateMarketHeaderUI() {
  document.querySelectorAll('.mkt-btn').forEach(function(b) {
    b.classList.toggle('active', b.dataset.market === S.activeMarket);
  });
  var sub = document.getElementById('brandMarketSub');
  if (sub) {
    sub.textContent = S.activeMarket === 'FOREX' ? 'FOREX JOURNAL' :
                      S.activeMarket === 'ALL' ? 'COMBINED JOURNAL' : 'CRYPTO JOURNAL';
    sub.style.color = S.activeMarket === 'FOREX' ? 'var(--sky)' :
                      S.activeMarket === 'ALL' ? 'var(--amber)' : 'var(--green)';
  }
}

function setMarket(market) {
  if (['CRYPTO', 'FOREX', 'ALL'].indexOf(market) === -1) return;
  S.activeMarket = market;
  S.settings.activeMarket = market;
  localStorage.setItem('txbt_active_market', market);
  localStorage.setItem('txbt_settings', JSON.stringify(S.settings));
  updateMarketHeaderUI();
  refreshAllViews();
}

// Refresh all primary views after data load or sync
function refreshAllViews() {
  updateMarketHeaderUI();
  if (typeof populateMonths === 'function') populateMonths();
  if (typeof renderJournal === 'function') renderJournal();
  if (typeof renderDashboard === 'function') renderDashboard();
  if (typeof syncPngControlsFromSettings === 'function') syncPngControlsFromSettings();
  if (typeof renderReportStudio === 'function') renderReportStudio();
}

// Load persisted data on unlock
function loadData() {
  var rawTrades = localStorage.getItem('txbt_tr');
  ensureLegacySnapshot(rawTrades);

  try {
    S.trades = normalizeTradesList(JSON.parse(rawTrades || '[]'));
  } catch (e) {
    S.trades = [];
  }

  try {
    var savedSettings = JSON.parse(localStorage.getItem('txbt_settings') || 'null');
    if (savedSettings && typeof savedSettings === 'object') {
      S.settings = Object.assign({}, DEFAULT_SETTINGS, savedSettings);
    }
  } catch (e) {
    S.settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  }

  var savedMkt = localStorage.getItem('txbt_active_market') || S.settings.activeMarket || 'CRYPTO';
  S.activeMarket = ['CRYPTO', 'FOREX', 'ALL'].indexOf(savedMkt) !== -1 ? savedMkt : 'CRYPTO';

  if (typeof initTradeFormChips === 'function') initTradeFormChips();
  refreshAllViews();
  initPuterCloud();
}

// Settings modal handlers
function openSettingsModal() {
  document.getElementById('setHandle').value = S.settings.handle || 'TRIGGERXBT';
  document.getElementById('setSetups').value = (S.settings.setups || []).join(', ');
  document.getElementById('setConfluences').value = (S.settings.confluences || []).join(', ');
  openModal('settingsModal');
}

function saveJournalSettings() {
  var handle = document.getElementById('setHandle').value.trim() || 'TRIGGERXBT';
  var setups = document.getElementById('setSetups').value.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
  var confluences = document.getElementById('setConfluences').value.split(',').map(function(s) { return s.trim(); }).filter(Boolean);

  S.settings.handle = handle;
  if (setups.length) S.settings.setups = setups;
  if (confluences.length) S.settings.confluences = confluences;

  saveSettingsState();
  if (typeof initTradeFormChips === 'function') initTradeFormChips();
  if (typeof syncPngControlsFromSettings === 'function') syncPngControlsFromSettings();
  if (typeof renderReportStudio === 'function') renderReportStudio();
  closeModal('settingsModal');
  toast('Settings saved!', 'ok');
}

// Export JSON Backup (compatible with all versions)
function exportBackup() {
  var data = {
    version: '2.0',
    exportedAt: new Date().toISOString(),
    trades: S.trades,
    settings: S.settings
  };

  var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'triggerxbt_journal_backup_' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast('Journal backup exported!', 'ok');
}

// Import JSON Backup (supports both legacy v1 Signal Hub backups & v2 Journal backups)
function importBackup(event) {
  var file = event.target.files[0];
  if (!file) return;

  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var imported = JSON.parse(e.target.result);
      if (!imported || !Array.isArray(imported.trades)) {
        throw new Error('No trades array found');
      }

      var normalized = normalizeTradesList(imported.trades);
      var shouldMerge = S.trades.length > 0 && confirm(
        'You currently have ' + S.trades.length + ' trades logged.\n\n' +
        'Click OK to MERGE the ' + normalized.length + ' backup trades with your existing data.\n' +
        'Click Cancel to REPLACE your current data with the backup.'
      );

      if (shouldMerge) {
        var existingIds = {};
        S.trades.forEach(function(t) { existingIds[String(t.id)] = true; });
        var added = 0;
        normalized.forEach(function(t) {
          if (!existingIds[String(t.id)]) {
            S.trades.push(t);
            added++;
          }
        });
        S.trades.sort(function(a, b) { return new Date(b.date) - new Date(a.date); });
        toast('Merged ' + added + ' new trades from backup!', 'ok');
      } else {
        S.trades = normalized;
        toast('Restored ' + normalized.length + ' trades from backup!', 'ok');
      }

      if (imported.settings && typeof imported.settings === 'object') {
        S.settings = Object.assign({}, DEFAULT_SETTINGS, imported.settings);
        localStorage.setItem('txbt_settings', JSON.stringify(S.settings));
      }

      localStorage.setItem('txbt_tr', JSON.stringify(S.trades));
      localStorage.setItem('txbt_last_updated', String(Date.now()));
      pushData();

      if (typeof initTradeFormChips === 'function') initTradeFormChips();
      refreshAllViews();
    } catch (err) {
      toast('Invalid backup file format.', 'err');
    }
    event.target.value = '';
  };
  reader.readAsText(file);
}

// Compress uploaded chart images to keep storage lean
function compressChartImage(file, callback) {
  var reader = new FileReader();
  reader.onload = function(ev) {
    var img = new Image();
    img.onload = function() {
      var maxW = 1280;
      var w = img.width;
      var h = img.height;
      if (w > maxW) {
        h = Math.round((h * maxW) / w);
        w = maxW;
      }
      var canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      var dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      callback(dataUrl);
    };
    img.onerror = function() {
      callback(ev.target.result);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
}

// Lightbox modal for full-screen chart inspection
function openLightbox(src, title) {
  if (!src) return;
  var lb = document.getElementById('lightboxModal');
  var img = document.getElementById('lightboxImg');
  var ttl = document.getElementById('lightboxTitle');
  if (!lb || !img) return;
  img.src = src;
  if (ttl) ttl.textContent = title || 'Chart Preview';
  lb.classList.add('open');
}

function closeLightbox() {
  var lb = document.getElementById('lightboxModal');
  if (lb) lb.classList.remove('open');
}

window.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('.modal-overlay').forEach(function(el) {
    el.addEventListener('click', function(e) {
      if (e.target === el) {
        el.classList.remove('open');
      }
    });
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      var lb = document.getElementById('lightboxModal');
      if (lb && lb.classList.contains('open')) {
        closeLightbox();
        return;
      }
      document.querySelectorAll('.modal-overlay.open').forEach(function(el) {
        el.classList.remove('open');
      });
    }
  });

  // Periodic cloud sync pull every 30s
  setInterval(function() {
    if (typeof puter !== 'undefined' && puter.auth.isSignedIn()) {
      pullData().then(function() {
        var modal = document.getElementById('syncModal');
        if (modal && modal.classList.contains('open')) {
          updatePuterUI(true);
        }
      });
    }
  }, 30000);
});
