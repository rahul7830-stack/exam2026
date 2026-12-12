/**
 * RANKNAGAR — MASTER SINGLE-FILE app.js (v17.27 QR-Only Paid Checkout + Hidden UPI/Account + Email Folder Grouping — Zero Bank-Limit Error QR Payment + Optional Card Gateway Link + Unified Admin Email Folder)
 * 100% Deduplicated | 100% Complete Single File — Replace entire app.js (Matches Code.gs v17.25 Master)
 * Includes: RWA-Style App UI (Blue Bar + Drawer + Banner + 3x3 Cards + Floating Pill Nav),
 * RANKNAGAR Logo, 100% Hidden Admin Login (5-Tap / Alt+Shift+A / #ps-admin),
 * Single Login Button, Custom Password + Gmail OTP Reset, Drill-Down Subject Folders,
 * Bilingual Toggle + Safe SVG Figures, Score/Rank Pie Charts + Right/Wrong Split View,
 * Mandatory Objection Proof, Multi-Sample PDF Trend, Bharti/Syllabus Editor, 503 Auto-Retry,
 * Silent Background Version Sync, Free PWA Installer.
 */

const STATES_IN = [
  'Uttarakhand','Uttar Pradesh','Bihar','Delhi (NCT)','Haryana','Himachal Pradesh','Rajasthan',
  'Madhya Pradesh','Punjab','Jammu and Kashmir','Chandigarh','Jharkhand','Chhattisgarh',
  'Maharashtra','Gujarat','West Bengal','Assam','Odisha','Karnataka','Tamil Nadu','Kerala',
  'Andhra Pradesh','Telangana','Goa','Arunachal Pradesh','Manipur','Meghalaya','Mizoram',
  'Nagaland','Sikkim','Tripura','Andaman and Nicobar Islands',
  'Dadra and Nagar Haveli and Daman and Diu','Ladakh','Lakshadweep','Puducherry'
];

const K_PROF = 'ps7_prof', K_PUB = 'ps7_pub', K_ADM = 'ps7_adm', LANG_KEY = 'ps10_exam_lang';
const SECRET_HASH = '#ps-admin';

let PUB = null, PROF = null, ADM_PASS = '', ADM_DATA = null;
let DAILY_MEM = {}, FULL_MEM = {}, INFLIGHT = {};
let DAILY = null, DL_TMR = null, CBT = null, CBT_TMR = null, LAST_KEY = null;
let FP_TARGET_ID = '', FP_MASKED_EM = '';

// UI & Explorer State
let swSeq = 0, v16Ver = '', v16Date = '', v16LastChk = 0, v16BgBusy = false;
let stuDailySub = '', stuDailyFilter = 'all', stuFullOpen = false, stuFullFilter = 'all', stuLastPostKey = '';
let admDailyPostKey = '', admDailySubKey = '', admFullPostKey = '';
let dViewMode = 'split', fViewMode = 'split', fSubFilter = 'ALL', solCounter = 0;
let psTapCount = 0, psTapTimer = null, psDeferredPrompt = null;
let psSlideIdx = 0, psSlideTimer = null, psAppTab = 'home';
let psIsInstalled = (
  (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
  window.navigator.standalone === true ||
  document.referrer.indexOf('android-app://') === 0
);

// --- 1. CORE HELPERS, SAFE RPC & STORAGE ---

const $ = id => document.getElementById(id);
const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const escJs = s => esc(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const isAdmOpen = () => !!($('adminPortalView') && !$('adminPortalView').classList.contains('hidden'));
const isStuIn = () => !!(PROF && PROF.RegNo);
const tbl = (ths, rows, emptyMsg) => rows.length
  ? `<div class="tbl-wrap"><table><tr>${ths.map(h => `<th>${h}</th>`).join('')}</tr>${rows.join('')}</table></div>`
  : `<div class="alert a-info">${emptyMsg}</div>`;

function fmtDateIN_(iso) {
  const p = String(iso || '').slice(0, 10).split('-');
  return (p.length === 3 && p[0].length === 4) ? `${p[2]}-${p[1]}-${p[0]}` : String(iso || '');
}
function cmpDateDesc_(a, b) {
  const sa = String(a || '').slice(0, 10), sb = String(b || '').slice(0, 10);
  return sb > sa ? 1 : (sb < sa ? -1 : 0);
}
function showLoader(show, admMsg) {
  const bg = $('loaderBg'); if (!bg) return;
  if (!show) { bg.classList.add('hidden'); return; }
  $('loaderTxt').textContent = (isAdmOpen() && admMsg) ? admMsg : 'Please wait...';
  bg.classList.remove('hidden');
}
function openModal(html) { $('modalBox').innerHTML = html; $('modalBg').classList.remove('hidden'); }
function closeModal() { $('modalBg').classList.add('hidden'); }
function togglePwdVis(inputId, btnEl) {
  const el = $(inputId); if (!el) return;
  const show = el.type === 'password';
  el.type = show ? 'text' : 'password';
  if (btnEl) btnEl.textContent = show ? '🙈' : '👁️';
}
function safeErr(msg) {
  const s = String(msg || '').trim();
  return (!s || /pdf|सिलेबस|cache|कैश|json|undefined|referenceerror|http|gemini|quota|exec/i.test(s))
    ? 'कृपया थोड़ी देर बाद पुनः प्रयास करें।' : s;
}

async function rpc(fn, ...args) {
  if (!API_URL || API_URL.indexOf('YAHAN_APNA') !== -1) {
    throw new Error('index.html में सही Google Apps Script /exec API_URL सेट नहीं है।');
  }
  const r = await fetch(API_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ fn, args })
  });
  const rawTxt = await r.text();
  try {
    return JSON.parse(rawTxt);
  } catch (e) {
    const pv = rawTxt.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
    throw new Error(`सर्वर से JSON नहीं मिला (HTTP ${r.status}) — Apps Script Deploy/Timeout जाँचें।\n${pv || 'Empty response'}`);
  }
}

const saveProf = p => { PROF = p; try { localStorage.setItem(K_PROF, JSON.stringify(p)); } catch (e) {} };
const loadProf = () => { try { return JSON.parse(localStorage.getItem(K_PROF) || 'null'); } catch (e) { return null; } };
const savePub = s => { PUB = s; try { localStorage.setItem(K_PUB, JSON.stringify(s)); } catch (e) {} };
const loadPub = () => { try { return JSON.parse(localStorage.getItem(K_PUB) || 'null'); } catch (e) { return null; } };

function cleanUrl() {
  try {
    if (!history.replaceState) return;
    const u = new URL(location.href); let ch = false;
    ['pass','roll','reg','name','mock','date','bharti','post','tab','admin'].forEach(k => {
      if (u.searchParams.has(k)) { u.searchParams.delete(k); ch = true; }
    });
    if (ch) history.replaceState(null, '', u.pathname + (u.searchParams.toString() ? '?' + u.searchParams.toString() : ''));
  } catch (e) {}
}

// Attempt History Storage
const ownTag = () => (PROF && PROF.RegNo) ? PROF.RegNo.toUpperCase() : 'GUEST';
const getDA = t => { try { return JSON.parse(localStorage.getItem('ps7_da_' + (t || ownTag())) || '{}'); } catch (e) { return {}; } };
const setDA = (m, t) => {
  try {
    const ks = Object.keys(m || {});
    if (ks.length > 80) ks.sort().slice(0, ks.length - 80).forEach(k => delete m[k]);
    localStorage.setItem('ps7_da_' + (t || ownTag()), JSON.stringify(m));
  } catch (e) {}
};
const getFA = t => { try { return JSON.parse(localStorage.getItem('ps7_fa_' + (t || ownTag())) || '{}'); } catch (e) { return {}; } };
const setFA = (m, t) => { try { localStorage.setItem('ps7_fa_' + (t || ownTag()), JSON.stringify(m)); } catch (e) {} };
const dKey = (dt, b, p, s) => `${String(dt || '').slice(0, 10)}|${b}|${p}|${s}`;
function mergeAtts(fM, dM, reg) {
  const t = reg ? String(reg).toUpperCase() : ownTag();
  if (fM && typeof fM === 'object') { const c = getFA(t); Object.assign(c, fM); setFA(c, t); }
  if (dM && typeof dM === 'object') { const c = getDA(t); Object.assign(c, dM); setDA(c, t); }
}

// --- 2. MASTER STYLESHEET (APP UI + FOLDERS + ANALYTICS + SAFE SVG) ---

function injectMasterCss_() {
  if ($('ps16MasterStyle')) return;
  const st = document.createElement('style');
  st.id = 'ps16MasterStyle';
  st.textContent =
    /* RWA-Style App Bar, Banner, 3x3 Grid, Drawer & Floating Pill Nav */
    'body.ps16-app-mode header.hdr{display:none !important;}' +
    'body.ps16-app-mode{padding-bottom:92px !important;background:#f4f7fb;}' +
    '#ps16AppBar{position:sticky;top:0;z-index:920;background:linear-gradient(135deg,#1565c0,#1d4ed8);color:#fff;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 2px 10px rgba(21,101,192,.28);}' +
    '.ps16-bar-l,.ps16-bar-r{display:flex;align-items:center;gap:8px;}' +
    '.ps16-logo-img{width:34px;height:34px;border-radius:9px;object-fit:cover;border:1.5px solid rgba(255,255,255,.45);background:#1e3a8a;box-shadow:0 2px 6px rgba(0,0,0,.18);}' +
    '.ps16-iconbtn{background:rgba(255,255,255,.15);border:none;color:#fff;width:36px;height:36px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-size:17px;}' +
    '.ps16-iconbtn:active{transform:scale(.95);}' +
    '.ps16-exam-pill{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.32);color:#fff;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700;cursor:pointer;max-width:175px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
    '.ps16-login-pill{background:#facc15;color:#0f172a;border:none;border-radius:999px;padding:7px 13px;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap;}' +
    '#ps16AppHome{max-width:720px;margin:0 auto;padding:12px 12px 18px;}' +
    '.ps16-banner{border-radius:16px;color:#fff;padding:18px 16px;min-height:142px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 8px 22px rgba(21,101,192,.22);}' +
    '.ps16-b-tag{display:inline-block;background:#facc15;color:#111827;font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;width:fit-content;}' +
    '.ps16-b-title{font-size:19px;font-weight:800;line-height:1.25;margin:6px 0 4px;}' +
    '.ps16-b-sub{font-size:12.5px;opacity:.92;line-height:1.4;}' +
    '.ps16-b-cta{margin-top:10px;background:#facc15;color:#111827;border:none;font-weight:800;font-size:12.5px;padding:7px 14px;border-radius:999px;width:fit-content;cursor:pointer;}' +
    '.ps16-dots{display:flex;justify-content:center;gap:6px;margin:10px 0 14px;}' +
    '.ps16-dot{width:7px;height:7px;border-radius:999px;background:#cbd5e1;transition:all .2s;}' +
    '.ps16-dot.act{width:20px;background:#f59e0b;}' +
    '.ps16-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:11px;}' +
    '.ps16-tile{background:#fff;border:1px solid #e8eef6;border-radius:16px;padding:14px 8px 12px;text-align:center;box-shadow:0 4px 12px rgba(15,23,42,.06);cursor:pointer;transition:transform .12s;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:110px;}' +
    '.ps16-tile:active{transform:scale(.96);}' +
    '.ps16-tile-ic{width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:24px;margin-bottom:8px;}' +
    '.ps16-tile-lbl{font-size:12.5px;font-weight:700;color:#1e293b;line-height:1.25;}' +
    '.ps16-tile-sub{font-size:10.5px;color:#64748b;margin-top:2px;}' +
    '#ps16PillNav{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);width:min(440px,calc(100% - 28px));background:rgba(255,255,255,.97);backdrop-filter:blur(10px);border:1px solid #e2e8f0;border-radius:999px;padding:7px 10px;display:flex;align-items:center;justify-content:space-around;box-shadow:0 10px 30px rgba(15,23,42,.18);z-index:930;}' +
    '.ps16-pnav-btn{border:none;background:transparent;color:#334155;padding:7px 16px;border-radius:999px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:700;transition:background .15s;}' +
    '.ps16-pnav-btn.act{background:#e2e8f0;color:#0f172a;}' +
    '.ps16-pnav-ic{font-size:20px;line-height:1;}' +
    '#ps16DrawerBg{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:960;display:none;}' +
    '#ps16Drawer{position:fixed;top:0;left:0;bottom:0;width:min(285px,82vw);background:#fff;z-index:961;transform:translateX(-105%);transition:transform .22s ease;display:flex;flex-direction:column;box-shadow:8px 0 28px rgba(0,0,0,.22);}' +
    '#ps16Drawer.open{transform:translateX(0);}' +
    '.ps16-dr-hdr{background:linear-gradient(135deg,#1565c0,#1e3a8a);color:#fff;padding:18px 16px;display:flex;align-items:center;gap:12px;}' +
    '.ps16-dr-item{border:none;background:transparent;text-align:left;padding:13px 18px;font-size:14px;font-weight:600;color:#1e293b;display:flex;align-items:center;gap:12px;cursor:pointer;border-bottom:1px solid #f1f5f9;}' +
    '.ps16-dr-item:hover{background:#f8fafc;}' +
    /* Drill-Down Folder Cards & Filters */
    '.ps11-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));}' +
    '.ps11-fcard{position:relative;overflow:hidden;background:linear-gradient(155deg,#ffffff 0%,#f0f7ff 62%,#e0edff 100%);border:1.5px solid #93c5fd;border-radius:4px 16px 16px 16px;padding:20px 14px 13px;text-align:left;cursor:pointer;transition:transform .15s,box-shadow .15s,border-color .15s;display:flex;flex-direction:column;gap:7px;width:100%;box-shadow:0 4px 14px rgba(30,58,138,.08);margin-top:7px;}' +
    '.ps11-fcard::before{content:"";position:absolute;top:0;left:0;width:48%;height:6px;background:linear-gradient(90deg,#1565c0,#2563eb,#38bdf8);border-radius:0 0 8px 0;}' +
    '.ps11-fcard::after{content:"";position:absolute;right:-10px;bottom:-10px;width:74px;height:74px;background:url(./ranknagar-192.png) center/contain no-repeat;opacity:.10;pointer-events:none;border-radius:50%;}' +
    '.ps11-fcard:hover,.ps11-fcard:focus-visible{transform:translateY(-3px);border-color:#1d4ed8;box-shadow:0 10px 24px rgba(29,78,216,.18);outline:none;}' +
    '.ps11-fcard-top{display:flex;justify-content:space-between;align-items:center;gap:8px;position:relative;z-index:1;}' +
    '.rn-flogo-wrap{position:relative;width:44px;height:44px;border-radius:12px;background:linear-gradient(135deg,#1e3a8a,#2563eb);padding:3px;box-shadow:0 3px 10px rgba(30,58,138,.25);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}' +
    '.rn-flogo-img{width:100%;height:100%;border-radius:9px;object-fit:cover;background:#fff;display:block;}' +
    '.rn-flogo-ic{position:absolute;right:-6px;bottom:-5px;width:21px;height:21px;border-radius:50%;background:#ffffff;border:1.5px solid #bfdbfe;display:flex;align-items:center;justify-content:center;font-size:12px;box-shadow:0 2px 5px rgba(15,23,42,.15);}' +
    '.ps11-ficon{font-size:26px;line-height:1;}.ps11-fname{font-size:14.5px;font-weight:800;color:#0f172a;line-height:1.3;position:relative;z-index:1;}' +
    '.ps11-fmeta{font-size:12px;color:#475569;position:relative;z-index:1;}.ps11-fcta{font-size:12px;font-weight:800;color:#1d4ed8;background:rgba(255,255,255,.85);border:1px solid #bfdbfe;border-radius:999px;padding:4px 11px;width:fit-content;margin-top:auto;position:relative;z-index:1;}' +
    '.ps11-bar{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:9px 12px;margin-bottom:12px;}' +
    '.ps11-bc ol{display:flex;flex-wrap:wrap;align-items:center;list-style:none;margin:0;padding:0;gap:4px;font-size:13px;}' +
    '.ps11-bc li:not(:last-child)::after{content:"›";margin-left:6px;color:#64748b;font-weight:700;}' +
    '.ps11-bc-btn{background:none;border:none;color:#1d4ed8;font-weight:700;cursor:pointer;padding:2px 4px;font-size:13px;text-decoration:underline;}' +
    '.ps11-bc-cur{font-weight:800;color:#0f172a;}' +
    '.ps11-filters{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;}' +
    '.ps11-fbtn{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:99px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;}' +
    '.ps11-fbtn[aria-pressed="true"]{background:#1d4ed8;color:#fff;border-color:#1d4ed8;}' +
    '.ps11-fbtn.f-pend[aria-pressed="true"]{background:#b45309;border-color:#b45309;}.ps11-fbtn.f-done[aria-pressed="true"]{background:#15803d;border-color:#15803d;}' +
    '.ps11-list{border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff;}' +
    '.ps11-row{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border-bottom:1px solid #e2e8f0;}' +
    '.ps11-row:last-child{border-bottom:none;}.ps11-dpill{display:inline-flex;align-items:center;gap:4px;background:#e0e7ff;color:#1e3a8a;font-weight:800;font-size:12px;padding:4px 9px;border-radius:7px;white-space:nowrap;}' +
    /* Result Analytics Pie Charts & Split View */
    '.ps12-dash{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(265px,1fr));align-items:center;background:linear-gradient(135deg,#f8fafc,#eff6ff);border:1px solid #bfdbfe;border-radius:12px;padding:14px;margin:10px 0 14px;}' +
    '.ps12-pie-wrap{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;}' +
    '.ps12-svg-box{position:relative;width:148px;height:148px;flex-shrink:0;}' +
    '.ps12-svg-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;pointer-events:none;padding:10px;}' +
    '.ps12-legend{display:flex;flex-direction:column;gap:6px;font-size:13px;min-width:128px;}.ps12-leg-row{display:flex;align-items:center;justify-content:space-between;gap:8px;}' +
    '.ps12-dot{width:11px;height:11px;border-radius:3px;display:inline-block;margin-right:6px;}' +
    '.ps12-kpi-grid{display:grid;grid-template-columns:repeat(2,minmax(115px,1fr));gap:8px;}' +
    '.ps12-kpi{background:#fff;border:1px solid #dbeafe;border-radius:10px;padding:9px;text-align:center;}' +
    '.ps12-kpi small{display:block;font-size:11px;color:#475569;font-weight:700;}.ps12-kpi b{display:block;font-size:17px;color:#0f172a;margin-top:2px;}' +
    '.ps12-kpi.kpi-rank{background:linear-gradient(135deg,#fef3c7,#fffbeb);border-color:#fcd34d;}.ps12-kpi.kpi-score{background:linear-gradient(135deg,#dcfce7,#f0fdf4);border-color:#86efac;}' +
    '.ps12-sub-bar,.ps12-mode-bar{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0;align-items:center;}' +
    '.ps12-pill{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:99px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;}' +
    '.ps12-pill[aria-pressed="true"]{background:#1d4ed8;color:#fff;border-color:#1d4ed8;}.ps12-pill.p-ok[aria-pressed="true"]{background:#15803d;border-color:#15803d;}.ps12-pill.p-bad[aria-pressed="true"]{background:#b91c1c;border-color:#b91c1c;}.ps12-pill.p-skp[aria-pressed="true"]{background:#475569;border-color:#475569;}' +
    '.ps12-split{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start;}@media(max-width:860px){.ps12-split{grid-template-columns:1fr;}}' +
    '.ps12-col{border-radius:12px;padding:10px;border:1.5px solid #e2e8f0;background:#fff;}.ps12-col-ok{border-color:#86efac;background:#f0fdf4;}.ps12-col-bad{border-color:#fecaca;background:#fef2f2;}' +
    '.ps12-col-hdr{font-size:14px;font-weight:800;padding:7px 10px;border-radius:8px;margin-bottom:9px;display:flex;justify-content:space-between;align-items:center;}' +
    '.ps12-col-ok .ps12-col-hdr{background:#dcfce7;color:#166534;}.ps12-col-bad .ps12-col-hdr{background:#fee2e2;color:#991b1b;}' +
    '.ps12-qcard{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:10px;}' +
    '.ps12-qcard.q-ok{border-left:4px solid #16a34a;}.ps12-qcard.q-bad{border-left:4px solid #dc2626;}.ps12-qcard.q-skp{border-left:4px solid #64748b;}' +
    '.ps12-opts{display:grid;gap:6px;margin:8px 0;}.ps12-opt{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;font-size:13px;}' +
    '.ps12-opt-l{display:flex;align-items:flex-start;gap:7px;width:100%;}.ps12-opt.opt-correct{background:#dcfce7;border-color:#16a34a;color:#14532d;font-weight:700;}.ps12-opt.opt-wrong{background:#fee2e2;border-color:#dc2626;color:#7f1d1d;font-weight:700;}' +
    '.ps12-sol-box{margin-top:8px;padding:9px 11px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;font-size:12.5px;color:#1e293b;line-height:1.55;}' +
    '.ps12-bar-bg{height:8px;background:#e2e8f0;border-radius:99px;overflow:hidden;display:flex;min-width:90px;}' +
    '.ps-folder{border:1px solid #cbd5e1;border-radius:10px;background:#fff;margin-bottom:10px;overflow:hidden;}.ps-folder>summary{list-style:none;cursor:pointer;padding:11px 14px;background:#f8fafc;display:flex;justify-content:space-between;align-items:center;font-weight:700;}.ps-folder-body{padding:10px;}' +
    /* Safe SVG Question & Option Figures */
    '.ps13-fig-wrap{margin:10px 0;padding:10px;background:#fff;border:1.5px solid #cbd5e1;border-radius:10px;text-align:center;overflow:hidden;}' +
    '.ps13-fig-img{display:block;margin:0 auto;max-width:100%;max-height:240px;height:auto;object-fit:contain;background:#fff;}' +
    '.ps13-opt-grid{display:grid;grid-template-columns:repeat(2,minmax(130px,1fr));gap:8px;margin:8px 0;}@media(max-width:540px){.ps13-opt-grid{grid-template-columns:1fr;}}' +
    '.ps13-opt-fig{display:block;margin-top:6px;max-width:100%;max-height:110px;height:auto;border:1px solid #e2e8f0;border-radius:6px;background:#fff;padding:4px;}';
  document.head.appendChild(st);
}

// --- 3. SAFE SVG SANITIZER & BILINGUAL RENDERERS ---

function cleanSvg_(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const m = raw.trim().match(/<svg[\s\S]*<\/svg>/i); if (!m) return '';
  let s = m[0]
    .replace(/<!DOCTYPE[\s\S]*?>/gi, '').replace(/<\?[\s\S]*?\?>/gi, '').replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|foreignObject|iframe|object|embed|style|link|meta|audio|video|animate|set|animateTransform|animateMotion|a|image|feImage|use|switch)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|foreignObject|iframe|object|embed|style|link|meta|audio|video|animate|set|animateTransform|animateMotion|a|image|feImage|use|switch)[^>]*\/?>/gi, '')
    .replace(/\s+on[a-z0-9_-]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s+(?:xlink:)?href\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript\s*:/gi, '').replace(/data\s*:/gi, '');
  if (!/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(s)) s = s.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  if (!/viewBox\s*=/i.test(s)) s = s.replace(/^<svg\b/i, '<svg viewBox="0 0 240 150"');
  try {
    const doc = new DOMParser().parseFromString(s, 'image/svg+xml');
    if (!doc || !doc.documentElement || doc.querySelector('parsererror') || String(doc.documentElement.localName || '').toLowerCase() !== 'svg') return '';
    return new XMLSerializer().serializeToString(doc.documentElement);
  } catch (e) { return ''; }
}
const svgDataUri_ = raw => { const c = cleanSvg_(raw); return c ? ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c)) : ''; };
const figBoxHtml_ = q => { const u = (q && q.svg) ? svgDataUri_(q.svg) : ''; return u ? `<div class="ps13-fig-wrap"><img class="ps13-fig-img" src="${u}" alt="प्रश्न आकृति" loading="eager"></div>` : ''; };
const optFigHtml_ = (q, i) => { const u = (q && Array.isArray(q.o_svg) && q.o_svg[i]) ? svgDataUri_(q.o_svg[i]) : ''; return u ? `<img class="ps13-opt-fig" src="${u}" alt="विकल्प आकृति" loading="eager">` : ''; };

function getExamLang_() {
  try { const v = localStorage.getItem(LANG_KEY); if (v === 'both' || v === 'hi' || v === 'en') return v; } catch (e) {}
  return 'both';
}
function splitGluedEn_(rawHi, rawEn) {
  let hi = String(rawHi || '').trim(), en = String(rawEn || '').trim();
  const devCnt = (hi.match(/[\u0900-\u097F]/g) || []).length;
  if (devCnt >= 8) {
    const mt = hi.match(/([।?)]\s+)((?:In a|A |An |The |If |Find |What |How many|Calculate |Which |Study the|Directions?:|In the)\s+[A-Za-z0-9%,.'’\-:;()?/ ]{30,})$/);
    if (mt && !/[\u0900-\u097F]/.test(mt[2])) {
      const hPart = hi.slice(0, mt.index + mt[1].length).trim();
      const ePart = mt[2].trim();
      if (hPart.length >= 12) { hi = hPart; if (!en || en.length < 15) en = ePart; }
    }
  }
  return { hi, en };
}
function qHtml_(q, withFig) {
  if (!q) return '';
  const sp = (q.lang_lock === 'EN') ? { hi: String(q.q || ''), en: String(q.q_en || '') } : splitGluedEn_(q.q, q.q_en);
  const m = getExamLang_(), hi = esc(sp.hi), en = sp.en ? esc(sp.en) : '';
  const txt = (m === 'hi' || !en) ? `<div>${hi}</div>` : (m === 'en' ? `<div>${en}</div>` : `<div>${hi}</div><div style="font-weight:500;font-size:13.5px;color:#334155;margin-top:4px;line-height:1.45;">${en}</div>`);
  return withFig ? (txt + figBoxHtml_(q)) : txt;
}
function optHtml_(q, idx, withFig) {
  if (!q || !Array.isArray(q.o)) return '-';
  const m = getExamLang_(), hi = String(q.o[idx] || '').trim(), en = (Array.isArray(q.o_en) && q.o_en[idx]) ? String(q.o_en[idx]).trim() : '';
  const txt = (m === 'hi' || !en || en === hi) ? `<span>${esc(hi)}</span>` : (m === 'en' ? `<span>${esc(en)}</span>` : `<span>${esc(hi)}<div style="font-size:12px;color:#475569;font-weight:400;margin-top:1px;">${esc(en)}</div></span>`);
  return `<div style="width:100%;">${txt}${withFig ? optFigHtml_(q, idx) : ''}</div>`;
}
function optPlain_(q, idx) {
  if (!q || !Array.isArray(q.o) || q.o[idx] === undefined) return '';
  const m = getExamLang_(), L = String.fromCharCode(65 + Number(idx)), hi = String(q.o[idx] || '').trim();
  const en = (Array.isArray(q.o_en) && q.o_en[idx]) ? String(q.o_en[idx]).trim() : '';
  if (m === 'hi' || !en) return `${L}) ${hi}`;
  if (m === 'en') return `${L}) ${en}`;
  return (en !== hi) ? `${L}) ${hi} / ${en}` : `${L}) ${hi}`;
}
function langBarHtml_() {
  const m = getExamLang_();
  const b = (v, l) => `<button type="button" class="btn btn-sm ${m===v?'btn-blue':'btn-out'}" aria-pressed="${m===v?'true':'false'}" onclick="setExamLanguage('${v}')">${l}</button>`;
  return `<div class="between no-print" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;margin:0 0 8px;"><span style="font-size:12px;font-weight:700;color:#334155;">🌐 भाषा (Language):</span><div class="flex" style="gap:5px;">${b('both','दोनों (HI + EN)')}${b('hi','केवल हिंदी')}${b('en','Only English')}</div></div>`;
}
function setExamLanguage(mode) {
  const m = (mode === 'hi' || mode === 'en') ? mode : 'both';
  try { localStorage.setItem(LANG_KEY, m); } catch (e) {}
  if (DAILY && !$('dailyHallCard').classList.contains('hidden')) renderDailyQ();
  else if (DAILY && !$('dailyResultCard').classList.contains('hidden')) renderDailyResult();
  if (CBT && !$('cbtHallCard').classList.contains('hidden')) renderCBT();
  if (LAST_KEY && !$('stab-key').classList.contains('hidden')) renderAnswerKey(LAST_KEY);
}

// --- 4. PWA INSTALLER + RWA-STYLE APP SHELL (BLUE BAR + BANNER + 3x3 GRID + PILL NAV) ---

function extAppUrl_() {
  const u = (PUB && PUB.appDownloadUrl) ? String(PUB.appDownloadUrl).trim() : '';
  return /^https?:\/\/[^\s]+$/i.test(u) ? u : '';
}

async function v132InstallPwa() {
  const ext = extAppUrl_();
  if (ext) { window.open(ext, '_blank', 'noopener,noreferrer'); return; }
  if (psDeferredPrompt) {
    const ev = psDeferredPrompt; psDeferredPrompt = null;
    try { await ev.prompt(); const ch = await ev.userChoice; if (ch && ch.outcome === 'accepted') psIsInstalled = true; } catch (e) {}
    syncAppUi_(); return;
  }
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  openModal(
    '<div class="between mb"><h3 style="color:var(--navy);">📲 फ्री मोबाइल ऐप इंस्टॉल करें</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>' +
    (isIOS
      ? '<ol style="padding-left:18px;font-size:13.5px;line-height:1.7;"><li>Safari में नीचे <b>Share (⬆️)</b> पर टैप करें।</li><li><b>Add to Home Screen</b> चुनें और <b>Add</b> दबाएँ।</li></ol>'
      : '<ol style="padding-left:18px;font-size:13.5px;line-height:1.7;"><li>Chrome/Edge में ऊपर <b>⋮ (3 डॉट)</b> मेनू पर टैप करें।</li><li><b>Install app</b> या <b>Add to Home screen</b> चुनें और <b>Install</b> दबाएँ।</li></ol>') +
    '<div class="flex" style="justify-content:flex-end;margin-top:12px;"><button type="button" class="btn btn-blue" onclick="closeModal()">समझ गया</button></div>'
  );
}
window.v107HandleAppDownload = v132InstallPwa;

function isExamOrAdmin_() {
  return isAdmOpen() ||
    !!($('dailyHallCard') && !$('dailyHallCard').classList.contains('hidden')) ||
    !!($('cbtHallCard') && !$('cbtHallCard').classList.contains('hidden'));
}

function buildAppShell_() {
  injectMasterCss_();
  if (!$('ps16AppBar')) {
    const bar = document.createElement('div');
    bar.id = 'ps16AppBar';
    bar.className = 'no-print';
    bar.innerHTML =
      '<div class="ps16-bar-l">' +
        '<button type="button" class="ps16-iconbtn" onclick="ps16DrawerToggle(true)" aria-label="Menu">☰</button>' +
        '<div id="ps16TapZone" style="display:flex;align-items:center;gap:8px;cursor:pointer;">' +
          '<img src="./ranknagar-192.png" alt="RANKNAGAR" class="ps16-logo-img" onerror="this.style.display=\'none\'">' +
          '<button type="button" id="ps16ExamPill" class="ps16-exam-pill" onclick="ps16TileClick(\'switch\')">All Exams ⌄</button>' +
        '</div>' +
      '</div>' +
      '<div class="ps16-bar-r" id="ps16BarRight"></div>';
    document.body.insertBefore(bar, document.body.firstChild);
  }
  if (!$('ps16AppHome')) {
    const home = document.createElement('div');
    home.id = 'ps16AppHome';
    home.className = 'no-print';
    const bar = $('ps16AppBar');
    bar.parentNode.insertBefore(home, bar.nextSibling);
  }
  if (!$('ps16PillNav')) {
    const nav = document.createElement('div');
    nav.id = 'ps16PillNav';
    nav.className = 'no-print';
    nav.innerHTML =
      '<button type="button" class="ps16-pnav-btn act" data-tab="home" onclick="ps16SwitchNav(\'home\')"><span class="ps16-pnav-ic">🏠</span><span>होम</span></button>' +
      '<button type="button" class="ps16-pnav-btn" data-tab="tests" onclick="ps16SwitchNav(\'tests\')"><span class="ps16-pnav-ic">📚</span><span>टेस्ट्स</span></button>' +
      '<button type="button" class="ps16-pnav-btn" data-tab="results" onclick="ps16SwitchNav(\'results\')"><span class="ps16-pnav-ic">📄</span><span>परिणाम</span></button>' +
      '<button type="button" class="ps16-pnav-btn" data-tab="profile" onclick="ps16SwitchNav(\'profile\')"><span class="ps16-pnav-ic">👤</span><span>प्रोफ़ाइल</span></button>';
    document.body.appendChild(nav);
  }
  if (!$('ps16DrawerBg')) {
    const bg = document.createElement('div');
    bg.id = 'ps16DrawerBg';
    bg.onclick = () => ps16DrawerToggle(false);
    document.body.appendChild(bg);
    const dr = document.createElement('div');
    dr.id = 'ps16Drawer';
    dr.innerHTML =
      '<div class="ps16-dr-hdr">' +
        '<img src="./ranknagar-192.png" alt="RANKNAGAR" class="ps16-logo-img" style="width:44px;height:44px;" onerror="this.style.display=\'none\'">' +
        '<div><div style="font-weight:800;font-size:16px;">RANKNAGAR</div><div id="ps16DrSub" style="font-size:12px;opacity:.9;">ऑनलाइन मॉक टेस्ट पोर्टल</div></div>' +
      '</div>' +
      '<button type="button" class="ps16-dr-item" onclick="ps16DrawerToggle(false);ps16SwitchNav(\'home\')">🏠 होम डैशबोर्ड</button>' +
      '<button type="button" class="ps16-dr-item" onclick="ps16DrawerToggle(false);ps16TileClick(\'daily\')">⏱️ दैनिक मिनी मॉक</button>' +
      '<button type="button" class="ps16-dr-item" onclick="ps16DrawerToggle(false);ps16TileClick(\'full\')">📝 साप्ताहिक फुल CBT टेस्ट</button>' +
      '<button type="button" class="ps16-dr-item" onclick="ps16DrawerToggle(false);ps16TileClick(\'ca\')">📰 समसामयिकी घटना चक्र</button>' +
      '<button type="button" class="ps16-dr-item" onclick="ps16DrawerToggle(false);ps16SwitchNav(\'results\')">📊 मेरे परिणाम व रैंक</button>' +
      '<button type="button" class="ps16-dr-item" id="ps16DrInstall" onclick="ps16DrawerToggle(false);v132InstallPwa()">📲 फ्री ऐप इंस्टॉल करें</button>';
    document.body.appendChild(dr);
  }
}

function ps16DrawerToggle(show) {
  const bg = $('ps16DrawerBg'), dr = $('ps16Drawer');
  if (!bg || !dr) return;
  if (show) { bg.style.display = 'block'; setTimeout(() => dr.classList.add('open'), 10); }
  else { dr.classList.remove('open'); setTimeout(() => { bg.style.display = 'none'; }, 220); }
}

function openExamSwitcherModal_() {
  if (!isStuIn()) { openUnifiedLogin('student'); return; }
  const cfg = (PUB && PUB.bhartiConfig) || {}, bKeys = Object.keys(cfg);
  const curB = cfg[PROF.Bharti] ? PROF.Bharti : (bKeys[0] || 'DEFENCE');
  const bOpts = bKeys.map(k => `<option value="${k}" ${k===curB?'selected':''}>${esc(cfg[k].label || k)}</option>`).join('');
  const ps = (cfg[curB] && cfg[curB].posts) || [PROF.PostFolder];
  const pOpts = ps.map(p => `<option value="${esc(p)}" ${p===PROF.PostFolder?'selected':''}>${esc(p)}</option>`).join('');
  openModal(
    '<div class="between mb"><h3 style="color:var(--navy);">🔄 भर्ती व पोस्ट बदलें</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>' +
    '<div class="grid">' +
      '<div><label>भर्ती चुनें</label><select id="m_sw_b" onchange="ps16FillModalPosts()">' + bOpts + '</select></div>' +
      '<div><label>पोस्ट चुनें</label><select id="m_sw_p">' + pOpts + '</select></div>' +
      '<button type="button" class="btn btn-blue w100" onclick="ps16ApplyModalSwitch()">✅ इस परीक्षा पर स्विच करें</button>' +
    '</div>'
  );
}
function ps16FillModalPosts() {
  const b = $('m_sw_b').value, cfg = (PUB && PUB.bhartiConfig) || {};
  $('m_sw_p').innerHTML = ((cfg[b] && cfg[b].posts) || []).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
}
function ps16ApplyModalSwitch() {
  const nb = $('m_sw_b').value, np = $('m_sw_p').value;
  if ($('sw_bharti')) $('sw_bharti').value = nb;
  const cfg = (PUB && PUB.bhartiConfig) || {};
  if ($('sw_post')) {
    $('sw_post').innerHTML = ((cfg[nb] && cfg[nb].posts) || []).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
    $('sw_post').value = np;
  }
  closeModal();
  onSwitchPostChange();
  psAppTab = 'tests';
  syncAppUi_();
}

function ps16SwitchNav(tab) {
  if (tab === 'profile') {
    if (!isStuIn()) { openUnifiedLogin('student'); return; }
    openModal(
      '<div class="between mb"><h3 style="color:var(--navy);">👤 छात्र प्रोफ़ाइल</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>' +
      '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:12px;">' +
        '<div style="font-size:16px;font-weight:800;color:#0f172a;">' + esc(PROF.Name || 'छात्र') + ' <span class="badge b-info">' + esc(PROF.RegNo) + '</span></div>' +
        '<div style="font-size:13px;color:#475569;margin-top:4px;">📱 ' + esc(PROF.Mobile || '') + ' • 📧 ' + esc(PROF.Email || '') + '</div>' +
        '<div style="font-size:13px;color:#1e3a8a;font-weight:700;margin-top:6px;">🎯 लक्ष्य परीक्षा: ' + esc(PROF.PostFolder || '') + '</div>' +
      '</div>' +
      '<div class="flex" style="gap:8px;justify-content:flex-end;">' +
        '<button type="button" class="btn btn-blue btn-sm" onclick="closeModal();openExamSwitcherModal_()">🔄 परीक्षा बदलें</button>' +
        '<button type="button" class="btn btn-red btn-sm" onclick="closeModal();studentLogout()">🚪 लॉगआउट</button>' +
      '</div>'
    );
    return;
  }
  psAppTab = tab;
  if (tab === 'home') {
    syncAppUi_();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (tab === 'tests') {
    if (!isStuIn()) { openUnifiedLogin('student'); return; }
    stuDailySub = ''; stuFullOpen = false;
    syncAppUi_();
    showStudentTab('daily');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else if (tab === 'results') {
    if (!isStuIn()) { openUnifiedLogin('student'); return; }
    syncAppUi_();
    showStudentTab('key');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function ps16TileClick(act) {
  if (act === 'install') return v132InstallPwa();
  if (act === 'signup') return openUnifiedLogin('signup');
  if (!isStuIn()) return openUnifiedLogin('student');
  if (act === 'switch') return openExamSwitcherModal_();
  if (act === 'profile') return ps16SwitchNav('profile');
  if (act === 'results') return ps16SwitchNav('results');
  if (act === 'merit') { psAppTab = 'results'; syncAppUi_(); showStudentTab('result'); return; }
  if (act === 'full') { psAppTab = 'tests'; syncAppUi_(); showStudentTab('full'); stuFullOpen = true; renderFullMocksList(); return; }
  if (act === 'daily' || act === 'folders') { psAppTab = 'tests'; syncAppUi_(); showStudentTab('daily'); stuDailySub = ''; renderDailyCards(); return; }
  if (act === 'ca') {
    if (!curPostHasCA_()) {
      alert(`आपकी चुनी हुई भर्ती (${PROF.PostFolder}) के सिलेबस में Current Affairs शामिल नहीं है।`);
      return;
    }
    psAppTab = 'tests'; syncAppUi_(); showStudentTab('daily');
    const subs = getSubsFor(PROF.Bharti, PROF.PostFolder, '');
    const caSub = subs.find(s => s.key === 'current_affairs' || /(समसामयिक|घटना\s*चक्र|current\s*affairs)/i.test((s.name || '') + ' ' + (s.topics || '')))
      || subs.find(s => /(सामान्य\s*(ज्ञान|अध्ययन|जागरूकता)|general\s*(knowledge|awareness|studies)|\bgk\b|\bgs\b)/i.test(s.name || ''));
    if (caSub) { v11OpenDailyFolder(caSub.key); return; }
    stuDailySub = ''; renderDailyCards();
    return;
  }
  if (act === 'syllabus') {
    const pat = getPat(PROF.Bharti, PROF.PostFolder);
    if (!pat) return alert('इस पोस्ट का सिलेबस विवरण अभी अपडेट हो रहा है।');
    const rows = (pat.subjects || []).map(s => {
      const tpHtml = s.topics ? `<div style="font-size:11.5px;color:#475569;margin-top:3px;line-height:1.45;"><b>अध्याय:</b> ${esc(s.topics)}</div>` : '';
      const spHtml = (Array.isArray(s.subParts) && s.subParts.length >= 2) ? `<div style="font-size:11px;color:#1e40af;margin-top:3px;"><b>उप-भाग:</b> ${s.subParts.map(x => esc(x.name)).join(' + ')}</div>` : '';
      return `<tr><td><b>${esc(s.name)}</b>${tpHtml}${spHtml}</td><td>${s.fullCount}Q</td><td>${s.miniCount}Q (${s.miniMinutes}m)</td></tr>`;
    }).join('');
    openModal(`<div class="between mb"><h3 style="color:var(--navy);">📋 आधिकारिक सिलेबस पैटर्न — ${esc(PROF.PostFolder)}</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div><div class="alert a-info">कुल प्रश्न: <b>${pat.totalQuestions}</b> • समय: <b>${pat.durationMinutes} मिनट</b> • नेगेटिव: <b>-${pat.negativeMarking}</b></div><div style="max-height:62vh;overflow-y:auto;">${tbl(['विषय व आधिकारिक अध्याय','फुल मॉक','मिनी मॉक'], rows, 'कोई विषय नहीं')}</div>`);
  }
}

function curPostHasCA_() {
  if (!isStuIn()) return true;
  const pat = getPat(PROF.Bharti, PROF.PostFolder);
  if (pat && typeof pat.hasCurrentAffairs === 'boolean') return pat.hasCurrentAffairs;
  const subs = getSubsFor(PROF.Bharti, PROF.PostFolder, '');
  if (subs.some(s => s.key === 'current_affairs' || /(समसामयिक|घटना\s*चक्र|current\s*affairs)/i.test((s.name || '') + ' ' + (s.topics || '')))) return true;
  return false;
}

function getHomeSlides_() {
  const loggedIn = isStuIn(), showCA = curPostHasCA_();
  const slides = [
    { bg: 'linear-gradient(135deg,#0f172a,#1e3a8a,#1d4ed8)', tag: '100% निःशुल्क पोर्टल', title: 'RANKNAGAR — डेली मिनी व फुल CBT मॉक', sub: 'द्विभाषी (हिंदी + English), सिलेबस आधारित प्रश्न व तुरंत लाइव रैंक विश्लेषण।', cta: loggedIn ? 'टेस्ट शुरू करें →' : 'छात्र लॉगिन करें →', act: 'daily' },
    { bg: 'linear-gradient(135deg,#7c2d12,#c2410c,#ea580c)', tag: 'हर रविवार • फुल पैटर्न', title: 'रविवार साप्ताहिक फुल CBT मॉक टेस्ट', sub: 'असली परीक्षा जैसा टाइमर, सेक्शन टैब, पाई-चार्ट रिजल्ट व विस्तृत हल।', cta: 'फुल टेस्ट देखें →', act: 'full' }
  ];
  if (showCA) {
    slides.splice(1, 0, { bg: 'linear-gradient(135deg,#064e3b,#047857,#059669)', tag: 'समसामयिकी • सिलेबस अनुसार', title: 'समसामयिकी / करंट अफेयर्स (Current Affairs)', sub: 'एडमिन द्वारा तय प्रश्नों के साथ करंट अफेयर्स मॉक टेस्ट व दैनिक करंट अफेयर्स PDF।', cta: 'करंट अफेयर्स खोलें →', act: 'ca' });
  }
  return slides;
}

function updateHomeBannerOnly_() {
  const slot = $('ps16BannerSlot'), dSlot = $('ps16DotsSlot');
  if (!slot || !dSlot) return;
  const slides = getHomeSlides_(), cur = psSlideIdx % slides.length, sl = slides[cur];
  slot.innerHTML =
    '<div class="ps16-banner" style="background:' + sl.bg + ';">' +
      '<span class="ps16-b-tag">' + sl.tag + '</span>' +
      '<div class="ps16-b-title">' + sl.title + '</div>' +
      '<div class="ps16-b-sub">' + sl.sub + '</div>' +
      '<button type="button" class="ps16-b-cta" onclick="ps16TileClick(\'' + sl.act + '\')">' + sl.cta + '</button>' +
    '</div>';
  dSlot.innerHTML = slides.map((_, idx) => '<span class="ps16-dot ' + (idx === cur ? 'act' : '') + '"></span>').join('');
}

function renderAppHomeGrid_() {
  const home = $('ps16AppHome'); if (!home) return;
  const loggedIn = isStuIn(), showCA = curPostHasCA_();
  const tiles = [
    { ic: '⏱️', bg: '#eff6ff', lbl: 'Daily Mini Mock', sub: 'दैनिक विषय टेस्ट', act: 'daily' },
    { ic: '📅', bg: '#ecfdf5', lbl: 'Free Weekly Test', sub: 'रविवार फुल CBT', act: 'full' }
  ];
  if (showCA) {
    tiles.push({ ic: '📰', bg: '#fef3c7', lbl: 'Current Affairs', sub: 'दैनिक CA टेस्ट व PDF', act: 'ca' });
  }
  tiles.push(
    { ic: '📂', bg: '#f3e8ff', lbl: 'Subject Folders', sub: 'विषयवार फ़ोल्डर', act: 'folders' },
    { ic: '📊', bg: '#dcfce7', lbl: 'Answer Key & Rank', sub: 'स्कोर व हल देखें', act: 'results' },
    { ic: '🏆', bg: '#fef9c3', lbl: 'Final Merit', sub: 'फाइनल मेरिट लिस्ट', act: 'merit' },
    { ic: '📋', bg: '#ffedd5', lbl: 'Syllabus Pattern', sub: 'परीक्षा पैटर्न', act: 'syllabus' },
    { ic: '🔄', bg: '#e0e7ff', lbl: 'Switch Exam', sub: 'भर्ती / पोस्ट बदलें', act: 'switch' },
    { ic: psIsInstalled ? '👤' : '📲', bg: '#fce7f3', lbl: psIsInstalled ? 'My Profile' : 'Install Free App', sub: psIsInstalled ? 'छात्र प्रोफ़ाइल' : '1-क्लिक मोबाइल ऐप', act: psIsInstalled ? 'profile' : 'install' }
  );

  home.innerHTML =
    '<div id="ps16BannerSlot"></div>' +
    '<div id="ps16DotsSlot" class="ps16-dots"></div>' +
    '<div class="ps16-grid">' +
      tiles.map(t => '<div class="ps16-tile" onclick="ps16TileClick(\'' + t.act + '\')"><div class="ps16-tile-ic" style="background:' + t.bg + ';">' + t.ic + '</div><div class="ps16-tile-lbl">' + t.lbl + '</div><div class="ps16-tile-sub">' + t.sub + '</div></div>').join('') +
    '</div>';
  updateHomeBannerOnly_();

  const pill = $('ps16ExamPill');
  if (pill) pill.textContent = (loggedIn && PROF.PostFolder ? PROF.PostFolder : 'All Exams') + ' ⌄';

  const barR = $('ps16BarRight');
  if (barR) {
    barR.innerHTML = loggedIn
      ? '<button type="button" class="ps16-iconbtn" onclick="ps16SwitchNav(\'tests\')" title="मेरे टेस्ट">📁</button>' +
        '<button type="button" class="ps16-iconbtn" onclick="ps16SwitchNav(\'profile\')" title="प्रोफ़ाइल">👤</button>'
      : '<button type="button" class="ps16-login-pill" onclick="openUnifiedLogin(\'student\')">🔐 छात्र लॉगिन</button>';
  }
  const drSub = $('ps16DrSub');
  if (drSub) drSub.textContent = loggedIn ? `${PROF.Name} • ${PROF.PostFolder}` : 'छात्र लॉगिन खुला है';
  const drInst = $('ps16DrInstall');
  if (drInst) drInst.style.display = (psIsInstalled && !extAppUrl_()) ? 'none' : '';
  const drCa = document.querySelector('#ps16Drawer button[onclick*="\'ca\'"]');
  if (drCa) drCa.style.display = showCA ? '' : 'none';
}

function syncAppUi_() {
  buildAppShell_();
  const busy = isExamOrAdmin_(), bar = $('ps16AppBar'), home = $('ps16AppHome'), nav = $('ps16PillNav');
  if (busy) {
    document.body.classList.remove('ps16-app-mode');
    if (bar) bar.style.display = 'none';
    if (home) home.style.display = 'none';
    if (nav) nav.style.display = 'none';
    return;
  }
  document.body.classList.add('ps16-app-mode');
  if (bar) bar.style.display = 'flex';
  if (nav) nav.style.display = 'flex';
  renderAppHomeGrid_();
  if (home) home.style.display = (psAppTab === 'home') ? 'block' : 'none';
  if (nav) nav.querySelectorAll('.ps16-pnav-btn').forEach(b => b.classList.toggle('act', b.dataset.tab === psAppTab));

  // Keep original public hero hidden on Home tab so there are ZERO duplicate Login buttons; keep Bharti list visible below grid
  const pubHero = document.querySelector('#publicHomeView .hero');
  if (pubHero) pubHero.style.display = 'none';
  if (isStuIn()) {
    $('studentPortalView').classList.toggle('hidden', psAppTab === 'home');
  }
}

// --- 5. VIEWS, PUBLIC HOME & STUDENT-ONLY LOGIN / SIGNUP / OTP RESET ---

function setView(mode) {
  $('publicHomeView').classList.toggle('hidden', mode !== 'public');
  $('studentPortalView').classList.toggle('hidden', mode !== 'student');
  $('adminPortalView').classList.toggle('hidden', mode !== 'admin');
  if (mode === 'public') {
    $('hdrActions').innerHTML = `<button type="button" class="btn btn-white" onclick="openUnifiedLogin('student')">🔐 छात्र लॉगिन</button>`;
  } else if (mode === 'student' && PROF) {
    $('hdrActions').innerHTML = `<span class="badge b-on" style="font-size:12px;">👤 ${esc(PROF.Name)}</span> <button type="button" class="btn btn-red btn-sm" onclick="studentLogout()">लॉगआउट</button>`;
  } else if (mode === 'admin') {
    $('hdrActions').innerHTML = `<span class="badge b-warn" style="font-size:12px;">🛡️ Admin</span> <button type="button" class="btn btn-red btn-sm" onclick="adminLogout()">लॉगआउट</button>`;
  }
  syncAppUi_();
}

function renderPublicHome() {
  const box = $('publicBhartiCards'); if (!box) return;
  const cfg = (PUB && PUB.bhartiConfig) ? PUB.bhartiConfig : {
    DEFENCE: { label: 'BSF / CISF / CRPF ट्रेड्समैन', posts: ['CRPF - Constable (Tradesmen)','BSF - Constable (Tradesmen)','CISF - Constable (Tradesmen)'] },
    UK_GROUP_C: { label: 'उत्तराखंड ग्रुप C भर्ती', posts: ['Patwari / Lekhpal','VDO / VPDO','Other Group C Posts'] },
    RAILWAY: { label: 'रेलवे भर्ती (Railway)', posts: ['NTPC','Station Master','Other Railway Posts'] },
    OTHER: { label: 'अन्य सरकारी भर्तियाँ', posts: ['General Competitive','Police / Constable'] }
  };
  const pats = (PUB && PUB.blueprintPatterns) ? PUB.blueprintPatterns : {};
  box.innerHTML = Object.keys(cfg).map(k => {
    const b = cfg[k];
    const tags = (b.posts || []).map(p => {
      const pt = pats[k + '__' + p];
      const info = pt ? ` (${pt.totalQuestions}Q / ${pt.durationMinutes}m)` : '';
      return `<span class="badge b-info" style="margin:2px;">${esc(p)}${info}</span>`;
    }).join('');
    return `<div class="stat" style="text-align:left;"><b style="font-size:16px;">🎯 ${esc(b.label || k)}</b><div style="margin:6px 0;">${tags}</div><span>दैनिक विषयवार मिनी मॉक + साप्ताहिक फुल CBT मॉक टेस्ट</span></div>`;
  }).join('');

  const card = $('v107HomeAppCard');
  if (card) {
    const ext = extAppUrl_();
    if (psIsInstalled && !ext) { card.classList.add('hidden'); }
    else {
      card.classList.remove('hidden');
      card.style.background = 'linear-gradient(135deg,#fffbeb,#eff6ff)';
      card.style.borderColor = '#93c5fd';
      card.innerHTML = `<div class="between"><div><h3 style="color:var(--navy);margin-bottom:4px;">📱 RANKNAGAR मोबाइल ऐप <span class="badge b-on">फ्री इंस्टॉल</span></h3><p style="font-size:13px;color:var(--gray);">1 क्लिक में अपने मोबाइल या Windows PC पर फ्री ऐप इंस्टॉल करें और फुल-स्क्रीन में टेस्ट दें।</p></div><button type="button" class="btn btn-green" onclick="v132InstallPwa()">📲 ऐप इंस्टॉल करें</button></div>`;
    }
  }
  syncAppUi_();
}

// STUDENT-ONLY LOGIN MODAL (NO ADMIN TAB VISIBLE ANYWHERE)
function openUnifiedLogin(tab) {
  const t = (tab === 'signup') ? 'signup' : 'student';
  const stOpts = STATES_IN.map(s => `<option value="${esc(s)}" ${s==='Uttarakhand'?'selected':''}>${esc(s)}</option>`).join('');
  const body = t === 'student'
    ? `<div class="grid">
        <div><label>मोबाइल नंबर या Gmail ID</label><input id="ul_id" autocomplete="username" placeholder="10 अंकों का मोबाइल नंबर या Gmail ID"></div>
        <div><label>पासवर्ड</label><div style="display:flex;gap:6px;"><input id="ul_pw" type="password" autocomplete="current-password" placeholder="आपका बनाया हुआ पासवर्ड" onkeydown="if(event.key==='Enter')doStudentLogin()"><button type="button" class="btn btn-out btn-sm" onclick="togglePwdVis('ul_pw',this)">👁️</button></div></div>
        <div style="text-align:right;margin-top:-6px;"><a href="javascript:void(0)" onclick="openForgotModal(1)" style="font-size:12px;color:var(--red);font-weight:700;">पासवर्ड भूल गए? (Forgot Password)</a></div>
        <button type="button" class="btn btn-green w100" onclick="doStudentLogin()">🚀 लॉगिन करें</button>
        <div style="text-align:center;font-size:12px;color:var(--gray);">नए छात्र हैं? <a href="javascript:void(0)" onclick="openUnifiedLogin('signup')" style="color:var(--blue);font-weight:700;">One-Time Registration करें</a></div>
      </div>`
    : `<div class="alert a-info" style="margin-top:0;">एक बार खाता बनाएँ और अपना पासवर्ड खुद सेट करें। बाद में मोबाइल या Gmail से लॉगिन करें।</div>
      <div class="grid">
        <div><label>1. छात्र का नाम *</label><input id="su_name" autocomplete="name" placeholder="अपना पूरा नाम लिखें"></div>
        <div><label>2. मोबाइल नंबर *</label><input id="su_mob" type="tel" autocomplete="tel" placeholder="10 अंकों का मोबाइल नंबर" maxlength="10"></div>
        <div><label>3. वर्ग (Category) *</label><select id="su_cat"><option value="UR">General (UR)</option><option value="OBC">OBC</option><option value="EWS">EWS</option><option value="SC">SC</option><option value="ST">ST</option></select></div>
        <div><label>4. राज्य (State) *</label><select id="su_state">${stOpts}</select></div>
        <div><label>5. Gmail ID *</label><input id="su_email" type="email" autocomplete="email" placeholder="example@gmail.com"></div>
        <div><label>6. अपना पासवर्ड बनाएँ *</label><div style="display:flex;gap:6px;"><input id="su_pw" type="password" autocomplete="new-password" placeholder="कम से कम 4 अक्षर"><button type="button" class="btn btn-out btn-sm" onclick="togglePwdVis('su_pw',this)">👁️</button></div></div>
        <div><label>7. पासवर्ड दोबारा लिखें *</label><input id="su_pw2" type="password" autocomplete="new-password" placeholder="वही पासवर्ड दोबारा लिखें"></div>
        <button type="button" class="btn btn-green w100" onclick="doOneTimeRegister()">✅ पंजीकरण पूरा करें</button>
      </div>`;

  openModal(
    `<div class="between mb"><h3 style="color:var(--navy);">🔐 छात्र प्रवेश — RANKNAGAR</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>
    <div class="tabs">
      <button type="button" class="tab-btn ${t==='student'?'active':''}" onclick="openUnifiedLogin('student')">👨‍🎓 छात्र लॉगिन</button>
      <button type="button" class="tab-btn ${t==='signup'?'active':''}" onclick="openUnifiedLogin('signup')">✨ One-Time Registration</button>
    </div>${body}`
  );
}

async function doOneTimeRegister() {
  const pw1 = ($('su_pw').value || '').trim(), pw2 = ($('su_pw2').value || '').trim();
  const form = { name: ($('su_name').value || '').trim(), mobile: ($('su_mob').value || '').trim(), category: $('su_cat').value, state: $('su_state').value, email: ($('su_email').value || '').trim(), password: pw1 };
  if (!form.name || form.mobile.replace(/\D/g, '').length !== 10 || !form.email) return alert('कृपया सही नाम, 10 अंकों का मोबाइल नंबर और Gmail ID भरें।');
  if (pw1.length < 4) return alert('कृपया कम से कम 4 अक्षरों का पासवर्ड बनाएँ।');
  if (pw1 !== pw2) return alert('दोनों पासवर्ड एक जैसे नहीं हैं।');
  showLoader(true);
  try {
    const r = await rpc('registerStudent', form); showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    closeModal();
    alert(`पंजीकरण सफल!\n\nछात्र ID: ${r.student.RegNo}\nअब आप मोबाइल या Gmail और पासवर्ड से लॉगिन कर सकते हैं।`);
    await syncStudent(r.student.RegNo, pw1, '', '', false);
  } catch (e) { showLoader(false); alert(e.message || 'कृपया थोड़ी देर बाद प्रयास करें।'); }
}

async function doStudentLogin() {
  const id = ($('ul_id').value || '').trim(), pw = ($('ul_pw').value || '').trim();
  if (!id || !pw) return alert('कृपया मोबाइल/Gmail और पासवर्ड दर्ज करें।');
  if (await syncStudent(id, pw, '', '', false)) closeModal();
}

function openForgotModal(step) {
  if (step === 1) {
    openModal(`<div class="between mb"><h3 style="color:var(--navy);">🔑 पासवर्ड रीसेट</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div><div class="alert a-info" style="margin-top:0;">अपना पंजीकृत मोबाइल नंबर या Gmail ID दर्ज करें। आपके Gmail पर 6 अंकों का OTP भेजा जाएगा।</div><div class="grid"><div><label>मोबाइल नंबर या Gmail ID</label><input id="fp_id" value="${esc(FP_TARGET_ID)}" placeholder="मोबाइल नंबर या Gmail ID"></div><button type="button" class="btn btn-blue w100" onclick="sendForgotOtp()">📧 Gmail पर OTP भेजें</button><button type="button" class="btn btn-out w100" onclick="openUnifiedLogin('student')">⬅️ वापस लॉगिन</button></div>`);
    return;
  }
  openModal(`<div class="between mb"><h3 style="color:var(--navy);">🔑 OTP व नया पासवर्ड</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div><div class="alert a-ok" style="margin-top:0;">OTP आपके Gmail (<b>${esc(FP_MASKED_EM)}</b>) पर भेज दिया गया है।</div><div class="grid"><div><label>6 अंकों का OTP *</label><input id="fp_otp" inputmode="numeric" maxlength="6" placeholder="जैसे: 482910"></div><div><label>नया पासवर्ड *</label><div style="display:flex;gap:6px;"><input id="fp_pw1" type="password" placeholder="कम से कम 4 अक्षर"><button type="button" class="btn btn-out btn-sm" onclick="togglePwdVis('fp_pw1',this)">👁️</button></div></div><div><label>नया पासवर्ड दोबारा लिखें *</label><input id="fp_pw2" type="password" placeholder="दोबारा लिखें"></div><button type="button" class="btn btn-green w100" onclick="confirmResetPassword()">✅ पासवर्ड बदलें</button><div class="between"><button type="button" class="btn btn-out btn-sm" onclick="openForgotModal(1)">⬅️ फिर OTP भेजें</button><button type="button" class="btn btn-out btn-sm" onclick="openUnifiedLogin('student')">लॉगिन</button></div></div>`);
}

async function sendForgotOtp() {
  const id = ($('fp_id').value || '').trim(); if (!id) return alert('कृपया मोबाइल या Gmail दर्ज करें।');
  showLoader(true);
  try {
    const r = await rpc('requestPasswordResetOtp', id); showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    FP_TARGET_ID = id; FP_MASKED_EM = r.maskedEmail || 'आपके Gmail'; openForgotModal(2);
  } catch (e) { showLoader(false); alert('कृपया थोड़ी देर बाद प्रयास करें।'); }
}

async function confirmResetPassword() {
  const otp = ($('fp_otp').value || '').trim(), pw1 = ($('fp_pw1').value || '').trim(), pw2 = ($('fp_pw2').value || '').trim();
  if (otp.replace(/\D/g, '').length !== 6 || pw1.length < 4 || pw1 !== pw2) return alert('कृपया सही 6 अंकों का OTP और समान नया पासवर्ड दर्ज करें।');
  showLoader(true);
  try {
    const r = await rpc('resetPasswordWithOtp', FP_TARGET_ID, otp, pw1); showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    alert('✅ ' + r.message);
    if (await syncStudent(FP_TARGET_ID, pw1, '', '', false)) closeModal(); else openUnifiedLogin('student');
  } catch (e) { showLoader(false); alert('कृपया थोड़ी देर बाद प्रयास करें।'); }
}

function studentLogout() {
  if (!confirm('क्या आप लॉगआउट करना चाहते हैं?')) return;
  PROF = null; psAppTab = 'home';
  try { localStorage.removeItem(K_PROF); } catch (e) {}
  setView('public'); renderPublicHome();
}

// --- 6. SECRET ADMIN LOGIN (5-TAP LOGO | Alt+Shift+A | #ps-admin) ---

function openSecretAdminModal() {
  if (isAdmOpen()) return;
  openModal(
    '<div class="between mb"><h3 style="color:var(--navy);">🔐 एडमिन सुरक्षित प्रवेश</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>' +
    '<div id="v16AdmErr" class="alert a-err hidden" style="margin-bottom:10px;"></div>' +
    '<form onsubmit="event.preventDefault();doSecretAdminLogin();">' +
      '<label for="ul_adm_pw">एडमिन पासवर्ड दर्ज करें</label>' +
      '<div class="flex" style="gap:6px;margin-top:4px;">' +
        '<input id="ul_adm_pw" type="password" autocomplete="current-password" placeholder="एडमिन पासवर्ड..." required style="flex:1;">' +
        '<button type="button" class="btn btn-out btn-sm" onclick="togglePwdVis(\'ul_adm_pw\',this)">👁️</button>' +
      '</div>' +
      '<div class="flex" style="justify-content:flex-end;gap:8px;margin-top:14px;">' +
        '<button type="button" class="btn btn-out" onclick="closeModal()">रद्द करें</button>' +
        '<button type="submit" id="v16AdmGoBtn" class="btn btn-blue">🔓 लॉगिन करें</button>' +
      '</div>' +
    '</form>'
  );
  setTimeout(() => { const inp = $('ul_adm_pw'); if (inp) inp.focus(); }, 60);
}

async function doSecretAdminLogin() {
  const inp = $('ul_adm_pw'), errBox = $('v16AdmErr'), btn = $('v16AdmGoBtn');
  const pw = inp ? inp.value.trim() : ''; if (!pw) return;
  if (errBox) errBox.classList.add('hidden');
  if (btn) { btn.disabled = true; btn.textContent = 'जाँच हो रही है...'; }
  try {
    const r = await rpc('adminGetDashboard', pw);
    if (!r || !r.ok) {
      if (errBox) { errBox.textContent = '❌ ' + ((r && r.error) || 'गलत एडमिन पासवर्ड।'); errBox.classList.remove('hidden'); }
      if (btn) { btn.disabled = false; btn.textContent = '🔓 लॉगिन करें'; }
      if (inp) { inp.value = ''; inp.focus(); }
      return;
    }
    ADM_PASS = pw; ADM_DATA = r;
    try { sessionStorage.setItem(K_ADM, pw); } catch (e) {}
    closeModal(); setView('admin'); renderAdminDashboard();
  } catch (e) {
    if (errBox) { errBox.textContent = '❌ ' + ((e && e.message) || e); errBox.classList.remove('hidden'); }
    if (btn) { btn.disabled = false; btn.textContent = '🔓 लॉगिन करें'; }
  }
}

document.addEventListener('click', ev => {
  const t = ev.target;
  if (!t || !t.closest || isAdmOpen() || t.closest('#modalBox')) return;
  if (!t.closest('#ps16TapZone, #psBrandTap')) return;
  psTapCount++; clearTimeout(psTapTimer);
  if (psTapCount >= 5) { psTapCount = 0; openSecretAdminModal(); return; }
  psTapTimer = setTimeout(() => { psTapCount = 0; }, 3000);
});

document.addEventListener('keydown', ev => {
  if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && String(ev.key || '').toLowerCase() === 'a') {
    ev.preventDefault(); openSecretAdminModal();
  }
});

function checkSecretHash_() {
  if (String(window.location.hash || '').toLowerCase() !== SECRET_HASH) return;
  try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {}
  setTimeout(openSecretAdminModal, 200);
}
window.addEventListener('hashchange', checkSecretHash_);

// --- 7. STUDENT SESSION, 1-CLICK SWITCH & SILENT BACKGROUND SYNC ---

function applySync(res, pw) {
  if (res.cacheVer) v16Ver = String(res.cacheVer);
  if (res.publicState) { savePub(res.publicState); if (res.publicState.today) v16Date = String(res.publicState.today); }
  const old = loadProf() || {};
  const prof = {
    RegNo: res.student.RegNo, Name: res.student.Name,
    Mobile: res.student.Mobile || old.Mobile || '', Email: res.student.Email || old.Email || '',
    Category: res.student.Category || 'UR', State: res.student.State || old.State || '',
    Bharti: res.student.Bharti, PostFolder: res.student.PostFolder,
    Password: pw || res.student.Password || old.Password || ''
  };
  saveProf(prof);
  mergeAtts(res.fullAttemptsMap, res.dailyAttemptsMap, prof.RegNo);
  if (res.dailyBundle && res.dailyBundleDate) DAILY_MEM[`${res.dailyBundleDate}|${prof.Bharti}|${prof.PostFolder}`] = res.dailyBundle;
  if (res.latestFullMockId && res.latestFullQuestions) FULL_MEM[res.latestFullMockId] = { questions: res.latestFullQuestions, subjects: res.latestFullSubjects || [] };
  setView('student');
  renderStudentHeader();
  renderDailyCards();
  renderFullMocksList();
}

async function syncStudent(id, pw, bOpt, pOpt, silent) {
  if (!silent) showLoader(true);
  try {
    const r = await rpc('studentOneClickSync', id, pw || '', bOpt || '', pOpt || '');
    if (!silent) showLoader(false);
    if (!r || !r.ok) { if (!silent) alert(safeErr(r && r.error)); return false; }
    applySync(r, pw);
    return true;
  } catch (e) {
    if (!silent) { showLoader(false); alert(e.message || 'कृपया थोड़ी देर बाद प्रयास करें।'); }
    return false;
  }
}

function renderStudentHeader() {
  if (!PROF) return;
  $('stBarName').textContent = '👤 ' + PROF.Name;
  $('stBarId').textContent = PROF.RegNo;
  $('stBarMeta').textContent = PROF.Category + (PROF.State ? ' • ' + PROF.State : '');
  const cfg = (PUB && PUB.bhartiConfig) || {}, bKeys = Object.keys(cfg);
  const curB = cfg[PROF.Bharti] ? PROF.Bharti : (bKeys[0] || 'DEFENCE');
  $('sw_bharti').innerHTML = bKeys.map(k => `<option value="${k}" ${k===curB?'selected':''}>${esc(cfg[k].label || k)}</option>`).join('');
  const ps = (cfg[curB] && cfg[curB].posts) || [PROF.PostFolder];
  const curP = ps.indexOf(PROF.PostFolder) !== -1 ? PROF.PostFolder : ps[0];
  $('sw_post').innerHTML = ps.map(p => `<option value="${esc(p)}" ${p===curP?'selected':''}>${esc(p)}</option>`).join('');

  // Hide legacy manual Refresh & extra Switch button (auto-sync & instant switch handle both)
  document.querySelectorAll('#studentPortalView button[onclick*="refreshStudentPortal"]').forEach(b => { b.style.display = 'none'; });
  const swBtn = document.querySelector('#studentPortalView button[onclick*="onSwitchPostChange"]');
  if (swBtn && swBtn.parentElement) {
    swBtn.parentElement.style.display = 'none';
    const g = swBtn.parentElement.parentElement;
    if (g && g.classList.contains('g3')) { g.classList.remove('g3'); g.classList.add('g2'); }
  }
  const appBtn = $('v108StuAppBtn');
  if (appBtn) appBtn.classList.toggle('hidden', psIsInstalled && !extAppUrl_());
  syncAppUi_();
}

function onSwitchBhartiChange() {
  const b = $('sw_bharti').value, cfg = (PUB && PUB.bhartiConfig) || {};
  $('sw_post').innerHTML = ((cfg[b] && cfg[b].posts) || []).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
  onSwitchPostChange();
}
function onSwitchPostChange() {
  if (!PROF) return;
  const nb = $('sw_bharti').value, np = $('sw_post').value;
  PROF.Bharti = nb; PROF.PostFolder = np; saveProf(PROF);
  renderDailyCards(); renderFullMocksList(); syncAppUi_(); if (typeof window.v1711SyncPushTags === 'function') window.v1711SyncPushTags();
  const seq = ++swSeq;
  rpc('switchStudentPost', PROF.RegNo, nb, np).then(r => { if (seq === swSeq && r && r.ok) applySync(r, PROF.Password); }).catch(() => {});
}
async function refreshStudentPortal() {
  if (!PROF) return;
  DAILY_MEM = {}; FULL_MEM = {};
  await syncStudent(PROF.RegNo, PROF.Password, PROF.Bharti, PROF.PostFolder, false);
}
function showStudentTab(tab) {
  ['daily','full','key','result'].forEach(t => {
    $('stab-' + t).classList.toggle('hidden', t !== tab);
    document.querySelectorAll('#studentTabsBar .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.stab === tab));
  });
  if (tab === 'daily') renderDailyCards();
  if (tab === 'full') renderFullMocksList();
  if (tab === 'result') loadFinalMerit();
}

const getPat = (b, p) => (PUB && PUB.blueprintPatterns) ? (PUB.blueprintPatterns[b + '__' + p] || null) : null;
function getSubsFor(b, p, dt) {
  const pat = getPat(b, p);
  if (pat && Array.isArray(pat.subjects) && pat.subjects.length) return pat.subjects;
  const meta = (PUB && PUB.allDailyMeta) || [], out = [], seen = {};
  meta.forEach(m => { if (m.b === b && m.p === p && (!dt || m.d === dt) && !seen[m.s]) { seen[m.s] = 1; out.push({ key: m.s, name: m.sn || m.s.toUpperCase(), miniCount: 0, miniMinutes: 0 }); } });
  return out;
}
function getDatesFor(b, p) {
  const meta = (PUB && PUB.allDailyMeta) || [], byD = {};
  meta.forEach(m => { if (m.b === b && m.p === p) { if (!byD[m.d]) byD[m.d] = []; if (byD[m.d].indexOf(m.s) === -1) byD[m.d].push(m.s); } });
  return Object.keys(byD).sort(cmpDateDesc_).map(d => ({ dateKey: d, subjects: byD[d] }));
}
function preDaily(b, p, dt) {
  const k = `${dt}|${b}|${p}`;
  if (!b || !p || !dt || DAILY_MEM[k] || INFLIGHT['D_'+k] || !getDatesFor(b, p).some(x => x.dateKey === dt)) return;
  INFLIGHT['D_'+k] = 1;
  rpc('getDailyBundleForPost', b, p, dt, PROF ? PROF.RegNo : '').then(r => { if (r && r.ok && r.bundle) DAILY_MEM[k] = r.bundle; }).catch(() => {}).finally(() => delete INFLIGHT['D_'+k]);
}
function preFull(mid) {
  if (!mid || FULL_MEM[mid] || INFLIGHT['F_'+mid]) return;
  INFLIGHT['F_'+mid] = 1;
  rpc('getSafeFullMockQuestions', mid, PROF ? PROF.RegNo : '').then(r => { if (r && r.ok && r.questions) FULL_MEM[mid] = { questions: r.questions, subjects: r.subjects || [] }; }).catch(() => {}).finally(() => delete INFLIGHT['F_'+mid]);
}

// Silent background auto-refresh when idle
function isStuIdle_() {
  return isStuIn() && !isExamOrAdmin_() && $('modalBg').classList.contains('hidden') && document.visibilityState === 'visible';
}
async function autoBgCheck_(force) {
  if (v16BgBusy || !isStuIdle_()) return;
  const now = Date.now(); if (!force && (now - v16LastChk) < 30000) return;
  v16LastChk = now; v16BgBusy = true;
  try {
    const r = await rpc('checkPortalVersion');
    if (!r || !r.ok) return;
    if (!v16Ver) { v16Ver = String(r.cacheVer || ''); v16Date = String(r.today || ''); return; }
    if ((r.cacheVer && String(r.cacheVer) !== v16Ver) || (r.today && String(r.today) !== v16Date)) {
      v16Ver = String(r.cacheVer || ''); v16Date = String(r.today || '');
      DAILY_MEM = {}; FULL_MEM = {};
      if (isStuIdle_()) await syncStudent(PROF.RegNo, PROF.Password, PROF.Bharti, PROF.PostFolder, true);
    }
  } catch (e) {} finally { v16BgBusy = false; }
}

// --- 8. STUDENT DRILL-DOWN FOLDERS (DAILY MINI MOCK & FULL CBT MOCK) ---

function syncPostReset_() {
  if (!PROF) return;
  const pk = `${PROF.Bharti}||${PROF.PostFolder}`;
  if (stuLastPostKey !== pk) { stuLastPostKey = pk; stuDailySub = ''; stuDailyFilter = 'all'; stuFullOpen = false; stuFullFilter = 'all'; }
}
function filterBarHtml_(cur, total, pend, done, fn) {
  return `<div class="ps11-filters" role="group"><button type="button" class="ps11-fbtn" aria-pressed="${cur==='all'?'true':'false'}" onclick="${fn}('all')">📋 सभी (${total})</button><button type="button" class="ps11-fbtn f-pend" aria-pressed="${cur==='pending'?'true':'false'}" onclick="${fn}('pending')">⏳ Pending (${pend})</button><button type="button" class="ps11-fbtn f-done" aria-pressed="${cur==='completed'?'true':'false'}" onclick="${fn}('completed')">✅ Completed (${done})</button></div>`;
}
function rnFolderLogo_(iconEmoji) {
  return `<span class="rn-flogo-wrap"><img src="./ranknagar-192.png" alt="RANKNAGAR" class="rn-flogo-img" onerror="this.style.display='none'"><span class="rn-flogo-ic">${iconEmoji || '📁'}</span></span>`;
}
function breadcrumbHtml_(backFn, items) {
  const lis = items.map((it, idx) => idx === items.length - 1 ? `<li aria-current="page"><span class="ps11-bc-cur">${esc(it.label)}</span></li>` : `<li><button type="button" class="ps11-bc-btn" onclick="${it.onclick}">${esc(it.label)}</button></li>`).join('');
  return `<div class="ps11-bar"><div class="flex" style="gap:8px;"><button type="button" class="btn btn-out btn-sm" onclick="${backFn}">⬅️ वापस</button><nav aria-label="Breadcrumb" class="ps11-bc"><ol>${lis}</ol></nav></div></div>`;
}

function v11OpenDailyFolder(sk) { stuDailySub = sk; stuDailyFilter = 'all'; renderDailyCards(); }
function v11CloseDailyFolder() { stuDailySub = ''; stuDailyFilter = 'all'; renderDailyCards(); }
function v11SetDailyFilter(f) { stuDailyFilter = (f === 'pending' || f === 'completed') ? f : 'all'; renderDailyCards(); }

function renderDailyCards() {
  injectMasterCss_();
  if ($('dl_date')) $('dl_date').style.display = 'none';
  if ($('dailyDateChips')) $('dailyDateChips').style.display = 'none';
  if (!PROF || !PUB) return;
  syncPostReset_();

  const b = PROF.Bharti, p = PROF.PostFolder, td = PUB.today || '', pat = getPat(b, p), grid = $('dailyCardsGrid');
  if (!grid) return;
  grid.classList.remove('g3', 'g2'); grid.style.display = 'block';
  const subs = getSubsFor(b, p, '');
  if (!subs.length) { $('dailyHeading').textContent = `⚡ दैनिक मिनी मॉक — ${p}`; grid.innerHTML = `<div class="alert a-info">इस भर्ती के नए टेस्ट जल्द ही उपलब्ध होंगे।</div>`; return; }

  const meta = Array.isArray(PUB.allDailyMeta) ? PUB.allDailyMeta : [], atts = getDA();
  const getSubItems = sub => {
    const saved = {}; meta.forEach(m => { if (m.b === b && m.p === p && m.s === sub.key && m.d) saved[m.d] = true; });
    const dates = Object.keys(saved);
    if (td && pat && !saved[td]) dates.push(td);
    dates.sort(cmpDateDesc_);
    return dates.map(dt => ({ dt, hasSaved: !!saved[dt], isTd: dt === td, att: atts[dKey(dt, b, p, sub.key)] || null }));
  };

  const activeSub = stuDailySub ? subs.find(s => s.key === stuDailySub) : null;
  if (!activeSub) {
    stuDailySub = '';
    $('dailyHeading').textContent = `⚡ दैनिक मिनी मॉक — ${p} (विषय फ़ोल्डर चुनें)`;
    grid.innerHTML = `<div class="ps11-grid">` + subs.map(s => {
      const items = getSubItems(s), done = items.filter(x => !!x.att).length, pend = items.length - done;
      const metaTxt = (s.miniCount && s.miniMinutes) ? `${s.miniCount} प्रश्न • ${s.miniMinutes} मिनट` : 'दैनिक मिनी मॉक';
      const icon = s.key === 'current_affairs' ? '📰' : '📁';
      return `<button type="button" class="ps11-fcard" onclick="v11OpenDailyFolder('${escJs(s.key)}')"><div class="ps11-fcard-top">${rnFolderLogo_(icon)}<span class="badge b-info">${items.length} टेस्ट</span></div><div class="ps11-fname">${esc(s.name)}</div><div class="ps11-fmeta">${esc(metaTxt)}</div><div class="flex" style="gap:5px;"><span class="badge b-warn">⏳ ${pend} Pending</span><span class="badge b-on">✅ ${done} पूर्ण</span></div><div class="ps11-fcta">फ़ोल्डर खोलें →</div></button>`;
    }).join('') + `</div>`;
    if (td) preDaily(b, p, td);
    return;
  }

  $('dailyHeading').textContent = `📁 ${activeSub.name} — ${p}`;
  const allItems = getSubItems(activeSub), doneCnt = allItems.filter(x => !!x.att).length, pendCnt = allItems.length - doneCnt;
  const shown = allItems.filter(x => stuDailyFilter === 'pending' ? !x.att : (stuDailyFilter === 'completed' ? !!x.att : true));
  const metaTxt = (activeSub.miniCount && activeSub.miniMinutes) ? `${activeSub.miniCount} प्रश्न • ${activeSub.miniMinutes} मिनट` : 'दैनिक मिनी मॉक', skJs = escJs(activeSub.key);
  const bc = breadcrumbHtml_('v11CloseDailyFolder()', [{ label: `${p} (सभी विषय)`, onclick: 'v11CloseDailyFolder()' }, { label: `📁 ${activeSub.name}` }]);
  const fBar = filterBarHtml_(stuDailyFilter, allItems.length, pendCnt, doneCnt, 'v11SetDailyFilter');
  const listHtml = shown.length
    ? `<div class="ps11-list">` + shown.map(it => {
        const dtLbl = fmtDateIN_(it.dt) + (it.isTd ? ' (आज)' : '');
        const act = it.att
          ? `<div class="flex"><span class="badge b-on">✅ अंक: ${it.att.score}${it.att.total?'/'+it.att.total:''}</span><button type="button" class="btn btn-green btn-sm" onclick="viewDailyResult('${skJs}','${it.dt}')">📊 View Result</button><button type="button" class="btn btn-amber btn-sm" onclick="reattemptDaily('${skJs}','${it.dt}')">🔁 Re-attempt</button></div>`
          : `<div class="flex"><span class="badge b-warn">⏳ Pending</span><button type="button" class="btn btn-blue btn-sm" onclick="startDaily('${skJs}','${it.dt}')">🚀 शुरू करें</button></div>`;
        return `<div class="ps11-row"><div class="flex" style="gap:8px;"><span class="ps11-dpill">📅 ${esc(dtLbl)}</span><div><div style="font-weight:700;font-size:13.5px;">${esc(activeSub.name)} — मिनी मॉक</div><div style="font-size:11.5px;color:#475569;">${esc(metaTxt)}</div></div></div>${act}</div>`;
      }).join('') + `</div>`
    : `<div class="alert a-info">इस फ़िल्टर में कोई टेस्ट नहीं है।</div>`;
  grid.innerHTML = bc + fBar + listHtml;
  if (td) preDaily(b, p, td);
}

function v11OpenFullFolder() { stuFullOpen = true; stuFullFilter = 'all'; renderFullMocksList(); }
function v11CloseFullFolder() { stuFullOpen = false; stuFullFilter = 'all'; renderFullMocksList(); }
function v11SetFullFilter(f) { stuFullFilter = (f === 'pending' || f === 'completed') ? f : 'all'; renderFullMocksList(); }

function renderFullMocksList() {
  injectMasterCss_();
  if (!PROF || !PUB) return;
  syncPostReset_();
  const b = PROF.Bharti, p = PROF.PostFolder, pat = getPat(b, p), box = $('fullMocksList'); if (!box) return;
  const metaTxt = pat ? `${pat.totalQuestions} प्रश्न • ${pat.durationMinutes} मिनट` : 'फुल CBT मॉक';
  const mks = (PUB.savedMocks || []).filter(m => m.Bharti === b && m.PostFolder === p).slice().sort((x, y) => cmpDateDesc_(x.ExamDate, y.ExamDate));
  if (!mks.length) { $('fullHeading').textContent = `💻 फुल CBT मॉक — ${p}`; box.innerHTML = `<div class="alert a-info">इस भर्ती के नए फुल मॉक टेस्ट जल्द ही उपलब्ध होंगे।</div>`; return; }

  preFull(mks[0].MockId);
  const fA = getFA(), doneCnt = mks.filter(m => !!fA[m.MockId]).length, pendCnt = mks.length - doneCnt;
  if (!stuFullOpen) {
    $('fullHeading').textContent = `💻 फुल CBT मॉक — ${p} (फ़ोल्डर खोलें)`;
    box.innerHTML = `<div class="ps11-grid"><button type="button" class="ps11-fcard" onclick="v11OpenFullFolder()"><div class="ps11-fcard-top">${rnFolderLogo_('💻')}<span class="badge b-info">${mks.length} फुल मॉक</span></div><div class="ps11-fname">${esc(p)} — फुल मॉक टेस्ट</div><div class="ps11-fmeta">${esc(metaTxt)} • नवीनतम: ${esc(fmtDateIN_(mks[0].ExamDate))}</div><div class="flex" style="gap:5px;"><span class="badge b-warn">⏳ ${pendCnt} Pending</span><span class="badge b-on">✅ ${doneCnt} पूर्ण</span></div><div class="ps11-fcta">फ़ोल्डर खोलें →</div></button></div>`;
    return;
  }

  $('fullHeading').textContent = `📁 ${p} — फुल CBT मॉक टेस्ट`;
  const shown = mks.filter(m => stuFullFilter === 'pending' ? !fA[m.MockId] : (stuFullFilter === 'completed' ? !!fA[m.MockId] : true));
  const bc = breadcrumbHtml_('v11CloseFullFolder()', [{ label: 'फुल मॉक फ़ोल्डर', onclick: 'v11CloseFullFolder()' }, { label: `📁 ${p}` }]);
  const fBar = filterBarHtml_(stuFullFilter, mks.length, pendCnt, doneCnt, 'v11SetFullFilter');
  const listHtml = shown.length
    ? `<div class="ps11-list">` + shown.map(m => {
        const a = fA[m.MockId], midJs = escJs(m.MockId);
        const act = a
          ? `<div class="flex"><span class="badge b-on">✅ अंक: ${a.finalScore}</span><button type="button" class="btn btn-green btn-sm" onclick="viewFullResult('${midJs}')">📊 View Result</button><button type="button" class="btn btn-amber btn-sm" onclick="reattemptFull('${midJs}')">🔁 Re-attempt</button></div>`
          : `<div class="flex"><span class="badge b-warn">⏳ Pending</span><button type="button" class="btn btn-blue btn-sm" onclick="startFullMock('${midJs}',false)">🚀 शुरू करें</button></div>`;
        return `<div class="ps11-row"><div class="flex" style="gap:8px;"><span class="ps11-dpill">📅 ${esc(fmtDateIN_(m.ExamDate))}</span><div><div style="font-weight:700;font-size:13.5px;">${esc(m.Title)}</div><div style="font-size:11.5px;color:#475569;">कोड: <b>${esc(m.MockId)}</b> • ${esc(metaTxt)}</div></div></div>${act}</div>`;
      }).join('') + `</div>`
    : `<div class="alert a-info">इस फ़िल्टर में कोई फुल मॉक नहीं है।</div>`;
  box.innerHTML = bc + fBar + listHtml;
}

// --- 9. DAILY MINI MOCK EXAM HALL & CBT FULL MOCK EXAM HALL ---

function openDailyHall(res, subKey) {
  const b = PROF.Bharti, p = PROF.PostFolder, dur = Number(res.durationMinutes || 25);
  const tdNow = (PUB && PUB.today) || '';
  const exp = Number(res.expectedCount || (res.questions && res.questions.length) || 0);
  if (!Array.isArray(res.questions) || !res.questions.length || (tdNow && res.dateKey === tdNow && exp > 0 && res.questions.length < exp)) {
    return alert('⚠️ यह मिनी मॉक अभी पूरा तैयार नहीं है। कृपया थोड़ी देर बाद प्रयास करें।');
  }
  const sm = getSubsFor(b, p, '').find(x => x.key === subKey);
  const patNow = getPat(b, p);
  const negR = (res.negativeMarking !== undefined && !isNaN(Number(res.negativeMarking)))
    ? Number(res.negativeMarking)
    : ((patNow && patNow.negativeMarking !== undefined && !isNaN(Number(patNow.negativeMarking))) ? Number(patNow.negativeMarking) : 0);
  DAILY = { subject: subKey, subName: res.subjectName || (sm ? sm.name : subKey), dateKey: res.dateKey, bharti: b, postFolder: p, neg: negR, durationMinutes: dur, questions: res.questions, qIdx: 0, responses: {}, objections: {}, marked: {}, secondsLeft: dur * 60 };
  $('dailyMenuCard').classList.add('hidden'); $('dailyResultCard').classList.add('hidden');
  $('dailyHallCard').classList.remove('hidden'); $('studentTabsBar').classList.add('hidden');
  const negLbl = negR > 0 ? `नेगेटिव: -${negR}` : 'नेगेटिव: 0';
  $('dlHallTitle').textContent = `⚡ ${p} — ${DAILY.subName} (${res.questions.length}Q • ${dur}m • +1 / ${negLbl})`;
  $('dlTimer').textContent = `${String(dur).padStart(2,'0')}:00`;
  $('dlPalTitle').textContent = `प्रश्न पैलेट (1–${DAILY.questions.length})`;
  syncAppUi_();
  renderDailyQ();
  clearInterval(DL_TMR);
  DL_TMR = setInterval(() => {
    DAILY.secondsLeft--;
    const m = Math.floor(DAILY.secondsLeft / 60), s = DAILY.secondsLeft % 60;
    $('dlTimer').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    if (DAILY.secondsLeft <= 0) { clearInterval(DL_TMR); submitDaily(); }
  }, 1000);
}

async function startDaily(subKey, dtOpt) {
  const dt = String(dtOpt || (DAILY && DAILY.dateKey) || (PUB && PUB.today) || '').slice(0, 10);
  const b = PROF.Bharti, p = PROF.PostFolder, k = `${dt}|${b}|${p}`;
  stuDailySub = subKey;
  if (DAILY_MEM[k] && DAILY_MEM[k][subKey]) { openDailyHall(DAILY_MEM[k][subKey], subKey); return; }
  showLoader(true);
  try {
    const r = await rpc('getDailyMiniTest', subKey, dt, b, p, PROF ? PROF.RegNo : ''); showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    if (!DAILY_MEM[k]) DAILY_MEM[k] = {}; DAILY_MEM[k][subKey] = r;
    openDailyHall(r, subKey);
  } catch (e) { showLoader(false); alert('कृपया थोड़ी देर बाद प्रयास करें।'); }
}

function renderDailyQ() {
  if (!DAILY || !Array.isArray(DAILY.questions)) return;
  const i = DAILY.qIdx, q = DAILY.questions[i], ch = DAILY.responses[i];
  const hasO = Array.isArray(q.o_svg) && q.o_svg.some(Boolean);
  const opts = q.o.map((_, idx) => `<div class="opt ${ch===idx?'sel':''}" onclick="DAILY.responses[${i}]=${idx};renderDailyQ()"><b>(${String.fromCharCode(65+idx)})</b> ${optHtml_(q, idx, true)}</div>`).join('');
  $('dlQBody').innerHTML = langBarHtml_() +
    `<div style="font-weight:700;font-size:15px;margin-bottom:10px;"><b>Q${i+1}.</b> ${qHtml_(q, true)}</div>` +
    (hasO ? `<div class="ps13-opt-grid">${opts}</div>` : opts) +
    (ch !== undefined ? `<button type="button" class="btn btn-out btn-sm mt" onclick="delete DAILY.responses[${i}];renderDailyQ()">उत्तर हटाएँ</button>` : '');
  $('dlPalette').innerHTML = DAILY.questions.map((_, idx) => `<button type="button" class="p-dot ${DAILY.responses[idx]!==undefined?'ans':''} ${idx===i?'cur':''}" onclick="DAILY.qIdx=${idx};renderDailyQ()">${idx+1}</button>`).join('');
}
function dlNav(st) { const nx = DAILY.qIdx + st; if (nx >= 0 && nx < DAILY.questions.length) { DAILY.qIdx = nx; renderDailyQ(); } }
function confirmSubmitDaily() { if (confirm(`आपने ${DAILY.questions.length} में से ${Object.keys(DAILY.responses).length} प्रश्न हल किए हैं। सबमिट करें?`)) submitDaily(); }
function backToDaily() { $('dailyResultCard').classList.add('hidden'); $('dailyMenuCard').classList.remove('hidden'); renderDailyCards(); syncAppUi_(); }
function reattemptDaily(subKey, dtOpt) {
  const dt = String(dtOpt || (DAILY && DAILY.dateKey) || (PUB && PUB.today) || '').slice(0, 10);
  if (confirm(`क्या आप ${fmtDateIN_(dt)} का यह मिनी मॉक दोबारा (Re-attempt) देना चाहते हैं?`)) startDaily(subKey, dt);
}

function buildSecs(qObj, subArr) {
  const keys = Object.keys(qObj || {}).filter(k => Array.isArray(qObj[k]) && qObj[k].length), nm = {};
  (subArr || []).forEach(s => { nm[s.key] = s.name; });
  const fb = { gk:'सामान्य ज्ञान', math:'गणित', reasoning:'तर्कशक्ति', hindi:'सामान्य हिंदी', current_affairs:'समसामयिकी / घटना चक्र' };
  return keys.map(k => ({ key: k, name: nm[k] || fb[k] || k.toUpperCase() }));
}

function openFullHall_(pl) {
  const { r, fq, secs, dur, allowRe } = pl;
  const negR = Number(r.negativeMarking || 0);
  CBT = { roll: r.roll, student: r.student, mockTitle: r.mockTitle, neg: negR, isReattempt: !!(allowRe || r.isReattempt), questions: fq, secs, secIdx: 0, qIdx: 0, responses: {}, marked: {}, secondsLeft: dur * 60 };
  $('fullMenuCard').classList.add('hidden'); $('fullDoneCard').classList.add('hidden');
  $('cbtHallCard').classList.remove('hidden'); $('studentTabsBar').classList.add('hidden');
  $('cbtTitle').textContent = `${CBT.mockTitle} (${CBT.roll.MockId})`;
  $('cbtMeta').textContent = `${CBT.student.Name} • ${CBT.student.PostFolder}`;
  $('cbtNegBadge').textContent = CBT.neg > 0 ? `+1 / नेगेटिव: -${CBT.neg}` : '+1 / नेगेटिव: 0';
  $('cbtTimer').textContent = `${String(dur).padStart(2,'0')}:00`;
  syncAppUi_();
  renderCBT();
  if (typeof window.v163TogglePalette === 'function') window.v163TogglePalette('cbt', false);
  clearInterval(CBT_TMR);
  CBT_TMR = setInterval(() => {
    CBT.secondsLeft--;
    const m = Math.floor(CBT.secondsLeft / 60), s = CBT.secondsLeft % 60;
    $('cbtTimer').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    if (CBT.secondsLeft <= 0) { clearInterval(CBT_TMR); submitCBT(); }
  }, 1000);
}

async function startFullMock(mid, allowRe) {
  if (!PROF) return;
  if (!allowRe && getFA()[mid]) {
    const a = getFA()[mid];
    return openModal(`<h3>✅ यह फुल मॉक (${esc(mid)}) आप दे चुके हैं</h3><div class="alert a-ok"><b>प्राप्तांक:</b> ${a.finalScore} अंक</div><div class="flex" style="justify-content:flex-end;"><button type="button" class="btn btn-out" onclick="closeModal()">बंद</button><button type="button" class="btn btn-green" onclick="closeModal();viewFullResult('${escJs(mid)}')">📊 View Result</button><button type="button" class="btn btn-amber" onclick="closeModal();reattemptFull('${escJs(mid)}')">🔁 Re-attempt</button></div>`);
  }
  const cached = FULL_MEM[mid] || null;
  showLoader(true);
  try {
    const r = await rpc('startSundayExam', PROF.RegNo, PROF.Password, mid, !!cached, !!allowRe); showLoader(false);
    if (!r || !r.ok) {
      if (r && r.alreadyAttempted) { const fm = getFA(); if (!fm[r.mockId]) { fm[r.mockId] = { mockId: r.mockId, finalScore: '-' }; setFA(fm); renderFullMocksList(); } return startFullMock(r.mockId, false); }
      return alert(safeErr(r && r.error));
    }
    let fq = r.questions, sa = r.subjects || [];
    if (r.questionsSkipped && cached) { fq = cached.questions; if (!sa.length) sa = cached.subjects || []; }
    else if (!fq) {
      showLoader(true); const qr = await rpc('getSafeFullMockQuestions', r.roll.MockId); showLoader(false);
      if (!qr || !qr.ok) return alert('यह टेस्ट अभी उपलब्ध नहीं है।');
      fq = qr.questions; if (!sa.length) sa = qr.subjects || [];
    }
    FULL_MEM[r.roll.MockId] = { questions: fq, subjects: sa };
    const secs = buildSecs(fq, sa); if (!secs.length) return alert('यह टेस्ट अभी उपलब्ध नहीं है।');
    const dur = Number(r.durationMinutes || 120);
    openFullHall_({ r, fq, secs, dur, allowRe });
  } catch (e) { showLoader(false); }
}

function renderCBT() {
  if (!CBT || !CBT.secs || !CBT.secs[CBT.secIdx]) return;
  const sec = CBT.secs[CBT.secIdx], list = CBT.questions[sec.key] || [], i = CBT.qIdx, q = list[i], k = `${sec.key}_${i}`, ch = CBT.responses[k];
  const hasO = Array.isArray(q.o_svg) && q.o_svg.some(Boolean);
  $('cbtSecTabs').innerHTML = CBT.secs.map((s, idx) => `<button type="button" class="tab-btn ${idx===CBT.secIdx?'active':''}" onclick="CBT.secIdx=${idx};CBT.qIdx=0;renderCBT()">${esc(s.name)} (${(CBT.questions[s.key]||[]).length})</button>`).join('');
  const opts = q.o.map((_, idx) => `<div class="opt ${ch===idx?'sel':''}" onclick="CBT.responses['${k}']=${idx};renderCBT()"><b>(${String.fromCharCode(65+idx)})</b> ${optHtml_(q, idx, true)}</div>`).join('');
  $('cbtQBody').innerHTML = langBarHtml_() +
    `<div style="font-weight:700;font-size:15px;margin-bottom:10px;"><b>[${esc(sec.name)}] Q${i+1}.</b> ${qHtml_(q, true)}</div>` +
    (hasO ? `<div class="ps13-opt-grid">${opts}</div>` : opts) +
    (ch !== undefined ? `<button type="button" class="btn btn-out btn-sm mt" onclick="delete CBT.responses['${k}'];renderCBT()">उत्तर हटाएँ</button>` : '');
  $('cbtPalTitle').textContent = `${sec.name} — प्रश्न पैलेट (1–${list.length})`;
  $('cbtPalette').innerHTML = list.map((_, idx) => { const pk = `${sec.key}_${idx}`, cl = CBT.marked[pk]?'mrk':(CBT.responses[pk]!==undefined?'ans':''); return `<button type="button" class="p-dot ${cl} ${idx===i?'cur':''}" onclick="CBT.qIdx=${idx};renderCBT()">${idx+1}</button>`; }).join('');
}
function cbtNav(st) {
  const sec = CBT.secs[CBT.secIdx], list = CBT.questions[sec.key] || [], nx = CBT.qIdx + st;
  if (nx >= 0 && nx < list.length) { CBT.qIdx = nx; renderCBT(); }
  else if (st > 0 && CBT.secIdx < CBT.secs.length - 1) { CBT.secIdx++; CBT.qIdx = 0; renderCBT(); }
  else if (st < 0 && CBT.secIdx > 0) { CBT.secIdx--; CBT.qIdx = (CBT.questions[CBT.secs[CBT.secIdx].key] || []).length - 1; renderCBT(); }
}
function cbtToggleMark() { const k = `${CBT.secs[CBT.secIdx].key}_${CBT.qIdx}`; if (CBT.marked[k]) delete CBT.marked[k]; else CBT.marked[k] = 1; renderCBT(); }
function confirmSubmitCBT() { if (confirm(`आपने कुल ${Object.keys(CBT.responses).length} प्रश्न हल किए हैं। परीक्षा सबमिट करें?`)) submitCBT(); }
function reattemptFull(mid) { if (confirm(`क्या आप फुल मॉक (${mid}) दोबारा देना चाहते हैं?`)) { psAppTab = 'tests'; syncAppUi_(); showStudentTab('full'); startFullMock(mid, true); } }

// --- 10. RESULT ANALYTICS (PIE CHARTS + LIVE RANK + RIGHT/WRONG SPLIT + SOLUTIONS) ---

function buildPieChartsHtml_(correct, wrong, skipped, scoreVal, maxScore, rankInfo, negMarks) {
  const c = Math.max(0, Number(correct) || 0), w = Math.max(0, Number(wrong) || 0), u = Math.max(0, Number(skipped) || 0);
  const tot = Math.max(1, c + w + u), r = 54, circ = 2 * Math.PI * r;
  const lenC = (c / tot) * circ, lenW = (w / tot) * circ, lenU = Math.max(0, circ - lenC - lenW);
  const pctC = Math.round((c / tot) * 100), pctW = Math.round((w / tot) * 100), pctU = Math.max(0, 100 - pctC - pctW);
  const acc = (c + w) > 0 ? Math.round((c / (c + w)) * 100) : 0;
  const hasRk = !!(rankInfo && rankInfo.rank), rkTxt = hasRk ? `#${rankInfo.rank} / ${rankInfo.totalStudents}` : 'लोड हो रहा...';
  const pctNum = hasRk ? Math.max(0, Math.min(100, Number(rankInfo.percentile || 0))) : 0, pctLen = (pctNum / 100) * circ;
  const pctileTxt = hasRk ? `${pctNum}%ile` : '—', topTxt = (hasRk && rankInfo.topScore !== undefined) ? String(rankInfo.topScore) : '—';
  const seg = (len, off, col) => len > 0 ? `<circle cx="74" cy="74" r="${r}" fill="none" stroke="${col}" stroke-width="20" stroke-dasharray="${len.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 74 74)"></circle>` : '';
  const negRow = negMarks ? `<div class="ps12-leg-row" style="color:#b91c1c;border-top:1px dashed #cbd5e1;padding-top:4px;"><span>नेगेटिव मार्किंग</span><b>-${negMarks}</b></div>` : '';
  return `<div class="ps12-dash">
    <div class="ps12-pie-wrap">
      <div class="ps12-svg-box"><svg width="148" height="148" viewBox="0 0 148 148" role="img" aria-label="स्कोर चार्ट"><circle cx="74" cy="74" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="20"></circle>${seg(lenC,0,'#16a34a')}${seg(lenW,-lenC,'#dc2626')}${seg(lenU,-(lenC+lenW),'#94a3b8')}</svg><div class="ps12-svg-center"><span style="font-size:11px;color:#475569;font-weight:700;">स्कोर</span><b style="font-size:19px;color:#0f172a;line-height:1.1;">${esc(String(scoreVal))}</b><span style="font-size:11px;color:#64748b;">/ ${maxScore}</span></div></div>
      <div class="ps12-legend"><div class="ps12-leg-row"><span><i class="ps12-dot" style="background:#16a34a;"></i>सही</span><b>${c} (${pctC}%)</b></div><div class="ps12-leg-row"><span><i class="ps12-dot" style="background:#dc2626;"></i>गलत</span><b>${w} (${pctW}%)</b></div><div class="ps12-leg-row"><span><i class="ps12-dot" style="background:#94a3b8;"></i>छोड़े</span><b>${u} (${pctU}%)</b></div>${negRow}</div>
    </div>
    <div class="ps12-pie-wrap">
      <div class="ps12-svg-box"><svg width="148" height="148" viewBox="0 0 148 148" role="img" aria-label="रैंक चार्ट"><circle cx="74" cy="74" r="${r}" fill="none" stroke="#fde68a" stroke-width="18"></circle><circle class="v12-rk-arc" cx="74" cy="74" r="${r}" fill="none" stroke="#d97706" stroke-width="18" stroke-dasharray="${pctLen.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="0" transform="rotate(-90 74 74)"></circle></svg><div class="ps12-svg-center"><span style="font-size:11px;color:#92400e;font-weight:700;">🏆 रैंक</span><b class="v12-rank-val" style="font-size:16px;color:#0f172a;">${esc(rkTxt)}</b><span class="v12-pct-mini" style="font-size:11px;color:#b45309;font-weight:700;">${esc(pctileTxt)}</span></div></div>
      <div class="ps12-kpi-grid"><div class="ps12-kpi kpi-score"><small>📊 स्कोर</small><b>${esc(String(scoreVal))}/${maxScore}</b></div><div class="ps12-kpi kpi-rank"><small>🎯 सटीकता</small><b>${acc}%</b></div><div class="ps12-kpi" style="grid-column:1/-1;"><small>👑 टॉपर स्कोर / परसेंटाइल</small><b class="v12-pct-val" style="font-size:14px;">Top: ${esc(topTxt)} • ${esc(pctileTxt)}</b></div></div>
    </div>
  </div>`;
}

function patchLiveRankDom_(el, rk) {
  if (!el || !rk || !rk.rank) return;
  const rv = el.querySelector('.v12-rank-val'), pm = el.querySelector('.v12-pct-mini'), pv = el.querySelector('.v12-pct-val'), arc = el.querySelector('.v12-rk-arc');
  if (rv) rv.textContent = `#${rk.rank} / ${rk.totalStudents}`;
  if (pm) pm.textContent = `${rk.percentile}%ile`;
  if (pv) pv.textContent = `Top: ${rk.topScore} • ${rk.percentile}%ile`;
  if (arc) { const circ = 2 * Math.PI * 54; arc.setAttribute('stroke-dasharray', `${((Math.max(0, Math.min(100, Number(rk.percentile || 0))) / 100) * circ).toFixed(2)} ${circ.toFixed(2)}`); }
}

function v12ToggleSol(btn, solId) {
  const p = $(solId); if (!p || !btn) return;
  const open = btn.getAttribute('aria-expanded') === 'true';
  btn.setAttribute('aria-expanded', open ? 'false' : 'true'); p.hidden = open;
  btn.textContent = open ? '💡 हल देखें (View Solution)' : '🔼 हल छिपाएँ (Hide Solution)';
}
function v12ToggleAllSols(cid, showAll) {
  const box = $(cid); if (!box) return;
  box.querySelectorAll('button.v12-sol-btn').forEach(btn => {
    const p = $(btn.getAttribute('aria-controls')); if (!p) return;
    btn.setAttribute('aria-expanded', showAll ? 'true' : 'false'); p.hidden = !showAll;
    btn.textContent = showAll ? '🔼 हल छिपाएँ (Hide Solution)' : '💡 हल देखें (View Solution)';
  });
}

function solHtml_(item) {
  if (!item) return 'हल उपलब्ध नहीं है।';
  const m = getExamLang_(), isEn = m === 'en';
  const hi = String(item.sol || '').trim(), en = String(item.sol_en || '').trim();
  let txtHtml = '';
  if (isEn && en) txtHtml = `<div>${esc(en)}</div>`;
  else if (m === 'both' && hi && en && en !== hi) txtHtml = `<div>${esc(hi)}</div><div style="color:#334155;margin-top:4px;font-size:12px;">${esc(en)}</div>`;
  else txtHtml = `<div>${esc(hi || en || (isEn ? 'Solution not available.' : 'हल उपलब्ध नहीं है।'))}</div>`;

  const figUri = item.sol_svg ? svgDataUri_(item.sol_svg) : '';
  const figHtml = figUri
    ? `<div class="rn1720-sol-fig"><div class="rn1720-sol-fig-lbl">📐 ${isEn ? 'Visual Solution Diagram' : (m === 'hi' ? 'चित्र सहित हल (Solution Figure)' : 'चित्र सहित हल (Visual Solution Diagram)')}</div><img src="${figUri}" alt="Solution Diagram" class="ps13-fig-img" loading="lazy"></div>`
    : '';

  let optExpHtml = '';
  if (Array.isArray(item.opt_exp) && item.opt_exp.length === 4 && item.opt_exp.some(x => String(x || '').trim())) {
    const ansIdx = Number(item.ans);
    const rows = item.opt_exp.map((exTxt, oi) => {
      const L = String.fromCharCode(65 + oi);
      const isC = oi === ansIdx;
      return `<div style="padding:5px 8px;border-radius:6px;margin-top:4px;font-size:12px;background:${isC ? '#dcfce7' : '#ffffff'};border:1px solid ${isC ? '#86efac' : '#e2e8f0'};color:${isC ? '#14532d' : '#334155'};"><b>${isC ? '✅' : '🔹'} (${L})</b> ${esc(String(exTxt || '').replace(/^\([A-D]\)\s*/i, ''))}</div>`;
    }).join('');
    optExpHtml = `<div style="margin-top:9px;padding:8px 10px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;"><div style="font-size:12px;font-weight:800;color:#1e3a8a;margin-bottom:4px;">🔍 ${isEn ? 'All 4 Options Analysis' : 'चारों विकल्पों का विस्तृत विश्लेषण (All 4 Options)'}</div>${rows}</div>`;
  }

  const extra = String(item.extra_facts || '').trim();
  const extraHtml = extra
    ? `<div style="margin-top:9px;padding:8px 10px;background:#eff6ff;border-left:4px solid #2563eb;border-radius:6px;font-size:12px;color:#1e293b;line-height:1.55;"><b style="color:#1e3a8a;">📚 ${isEn ? 'Deep Exam Facts & Background:' : 'परीक्षा-उपयोगी अतिरिक्त जानकारी / इतिहास / ट्रिक:'}</b><div style="margin-top:3px;">${esc(extra)}</div></div>`
    : '';

  return txtHtml + figHtml + optExpHtml + extraHtml;
}

function v12QCard_(item, idx, chosen, objLabel, canObj, mockId, secKey, secLabel, isDaily) {
  const m = getExamLang_(), isEn = m === 'en';
  const hasCh = chosen !== undefined && chosen !== null && chosen !== '', chNum = hasCh ? Number(chosen) : -1, ansNum = Number(item.ans);
  const isBonus = item.bonus === true, isRight = isBonus || (hasCh && chNum === ansNum), isWrong = !isBonus && hasCh && chNum !== ansNum;
  const cardCls = isRight ? 'q-ok' : (isWrong ? 'q-bad' : 'q-skp');
  const stBadge = isBonus ? `<span class="badge b-info">🎁 ${isEn?'Bonus':'बोनस'}</span>` : (!hasCh ? `<span class="badge b-off">⏭️ ${isEn?'Skipped':'छोड़ा'}</span>` : (isRight ? `<span class="badge b-on">✅ ${isEn?'Correct':'सही'}</span>` : `<span class="badge b-red">❌ ${isEn?'Wrong':'गलत'}</span>`));
  const optsHtml = (item.o || []).map((_, oIdx) => {
    const L = String.fromCharCode(65 + oIdx), isC = oIdx === ansNum, isU = hasCh && oIdx === chNum;
    const cls = isC ? 'opt-correct' : (isU ? 'opt-wrong' : '');
    const tag = (isC && isU) ? `<span class="badge b-on">✅ ${isEn?'Your Answer':'आपका उत्तर'}</span>` : (isC ? `<span class="badge b-on">✔ ${isEn?'Correct Answer':'सही उत्तर'}</span>` : (isU ? `<span class="badge b-red">❌ ${isEn?'Your Answer':'आपका उत्तर'}</span>` : ''));
    return `<div class="ps12-opt ${cls}"><div class="ps12-opt-l"><b>(${L})</b> ${optHtml_(item, oIdx, true)}</div><div style="flex-shrink:0;">${tag}</div></div>`;
  }).join('');
  const solId = 'v12sol_' + (++solCounter);
  const hasFigTag = item && item.sol_svg ? ' 📐' : '';
  const objHtml = objLabel ? `<span class="badge b-info">${esc(objLabel)}</span>` : (canObj ? `<button type="button" class="btn btn-out btn-sm no-print" onclick="openObjModal('${escJs(mockId)}','${escJs(secKey)}',${idx},${ansNum},${!!isDaily})">⚠️ ${isEn?'Raise Objection':'आपत्ति दर्ज करें'}</button>` : '');
  const secBadge = secLabel ? `<span class="badge b-info" style="margin-right:4px;">${esc(secLabel)}</span>` : '';
  const solBtnLbl = isEn ? `💡 View Solution${hasFigTag}` : `💡 हल देखें (View Solution)${hasFigTag}`;
  const solTitle = isEn ? '📘 Detailed Solution:' : '📘 विस्तृत हल:';
  return `<div class="ps12-qcard ${cardCls}" data-sec="${esc(secKey)}" data-qi="${idx}"><div class="between" style="align-items:flex-start;gap:8px;"><div style="font-size:14px;font-weight:700;color:#0f172a;">${secBadge}<b>Q${idx+1}.</b> ${qHtml_(item, true)}</div>${stBadge}</div><div class="ps12-opts">${optsHtml}</div><div class="flex no-print" style="margin-top:6px;"><button type="button" class="btn btn-blue btn-sm v12-sol-btn" aria-expanded="false" aria-controls="${solId}" onclick="v12ToggleSol(this,'${solId}')">${solBtnLbl}</button>${objHtml}</div><div id="${solId}" class="ps12-sol-box" hidden><b>${solTitle}</b> ${solHtml_(item)}</div></div>`;
}

function renderSplitLayout_(items, mode, cid, setFn) {
  const right = items.filter(x => x.status === 'right'), wrong = items.filter(x => x.status === 'wrong'), skip = items.filter(x => x.status === 'skipped');
  const bar = `<div class="ps12-mode-bar no-print"><button type="button" class="ps12-pill" aria-pressed="${mode==='split'}" onclick="${setFn}('split')">⚖️ सही/गलत</button><button type="button" class="ps12-pill p-ok" aria-pressed="${mode==='right'}" onclick="${setFn}('right')">✅ सही (${right.length})</button><button type="button" class="ps12-pill p-bad" aria-pressed="${mode==='wrong'}" onclick="${setFn}('wrong')">❌ गलत (${wrong.length})</button><button type="button" class="ps12-pill p-skp" aria-pressed="${mode==='skipped'}" onclick="${setFn}('skipped')">⏭️ छोड़े (${skip.length})</button><button type="button" class="ps12-pill" aria-pressed="${mode==='all'}" onclick="${setFn}('all')">📋 सभी (${items.length})</button><button type="button" class="btn btn-out btn-sm" style="margin-left:auto;" onclick="v12ToggleAllSols('${cid}',true)">सभी हल खोलें</button><button type="button" class="btn btn-out btn-sm" onclick="v12ToggleAllSols('${cid}',false)">सभी छिपाएँ</button></div>`;
  if (mode === 'split') {
    const rH = right.length ? right.map(x => x.html).join('') : '<div class="alert a-info">कोई सही प्रश्न नहीं।</div>';
    const wH = wrong.length ? wrong.map(x => x.html).join('') : '<div class="alert a-ok">शानदार! कोई गलत प्रश्न नहीं।</div>';
    const sB = skip.length ? `<details class="ps-folder mt"><summary><span>⏭️ छोड़े गए प्रश्न (${skip.length})</span><span class="badge b-off">खोलकर देखें</span></summary><div class="ps-folder-body">${skip.map(x => x.html).join('')}</div></details>` : '';
    return bar + `<div class="ps12-split"><div class="ps12-col ps12-col-ok"><div class="ps12-col-hdr"><span>✅ सही (Right)</span><span>${right.length}</span></div>${rH}</div><div class="ps12-col ps12-col-bad"><div class="ps12-col-hdr"><span>❌ गलत (Wrong)</span><span>${wrong.length}</span></div>${wH}</div></div>${sB}`;
  }
  const list = mode === 'right' ? right : (mode === 'wrong' ? wrong : (mode === 'skipped' ? skip : items));
  return bar + (list.length ? list.map(x => x.html).join('') : '<div class="alert a-info">इस फ़िल्टर में कोई प्रश्न नहीं।</div>');
}

function v12SetDailyView(m) { dViewMode = m; renderDailyResult(); }
function v12SetFullView(m) { fViewMode = m; if (LAST_KEY) renderAnswerKey(LAST_KEY); }
function v12SetFullSub(s) { fSubFilter = s || 'ALL'; if (LAST_KEY) renderAnswerKey(LAST_KEY); }

function fetchDailyRankBg_(dObj, sc) {
  if (!dObj || !PROF) return;
  rpc('getDailyMiniRank', dObj.dateKey, dObj.subject, dObj.bharti, dObj.postFolder, PROF.RegNo, sc).then(r => {
    if (!r || !r.ok || !DAILY || DAILY.dateKey !== dObj.dateKey || DAILY.subject !== dObj.subject) return;
    DAILY.rankInfo = { rank: r.rank, totalStudents: r.totalStudents, percentile: r.percentile, topScore: r.topScore };
    patchLiveRankDom_($('dailyResultCard'), DAILY.rankInfo);
  }).catch(() => {});
}

function submitDaily() {
  clearInterval(DL_TMR);
  let c = 0, w = 0;
  DAILY.questions.forEach((q, i) => { if (q.bonus === true) c++; else if (DAILY.responses[i] !== undefined) { if (Number(DAILY.responses[i]) === Number(q.ans)) c++; else w++; } });
  const patNow = getPat(DAILY.bharti, DAILY.postFolder);
  const negR = (DAILY.neg !== undefined && !isNaN(Number(DAILY.neg))) ? Number(DAILY.neg) : ((patNow && patNow.negativeMarking !== undefined) ? Number(patNow.negativeMarking) : 0);
  const negMarks = Number((w * negR).toFixed(2));
  const netScore = Number((c - negMarks).toFixed(2));
  DAILY.neg = negR;
  DAILY.summary = { correct: c, wrong: w, negativeMarks: negMarks, score: netScore }; DAILY.rankInfo = null; dViewMode = 'split';
  const snap = { dateKey: DAILY.dateKey, subject: DAILY.subject, bharti: DAILY.bharti, postFolder: DAILY.postFolder };
  const atts = getDA();
  atts[dKey(snap.dateKey, snap.bharti, snap.postFolder, snap.subject)] = { dateKey: snap.dateKey, subject: snap.subject, bharti: snap.bharti, postFolder: snap.postFolder, correct: c, wrong: w, negativeMarks: negMarks, score: netScore, total: DAILY.questions.length, responses: Object.assign({}, DAILY.responses), objections: Object.assign({}, DAILY.objections || {}), submittedAt: new Date().toLocaleString('en-IN') };
  setDA(atts);
  $('dailyHallCard').classList.add('hidden'); $('studentTabsBar').classList.remove('hidden');
  renderDailyResult(); syncAppUi_();
  rpc('submitDailyMiniTest', { regNo: PROF.RegNo, studentName: PROF.Name, dateKey: snap.dateKey, subject: snap.subject, bharti: snap.bharti, postFolder: snap.postFolder, correct: c, wrong: w, negativeMarks: negMarks, score: netScore, total: DAILY.questions.length, responses: DAILY.responses })
    .then(() => fetchDailyRankBg_(snap, netScore)).catch(() => fetchDailyRankBg_(snap, netScore));
}

function renderDailyResult() {
  injectMasterCss_(); if (!DAILY) return;
  const c = DAILY.summary.correct, w = DAILY.summary.wrong, tot = DAILY.questions.length, u = Math.max(0, tot - c - w);
  const patNow = getPat(DAILY.bharti, DAILY.postFolder);
  const negR = (DAILY.neg !== undefined && !isNaN(Number(DAILY.neg))) ? Number(DAILY.neg) : ((patNow && patNow.negativeMarking !== undefined) ? Number(patNow.negativeMarking) : 0);
  const negMarks = DAILY.summary.negativeMarks !== undefined ? Number(DAILY.summary.negativeMarks) : Number((w * negR).toFixed(2));
  const netScore = DAILY.summary.score !== undefined ? Number(DAILY.summary.score) : Number((c - negMarks).toFixed(2));
  const mkId = `DAILY|${DAILY.dateKey}|${DAILY.bharti}|${DAILY.postFolder}`;
  const items = DAILY.questions.map((q, i) => {
    const ch = DAILY.responses[i], hasCh = ch !== undefined && ch !== null && ch !== '';
    const status = (q.bonus === true || (hasCh && Number(ch) === Number(q.ans))) ? 'right' : (hasCh ? 'wrong' : 'skipped');
    return { status, html: v12QCard_(q, i, ch, (DAILY.objections && DAILY.objections[i]) ? ('आपत्ति: ' + DAILY.objections[i]) : '', true, mkId, DAILY.subject, '', true) };
  });
  $('dailyResultCard').innerHTML = langBarHtml_() +
    `<div class="between mb"><h3>📊 मिनी मॉक परिणाम — ${esc(DAILY.subName)} (${esc(DAILY.dateKey)})</h3><div class="flex no-print"><button type="button" class="btn btn-out btn-sm" onclick="backToDaily()">⬅️ वापस</button><button type="button" class="btn btn-amber btn-sm" onclick="reattemptDaily('${escJs(DAILY.subject)}','${escJs(DAILY.dateKey)}')">🔁 Re-attempt</button></div></div>` +
    buildPieChartsHtml_(c, w, u, netScore, tot, DAILY.rankInfo, negMarks) + renderSplitLayout_(items, dViewMode, 'dailyResultCard', 'v12SetDailyView');
  $('dailyResultCard').classList.remove('hidden');
  if (!DAILY.rankInfo) fetchDailyRankBg_(DAILY, netScore);
}

async function viewDailyResult(subKey, dtOpt) {
  const dt = String(dtOpt || (DAILY && DAILY.dateKey) || (PUB && PUB.today) || '').slice(0, 10);
  const b = PROF.Bharti, p = PROF.PostFolder, att = getDA()[dKey(dt, b, p, subKey)];
  if (!att) return alert('रिजल्ट नहीं मिला।');
  stuDailySub = subKey;
  const k = `${dt}|${b}|${p}`; let data = (DAILY_MEM[k] && DAILY_MEM[k][subKey]) || null;
  if (!data) {
    showLoader(true);
    try { const r = await rpc('getDailyMiniTest', subKey, dt, b, p, PROF ? PROF.RegNo : ''); showLoader(false); if (!r || !r.ok) return alert(safeErr(r && r.error)); data = r; if (!DAILY_MEM[k]) DAILY_MEM[k] = {}; DAILY_MEM[k][subKey] = r; }
    catch (e) { showLoader(false); return; }
  }
  const resp = att.responses || {}; let c = 0, w = 0;
  data.questions.forEach((q, i) => { if (q.bonus === true) c++; else if (resp[i] != null && resp[i] !== '') { if (Number(resp[i]) === Number(q.ans)) c++; else w++; } });
  const patNow = getPat(b, p);
  const negR = (data.negativeMarking !== undefined && !isNaN(Number(data.negativeMarking))) ? Number(data.negativeMarking) : ((patNow && patNow.negativeMarking !== undefined) ? Number(patNow.negativeMarking) : 0);
  const hasBonus = data.questions.some(q => q && q.bonus === true), useCalc = Object.keys(resp).length > 0 || hasBonus;
  const finalC = useCalc ? c : Number(att.correct || 0), finalW = useCalc ? w : Number(att.wrong || 0);
  const finalNeg = Number((finalW * negR).toFixed(2)), finalScore = Number((finalC - finalNeg).toFixed(2));
  if (finalScore !== Number(att.score) || finalW !== Number(att.wrong)) {
    const allDA = getDA(), dkNow = dKey(dt, b, p, subKey);
    if (allDA[dkNow]) { allDA[dkNow].score = finalScore; allDA[dkNow].correct = finalC; allDA[dkNow].wrong = finalW; allDA[dkNow].negativeMarks = finalNeg; setDA(allDA); }
  }
  DAILY = { subject: subKey, subName: data.subjectName || subKey, dateKey: data.dateKey || dt, bharti: b, postFolder: p, neg: negR, questions: data.questions, qIdx: 0, responses: resp, objections: att.objections || {}, summary: { correct: finalC, wrong: finalW, negativeMarks: finalNeg, score: finalScore }, secondsLeft: 0 };
  $('dailyMenuCard').classList.add('hidden'); $('dailyHallCard').classList.add('hidden'); renderDailyResult();
}

async function submitCBT() {
  clearInterval(CBT_TMR);
  const rn = CBT.roll.RollNo, mid = CBT.roll.MockId, sp = CBT.student.PostFolder, re = !!CBT.isReattempt;
  showLoader(true);
  try {
    const r = await rpc('submitSundayExam', { rollNo: rn, mockId: mid, responses: CBT.responses, isReattempt: re });
    if (!r || !r.ok) { showLoader(false); return alert(safeErr(r && r.error)); }
    const fm = getFA(); fm[mid] = { attemptId: r.attemptId, mockId: mid, rollNo: rn, correct: r.correct, wrong: r.wrong, finalScore: r.finalScore, submittedAt: r.submittedAt }; setFA(fm);
    $('cbtHallCard').classList.add('hidden'); $('studentTabsBar').classList.remove('hidden'); CBT = null; renderFullMocksList(); syncAppUi_();
    const kr = await rpc('fetchAnswerKeyAndResponse', PROF.RegNo, PROF.Password, mid).catch(() => null); showLoader(false);
    if (kr && kr.ok) { LAST_KEY = kr; fViewMode = 'split'; fSubFilter = 'ALL'; psAppTab = 'results'; syncAppUi_(); showStudentTab('key'); renderAnswerKey(kr); return; }
    const totQ = (Number(r.correct)||0)+(Number(r.wrong)||0)+(Number(r.unattempted)||0);
    const rk = r.rank ? { rank: r.rank, totalStudents: r.totalStudents, percentile: r.percentile, topScore: r.topScore } : null;
    $('fullDoneCard').innerHTML = `<h3>✅ परीक्षा जमा हो गई — ${esc(sp)} (${esc(mid)})</h3>${buildPieChartsHtml_(r.correct, r.wrong, r.unattempted, r.finalScore, totQ||100, rk, r.negativeMarks)}<div class="flex"><button type="button" class="btn btn-green" onclick="viewFullResult('${escJs(mid)}')">📊 पूरा रिजल्ट देखें</button><button type="button" class="btn btn-amber" onclick="reattemptFull('${escJs(mid)}')">🔁 Re-attempt</button></div>`;
    $('fullDoneCard').classList.remove('hidden');
  } catch (e) { showLoader(false); }
}

async function viewFullResult(mid) {
  if (!PROF) return; showLoader(true);
  try {
    const r = await rpc('fetchAnswerKeyAndResponse', PROF.RegNo, PROF.Password, mid || ''); showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    LAST_KEY = r; psAppTab = 'results'; syncAppUi_(); showStudentTab('key'); renderAnswerKey(r);
  } catch (e) { showLoader(false); }
}
function loadLatestAnswerKey() { viewFullResult(''); }

function renderAnswerKey(d) {
  injectMasterCss_(); if (!d || !d.attempt) return;
  const a = d.attempt, qO = d.questions || {}, secs = buildSecs(qO, d.subjects), oM = {};
  (d.myObjections || []).forEach(o => { oM[`${o.Section}_${o.QIndex}`] = o; });
  let totalQ = 0; const subStats = [], allItems = [];
  secs.forEach(s => {
    const list = qO[s.key] || []; let sc = 0, sw = 0, su = 0;
    list.forEach((it, i) => {
      totalQ++; const k = `${s.key}_${i}`, ch = a.Responses[k], hasCh = ch !== undefined && ch !== null && ch !== '';
      const status = (it.bonus === true || (hasCh && Number(ch) === Number(it.ans))) ? 'right' : (hasCh ? 'wrong' : 'skipped');
      if (status === 'right') sc++; else if (status === 'wrong') sw++; else su++;
      const ob = oM[k]; allItems.push({ secKey: s.key, status, html: v12QCard_(it, i, ch, ob ? `आपत्ति (${ob.ObjId}): ${ob.Status}` : '', d.objectionWindowOpen, a.MockId, s.key, s.name, false) });
    });
    subStats.push({ key: s.key, name: s.name, total: list.length, right: sc, wrong: sw, skipped: su });
  });
  if (fSubFilter !== 'ALL' && !secs.some(s => s.key === fSubFilter)) fSubFilter = 'ALL';
  const filtered = fSubFilter === 'ALL' ? allItems : allItems.filter(x => x.secKey === fSubFilter);
  const rk = d.rankInfo || (a.Rank ? { rank: a.Rank, totalStudents: a.TotalStudents, percentile: a.Percentile, topScore: a.TopScore } : null);
  const subRows = subStats.map(st => {
    const pR = st.total ? Math.round((st.right / st.total) * 100) : 0, pW = st.total ? Math.round((st.wrong / st.total) * 100) : 0, acc = (st.right + st.wrong) ? Math.round((st.right / (st.right + st.wrong)) * 100) : 0;
    return `<tr><td><b>${esc(st.name)}</b></td><td>${st.total}</td><td><span class="badge b-on">✅ ${st.right}</span></td><td><span class="badge b-red">❌ ${st.wrong}</span></td><td><span class="badge b-off">⏭️ ${st.skipped}</span></td><td><div class="ps12-bar-bg"><div style="width:${pR}%;background:#16a34a;"></div><div style="width:${pW}%;background:#dc2626;"></div></div><small>${acc}%</small></td></tr>`;
  }).join('');
  const subCard = subStats.length > 1 ? `<div class="card" style="padding:12px;margin-bottom:12px;background:#f8fafc;"><h4 class="mb" style="color:var(--navy);">📚 विषयवार विश्लेषण</h4><div class="tbl-wrap"><table><tr><th>विषय</th><th>कुल</th><th>सही</th><th>गलत</th><th>छोड़े</th><th>सटीकता</th></tr>${subRows}</table></div></div>` : '';
  const subPills = subStats.length > 1 ? `<div class="ps12-sub-bar no-print"><button type="button" class="ps12-pill" aria-pressed="${fSubFilter==='ALL'}" onclick="v12SetFullSub('ALL')">📚 सभी (${allItems.length})</button>${subStats.map(st => `<button type="button" class="ps12-pill" aria-pressed="${fSubFilter===st.key}" onclick="v12SetFullSub('${escJs(st.key)}')">${esc(st.name)} (✅${st.right}/❌${st.wrong})</button>`).join('')}</div>` : '';
  $('keyContent').innerHTML = langBarHtml_() + `<div class="between mb"><div><b style="font-size:15px;color:var(--navy);">${esc(a.StudentName)}</b> <span class="badge b-info">${esc(a.RegNo)}</span> <span class="badge b-on">${esc(a.PostFolder||'')} • ${esc(a.MockId)}</span></div><button type="button" class="btn btn-amber btn-sm no-print" onclick="reattemptFull('${escJs(a.MockId)}')">🔁 Re-attempt</button></div>${buildPieChartsHtml_(a.Correct, a.Wrong, a.Unattempted, a.FinalScore, totalQ||100, rk, a.NegativeMarks)}${subCard}${subPills}${renderSplitLayout_(filtered, fViewMode, 'keyContent', 'v12SetFullView')}`;
}

// --- 11. OBJECTIONS (MANDATORY PROOF + OPTION TEXT + FIGURE PREVIEW) & FINAL MERIT ---

function findObjQ_(sec, qi, isD) {
  if (isD && DAILY && Array.isArray(DAILY.questions)) return DAILY.questions[qi] || null;
  if (!isD && LAST_KEY && LAST_KEY.questions && Array.isArray(LAST_KEY.questions[sec])) return LAST_KEY.questions[sec][qi] || null;
  return null;
}
function openObjModal(mid, sec, qi, offAns, isD) {
  const qIt = findObjQ_(sec, qi, isD);
  const optChoices = qIt && Array.isArray(qIt.o) ? qIt.o.map((_, i) => `<option value="${i}">${esc(optPlain_(qIt, i))}</option>`).join('') : '<option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option>';
  const offLbl = qIt ? optPlain_(qIt, offAns) : String.fromCharCode(65 + Number(offAns));
  const qBox = qIt ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-size:13px;margin-bottom:8px;"><b>Q${qi+1}.</b> ${qHtml_(qIt, true)}<div style="margin-top:5px;font-size:12px;color:#166534;"><b>आधिकारिक उत्तर:</b> ${esc(offLbl)}</div></div>` : '';
  openModal(`<div class="between mb"><h3 style="color:var(--navy);">⚠️ आपत्ति दर्ज करें (Q${qi+1})</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>${qBox}<div class="grid"><div><label>आपत्ति का प्रकार *</label><select id="ob_nat"><option>आधिकारिक उत्तर गलत है</option><option>प्रश्न त्रुटिपूर्ण / अस्पष्ट है</option><option>सभी विकल्प गलत हैं</option><option>अनुवाद में त्रुटि है</option></select></div><div><label>सही उत्तर चुनें *</label><select id="ob_clm">${optChoices}</select></div><div><label>स्पष्ट कारण / संदर्भ *</label><textarea id="ob_rem" rows="3" placeholder="अपना तर्क लिखें..."></textarea></div><div><label>📎 प्रमाण फाइल (JPG/PNG/PDF, अधिकतम 5 MB) *</label><input id="ob_proof" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.txt,image/*,application/pdf"></div><div class="flex" style="justify-content:flex-end;"><button type="button" class="btn btn-out" onclick="closeModal()">रद्द</button><button type="button" class="btn btn-blue" onclick="submitObj('${escJs(mid)}','${escJs(sec)}',${qi},${offAns},${!!isD})">📤 प्रमाण सहित जमा करें</button></div></div>`);
}
function readDataUrl_(file) { return new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.onerror = () => rej(new Error('फाइल पढ़ी नहीं जा सकी।')); rd.readAsDataURL(file); }); }

async function submitObj(mid, sec, qi, offAns, isD) {
  const rem = ($('ob_rem').value || '').trim(), file = $('ob_proof') && $('ob_proof').files ? $('ob_proof').files[0] : null;
  if (!rem) return alert('कृपया कारण लिखें।');
  if (!file) return alert('कृपया प्रमाण फाइल (JPG/PNG/PDF) अनिवार्य रूप से अपलोड करें।');
  if (file.size > 5 * 1024 * 1024) return alert('फाइल 5 MB से कम होनी चाहिए।');
  const qIt = findObjQ_(sec, qi, isD), clmIdx = Number($('ob_clm').value);
  showLoader(true);
  try {
    const b64 = await readDataUrl_(file);
    const r = await rpc('raiseObjection', { mockId: mid, rollNo: PROF.RegNo, regNo: PROF.RegNo, studentName: PROF.Name, section: sec, qIndex: qi, officialAns: offAns, claimedAns: clmIdx, officialText: qIt ? optPlain_(qIt, offAns) : String.fromCharCode(65 + Number(offAns)), claimedText: qIt ? optPlain_(qIt, clmIdx) : String.fromCharCode(65 + clmIdx), nature: $('ob_nat').value, remarks: rem, proofName: file.name, proofMime: file.type || 'application/octet-stream', proofData: b64 });
    showLoader(false); if (!r || !r.ok) return alert(safeErr(r && r.error));
    closeModal(); alert(r.message || `आपत्ति प्रमाण सहित दर्ज हो गई (${r.objId})${r.note || ''}`);
    if (isD && DAILY) { DAILY.objections[qi] = r.objId; const m = getDA(), dk = dKey(DAILY.dateKey, DAILY.bharti, DAILY.postFolder, DAILY.subject); if (m[dk]) { m[dk].objections = Object.assign({}, DAILY.objections); setDA(m); } renderDailyResult(); }
    else if (LAST_KEY) viewFullResult(LAST_KEY.attempt.MockId);
  } catch (e) { showLoader(false); alert('कृपया थोड़ी देर बाद प्रयास करें।'); }
}

async function loadFinalMerit() {
  if (!PROF) return; showLoader(true);
  try {
    const r = await rpc('fetchFinalResult', PROF.RegNo); showLoader(false);
    if (!r || !r.ok) { $('meritContent').innerHTML = `<div class="alert a-info">${esc(safeErr(r && r.error))}</div>`; return; }
    const mn = r.mine ? `<div class="alert a-ok"><b>आपकी स्थिति:</b> ${esc(r.mine.StudentName)} • स्कोर: <b>${r.mine.FinalScore}</b> • कटऑफ: ${r.mine.Cutoff} • <b>${r.mine.Status}</b></div>` : '';
    $('meritContent').innerHTML = mn + tbl(['रैंक','नाम','पोस्ट','वर्ग','स्कोर','स्थिति'], r.merit.slice(0, 50).map((m, i) => `<tr><td>${i+1}</td><td><b>${esc(m.StudentName)}</b></td><td>${esc(m.PostFolder||m.Bharti)}</td><td>${esc(m.Category)}</td><td><b>${m.FinalScore}</b></td><td><span class="badge ${m.Status==='QUALIFIED'?'b-on':'b-red'}">${m.Status}</span></td></tr>`), 'अभी कोई रिकॉर्ड नहीं है।');
  } catch (e) { showLoader(false); }
}

// --- 12. ADMIN PORTAL (MULTI-PDF, BHARTI/SYLLABUS EDITOR, 503 RETRY, FOLDERS, CLEANUP) ---

async function admCall(msg, fn, ...args) {
  showLoader(true, msg);
  try { const r = await rpc(fn, ...args); showLoader(false); if (r && !r.ok && r.error) alert('❌ ' + r.error); return r; }
  catch (e) { showLoader(false); alert('❌ ' + (e.message || 'सर्वर त्रुटि')); return null; }
}
function adminLogout() { ADM_PASS = ''; ADM_DATA = null; try { sessionStorage.removeItem(K_ADM); } catch (e) {} setView('public'); renderPublicHome(); }
function showAdminTab(tab) {
  ['syllabus','ai','records','objs','email'].forEach(t => {
    $('atab-' + t).classList.toggle('hidden', t !== tab);
    document.querySelectorAll('#adminPortalView .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.atab === tab));
  });
}
async function refreshAdminData() { if (!ADM_PASS) return; const r = await admCall('ताज़ा हो रहा है...', 'adminGetDashboard', ADM_PASS); if (r && r.ok) { ADM_DATA = r; renderAdminDashboard(); } }
function admFillPosts(bId, pId) { const b = $(bId).value, cfg = (ADM_DATA && ADM_DATA.bhartiConfig) || {}; $(pId).innerHTML = ((cfg[b] && cfg[b].posts) || []).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join(''); }
function toggleNewBhartiInput() { const nw = $('adm_add_mode').value === 'NEW_BHARTI'; $('adm_ex_b_wrap').classList.toggle('hidden', nw); $('adm_new_b_wrap').classList.toggle('hidden', !nw); }

function syncMultiPdfAttr_() { const t = $('adm_pdf_type'), f = $('adm_pdf_file'); if (t && f) { if (t.value === 'SAMPLE') f.setAttribute('multiple', 'multiple'); else f.removeAttribute('multiple'); } }

function v11AdmDailyGo(pk, sk) { admDailyPostKey = pk || ''; admDailySubKey = sk || ''; renderAdminFolders_(); }
function v11AdmFullGo(pk) { admFullPostKey = pk || ''; renderAdminFolders_(); }
async function v11AdmDelDailyExact(dt, sub, b, p) {
  if (!confirm(`${fmtDateIN_(dt)} का यह मिनी मॉक डिलीट करें?`)) return;
  const r = await admCall('हटाया जा रहा है...', 'adminDeleteDailyMock', ADM_PASS, dt, sub, b, p);
  if (r && r.ok) refreshAdminData();
}

function renderAdminFolders_() {
  if (!ADM_DATA) return;
  const cfg = ADM_DATA.bhartiConfig || {}, dBox = $('admDailyBanksTable'), fBox = $('admFullMocksTable');
  if (dBox) {
    const banks = Array.isArray(ADM_DATA.dailyBanks) ? ADM_DATA.dailyBanks : [];
    if (!banks.length) { dBox.innerHTML = '<div class="alert a-info">कोई दैनिक मिनी मॉक नहीं है।</div>'; }
    else {
      const byP = {};
      banks.forEach(bk => {
        const b = bk.Bharti || 'OTHER', p = bk.PostFolder || b, pk = `${b}||${p}`, sk = bk.Subject || 'gen';
        if (!byP[pk]) byP[pk] = { b, p, bLbl: (cfg[b] && cfg[b].label) || b, subs: {}, total: 0 };
        if (!byP[pk].subs[sk]) byP[pk].subs[sk] = { key: sk, name: bk.SubjectName || sk, rows: [] };
        byP[pk].subs[sk].rows.push(bk); byP[pk].total++;
      });
      if (admDailyPostKey && !byP[admDailyPostKey]) { admDailyPostKey = ''; admDailySubKey = ''; }
      if (admDailyPostKey && admDailySubKey && !byP[admDailyPostKey].subs[admDailySubKey]) admDailySubKey = '';
      if (!admDailyPostKey) {
        dBox.innerHTML = `<div class="ps11-grid">` + Object.keys(byP).sort().map(pk => { const g = byP[pk]; return `<button type="button" class="ps11-fcard" onclick="v11AdmDailyGo('${escJs(pk)}','')"><div class="ps11-fcard-top">${rnFolderLogo_('📂')}<span class="badge b-info">${g.total} मिनी मॉक</span></div><div class="ps11-fname">${esc(g.p)}</div><div class="ps11-fmeta">${esc(g.bLbl)} • ${Object.keys(g.subs).length} विषय</div><div class="ps11-fcta">खोलें →</div></button>`; }).join('') + `</div>`;
      } else if (!admDailySubKey) {
        const g = byP[admDailyPostKey], bc = breadcrumbHtml_("v11AdmDailyGo('','')", [{ label: 'सभी भर्तियाँ', onclick: "v11AdmDailyGo('','')" }, { label: `📁 ${g.p}` }]);
        dBox.innerHTML = bc + `<div class="ps11-grid">` + Object.keys(g.subs).map(sk => { const s = g.subs[sk]; s.rows.sort((x, y) => cmpDateDesc_(x.DateKey, y.DateKey)); return `<button type="button" class="ps11-fcard" onclick="v11AdmDailyGo('${escJs(admDailyPostKey)}','${escJs(sk)}')"><div class="ps11-fcard-top">${rnFolderLogo_('📘')}<span class="badge b-on">${s.rows.length} टेस्ट</span></div><div class="ps11-fname">${esc(s.name)}</div><div class="ps11-fmeta">नवीनतम: ${esc(fmtDateIN_(s.rows[0].DateKey))}</div><div class="ps11-fcta">देखें →</div></button>`; }).join('') + `</div>`;
      } else {
        const g = byP[admDailyPostKey], s = g.subs[admDailySubKey]; s.rows.sort((x, y) => cmpDateDesc_(x.DateKey, y.DateKey));
        const bc = breadcrumbHtml_(`v11AdmDailyGo('${escJs(admDailyPostKey)}','')`, [{ label: 'सभी भर्तियाँ', onclick: "v11AdmDailyGo('','')" }, { label: g.p, onclick: `v11AdmDailyGo('${escJs(admDailyPostKey)}','')` }, { label: `📁 ${s.name}` }]);
        dBox.innerHTML = bc + `<div class="ps11-list">` + s.rows.map(r => `<div class="ps11-row"><div class="flex" style="gap:8px;"><span class="ps11-dpill">📅 ${esc(fmtDateIN_(r.DateKey))}</span><div><div style="font-weight:700;">${esc(s.name)}</div><div style="font-size:11.5px;color:#475569;">${esc(r.CreatedAt || '-')} • <span class="badge ${Number(r.attemptCount||0)>0?'b-on':'b-off'}">👥 ${Number(r.attemptCount||0)} अटेम्प्ट</span></div></div></div><button type="button" class="btn btn-red btn-sm" onclick="v11AdmDelDailyExact('${escJs(r.DateKey)}','${escJs(r.Subject)}','${escJs(r.Bharti)}','${escJs(r.PostFolder)}')">🗑️</button></div>`).join('') + `</div>`;
      }
    }
  }
  if (fBox) {
    const mks = Array.isArray(ADM_DATA.mocks) ? ADM_DATA.mocks : [];
    if (!mks.length) { fBox.innerHTML = '<div class="alert a-info">कोई फुल मॉक नहीं है।</div>'; }
    else {
      const byP = {};
      mks.forEach(m => { const b = m.Bharti || 'OTHER', p = m.PostFolder || b, pk = `${b}||${p}`; if (!byP[pk]) byP[pk] = { b, p, bLbl: (cfg[b] && cfg[b].label) || b, rows: [] }; byP[pk].rows.push(m); });
      if (admFullPostKey && !byP[admFullPostKey]) admFullPostKey = '';
      if (!admFullPostKey) {
        fBox.innerHTML = `<div class="ps11-grid">` + Object.keys(byP).sort().map(pk => { const g = byP[pk]; g.rows.sort((x, y) => cmpDateDesc_(x.ExamDate, y.ExamDate)); return `<button type="button" class="ps11-fcard" onclick="v11AdmFullGo('${escJs(pk)}')"><div class="ps11-fcard-top">${rnFolderLogo_('💻')}<span class="badge b-info">${g.rows.length} फुल मॉक</span></div><div class="ps11-fname">${esc(g.p)}</div><div class="ps11-fmeta">${esc(g.bLbl)} • नवीनतम: ${esc(fmtDateIN_(g.rows[0].ExamDate))}</div><div class="ps11-fcta">खोलें →</div></button>`; }).join('') + `</div>`;
      } else {
        const g = byP[admFullPostKey]; g.rows.sort((x, y) => cmpDateDesc_(x.ExamDate, y.ExamDate));
        const bc = breadcrumbHtml_("v11AdmFullGo('')", [{ label: 'सभी भर्तियाँ', onclick: "v11AdmFullGo('')" }, { label: `📁 ${g.p}` }]);
        fBox.innerHTML = bc + `<div class="ps11-list">` + g.rows.map(m => `<div class="ps11-row"><div class="flex" style="gap:8px;"><span class="ps11-dpill">📅 ${esc(fmtDateIN_(m.ExamDate))}</span><div><div style="font-weight:700;">${esc(m.Title)}</div><div style="font-size:11.5px;color:#475569;">कोड: <b>${esc(m.MockId)}</b> • <span class="badge ${Number(m.attemptCount||0)>0?'b-on':'b-off'}">👥 ${Number(m.attemptCount||0)} अटेम्प्ट</span></div></div></div><button type="button" class="btn btn-red btn-sm" onclick="admDelFull('${escJs(m.MockId)}')">🗑️</button></div>`).join('') + `</div>`;
      }
    }
  }
}

function renderAdminDashboard() {
  injectMasterCss_(); if (!ADM_DATA) return;
  const d = ADM_DATA, s = d.settings || {}, cfg = d.bhartiConfig || {};
  $('admTopStats').textContent = `छात्र: ${(d.students||[]).length} • फुल मॉक: ${(d.mocks||[]).length} • सिलेबस PDF: ${(d.blueprints||[]).length} • शेष Gmail कोटा: ${d.remainingEmailQuota}`;
  const bOpts = Object.keys(cfg).map(k => `<option value="${k}">${esc(cfg[k].label || k)}</option>`).join('');
  ['adm_ex_bharti','adm_pdf_b','adm_ai_b'].forEach(id => { const old = $(id).value; $(id).innerHTML = bOpts; if (old && cfg[old]) $(id).value = old; });
  admFillPosts('adm_pdf_b','adm_pdf_p'); admFillPosts('adm_ai_b','adm_ai_p');
  if (!$('adm_sun_date').value && PUB && PUB.nextSunday) $('adm_sun_date').value = PUB.nextSunday;

  const pdfTypeEl = $('adm_pdf_type');
  if (pdfTypeEl && !pdfTypeEl.dataset.v16b) { pdfTypeEl.dataset.v16b = '1'; pdfTypeEl.addEventListener('change', syncMultiPdfAttr_); }
  syncMultiPdfAttr_();

  $('admCustomBhartiList').innerHTML = (d.customBhartiItems || []).map(it => {
    const pHtml = it.customPosts.map(p => `<span class="badge b-on">${esc(p)} <a href="javascript:void(0)" onclick="admDelCustom('POST','${escJs(it.bhartiId)}','${escJs(p)}')" style="color:var(--red);">✕</a></span>`).join(' ');
    const delB = it.isCustomBharti ? `<button type="button" class="btn btn-red btn-sm" onclick="admDelCustom('BHARTI','${escJs(it.bhartiId)}','')">हटाएँ</button>` : '';
    return `<div class="alert a-info between"><span><b>${esc(it.label)}</b>: ${pHtml}</span>${delB}</div>`;
  }).join('');

  // Blueprints table with Edit Button + Multi-Sample Papers + Individual Sample Delete
  const bpRows = (d.blueprints || []).map(bp => {
    const papers = Array.isArray(bp.samplePapers) ? bp.samplePapers : [], df = bp.combinedDifficulty || { easy: 35, moderate: 45, hard: 20 };
    const stB = bp.isReady ? `<span class="badge b-on">✅ LIVE (${papers.length} सैंपल)</span>` : `<span class="badge b-warn">⏳ DRAFT</span>`;
    const caB = bp.hasCurrentAffairs ? `<span class="badge b-info" style="margin-left:4px;">📰 घटना चक्र</span>` : '';
    const syl = bp.syllabusUploaded ? `<div style="font-size:12px;color:#166534;"><b>सिलेबस:</b> ${esc(bp.syllabusFile || 'OK')} (${bp.totalQuestions}Q / ${bp.durationMinutes}m)</div>` : `<div style="font-size:12px;color:#b91c1c;"><b>सिलेबस:</b> ❌ बाकी</div>`;
    const tr = papers.length ? `<div style="font-size:12px;background:#eff6ff;padding:6px 8px;border-radius:6px;margin:6px 0;color:#1e3a8a;"><b>📊 ट्रेंड (${papers.length}):</b> सरल ${df.easy}% • मध्यम ${df.moderate}% • कठिन ${df.hard}%<br><small>${esc(bp.combinedTrendSummary || '')}</small></div>` : `<div style="font-size:12px;color:#b91c1c;"><b>सैंपल पेपर:</b> ❌ बाकी</div>`;
    const listHtml = papers.map((sp, i) => `<div class="between" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:4px 8px;margin-top:4px;font-size:12px;"><span>${sp.driveUrl ? `<a href="${esc(sp.driveUrl)}" target="_blank" style="color:var(--blue);font-weight:700;text-decoration:none;">📄 ${i+1}. ${esc(sp.fileName)}</a>` : `<b>📄 ${i+1}. ${esc(sp.fileName)}</b>`}</span><button type="button" class="btn btn-red btn-sm" onclick="admDelSingleSample('${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}','${escJs(sp.id)}','${escJs(sp.fileName)}')">🗑️</button></div>`).join('');
    return `<tr><td><b>${esc(bp.PostFolder)}</b><br><small>${esc(bp.Bharti)}</small><div style="margin-top:4px;">${stB}${caB}</div></td><td>${syl}${tr}${listHtml}</td><td><div class="flex"><button type="button" class="btn btn-blue btn-sm" onclick="v14OpenEditBharti('${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}')">✏️ एडिट</button><button type="button" class="btn btn-red btn-sm" onclick="admDelBp('${escJs(bp.BlueprintKey)}','${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}')">सब हटाएँ</button></div></td></tr>`;
  });
  $('admBlueprintsTable').innerHTML = tbl(['भर्ती / पोस्ट','सिलेबस, ट्रेंड व सैंपल पेपर्स','कार्रवाई'], bpRows, 'अभी कोई सिलेबस PDF अपलोड नहीं है।');

  // API Settings + Auto-Trigger Card in AI tab
  $('adm_api_key').value = s.geminiApiKey || '';
  const mdlSel = $('adm_api_model');
  if (mdlSel) {
    const saved = s.geminiModel || 'gemini-4-hydrogen';
    const valid = Array.from(mdlSel.options).some(o => o.value === saved);
    mdlSel.value = valid ? saved : 'gemini-4-hydrogen';
  }
  const aiTab = $('atab-ai');
  if (aiTab) {
    let dc = $('admDifficultyCard');
    if (!dc) {
      dc = document.createElement('div');
      dc.id = 'admDifficultyCard';
      dc.className = 'card';
      dc.style.cssText = 'background:linear-gradient(135deg,#fff7ed,#fef2f2);border:1.5px solid #fb923c;';
      aiTab.insertBefore(dc, aiTab.firstChild);
    }
    const defPresets = [
      { key: 'EASY', labelHi: '1. सरल (45/40/15)', easy: 45, moderate: 40, hard: 15 },
      { key: 'MODERATE', labelHi: '2. मध्यम / ट्रेड्समैन (25/50/25)', easy: 25, moderate: 50, hard: 25 },
      { key: 'HIGH', labelHi: '3. कठिन / 2026 परीक्षा (10/45/45)', easy: 10, moderate: 45, hard: 45 },
      { key: 'VERY_HARD', labelHi: '4. अति कठिन (5/30/65)', easy: 5, moderate: 30, hard: 65 },
      { key: 'EXTREME', labelHi: '5. अल्ट्रा हार्ड / Mains (0/20/80)', easy: 0, moderate: 20, hard: 80 }
    ];
    const dCfg = d.difficultyConfig || { level: (s.questionDifficultyLevel || 'HIGH').toUpperCase(), labelHi: 'कठिन (2026 असली परीक्षा)', easy: 10, moderate: 45, hard: 45, presets: defPresets, rows: [] };
    const presets = (Array.isArray(dCfg.presets) && dCfg.presets.length) ? dCfg.presets : defPresets;
    const lvBadge = lv => lv === 'EASY' ? 'b-on' : (lv === 'MODERATE' ? 'b-info' : (lv === 'HIGH' ? 'b-warn' : 'b-red'));
    const mkSelOpts = curLv => presets.map(pr => `<option value="${pr.key}" ${pr.key===curLv?'selected':''}>${esc(pr.labelHi)} (${pr.easy}/${pr.moderate}/${pr.hard})</option>`).join('');

    let postRows = Array.isArray(dCfg.rows) && dCfg.rows.length ? dCfg.rows : [];
    if (!postRows.length) {
      Object.keys(cfg).forEach(bId => {
        const bObj = cfg[bId];
        (bObj.posts || []).forEach(pN => {
          const isLow = /(tradesm[ae]n|constable|kitchen|cook|driver|group\s*d|mts|peon)/i.test(`${bId} ${pN}`);
          const lv = isLow ? 'MODERATE' : 'HIGH';
          postRows.push({ bharti: bId, bhartiLabel: bObj.label || bId, postFolder: pN, level: lv, labelHi: isLow ? 'मध्यम (ट्रेड्समैन/कांस्टेबल)' : 'कठिन (2026 असली परीक्षा)', easy: isLow ? 25 : 10, moderate: isLow ? 50 : 45, hard: isLow ? 25 : 45, isCustom: false });
        });
      });
    }

    const rowHtmlList = [
      `<tr style="background:#eff6ff;">` +
        `<td><b>📰 दैनिक करंट अफेयर्स PDF (CA MCQs)</b><br><small style="color:#475569;">सभी दैनिक / मासिक CA PDF प्रश्न</small></td>` +
        `<td><span class="badge ${lvBadge(dCfg.level)}">${esc(dCfg.labelHi)}</span><br><small>सरल ${dCfg.easy}% • मध्यम ${dCfg.moderate}% • कठिन ${dCfg.hard}%</small></td>` +
        `<td><div class="flex" style="gap:5px;flex-wrap:wrap;align-items:center;">` +
          `<button type="button" class="btn btn-amber btn-sm" onclick="v178SetDiffLevel('DOWN','GLOBAL','')" title="लेवल घटाएँ">➖</button>` +
          `<button type="button" class="btn btn-red btn-sm" onclick="v178SetDiffLevel('UP','GLOBAL','')" title="लेवल बढ़ाएँ">➕</button>` +
          `<select style="max-width:210px;font-size:11.5px;padding:4px 6px;" onchange="v178SetDiffLevel(this.value,'GLOBAL','')">${mkSelOpts(dCfg.level)}</select>` +
        `</div></td>` +
      `</tr>`
    ].concat(postRows.map(rw => {
      const bJs = escJs(rw.bharti), pJs = escJs(rw.postFolder);
      return `<tr>` +
        `<td><b>${esc(rw.postFolder)}</b><br><small style="color:#475569;">${esc(rw.bhartiLabel || rw.bharti)}</small> ${rw.isCustom ? '<span class="badge b-on" style="font-size:10px;">कस्टम</span>' : '<span class="badge b-off" style="font-size:10px;">स्मार्ट डिफ़ॉल्ट</span>'}</td>` +
        `<td><span class="badge ${lvBadge(rw.level)}">${esc(rw.labelHi)}</span><br><small>सरल ${rw.easy}% • मध्यम ${rw.moderate}% • कठिन ${rw.hard}%</small></td>` +
        `<td><div class="flex" style="gap:5px;flex-wrap:wrap;align-items:center;">` +
          `<button type="button" class="btn btn-amber btn-sm" onclick="v178SetDiffLevel('DOWN','${bJs}','${pJs}')" title="लेवल घटाएँ">➖</button>` +
          `<button type="button" class="btn btn-red btn-sm" onclick="v178SetDiffLevel('UP','${bJs}','${pJs}')" title="लेवल बढ़ाएँ">➕</button>` +
          `<select style="max-width:210px;font-size:11.5px;padding:4px 6px;" onchange="v178SetDiffLevel(this.value,'${bJs}','${pJs}')">${mkSelOpts(rw.level)}</select>` +
          (rw.isCustom ? `<button type="button" class="btn btn-out btn-sm" onclick="v178SetDiffLevel('RESET','${bJs}','${pJs}')" title="स्मार्ट डिफ़ॉल्ट पर रीसेट">↺</button>` : '') +
        `</div></td>` +
      `</tr>`;
    }));

    dc.innerHTML =
      `<div class="between mb" style="gap:8px;flex-wrap:wrap;">` +
        `<h3 style="color:#9a3412;">🎚️ भर्ती-वार प्रश्न कठिनाई स्तर कंट्रोल (Per-Bharti / Post Level Control)</h3>` +
        `<span class="badge b-warn" style="font-size:11.5px;">सिलेबस व सैंपल पेपर आधारित (सभी भर्तियाँ — 1-क्लिक बदलाव)</span>` +
      `</div>` +
      `<div style="font-size:12.5px;color:#475569;margin-bottom:9px;">हर भर्ती और पोस्ट का अलग कठिनाई स्तर सेट करें — एक भर्ती का लेवल बढ़ाने या घटाने से दूसरी भर्ती का लेवल नहीं बदलेगा।</div>` +
      tbl(['भर्ती / पोस्ट', 'वर्तमान कठिनाई स्तर (E/M/H%)', 'लेवल घटाएँ / बढ़ाएँ / चुनें'], rowHtmlList, 'कोई भर्ती नहीं मिली।');

    let tc = $('admAutoTriggerCard');
    if (!tc) { tc = document.createElement('div'); tc.id = 'admAutoTriggerCard'; tc.className = 'card'; tc.style.background = 'linear-gradient(135deg,#f5f3ff,#eff6ff)'; tc.style.borderColor = '#a78bfa'; aiTab.appendChild(tc); }
    const trList = Array.isArray(d.activeTriggers) ? d.activeTriggers : [];
    const isOn = trList.indexOf('v16_staggeredMorningRun_') !== -1;
    tc.innerHTML = `<div class="between mb"><h3 style="color:var(--navy);">⏰ स्मार्ट रात ऑटो-शेड्यूल (Staggered Publish)</h3><span class="badge ${isOn?'b-on':'b-red'}">${isOn?'✅ चालू है':'❌ बंद है'}</span></div><div class="alert ${isOn?'a-ok':'a-info'}" style="margin-top:0;">• <b>रोज़ रात 12:00 AM – सुबह 7:00 AM:</b> एक-एक करके त्रुटि-रहित दैनिक मिनी मॉक तैयार व पब्लिश होंगे।<br>• <b>रविवार रात 12:00 AM – सुबह 8:00 AM:</b> एक-एक करके फुल CBT मॉक पब्लिश होंगे।</div><div class="flex"><button type="button" class="btn btn-purp" onclick="admSetupTriggers()">⏰ रात शेड्यूल चालू करें</button><button type="button" class="btn btn-amber" onclick="v16RunCleanAndSchedule()">🧹 अधूरे मॉक हटाएँ + घटना चक्र सिंक</button></div>`;
  }

  // Settings Tab + App Download Link inputs
  const setGrid = document.querySelector('#atab-email .card .grid.g3');
  if (setGrid && !$('set_app_url')) {
    const w1 = document.createElement('div'); w1.style.gridColumn = '1 / -1';
    w1.innerHTML = '<label>📱 मोबाइल ऐप डाउनलोड लिंक (APK / Play Store URL — खाली छोड़ने पर फ्री PWA 1-क्लिक इंस्टॉल चलेगा)</label><input id="set_app_url" type="url" placeholder="https://github.com/.../releases/download/v1.0/app.apk">';
    setGrid.appendChild(w1);
    const w2 = document.createElement('div');
    w2.innerHTML = '<label>📱 ऐप वर्जन (वैकल्पिक)</label><input id="set_app_ver" type="text" placeholder="v1.0">';
    setGrid.appendChild(w2);
    const w3 = document.createElement('div');
    w3.innerHTML = '<label>📰 CA मिनी मॉक प्रश्न संख्या (Admin Fixed)</label><input id="set_ca_mini" type="number" min="1" max="100" placeholder="15">';
    setGrid.appendChild(w3);
    const w4 = document.createElement('div');
    w4.innerHTML = '<label>📰 CA फुल मॉक प्रश्न संख्या (Admin Fixed)</label><input id="set_ca_full" type="number" min="1" max="100" placeholder="15">';
    setGrid.appendChild(w4);
  }
  $('set_reg').value = s.registrationOpen === 'false' ? 'false' : 'true';
  $('set_key').value = s.answerKeyPublished === 'false' ? 'false' : 'true';
  $('set_obj').value = s.objectionWindowOpen === 'false' ? 'false' : 'true';
  $('set_res').value = s.resultPublished === 'true' ? 'true' : 'false';
  $('set_adm_email').value = s.adminAlertEmail || ''; $('set_adm_pass').value = s.adminPassword || 'admin123';
  $('set_url').value = s.portalUrl || ''; $('set_ur').value = s.cutoff_UR || 65; $('set_obc').value = s.cutoff_OBC || 60;
  if ($('set_app_url')) $('set_app_url').value = s.appDownloadUrl || '';
  if ($('set_app_ver')) $('set_app_ver').value = s.appVersion || '';
  if ($('set_ca_mini')) $('set_ca_mini').value = s.caMiniCount || 15;
  if ($('set_ca_full')) $('set_ca_full').value = s.caFullCount || 15;

  $('admStudentsTable').innerHTML = tbl(['ID','नाम','मोबाइल / Gmail','वर्ग / राज्य','पासवर्ड','हटाएँ'], (d.students || []).map(st => `<tr><td><b>${esc(st.RegNo)}</b></td><td>${esc(st.Name)}</td><td>${esc(st.Mobile)}<br><small>${esc(st.Email)}</small></td><td>${esc(st.Category)}${st.State?' / '+esc(st.State):''}</td><td><code>${esc(st.Password)}</code></td><td><button type="button" class="btn btn-red btn-sm" onclick="admDelStu('${escJs(st.RegNo)}')">🗑️</button></td></tr>`), 'कोई छात्र नहीं है।');
  renderAdminFolders_();

  $('admObjsTable').innerHTML = tbl(['ID','मॉक / Q','छात्र','दावा, तर्क व प्रमाण','स्थिति','कार्रवाई'], (d.objections || []).slice().reverse().map(o => {
    const clm = o.ClaimedText ? esc(o.ClaimedText) : ('विकल्प ' + String.fromCharCode(65 + Number(o.ClaimedAns || 0)));
    const prf = o.ProofUrl ? `<div style="margin-top:4px;"><a href="${esc(o.ProofUrl)}" target="_blank" class="btn btn-out btn-sm" style="text-decoration:none;">📎 ${esc(o.ProofName || 'Proof देखें')}</a></div>` : '';
    const acts = o.Status === 'PENDING' ? `<div class="flex"><button type="button" class="btn btn-purp btn-sm" onclick="admAIObj('${escJs(o.ObjId)}')">🤖 AI</button><button type="button" class="btn btn-green btn-sm" onclick="admResObj('${escJs(o.ObjId)}','BONUS')">बोनस</button><button type="button" class="btn btn-red btn-sm" onclick="admResObj('${escJs(o.ObjId)}','REJECT')">रद्द</button></div>` : esc(o.AdminRemark || '-');
    return `<tr><td><b>${esc(o.ObjId)}</b></td><td>${esc(o.MockId)}<br>${esc(o.Section)} Q${Number(o.QIndex)+1}</td><td>${esc(o.StudentName)}</td><td><b>दावा:</b> ${clm}<div style="font-size:12px;">${esc(o.Remarks)}</div>${prf}</td><td><span class="badge ${o.Status==='PENDING'?'b-warn':'b-on'}">${esc(o.Status)}</span></td><td>${acts}</td></tr>`;
  }), 'कोई आपत्ति नहीं है।');
  $('admLogsTable').innerHTML = tbl(['समय','ईमेल','उद्देश्य','स्थिति','विवरण'], (d.logs || []).map(l => `<tr><td>${esc(l.SentAt)}</td><td>${esc(l.Email)}</td><td>${esc(l.Purpose)}</td><td><span class="badge ${l.Status==='SENT'?'b-on':'b-red'}">${esc(l.Status)}</span></td><td><small>${esc(l.Detail)}</small></td></tr>`), 'कोई लॉग नहीं है।');
}

// --- 13. BHARTI / POST / SYLLABUS FULL EDITOR MODAL ---

function buildEditSubRow_(s) {
  return `<div class="v14-sub-item" data-key="${esc((s && s.key) || '')}" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:8px;margin-bottom:8px;">
    <div style="display:grid;grid-template-columns:2fr 70px 70px auto;gap:6px;align-items:center;">
      <input type="text" class="v14-s-name" value="${esc((s && s.name) || '')}" placeholder="विषय का नाम">
      <input type="number" class="v14-s-mini" value="${esc(String((s && s.miniCount) || 20))}" min="1" max="100" title="मिनी मॉक प्रश्न">
      <input type="number" class="v14-s-full" value="${esc(String((s && s.fullCount) || 25))}" min="1" max="150" title="फुल मॉक प्रश्न">
      <button type="button" class="btn btn-red btn-sm" onclick="this.closest('.v14-sub-item').remove()">🗑️</button>
    </div>
    <input type="text" class="v14-s-topics" value="${esc((s && s.topics) || '')}" placeholder="मुख्य टॉपिक..." style="margin-top:5px;font-size:12px;">
  </div>`;
}
function v16EmptySubRow() { return buildEditSubRow_({ key: '', name: '', miniCount: 20, fullCount: 25, topics: '' }); }

function v14AddCA() {
  const box = $('v14_sub_list'); if (!box) return;
  if (Array.from(box.querySelectorAll('.v14-sub-item')).some(el => el.dataset.key === 'current_affairs')) return alert('✅ घटना चक्र फ़ोल्डर पहले से जुड़ा है!');
  const a = box.querySelector('.alert'); if (a) a.remove();
  box.insertAdjacentHTML('beforeend', buildEditSubRow_({ key: 'current_affairs', name: 'समसामयिकी / घटना चक्र (Current Affairs)', miniCount: 4, fullCount: 7, topics: 'राष्ट्रीय व अंतरराष्ट्रीय समसामयिकी घटना चक्र, योजनाएँ, पुरस्कार, खेल, नियुक्तियाँ, बजट व सूचकांक' }));
}

async function v14OpenEditBharti(bKey, pName) {
  if (!bKey) return alert('❌ कृपया पहले भर्ती चुनें।');
  showLoader(true, 'भर्ती व सिलेबस लोड हो रहा है...');
  try {
    const r = await rpc('adminGetBhartiEditDetails', ADM_PASS, bKey, pName || ''); showLoader(false);
    if (!r || !r.ok) return alert('❌ ' + ((r && r.error) || 'लोड नहीं हो सका।'));
    const subs = Array.isArray(r.subjects) ? r.subjects : [];
    const hasCA = subs.some(s => String(s.key || '').toLowerCase() === 'current_affairs');
    openModal(
      `<div class="between mb"><h3 style="color:var(--navy);">✏️ भर्ती व सिलेबस एडिट (${esc(r.bhartiKey)})</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>
      <div style="max-height:74vh;overflow-y:auto;padding-right:4px;">
        <div class="grid g2" style="margin-bottom:10px;">
          <div><label>भर्ती का नाम</label><input id="v14_ed_blabel" type="text" value="${esc(r.bhartiLabel)}"></div>
          <div><label>पोस्ट का नाम</label><input id="v14_ed_post" type="text" value="${esc(r.postFolder)}"></div>
          <div><label>नेगेटिव मार्किंग (सिलेबस अनुसार, जैसे 0, 0.25, 0.33, 0.5)</label><input id="v14_ed_neg" type="number" step="0.01" min="0" max="2" value="${esc(String(r.negativeMarking !== undefined ? r.negativeMarking : 0.25))}"></div>
          <div><label>फुल मॉक कुल समय (मिनट)</label><input id="v14_ed_dur" type="number" min="15" max="300" value="${esc(String(r.durationMinutes || 120))}"></div>
        </div>
        <div class="mb"><label>सिलेबस विवरण (समसामयिकी घटना चक्र लिखने पर फ़ोल्डर स्वतः जुड़ेगा)</label><textarea id="v14_ed_lvl" rows="3">${esc(r.levelSummary)}</textarea></div>
        <div class="mb"><label>सैंपल पेपर पैटर्न</label><textarea id="v14_ed_smp" rows="2">${esc(r.sampleSummary)}</textarea></div>
        <div class="between mb" style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:8px 10px;">
          <div><b style="font-size:13px;color:#1e3a8a;">📰 समसामयिकी / घटना चक्र फ़ोल्डर</b><div style="font-size:11.5px;color:#475569;">मिनी 1–4Q • फुल 5–10Q (केवल CA सिलेबस वाली भर्तियों हेतु)</div></div>
          <button type="button" class="btn btn-blue btn-sm" onclick="v14AddCA()">${hasCA ? '✅ जुड़ा है' : '➕ घटना चक्र जोड़ें'}</button>
        </div>
        <div class="between mb"><b style="font-size:13px;color:var(--navy);">📚 विषय सूची (विषय / मिनी Q / फुल Q)</b><button type="button" class="btn btn-green btn-sm" onclick="$('v14_sub_list').insertAdjacentHTML('beforeend',v16EmptySubRow())">➕ नया विषय</button></div>
        <div id="v14_sub_list">${subs.map(buildEditSubRow_).join('') || '<div class="alert a-info">अभी विषय नहीं हैं।</div>'}</div>
      </div>
      <div class="flex" style="justify-content:flex-end;gap:8px;margin-top:12px;border-top:1px solid #e2e8f0;padding-top:10px;">
        <button type="button" class="btn btn-out" onclick="closeModal()">रद्द करें</button>
        <button type="button" id="v14_save_btn" class="btn btn-green" onclick="v14SaveEdit('${escJs(r.bhartiKey)}','${escJs(r.postFolder)}')">💾 सेव करें</button>
      </div>`
    );
  } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
}

async function v14SaveEdit(bKey, oldPost) {
  const subjects = [];
  document.querySelectorAll('#v14_sub_list .v14-sub-item').forEach(el => {
    const name = (el.querySelector('.v14-s-name') || {}).value.trim(); if (!name) return;
    subjects.push({ key: el.dataset.key || '', name, miniCount: Number((el.querySelector('.v14-s-mini') || {}).value) || 20, fullCount: Number((el.querySelector('.v14-s-full') || {}).value) || 25, topics: (el.querySelector('.v14-s-topics') || {}).value.trim() });
  });
  const btn = $('v14_save_btn'); if (btn) { btn.disabled = true; btn.textContent = 'सेव हो रहा है...'; }
  try {
    const r = await rpc('adminUpdateBhartiAndSyllabus', ADM_PASS, { bhartiKey: bKey, bhartiLabel: ($('v14_ed_blabel') || {}).value.trim(), oldPostFolder: oldPost, newPostFolder: (($('v14_ed_post') || {}).value || oldPost).trim(), negativeMarking: $('v14_ed_neg') ? Number($('v14_ed_neg').value) : undefined, durationMinutes: $('v14_ed_dur') ? Number($('v14_ed_dur').value) : undefined, levelSummary: ($('v14_ed_lvl') || {}).value.trim(), sampleSummary: ($('v14_ed_smp') || {}).value.trim(), subjects });
    if (!r || !r.ok) { if (btn) { btn.disabled = false; btn.textContent = '💾 सेव करें'; } return alert('❌ ' + ((r && r.error) || 'त्रुटि')); }
    closeModal(); alert(r.message);
    refreshAdminData();
    rpc('getPublicState').then(st => { if (st && st.portalName) savePub(st); }).catch(() => {});
  } catch (e) { if (btn) { btn.disabled = false; btn.textContent = '💾 सेव करें'; } alert('❌ ' + (e.message || e)); }
}

// --- 14. ADMIN ACTIONS (503 AUTO-RETRY, MULTI-PDF, CLEANUP & SCHEDULE) ---

const isRetry503_ = msg => /503|high demand|UNAVAILABLE|overloaded|429|RESOURCE_EXHAUSTED|टाइमआउट|JSON नहीं मिला/i.test(String(msg || ''));
async function runWithRetry_(lbl, fnCall) {
  const waits = [8, 15, 25]; let last = null;
  for (let a = 0; a <= waits.length; a++) {
    try { const r = await fnCall(); if (r && r.ok) return r; last = r || { ok: false, error: 'अज्ञात त्रुटि' }; }
    catch (e) { last = { ok: false, error: String((e && e.message) || e) }; }
    if (!isRetry503_(last.error) || a === waits.length) return last;
    showLoader(true, `⏳ सर्वर व्यस्त (503) — ${waits[a]}s में ${lbl} स्वतः पुनः प्रयास (${a+2}/${waits.length+1})...`);
    await sleep(waits[a] * 1000);
  }
  return last;
}

async function admAddBhartiPost() { const r = await admCall('जुड़ रहा है...', 'adminAddBhartiOrPost', ADM_PASS, $('adm_add_mode').value, $('adm_ex_bharti').value, $('adm_new_bharti').value, $('adm_new_post').value, $('adm_new_neg').value); if (r && r.ok) { $('adm_new_bharti').value=''; $('adm_new_post').value=''; alert('✅ ' + r.message); refreshAdminData(); } }
async function admDelCustom(m, b, p) { if (confirm('हटाएँ?')) { const r = await admCall('हटाया जा रहा है...', 'adminDeleteCustomBhartiOrPost', ADM_PASS, m, b, p); if (r && r.ok) { alert('✅ ' + r.message); refreshAdminData(); } } }
async function admDelSingleSample(b, p, pid, fn) { if (confirm(`"${fn}" हटाएँ?`)) { const r = await admCall('हटाया जा रहा है...', 'adminDeleteSingleSamplePaper', ADM_PASS, b, p, pid); if (r && r.ok) { alert('✅ ' + r.message); refreshAdminData(); } } }
async function admDelBp(k, b, p) { if (confirm('पूरा सिलेबस व सभी सैंपल पेपर्स हटाएँ?')) { const r = await admCall('हटाया जा रहा है...', 'adminDeleteBlueprint', ADM_PASS, k, b, p); if (r && r.ok) refreshAdminData(); } }

async function admUploadPdf() {
  const fEl = $('adm_pdf_file'), files = fEl && fEl.files ? Array.from(fEl.files) : [];
  if (!files.length) return alert('कृपया PDF फाइल चुनें।');
  for (let i = 0; i < files.length; i++) if (files[i].size > 15 * 1024 * 1024) return alert(`"${files[i].name}" 15 MB से बड़ा है।`);
  const b = $('adm_pdf_b').value, p = $('adm_pdf_p').value, isSyl = $('adm_pdf_type').value === 'SYLLABUS', fn = isSyl ? 'adminUploadSyllabusPdf' : 'adminUploadSamplePdf';
  const logs = [];
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    showLoader(true, `[${p}] ${isSyl ? 'सिलेबस' : 'सैंपल पेपर'} (${i+1}/${files.length}) "${f.name}" पढ़ा जा रहा है...`);
    try { const b64 = await readDataUrl_(f); const r = await rpc(fn, ADM_PASS, b, p, f.name, b64); logs.push(r && r.ok ? r.message : `❌ ${f.name}: ${(r && r.error) || 'असफल'}`); }
    catch (e) { logs.push(`❌ ${f.name}: ${e.message || 'त्रुटि'}`); }
    if (i < files.length - 1) await sleep(1200);
  }
  showLoader(false); fEl.value = ''; alert(logs.join('\n\n')); refreshAdminData();
}

async function admSaveApiKey() { const r = await admCall('सेव हो रहा है...', 'adminSaveSettings', ADM_PASS, { geminiApiKey: $('adm_api_key').value.trim(), geminiModel: $('adm_api_model').value }); if (r && r.ok) alert('✅ API Key व मॉडल सेव हो गया।'); }
async function v178SetDiffLevel(lvl, bOpt, pOpt) { const r = await admCall('भर्ती कठिनाई स्तर अपडेट हो रहा है...', 'adminSetDifficultyLevel', ADM_PASS, lvl, bOpt || 'GLOBAL', pOpt || ''); if (r && r.ok) { if (ADM_DATA && r.difficultyConfig) ADM_DATA.difficultyConfig = r.difficultyConfig; alert(r.message); renderAdminDashboard(); } }

async function admGenDaily(force) {
  const b = $('adm_ai_b').value, p = $('adm_ai_p').value;
  if (!b || !p) return alert('❌ पहले भर्ती और पोस्ट चुनें।');
  showLoader(true, `[${p}] सिलेबस पैटर्न जाँचा जा रहा है...`);
  try {
    const pl = await rpc('adminGetGenerationPlan', ADM_PASS, 'DAILY', '', b, p);
    if (!pl || !pl.ok) { showLoader(false); return alert('❌ ' + ((pl && pl.error) || 'प्लान नहीं मिला।')); }
    const dn = [], er = [];
    for (let i = 0; i < pl.subjects.length; i++) {
      const sk = pl.subjects[i], sn = (pl.subjectNames && pl.subjectNames[sk]) || sk;
      showLoader(true, `[${p}] ${sn} (${(pl.counts && pl.counts[sk]) || ''}Q) — ${i+1}/${pl.subjects.length}...`);
      const r = await runWithRetry_(sn, () => rpc('adminGenerateDailySingleSubject', ADM_PASS, !!force, b, p, sk));
      if (r && r.ok) dn.push(r.message || sn); else er.push(`${sn}: ${(r && r.error) || 'त्रुटि'}`);
      if (i < pl.subjects.length - 1) await sleep(1500);
    }
    showLoader(false);
    alert((dn.length ? '✅ तैयार:\n' + dn.join('\n') + '\n\n' : '') + (er.length ? '❌ असफल:\n' + er.join('\n') : '') || 'पूरा हुआ।');
    refreshAdminData();
  } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
}

async function admGenFull() {
  const b = $('adm_ai_b').value, p = $('adm_ai_p').value, dt = $('adm_sun_date').value || (PUB && PUB.nextSunday) || '';
  if (!b || !p) return alert('❌ पहले भर्ती और पोस्ट चुनें।');
  showLoader(true, `[${p}] फुल मॉक पैटर्न जाँचा जा रहा है...`);
  try {
    const pl = await rpc('adminGetGenerationPlan', ADM_PASS, 'FULL', dt, b, p);
    if (!pl || !pl.ok) { showLoader(false); return alert('❌ ' + ((pl && pl.error) || 'प्लान नहीं मिला।')); }
    const dk = 'FM' + Date.now();
    for (let i = 0; i < pl.subjects.length; i++) {
      const sk = pl.subjects[i], sn = (pl.subjectNames && pl.subjectNames[sk]) || sk;
      showLoader(true, `[${p}] फुल मॉक: ${sn} (${(pl.counts && pl.counts[sk]) || ''}Q) — ${i+1}/${pl.subjects.length}...`);
      const r = await runWithRetry_(sn, () => rpc('adminGenerateFullMockSingleSubject', ADM_PASS, dt, b, p, sk, dk));
      if (!r || !r.ok) { showLoader(false); return alert(`❌ ${sn}: ${(r && r.error) || 'त्रुटि'}`); }
      if (i < pl.subjects.length - 1) await sleep(1500);
    }
    showLoader(true, 'फुल मॉक सेव हो रहा है...');
    const fin = await rpc('adminFinalizeFullMock', ADM_PASS, dt, b, p, dk); showLoader(false);
    alert(fin && fin.ok ? '✅ ' + fin.message : '❌ ' + ((fin && fin.error) || 'सेव नहीं हो सका।'));
    if (fin && fin.ok) refreshAdminData();
  } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
}

async function admDelStu(reg) { if (confirm('छात्र हटाएँ?')) { const r = await admCall('हटाया जा रहा है...', 'adminDeleteStudent', ADM_PASS, reg); if (r && r.ok) refreshAdminData(); } }
async function admDelFull(mid) { if (confirm('फुल मॉक हटाएँ?')) { const r = await admCall('हटाया जा रहा है...', 'adminDeleteFullMock', ADM_PASS, mid); if (r && r.ok) refreshAdminData(); } }
async function admAIObj(id) { const r = await admCall('AI जाँच...', 'adminAIReviewObjection', ADM_PASS, id); if (r && r.ok) { alert('✅ ' + r.status); refreshAdminData(); } }
async function admResObj(id, a) { const r = await admCall('अपडेट...', 'adminResolveObjection', ADM_PASS, id, a, 0, 'एडमिन निर्णय'); if (r && r.ok) refreshAdminData(); }

async function admSaveAllSettings() {
  const appUrl = ($('set_app_url') ? $('set_app_url').value : '').trim(), appVer = ($('set_app_ver') ? $('set_app_ver').value : '').trim();
  if (appUrl && !/^https?:\/\/[^\s]+$/i.test(appUrl)) return alert('❌ सही ऐप URL दर्ज करें या खाली छोड़ दें।');
  const r = await admCall('सेव हो रहा है...', 'adminSaveSettings', ADM_PASS, {
    registrationOpen: $('set_reg').value, answerKeyPublished: $('set_key').value, objectionWindowOpen: $('set_obj').value, resultPublished: $('set_res').value,
    adminAlertEmail: $('set_adm_email').value.trim(), adminPassword: $('set_adm_pass').value.trim(), portalUrl: $('set_url').value.trim(),
    cutoff_UR: $('set_ur').value, cutoff_OBC: $('set_obc').value, appDownloadUrl: appUrl, appVersion: appVer,
    caMiniCount: $('set_ca_mini') ? Math.max(1, Math.min(100, Number($('set_ca_mini').value) || 15)) : 15,
    caFullCount: $('set_ca_full') ? Math.max(1, Math.min(100, Number($('set_ca_full').value) || 15)) : 15
  });
  if (r && r.ok) { ADM_PASS = $('set_adm_pass').value.trim(); if (PUB) { PUB.appDownloadUrl = appUrl; PUB.appVersion = appVer; savePub(PUB); } alert('✅ सेटिंग्स सेव हो गईं।'); refreshAdminData(); }
}
async function admSetupTriggers() { const r = await admCall('शेड्यूल सेट हो रहा है...', 'setupAutoServerTriggers', ADM_PASS); if (r && r.ok) { alert('✅ ' + r.message); refreshAdminData(); } }
async function v16RunCleanAndSchedule() {
  if (!confirm('पुराने अधूरे/गलत मॉक हटाकर, घटना चक्र फ़ोल्डर सिंक करें और रात 12–7 (मिनी) व रविवार रात 12–8 (फुल) शेड्यूल चालू करें?')) return;
  const r = await admCall('सफ़ाई व शेड्यूल सेट हो रहा है...', 'v16_adminCleanAndSchedule', ADM_PASS);
  if (r && r.ok) { alert(r.message); refreshAdminData(); }
}
async function admSendTestEmail() { const r = await admCall('टेस्ट ईमेल...', 'adminSendTestEmail', ADM_PASS, $('adm_test_em').value.trim()); if (r) alert((r.ok?'✅ ':'❌ ') + (r.detail || r.error || '')); }

// --- 15. PWA EVENTS, BACKGROUND AUTO-REFRESH & CLEAN BOOTSTRAP ---

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); psDeferredPrompt = ev; syncAppUi_(); });
window.addEventListener('appinstalled', () => { psIsInstalled = true; psDeferredPrompt = null; syncAppUi_(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') autoBgCheck_(false); });
window.addEventListener('online', () => autoBgCheck_(true));
setInterval(() => autoBgCheck_(false), 90000);

(async function boot() {
  injectMasterCss_();
  const qs = new URLSearchParams(location.search), cp = loadPub();
  if (cp) { PUB = cp; renderPublicHome(); }
  const sp = loadProf(), sa = sessionStorage.getItem(K_ADM) || '';

  if (sa) {
    ADM_PASS = sa;
    const r = await rpc('adminGetDashboard', ADM_PASS).catch(() => null);
    if (r && r.ok) { ADM_DATA = r; setView('admin'); renderAdminDashboard(); }
    else { sessionStorage.removeItem(K_ADM); setView('public'); renderPublicHome(); }
  } else if (qs.get('reg') || qs.get('roll')) {
    const ok = await syncStudent(qs.get('reg') || qs.get('roll'), qs.get('pass') || '', qs.get('bharti') || '', qs.get('post') || '', false);
    if (ok) { cleanUrl(); psAppTab = 'tests'; syncAppUi_(); if (qs.get('tab') === 'exam') showStudentTab('full'); }
    else { setView('public'); renderPublicHome(); }
  } else if (sp && sp.RegNo) {
    PROF = sp; setView('student'); renderStudentHeader();
    if (PUB) { renderDailyCards(); renderFullMocksList(); }
    syncStudent(sp.RegNo, sp.Password, sp.Bharti, sp.PostFolder, true);
  } else {
    setView('public'); renderPublicHome();
  }

  checkSecretHash_();
  if (!psSlideTimer) {
    psSlideTimer = setInterval(() => {
      if (psAppTab === 'home' && !isExamOrAdmin_()) { psSlideIdx++; updateHomeBannerOnly_(); }
    }, 4500);
  }

  rpc('getPublicState').then(st => {
    if (st && st.portalName) {
      savePub(st);
      if (st.oneSignalAppId && typeof window.v179InitOneSignal === 'function') window.v179InitOneSignal(st.oneSignalAppId);
      if (!$('publicHomeView').classList.contains('hidden')) renderPublicHome();
      if (isStuIn() && !isAdmOpen()) { renderStudentHeader(); renderDailyCards(); renderFullMocksList(); }
    }
  }).catch(() => {});
})();
// --- 16. INTEGRATED ENHANCEMENT MODULES (INCLUDED IN THIS SINGLE FILE) ---

// =========================================================================
// v16.2 PHONE / ANDROID BACK BUTTON FIX (FOLDER -> LIST -> HOME -> EXIT)
// =========================================================================

(function() {
  let navIdx = 0;
  let navStack = [];
  let inPop = false;
  let skipPop = false;
  let modalSeq = 0;
  let drawerSeq = 0;

  const basePath_ = () => location.pathname + location.search;
  const isVis_ = id => { const el = $(id); return !!(el && !el.classList.contains('hidden')); };
  const isDrawerOpen_ = () => !!($('ps16Drawer') && $('ps16Drawer').classList.contains('open'));

  function activeStuTab_() {
    const list = ['daily', 'full', 'key', 'result'];
    for (let i = 0; i < list.length; i++) if (isVis_('stab-' + list[i])) return list[i];
    return 'daily';
  }

  function activeAdmTab_() {
    const list = ['syllabus', 'ai', 'records', 'objs', 'email'];
    for (let i = 0; i < list.length; i++) if (isVis_('atab-' + list[i])) return list[i];
    return 'syllabus';
  }

  function getSnap_(ovOverride) {
    let ov = ovOverride !== undefined ? ovOverride : '';
    if (!ov) {
      if (isVis_('modalBg')) ov = 'modal';
      else if (isDrawerOpen_()) ov = 'drawer';
      else if (isVis_('dailyHallCard')) ov = 'daily_hall';
      else if (isVis_('cbtHallCard')) ov = 'cbt_hall';
    }
    return {
      psNav: 1,
      idx: navIdx,
      view: isAdmOpen() ? 'admin' : (isStuIn() ? 'student' : 'public'),
      appTab: (typeof psAppTab !== 'undefined') ? psAppTab : 'home',
      stuTab: activeStuTab_(),
      dailySub: (typeof stuDailySub !== 'undefined') ? String(stuDailySub || '') : '',
      dailyRes: isVis_('dailyResultCard'),
      fullOpen: (typeof stuFullOpen !== 'undefined') ? !!stuFullOpen : false,
      fullDone: isVis_('fullDoneCard'),
      admTab: activeAdmTab_(),
      admDP: (typeof admDailyPostKey !== 'undefined') ? String(admDailyPostKey || '') : '',
      admDS: (typeof admDailySubKey !== 'undefined') ? String(admDailySubKey || '') : '',
      admFP: (typeof admFullPostKey !== 'undefined') ? String(admFullPostKey || '') : '',
      ov: ov
    };
  }

  function sameSnap_(a, b) {
    if (!a || !b) return false;
    return a.view === b.view && a.appTab === b.appTab && a.stuTab === b.stuTab &&
      a.dailySub === b.dailySub && a.dailyRes === b.dailyRes &&
      a.fullOpen === b.fullOpen && a.fullDone === b.fullDone &&
      a.admTab === b.admTab && a.admDP === b.admDP && a.admDS === b.admDS &&
      a.admFP === b.admFP && a.ov === b.ov;
  }

  function replaceSnap_(ovOverride) {
    const snap = getSnap_(ovOverride);
    snap.idx = navIdx;
    navStack[navIdx] = snap;
    try { history.replaceState(snap, '', basePath_()); } catch (e) {}
  }

  function pushSnap_(ovOverride) {
    if (inPop) return;
    const snap = getSnap_(ovOverride);
    const cur = navStack[navIdx];
    if (cur && cur.ov === 'drawer' && snap.ov === '') {
      replaceSnap_('');
      return;
    }
    if (sameSnap_(cur, snap)) return;
    navIdx++;
    snap.idx = navIdx;
    navStack = navStack.slice(0, navIdx);
    navStack.push(snap);
    try { history.pushState(snap, '', basePath_()); } catch (e) {}
  }

  function initRoot_() {
    const s = getSnap_('');
    s.idx = 0;
    navIdx = 0;
    navStack = [s];
    try {
      if (!location.hash) history.replaceState(s, '', basePath_());
    } catch (e) {}
  }
  initRoot_();

  const _origSetView = window.setView;
  if (typeof _origSetView === 'function') {
    window.setView = function(mode) {
      _origSetView(mode);
      if (!inPop && navIdx === 0) replaceSnap_('');
    };
  }

  const _origOpenModal = window.openModal;
  const _origCloseModal = window.closeModal;
  window.openModal = function(html) {
    const wasOpen = isVis_('modalBg');
    modalSeq++;
    if (typeof _origOpenModal === 'function') _origOpenModal(html);
    if (!wasOpen && !inPop) pushSnap_('modal');
  };
  window.closeModal = function() {
    const wasOpen = isVis_('modalBg');
    if (typeof _origCloseModal === 'function') _origCloseModal();
    if (wasOpen && !inPop) {
      const seq = modalSeq;
      setTimeout(() => {
        if (modalSeq === seq && !isVis_('modalBg') && history.state && history.state.ov === 'modal' && history.state.idx > 0) {
          skipPop = true;
          navIdx = Math.max(0, navIdx - 1);
          navStack = navStack.slice(0, navIdx + 1);
          history.back();
        }
      }, 0);
    }
  };

  const _origDrawer = window.ps16DrawerToggle;
  if (typeof _origDrawer === 'function') {
    window.ps16DrawerToggle = function(show) {
      const wasOpen = isDrawerOpen_();
      drawerSeq++;
      _origDrawer(show);
      if (show && !wasOpen && !inPop) {
        pushSnap_('drawer');
      } else if (!show && wasOpen && !inPop) {
        const seq = drawerSeq;
        setTimeout(() => {
          if (drawerSeq === seq && !isDrawerOpen_() && history.state && history.state.ov === 'drawer' && history.state.idx > 0) {
            skipPop = true;
            navIdx = Math.max(0, navIdx - 1);
            navStack = navStack.slice(0, navIdx + 1);
            history.back();
          }
        }, 0);
      }
    };
  }

  const _origSwitchNav = window.ps16SwitchNav;
  if (typeof _origSwitchNav === 'function') {
    window.ps16SwitchNav = function(tab) {
      _origSwitchNav(tab);
      if (inPop || tab === 'profile') return;
      if (tab === 'home') {
        if (navIdx > 0) {
          const steps = navIdx;
          skipPop = true;
          navIdx = 0;
          navStack = [getSnap_('')];
          navStack[0].idx = 0;
          try { history.go(-steps); } catch (e) {}
        } else {
          replaceSnap_('');
        }
      } else {
        pushSnap_('');
      }
    };
  }

  const _origTileClick = window.ps16TileClick;
  if (typeof _origTileClick === 'function') {
    window.ps16TileClick = function(act) {
      _origTileClick(act);
      if (!inPop && act !== 'install' && act !== 'signup' && act !== 'switch' && act !== 'profile' && act !== 'syllabus') {
        pushSnap_('');
      }
    };
  }

  const _origShowStuTab = window.showStudentTab;
  if (typeof _origShowStuTab === 'function') {
    window.showStudentTab = function(tab) {
      _origShowStuTab(tab);
      if (!inPop && isStuIn() && psAppTab !== 'home') pushSnap_('');
    };
  }

  const _origOpenDF = window.v11OpenDailyFolder;
  if (typeof _origOpenDF === 'function') {
    window.v11OpenDailyFolder = function(sk) {
      _origOpenDF(sk);
      if (!inPop) pushSnap_('');
    };
  }

  const _origCloseDF = window.v11CloseDailyFolder;
  if (typeof _origCloseDF === 'function') {
    window.v11CloseDailyFolder = function() {
      const prev = navIdx > 0 ? navStack[navIdx - 1] : null;
      if (!inPop && prev && prev.appTab === 'tests' && prev.stuTab === 'daily' && !prev.dailySub && !prev.dailyRes) {
        history.back();
        return;
      }
      _origCloseDF();
      if (!inPop) replaceSnap_('');
    };
  }

  const _origOpenFF = window.v11OpenFullFolder;
  if (typeof _origOpenFF === 'function') {
    window.v11OpenFullFolder = function() {
      _origOpenFF();
      if (!inPop) pushSnap_('');
    };
  }

  const _origCloseFF = window.v11CloseFullFolder;
  if (typeof _origCloseFF === 'function') {
    window.v11CloseFullFolder = function() {
      const prev = navIdx > 0 ? navStack[navIdx - 1] : null;
      if (!inPop && prev && prev.appTab === 'tests' && prev.stuTab === 'full' && !prev.fullOpen && !prev.fullDone) {
        history.back();
        return;
      }
      _origCloseFF();
      if (!inPop) replaceSnap_('');
    };
  }

  const _origOpenDH = window.openDailyHall;
  if (typeof _origOpenDH === 'function') {
    window.openDailyHall = function(res, subKey) {
      _origOpenDH(res, subKey);
      if (!inPop && isVis_('dailyHallCard')) pushSnap_('daily_hall');
    };
  }

  const _origSubmitDaily = window.submitDaily;
  if (typeof _origSubmitDaily === 'function') {
    window.submitDaily = function() {
      _origSubmitDaily();
      if (!inPop) replaceSnap_('');
    };
  }

  const _origViewDR = window.viewDailyResult;
  if (typeof _origViewDR === 'function') {
    window.viewDailyResult = async function(subKey, dtOpt) {
      await _origViewDR(subKey, dtOpt);
      if (!inPop && isVis_('dailyResultCard')) pushSnap_('');
    };
  }

  const _origBackToDaily = window.backToDaily;
  if (typeof _origBackToDaily === 'function') {
    window.backToDaily = function() {
      const prev = navIdx > 0 ? navStack[navIdx - 1] : null;
      if (!inPop && prev && prev.stuTab === 'daily' && !prev.dailyRes && prev.ov === '') {
        history.back();
        return;
      }
      _origBackToDaily();
      if (!inPop) replaceSnap_('');
    };
  }

  const _origOpenFH = window.openFullHall_;
  if (typeof _origOpenFH === 'function') {
    window.openFullHall_ = function(pl) {
      _origOpenFH(pl);
      if (!inPop && isVis_('cbtHallCard')) pushSnap_('cbt_hall');
    };
  }
  window.v162PopActiveHall = function() {
    if (navIdx > 0 && navStack[navIdx] && (navStack[navIdx].ov === 'daily_hall' || navStack[navIdx].ov === 'cbt_hall')) {
      skipPop = true;
      navIdx = Math.max(0, navIdx - 1);
      navStack = navStack.slice(0, navIdx + 1);
      try { history.back(); } catch (e) { skipPop = false; }
      setTimeout(() => { skipPop = false; }, 80);
    }
  };

  const _origSubmitCBT = window.submitCBT;
  if (typeof _origSubmitCBT === 'function') {
    window.submitCBT = async function() {
      await _origSubmitCBT();
      if (!inPop) replaceSnap_('');
    };
  }

  const _origViewFR = window.viewFullResult;
  if (typeof _origViewFR === 'function') {
    window.viewFullResult = async function(mid) {
      await _origViewFR(mid);
      if (!inPop && isVis_('stab-key')) pushSnap_('');
    };
  }

  const _origAdmTab = window.showAdminTab;
  if (typeof _origAdmTab === 'function') {
    window.showAdminTab = function(tab) {
      _origAdmTab(tab);
      if (!inPop && isAdmOpen()) pushSnap_('');
    };
  }

  const _origAdmDGo = window.v11AdmDailyGo;
  if (typeof _origAdmDGo === 'function') {
    window.v11AdmDailyGo = function(pk, sk) {
      const prev = navIdx > 0 ? navStack[navIdx - 1] : null;
      if (!inPop && prev && prev.view === 'admin' && prev.admDP === (pk || '') && prev.admDS === (sk || '')) {
        history.back();
        return;
      }
      _origAdmDGo(pk, sk);
      if (!inPop) pushSnap_('');
    };
  }

  const _origAdmFGo = window.v11AdmFullGo;
  if (typeof _origAdmFGo === 'function') {
    window.v11AdmFullGo = function(pk) {
      const prev = navIdx > 0 ? navStack[navIdx - 1] : null;
      if (!inPop && prev && prev.view === 'admin' && prev.admFP === (pk || '')) {
        history.back();
        return;
      }
      _origAdmFGo(pk);
      if (!inPop) pushSnap_('');
    };
  }

  window.addEventListener('popstate', function(ev) {
    if (skipPop) { skipPop = false; return; }

    // 1. Modal open hai toh sirf Modal band ho
    if (isVis_('modalBg')) {
      inPop = true;
      if (typeof _origCloseModal === 'function') _origCloseModal();
      navIdx = (ev.state && typeof ev.state.idx === 'number') ? ev.state.idx : Math.max(0, navIdx - 1);
      navStack = navStack.slice(0, navIdx + 1);
      inPop = false;
      return;
    }

    // 2. Side Drawer open hai toh sirf Drawer band ho
    if (isDrawerOpen_()) {
      inPop = true;
      if (typeof _origDrawer === 'function') _origDrawer(false);
      navIdx = (ev.state && typeof ev.state.idx === 'number') ? ev.state.idx : Math.max(0, navIdx - 1);
      navStack = navStack.slice(0, navIdx + 1);
      inPop = false;
      return;
    }

    // 3. Chalte hue Daily Mini Mock se galti se bahar na nikle
    if (isVis_('dailyHallCard') && DAILY) {
      if (!confirm('क्या आप चल रहे मिनी मॉक से बाहर निकलना चाहते हैं? (अभी टेस्ट सबमिट नहीं हुआ है)')) {
        const keep = getSnap_('daily_hall');
        keep.idx = navIdx;
        setTimeout(() => { try { history.pushState(keep, '', basePath_()); } catch (e) {} }, 0);
        return;
      }
      clearInterval(DL_TMR);
      DAILY = null;
      $('dailyHallCard').classList.add('hidden');
      $('dailyMenuCard').classList.remove('hidden');
      $('studentTabsBar').classList.remove('hidden');
    }

    // 4. Chalte hue Full CBT Exam se galti se bahar na nikle
    if (isVis_('cbtHallCard') && CBT) {
      if (!confirm('क्या आप चल रहे फुल CBT मॉक से बाहर निकलना चाहते हैं? (अभी टेस्ट सबमिट नहीं हुआ है)')) {
        const keep = getSnap_('cbt_hall');
        keep.idx = navIdx;
        setTimeout(() => { try { history.pushState(keep, '', basePath_()); } catch (e) {} }, 0);
        return;
      }
      clearInterval(CBT_TMR);
      CBT = null;
      $('cbtHallCard').classList.add('hidden');
      $('fullMenuCard').classList.remove('hidden');
      $('studentTabsBar').classList.remove('hidden');
    }

    // 5. Pichhle folder / tab / home screen par step-by-step wapas aayein
    const st = (ev.state && ev.state.psNav === 1) ? ev.state : (navStack[Math.max(0, navIdx - 1)] || null);
    inPop = true;
    navIdx = (st && typeof st.idx === 'number') ? st.idx : Math.max(0, navIdx - 1);
    navStack = navStack.slice(0, navIdx + 1);

    try {
      if (st && st.view === 'admin' && isAdmOpen()) {
        if (typeof _origAdmTab === 'function') _origAdmTab(st.admTab || 'syllabus');
        admDailyPostKey = st.admDP || '';
        admDailySubKey = st.admDS || '';
        admFullPostKey = st.admFP || '';
        if (typeof renderAdminFolders_ === 'function') renderAdminFolders_();
      } else if (isStuIn() && st) {
        if (st.appTab === 'home') {
          if ($('dailyResultCard')) $('dailyResultCard').classList.add('hidden');
          if ($('dailyMenuCard')) $('dailyMenuCard').classList.remove('hidden');
          if ($('fullDoneCard')) $('fullDoneCard').classList.add('hidden');
          if ($('fullMenuCard')) $('fullMenuCard').classList.remove('hidden');
          psAppTab = 'home';
          if (typeof syncAppUi_ === 'function') syncAppUi_();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          psAppTab = st.appTab || 'tests';
          if (typeof syncAppUi_ === 'function') syncAppUi_();
          if (typeof _origShowStuTab === 'function') _origShowStuTab(st.stuTab || 'daily');
          if (st.stuTab === 'daily') {
            stuDailySub = st.dailySub || '';
            if (!st.dailyRes) {
              if ($('dailyResultCard')) $('dailyResultCard').classList.add('hidden');
              if ($('dailyMenuCard')) $('dailyMenuCard').classList.remove('hidden');
              if (typeof renderDailyCards === 'function') renderDailyCards();
            }
          } else if (st.stuTab === 'full') {
            stuFullOpen = !!st.fullOpen;
            if (!st.fullDone) {
              if ($('fullDoneCard')) $('fullDoneCard').classList.add('hidden');
              if ($('fullMenuCard')) $('fullMenuCard').classList.remove('hidden');
              if (typeof renderFullMocksList === 'function') renderFullMocksList();
            }
          }
        }
      } else {
        psAppTab = 'home';
        if (typeof syncAppUi_ === 'function') syncAppUi_();
      }
    } finally {
      inPop = false;
    }
  });
})();

// =========================================================================
// v16.3 EXAM HALL UI UPGRADE (DAILY MINI MOCK + FULL CBT MOCK)
// 1. Submit Test button moved to TOP-RIGHT (sabse upar right side)
// 2. Question Palette moved to TOP-RIGHT & opens ONLY on click (hidden by default)
// 3. Mark for Review button added to Daily Mini Mock & upgraded in Full CBT Mock
// =========================================================================

(function() {
  function injectV163Css_() {
    if ($('v163ExamUiCss')) return;
    const st = document.createElement('style');
    st.id = 'v163ExamUiCss';
    st.textContent =
      '.ps163-top-hdr{position:relative;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;border-bottom:1.5px solid #e2e8f0;padding-bottom:10px;margin-bottom:8px;}' +
      '.ps163-top-left{flex:1;min-width:170px;}' +
      '.ps163-top-right{display:flex;flex-direction:column;align-items:flex-end;gap:6px;margin-left:auto;}' +
      '.ps163-top-row{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap;}' +
      '.ps163-pal-btn{background:#1e3a8a;color:#fff;border:none;border-radius:8px;padding:6px 11px;font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px;}' +
      '.ps163-pal-btn[aria-expanded="true"]{background:#1d4ed8;box-shadow:0 0 0 2px #93c5fd;}' +
      '.ps163-pal-pop{position:absolute;top:calc(100% + 6px);right:0;z-index:850;width:min(340px,calc(100vw - 32px));max-height:72vh;overflow-y:auto;background:#ffffff;border:1.5px solid #93c5fd;border-radius:12px;padding:12px;box-shadow:0 14px 36px rgba(15,23,42,.24);}' +
      '.ps163-pal-pop[hidden]{display:none !important;}' +
      '.ps163-pal-hdr{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid #e2e8f0;padding-bottom:8px;margin-bottom:8px;}' +
      '.ps163-legend{display:flex;flex-wrap:wrap;gap:6px 10px;font-size:11px;color:#334155;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:6px 8px;margin-bottom:9px;}' +
      '.ps163-lg-it{display:inline-flex;align-items:center;gap:4px;font-weight:600;}' +
      '.ps163-lg-dot{width:11px;height:11px;border-radius:3px;display:inline-block;border:1px solid #cbd5e1;}' +
      '.p-dot.ans.mrk{background:#7c3aed !important;color:#fff !important;border-color:#7c3aed !important;position:relative;}' +
      '.p-dot.ans.mrk::after{content:"";position:absolute;top:2px;right:2px;width:7px;height:7px;border-radius:50%;background:#22c55e;border:1px solid #fff;}' +
      '.ps163-mrk-active{background:#5b21b6 !important;box-shadow:0 0 0 2px #c4b5fd;}' +
      '.ps163-hide{display:none !important;}';
    document.head.appendChild(st);
  }

  function closeAllPalettes_() {
    ['dl', 'cbt'].forEach(kind => {
      const pop = $('v163_' + kind + '_pop');
      const btn = $('v163_' + kind + '_palBtn');
      if (pop) pop.hidden = true;
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }

  window.v163TogglePalette = function(kind, forceState) {
    const pop = $('v163_' + kind + '_pop');
    const btn = $('v163_' + kind + '_palBtn');
    if (!pop || !btn) return;
    const nextOpen = (typeof forceState === 'boolean') ? forceState : pop.hidden;
    closeAllPalettes_();
    pop.hidden = !nextOpen;
    btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
  };

  function setupDailyHallLayout_() {
    injectV163Css_();
    const card = $('dailyHallCard');
    if (!card || card.dataset.v163Ready === '1') return;

    const topHdr = card.firstElementChild;
    const titleEl = $('dlHallTitle');
    const timerEl = $('dlTimer');
    const palTitle = $('dlPalTitle');
    const palGrid = $('dlPalette');
    const oldSubBtn = card.querySelector('button[onclick*="confirmSubmitDaily"]');
    if (!topHdr || !titleEl || !timerEl || !palGrid) return;

    card.dataset.v163Ready = '1';
    topHdr.className = 'ps163-top-hdr';
    topHdr.removeAttribute('style');

    titleEl.classList.add('ps163-hide');
    const leftWrap = document.createElement('div');
    leftWrap.className = 'ps163-top-left';
    leftWrap.style.cssText = 'display:flex;align-items:center;gap:8px;flex:0 0 auto;min-width:auto;';
    leftWrap.appendChild(timerEl);
    leftWrap.appendChild(titleEl);

    const rightWrap = document.createElement('div');
    rightWrap.className = 'ps163-top-right';

    const row1 = document.createElement('div');
    row1.className = 'ps163-top-row';
    const palBtn = document.createElement('button');
    palBtn.type = 'button';
    palBtn.id = 'v163_dl_palBtn';
    palBtn.className = 'ps163-pal-btn';
    palBtn.setAttribute('aria-expanded', 'false');
    palBtn.setAttribute('aria-controls', 'v163_dl_pop');
    palBtn.textContent = '📋 पैलेट ▾';
    palBtn.onclick = ev => { ev.stopPropagation(); window.v163TogglePalette('dl'); };
    const topSubBtn = document.createElement('button');
    topSubBtn.type = 'button';
    topSubBtn.id = 'v163_dl_topSub';
    topSubBtn.className = 'btn btn-green btn-sm';
    topSubBtn.textContent = '✅ सबमिट करें';
    topSubBtn.onclick = () => confirmSubmitDaily();
    row1.appendChild(palBtn);
    row1.appendChild(topSubBtn);
    rightWrap.appendChild(row1);

    // Floating Top-Right Question Palette Popover
    const pop = document.createElement('div');
    pop.id = 'v163_dl_pop';
    pop.className = 'ps163-pal-pop';
    pop.hidden = true;
    pop.innerHTML =
      '<div class="ps163-pal-hdr">' +
        '<b id="v163_dl_popTitle" style="font-size:13px;color:var(--navy);">प्रश्न पैलेट</b>' +
        '<button type="button" class="btn btn-out btn-sm" onclick="v163TogglePalette(\'dl\',false)" aria-label="बंद करें">✕</button>' +
      '</div>' +
      '<div id="v163_dl_legend" class="ps163-legend"></div>';
    if (palTitle) palTitle.classList.add('ps163-hide');
    pop.appendChild(palGrid);

    topHdr.innerHTML = '';
    topHdr.appendChild(leftWrap);
    topHdr.appendChild(rightWrap);
    topHdr.appendChild(pop);

    // Hide old bottom submit button & add Mark for Review button in Daily Mini Mock nav bar
    if (oldSubBtn) oldSubBtn.classList.add('ps163-hide');
    const navRow = card.querySelector('.between.mt .flex');
    if (navRow && !$('v163_dl_mrkBtn')) {
      const mrkBtn = document.createElement('button');
      mrkBtn.type = 'button';
      mrkBtn.id = 'v163_dl_mrkBtn';
      mrkBtn.className = 'btn btn-purp';
      mrkBtn.textContent = '🟣 मार्क फ़ॉर रिव्यू';
      mrkBtn.onclick = () => window.dlToggleMark();
      const nextBtn = navRow.querySelector('button[onclick*="dlNav(1)"]');
      if (nextBtn) navRow.insertBefore(mrkBtn, nextBtn);
      else navRow.appendChild(mrkBtn);
    }
  }

  function setupCbtHallLayout_() {
    injectV163Css_();
    const card = $('cbtHallCard');
    if (!card || card.dataset.v163Ready === '1') return;

    const topHdr = card.firstElementChild;
    const titleEl = $('cbtTitle');
    const metaEl = $('cbtMeta');
    const negEl = $('cbtNegBadge');
    const timerEl = $('cbtTimer');
    const palTitle = $('cbtPalTitle');
    const palGrid = $('cbtPalette');
    const oldSubBtn = card.querySelector('button[onclick*="confirmSubmitCBT"]');
    if (!topHdr || !titleEl || !timerEl || !palGrid) return;

    card.dataset.v163Ready = '1';
    topHdr.className = 'ps163-top-hdr';
    topHdr.removeAttribute('style');

    titleEl.classList.add('ps163-hide');
    if (metaEl) metaEl.classList.add('ps163-hide');
    if (negEl) negEl.classList.add('ps163-hide');
    const leftWrap = document.createElement('div');
    leftWrap.className = 'ps163-top-left';
    leftWrap.style.cssText = 'display:flex;align-items:center;gap:8px;flex:0 0 auto;min-width:auto;';
    leftWrap.appendChild(timerEl);
    leftWrap.appendChild(titleEl);
    if (metaEl) leftWrap.appendChild(metaEl);
    if (negEl) leftWrap.appendChild(negEl);

    const rightWrap = document.createElement('div');
    rightWrap.className = 'ps163-top-right';

    const row1 = document.createElement('div');
    row1.className = 'ps163-top-row';
    const palBtn = document.createElement('button');
    palBtn.type = 'button';
    palBtn.id = 'v163_cbt_palBtn';
    palBtn.className = 'ps163-pal-btn';
    palBtn.setAttribute('aria-expanded', 'false');
    palBtn.setAttribute('aria-controls', 'v163_cbt_pop');
    palBtn.textContent = '📋 पैलेट ▾';
    palBtn.onclick = ev => { ev.stopPropagation(); window.v163TogglePalette('cbt'); };
    const topSubBtn = document.createElement('button');
    topSubBtn.type = 'button';
    topSubBtn.id = 'v163_cbt_topSub';
    topSubBtn.className = 'btn btn-green btn-sm';
    topSubBtn.textContent = '✅ सबमिट करें';
    topSubBtn.onclick = () => confirmSubmitCBT();
    row1.appendChild(palBtn);
    row1.appendChild(topSubBtn);
    rightWrap.appendChild(row1);

    // Floating Top-Right Question Palette Popover
    const pop = document.createElement('div');
    pop.id = 'v163_cbt_pop';
    pop.className = 'ps163-pal-pop';
    pop.hidden = true;
    pop.innerHTML =
      '<div class="ps163-pal-hdr">' +
        '<b id="v163_cbt_popTitle" style="font-size:13px;color:var(--navy);">प्रश्न पैलेट</b>' +
        '<button type="button" class="btn btn-out btn-sm" onclick="v163TogglePalette(\'cbt\',false)" aria-label="बंद करें">✕</button>' +
      '</div>' +
      '<div id="v163_cbt_legend" class="ps163-legend"></div>';
    if (palTitle) palTitle.classList.add('ps163-hide');
    pop.appendChild(palGrid);

    topHdr.innerHTML = '';
    topHdr.appendChild(leftWrap);
    topHdr.appendChild(rightWrap);
    topHdr.appendChild(pop);

    // Hide old bottom submit button & upgrade Mark for Review button label
    if (oldSubBtn) oldSubBtn.classList.add('ps163-hide');
    const cbtMrkBtn = card.querySelector('button[onclick*="cbtToggleMark"]');
    if (cbtMrkBtn) {
      cbtMrkBtn.id = 'v163_cbt_mrkBtn';
      cbtMrkBtn.textContent = '🟣 मार्क फ़ॉर रिव्यू';
    }
  }

  function legendHtml_(ansCnt, mrkCnt, remCnt) {
    return '<span class="ps163-lg-it"><i class="ps163-lg-dot" style="background:#16a34a;border-color:#16a34a;"></i>उत्तर दिया (' + ansCnt + ')</span>' +
      '<span class="ps163-lg-it"><i class="ps163-lg-dot" style="background:#7c3aed;border-color:#7c3aed;"></i>मार्क रिव्यू (' + mrkCnt + ')</span>' +
      '<span class="ps163-lg-it"><i class="ps163-lg-dot" style="background:#ffffff;"></i>शेष (' + remCnt + ')</span>';
  }

  // Daily Mini Mock Mark for Review toggle
  window.dlToggleMark = function() {
    if (!DAILY) return;
    if (!DAILY.marked) DAILY.marked = {};
    const i = DAILY.qIdx;
    if (DAILY.marked[i]) delete DAILY.marked[i];
    else DAILY.marked[i] = 1;
    renderDailyQ();
  };

  window.v163JumpDaily = function(idx) {
    if (!DAILY) return;
    DAILY.qIdx = idx;
    window.v163TogglePalette('dl', false);
    renderDailyQ();
  };

  window.v163JumpCbt = function(idx) {
    if (!CBT) return;
    CBT.qIdx = idx;
    window.v163TogglePalette('cbt', false);
    renderCBT();
  };

  // Hook openDailyHall to initialize DAILY.marked & keep palette collapsed
  const _v163OrigOpenDH = window.openDailyHall;
  if (typeof _v163OrigOpenDH === 'function') {
    window.openDailyHall = function(res, subKey) {
      setupDailyHallLayout_();
      _v163OrigOpenDH(res, subKey);
      if (DAILY && !DAILY.marked) DAILY.marked = {};
      closeAllPalettes_();
    };
  }

  // Hook renderDailyQ to render Mark-for-Review states, top-right counts & auto-close on jump
  const _v163OrigRenderDQ = window.renderDailyQ;
  if (typeof _v163OrigRenderDQ === 'function') {
    window.renderDailyQ = function() {
      setupDailyHallLayout_();
      if (DAILY && !DAILY.marked) DAILY.marked = {};
      _v163OrigRenderDQ();
      if (!DAILY || !Array.isArray(DAILY.questions)) return;

      const cur = DAILY.qIdx, total = DAILY.questions.length;
      let ansCnt = 0, mrkCnt = 0;
      $('dlPalette').innerHTML = DAILY.questions.map((_, idx) => {
        const isAns = DAILY.responses[idx] !== undefined;
        const isMrk = !!(DAILY.marked && DAILY.marked[idx]);
        if (isAns) ansCnt++;
        if (isMrk) mrkCnt++;
        const cls = (isAns ? ' ans' : '') + (isMrk ? ' mrk' : '') + (idx === cur ? ' cur' : '');
        return '<button type="button" class="p-dot' + cls + '" onclick="v163JumpDaily(' + idx + ')">' + (idx + 1) + '</button>';
      }).join('');

      const remCnt = Math.max(0, total - ansCnt);
      const palBtn = $('v163_dl_palBtn');
      if (palBtn) palBtn.textContent = '📋 पैलेट (' + ansCnt + '/' + total + ') ▾';
      const popT = $('v163_dl_popTitle');
      if (popT) popT.textContent = 'प्रश्न पैलेट (1–' + total + ')';
      const lg = $('v163_dl_legend');
      if (lg) lg.innerHTML = legendHtml_(ansCnt, mrkCnt, remCnt);

      const mrkBtn = $('v163_dl_mrkBtn');
      if (mrkBtn) {
        const isCurMrk = !!(DAILY.marked && DAILY.marked[cur]);
        mrkBtn.textContent = isCurMrk ? '🟣 मार्क हटाएँ' : '🟣 मार्क फ़ॉर रिव्यू';
        mrkBtn.classList.toggle('ps163-mrk-active', isCurMrk);
      }
    };
  }

  // Hook openFullHall_ to setup CBT top-right layout & keep palette collapsed initially
  const _v163OrigOpenFH = window.openFullHall_;
  if (typeof _v163OrigOpenFH === 'function') {
    window.openFullHall_ = function(pl) {
      setupCbtHallLayout_();
      _v163OrigOpenFH(pl);
      closeAllPalettes_();
    };
  }

  // Hook renderCBT to render top-right palette counts, Answered+Marked state & Mark for Review label
  const _v163OrigRenderCBT = window.renderCBT;
  if (typeof _v163OrigRenderCBT === 'function') {
    window.renderCBT = function() {
      setupCbtHallLayout_();
      _v163OrigRenderCBT();
      if (!CBT || !CBT.secs || !CBT.secs[CBT.secIdx]) return;

      const sec = CBT.secs[CBT.secIdx];
      const list = CBT.questions[sec.key] || [];
      const cur = CBT.qIdx, total = list.length;
      let ansCnt = 0, mrkCnt = 0;

      $('cbtPalette').innerHTML = list.map((_, idx) => {
        const pk = sec.key + '_' + idx;
        const isAns = CBT.responses[pk] !== undefined;
        const isMrk = !!(CBT.marked && CBT.marked[pk]);
        if (isAns) ansCnt++;
        if (isMrk) mrkCnt++;
        const cls = (isAns ? ' ans' : '') + (isMrk ? ' mrk' : '') + (idx === cur ? ' cur' : '');
        return '<button type="button" class="p-dot' + cls + '" onclick="v163JumpCbt(' + idx + ')">' + (idx + 1) + '</button>';
      }).join('');

      const remCnt = Math.max(0, total - ansCnt);
      const palBtn = $('v163_cbt_palBtn');
      if (palBtn) palBtn.textContent = '📋 पैलेट (' + ansCnt + '/' + total + ') ▾';
      const popT = $('v163_cbt_popTitle');
      if (popT) popT.textContent = sec.name + ' — पैलेट (1–' + total + ')';
      const lg = $('v163_cbt_legend');
      if (lg) lg.innerHTML = legendHtml_(ansCnt, mrkCnt, remCnt);

      const mrkBtn = $('v163_cbt_mrkBtn');
      if (mrkBtn) {
        const isCurMrk = !!(CBT.marked && CBT.marked[sec.key + '_' + cur]);
        mrkBtn.textContent = isCurMrk ? '🟣 मार्क हटाएँ' : '🟣 मार्क फ़ॉर रिव्यू';
        mrkBtn.classList.toggle('ps163-mrk-active', isCurMrk);
      }
    };
  }

  // Close palette cleanly on outside click or Escape key
  document.addEventListener('click', ev => {
    const t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('.ps163-pal-pop, .ps163-pal-btn')) return;
    closeAllPalettes_();
  });

  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') closeAllPalettes_();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { setupDailyHallLayout_(); setupCbtHallLayout_(); });
  } else {
    setupDailyHallLayout_();
    setupCbtHallLayout_();
  }
})();

// =========================================================================
// v16.4 FREE BHARTI-WISE NOTIFICATIONS + BELL BADGE + 24-HR AUTO-REMOVE AFTER SEEN
// + DEVICE ALERT + OPTIONAL ONESIGNAL WEB PUSH + ADMIN BROADCAST CARD
// =========================================================================

(function() {
  const EXPIRE_MS = 24 * 60 * 60 * 1000; // 24 hours after student sees a notification
  let NOTIFS = [];
  let OS_READY = false;
  let OS_LOADING = false;
  let LAST_FETCH_KEY = '';

  const seenKey_ = () => 'ps164_seen_' + ownTag();
  const alertedKey_ = () => 'ps164_alerted_' + ownTag();

  function loadMap_(k) {
    try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveMap_(k, obj) {
    try {
      const now = Date.now(), clean = {};
      Object.keys(obj || {}).forEach(id => {
        if ((now - Number(obj[id] || 0)) < 30 * 24 * 60 * 60 * 1000) clean[id] = obj[id];
      });
      localStorage.setItem(k, JSON.stringify(clean));
    } catch (e) {}
  }

  function injectV164Css_() {
    if ($('v164NotifCss')) return;
    const st = document.createElement('style');
    st.id = 'v164NotifCss';
    st.textContent =
      '.ps164-bell-btn{position:relative !important;}' +
      '.ps164-badge{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:#ef4444;color:#fff;font-size:10.5px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;border:2px solid #1d4ed8;line-height:1;box-shadow:0 2px 5px rgba(0,0,0,.25);}' +
      '.ps164-badge.zero{display:none !important;}' +
      '.ps164-item{background:#fff;border:1.5px solid #e2e8f0;border-radius:11px;padding:11px 12px;margin-bottom:9px;}' +
      '.ps164-item.unread{background:#eff6ff;border-color:#60a5fa;border-left:4px solid #1d4ed8;}' +
      '.ps164-item.seen{background:#f8fafc;border-color:#e2e8f0;opacity:.92;}' +
      '.ps164-meta{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;color:#64748b;margin-top:6px;}' +
      '.ps164-perm-box{background:linear-gradient(135deg,#ecfdf5,#eff6ff);border:1px solid #93c5fd;border-radius:10px;padding:10px 12px;margin-bottom:11px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;}';
    document.head.appendChild(st);
  }

  // Filter out expired (>24h seen), other-Bharti, and CA notifications if active post has NO Current Affairs!
  function getActiveNotifs_() {
    const seen = loadMap_(seenKey_()), now = Date.now(), active = [];
    const curB = isStuIn() ? String(PROF.Bharti || '') : '';
    const curP = isStuIn() ? String(PROF.PostFolder || '') : '';
    const allowCA = typeof curPostHasCA_ === 'function' ? curPostHasCA_() : true;
    (NOTIFS || []).forEach(n => {
      if (!n || !n.NotifId) return;
      const seenAt = Number(seen[n.NotifId] || 0);
      if (seenAt > 0 && (now - seenAt) >= EXPIRE_MS) return;
      const isCaNtf = String(n.Type || '').toUpperCase() === 'CA_PDF' || String(n.TargetKey || '').toUpperCase() === 'PDF_DAILY' || /(करंट\s*अफेयर्स|समसामयिकी|घटना\s*चक्र|current\s*affairs)/i.test(String(n.Title || ''));
      if (isCaNtf && !allowCA) return;
      const nB = String(n.Bharti || 'ALL'), nP = String(n.PostFolder || 'ALL');
      if (curB && nB !== 'ALL' && nB !== curB) return;
      if (curP && nB !== 'ALL' && nP !== 'ALL' && nP !== curP) return;
      active.push(Object.assign({}, n, {
        _seenAt: seenAt,
        _isUnread: !seenAt,
        _remMs: seenAt ? Math.max(0, EXPIRE_MS - (now - seenAt)) : EXPIRE_MS
      }));
    });
    return active;
  }

  function fmtRemHours_(ms) {
    const mins = Math.max(1, Math.ceil(ms / 60000));
    const h = Math.floor(mins / 60), m = mins % 60;
    return h > 0 ? `${h} घंटे ${m ? m + ' मि.' : ''}` : `${m} मिनट`;
  }

  // Update Bell Button & Red Unread Count Badge in App Bar, Drawer & Student Bar
  function updateBellBadge_() {
    injectV164Css_();
    const active = getActiveNotifs_();
    const unreadCnt = active.filter(x => x._isUnread).length;

    const barR = $('ps16BarRight');
    if (barR) {
      let bell = $('ps164BellBtn');
      if (!isStuIn()) {
        if (bell) bell.remove();
      } else {
        if (!bell) {
          const oldBell = Array.from(barR.querySelectorAll('button')).find(b => (b.textContent || '').indexOf('🔔') !== -1);
          bell = oldBell || document.createElement('button');
          bell.id = 'ps164BellBtn';
          bell.type = 'button';
          bell.className = 'ps16-iconbtn ps164-bell-btn';
          bell.title = 'नोटिफिकेशन';
          bell.setAttribute('aria-label', 'Notifications');
          bell.onclick = () => window.v164OpenNotifCenter();
          if (!oldBell) barR.insertBefore(bell, barR.firstChild);
        }
        bell.innerHTML = '🔔<span class="ps164-badge ' + (unreadCnt ? '' : 'zero') + '">' + (unreadCnt > 9 ? '9+' : unreadCnt) + '</span>';
      }
    }

    const dr = $('ps16Drawer');
    if (dr) {
      let drBtn = $('ps164DrNotif');
      if (!drBtn) {
        drBtn = document.createElement('button');
        drBtn.id = 'ps164DrNotif';
        drBtn.type = 'button';
        drBtn.className = 'ps16-dr-item';
        drBtn.onclick = () => { if (typeof ps16DrawerToggle === 'function') ps16DrawerToggle(false); window.v164OpenNotifCenter(); };
        const firstItem = dr.querySelector('.ps16-dr-item');
        if (firstItem) dr.insertBefore(drBtn, firstItem.nextSibling);
        else dr.appendChild(drBtn);
      }
      drBtn.innerHTML = '🔔 नोटिफिकेशन ' + (unreadCnt ? `<span class="badge b-red" style="margin-left:auto;">${unreadCnt} नए</span>` : '<span class="badge b-off" style="margin-left:auto;">0</span>');
    }

    const stuBar = document.querySelector('#studentPortalView button[onclick*="studentLogout"]');
    if (stuBar && stuBar.parentElement && !$('ps164StuBarBell')) {
      const sb = document.createElement('button');
      sb.id = 'ps164StuBarBell';
      sb.type = 'button';
      sb.className = 'btn btn-blue btn-sm ps164-bell-btn';
      sb.onclick = () => window.v164OpenNotifCenter();
      stuBar.parentElement.insertBefore(sb, stuBar);
    }
    const sb = $('ps164StuBarBell');
    if (sb) sb.innerHTML = '🔔 अलर्ट ' + (unreadCnt ? `<span class="badge b-red">${unreadCnt}</span>` : '');
  }

  // Show native Phone/Desktop system notification (100% Free Browser/PWA API)
  async function fireDeviceAlerts_(activeList) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const alerted = loadMap_(alertedKey_());
    const fresh = activeList.filter(n => n._isUnread && !alerted[n.NotifId]).slice(0, 2);
    if (!fresh.length) return;

    let swReg = null;
    if ('serviceWorker' in navigator) {
      try { swReg = await navigator.serviceWorker.ready; } catch (e) {}
    }

    fresh.forEach(n => {
      alerted[n.NotifId] = Date.now();
      const opts = {
        body: n.Body || 'नया मॉक टेस्ट उपलब्ध है।',
        icon: './ranknagar-192.png',
        badge: './ranknagar-192.png',
        tag: n.NotifId,
        data: { url: location.href }
      };
      try {
        if (swReg && typeof swReg.showNotification === 'function') {
          swReg.showNotification(n.Title, opts);
        } else {
          new Notification(n.Title, opts);
        }
      } catch (e) {}
    });
    saveMap_(alertedKey_(), alerted);
  }

  // True Background Web Push via OneSignal Web SDK v16 (Race-Free OS_INIT_PROMISE — Works when App is CLOSED!)
  let OS_SUBSCRIBED = false;
  let OS_INSTANCE = null;
  let OS_INIT_PROMISE = null;

  function ensureOneSignalReady_(appId) {
    const id = String(appId || (PUB && PUB.oneSignalAppId) || '').trim();
    if (!id) return Promise.resolve(null);
    if (OS_READY && OS_INSTANCE) return Promise.resolve(OS_INSTANCE);
    if (OS_INIT_PROMISE) return OS_INIT_PROMISE;
    OS_LOADING = true;

    const isGhSub = /\.github\.io$/i.test(location.hostname) && location.pathname.split('/').filter(Boolean).length >= 1;
    const prefix = isGhSub ? ('/' + location.pathname.split('/').filter(Boolean)[0] + '/') : '/';
    const subSwPath = prefix.replace(/^\//, '') + 'push/onesignal/OneSignalSDKWorker.js';
    const subSwScope = prefix + 'push/onesignal/';
    const rootSwPath = prefix.replace(/^\//, '') + 'OneSignalSDKWorker.js';

    OS_INIT_PROMISE = new Promise(resolve => {
      let settled = false;
      const done = inst => { if (!settled) { settled = true; OS_LOADING = false; resolve(inst || null); } };
      const timer = setTimeout(() => done(OS_INSTANCE), 14000);

      window.OneSignalDeferred = window.OneSignalDeferred || [];
      window.OneSignalDeferred.push(async function(OneSignal) {
        try {
          OS_INSTANCE = OneSignal;
          let useSub = true;
          try {
            const chk = await fetch(prefix + 'push/onesignal/OneSignalSDKWorker.js', { method: 'HEAD', cache: 'no-store' });
            if (!chk.ok) useSub = false;
          } catch (fe) { useSub = false; }

          const initCfg = useSub
            ? { appId: id, serviceWorkerPath: subSwPath, serviceWorkerParam: { scope: subSwScope }, allowLocalhostAsSecureOrigin: true }
            : { appId: id, serviceWorkerPath: rootSwPath, serviceWorkerParam: { scope: prefix }, allowLocalhostAsSecureOrigin: true };

          await OneSignal.init(initCfg);
          OS_READY = true;
          OS_SUBSCRIBED = !!(OneSignal.User && OneSignal.User.PushSubscription && OneSignal.User.PushSubscription.optedIn);
          window.__RN_OS_DIAG = {
            ready: true,
            worker: useSub ? subSwPath : rootSwPath,
            optedIn: OS_SUBSCRIBED,
            subId: (OneSignal.User && OneSignal.User.PushSubscription && OneSignal.User.PushSubscription.id) || ''
          };
          try {
            OneSignal.User.PushSubscription.addEventListener('change', ev => {
              OS_SUBSCRIBED = !!(ev && ev.current && ev.current.optedIn);
              renderBgPushPromptBanner_();
            });
          } catch (ce) {}
          clearTimeout(timer);
          done(OneSignal);
        } catch (e) {
          clearTimeout(timer);
          OS_INIT_PROMISE = null;
          done(null);
        }
      });

      if (!document.querySelector('script[src*="OneSignalSDK.page.js"]')) {
        const sc = document.createElement('script');
        sc.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
        sc.defer = true;
        sc.onerror = () => { clearTimeout(timer); OS_INIT_PROMISE = null; done(null); };
        document.head.appendChild(sc);
      }
    });
    return OS_INIT_PROMISE;
  }

  async function syncOneSignalTags_() {
    if (!isStuIn()) return;
    const id = String((PUB && PUB.oneSignalAppId) || '').trim();
    if (!id) return;
    const OneSignal = await ensureOneSignalReady_(id);
    if (!OneSignal) return;
    try {
      if (PROF.RegNo) await OneSignal.login(String(PROF.RegNo));
      await OneSignal.User.addTags({
        bharti: String(PROF.Bharti || 'OTHER'),
        post: String(PROF.PostFolder || ''),
        has_ca: (typeof curPostHasCA_ === 'function' && curPostHasCA_()) ? 'true' : 'false'
      });
      OS_SUBSCRIBED = !!(OneSignal.User && OneSignal.User.PushSubscription && OneSignal.User.PushSubscription.optedIn);
      if (!OS_SUBSCRIBED && ('Notification' in window) && Notification.permission === 'granted') {
        try {
          await OneSignal.User.PushSubscription.optIn();
          OS_SUBSCRIBED = !!(OneSignal.User && OneSignal.User.PushSubscription && OneSignal.User.PushSubscription.optedIn);
        } catch (oe) {}
      }
      renderBgPushPromptBanner_();
    } catch (e) {}
  }

  function renderBgPushPromptBanner_() {
    const home = $('ps16AppHome');
    if (!home) return;
    const old = $('ps178BgPushBanner');
    const hasOsAppId = !!String((PUB && PUB.oneSignalAppId) || '').trim();
    const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    const isFullyActive = hasOsAppId ? (perm === 'granted' && OS_SUBSCRIBED) : (perm === 'granted');
    if (!isStuIn() || !('Notification' in window) || perm === 'denied' || isFullyActive) {
      if (old) old.remove();
      return;
    }
    let bar = old;
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ps178BgPushBanner';
      bar.style.cssText = 'background:linear-gradient(135deg,#ecfdf5,#dbeafe);border:1.5px solid #3b82f6;border-radius:12px;padding:9px 12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;';
      home.insertBefore(bar, home.firstChild);
    }
    const pLabel = (PROF && PROF.PostFolder) ? PROF.PostFolder : 'आपकी चुनी हुई भर्ती';
    const caBit = (typeof curPostHasCA_ === 'function' && curPostHasCA_()) ? ' व Daily CA PDF' : '';
    bar.innerHTML =
      '<div style="font-size:12px;color:#1e3a8a;flex:1;min-width:170px;"><b>🔔 ' + esc(pLabel) + ' अलर्ट चालू करें</b><div style="font-size:11px;color:#334155;">ऐप बंद होने पर भी केवल आपकी सक्रिय भर्ती के नए टेस्ट' + caBit + ' आते ही फोन पर अलर्ट मिलेगा।</div></div>' +
      '<button type="button" class="btn btn-green btn-sm" onclick="v164EnablePhoneAlerts()">✅ अभी चालू करें</button>';
  }

  function initOneSignalIfConfigured_(appId) {
    const id = String(appId || (PUB && PUB.oneSignalAppId) || '').trim();
    if (!id) return;
    ensureOneSignalReady_(id).then(OneSignal => {
      if (!OneSignal) return;
      if (isStuIn()) syncOneSignalTags_();
      else renderBgPushPromptBanner_();
    });
  }
  window.v179InitOneSignal = initOneSignalIfConfigured_;
  window.v1711SyncPushTags = function() { LAST_FETCH_KEY = ''; syncOneSignalTags_(); updateBellBadge_(); };

  window.v179OnStudentLogout = function() {
    NOTIFS = [];
    LAST_FETCH_KEY = '';
    const bnr = $('ps178BgPushBanner');
    if (bnr) bnr.remove();
    updateBellBadge_();
    if (OS_READY && OS_INSTANCE && typeof OS_INSTANCE.logout === 'function') {
      try { OS_INSTANCE.logout(); } catch (e) {}
    }
  };

  window.v164EnablePhoneAlerts = async function() {
    if (!('Notification' in window)) {
      const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
      return alert(isIOS
        ? 'iPhone पर बैकग्राउंड नोटिफिकेशन के लिए पहले Safari में Share → Add to Home Screen से ऐप इंस्टॉल करें, फिर होम स्क्रीन आइकन से खोलकर चालू करें।'
        : 'आपका ब्राउज़र सिस्टम नोटिफिकेशन सपोर्ट नहीं करता, लेकिन ऐप के अंदर 🔔 बेल पर सभी अलर्ट मिलते रहेंगे।');
    }
    try {
      const osId = String((PUB && PUB.oneSignalAppId) || '').trim();
      let OneSignal = osId ? await ensureOneSignalReady_(osId) : null;
      let perm = Notification.permission;
      if (perm !== 'granted') {
        if (OneSignal && OneSignal.Notifications && typeof OneSignal.Notifications.requestPermission === 'function') {
          try { await OneSignal.Notifications.requestPermission(); } catch (e) {}
          perm = Notification.permission;
        }
        if (perm !== 'granted') perm = await Notification.requestPermission();
      }
      if (perm === 'granted') {
        if (osId) {
          if (!OneSignal) OneSignal = await ensureOneSignalReady_(osId);
          if (OneSignal) {
            try {
              await OneSignal.User.PushSubscription.optIn();
              OS_SUBSCRIBED = !!(OneSignal.User && OneSignal.User.PushSubscription && OneSignal.User.PushSubscription.optedIn);
              if (isStuIn()) {
                if (PROF.RegNo) await OneSignal.login(String(PROF.RegNo));
                await OneSignal.User.addTags({ bharti: String(PROF.Bharti || 'OTHER'), post: String(PROF.PostFolder || ''), has_ca: (typeof curPostHasCA_ === 'function' && curPostHasCA_()) ? 'true' : 'false' });
              }
            } catch (e) {}
          }
        }
        renderBgPushPromptBanner_();
        try {
          const swReg = ('serviceWorker' in navigator) ? await navigator.serviceWorker.ready : null;
          const opts = { body: OS_SUBSCRIBED ? 'बैकग्राउंड Push चालू! अब ऐप बंद होने पर भी नए टेस्ट व Daily CA PDF आते ही अलर्ट मिलेगा।' : 'फोन नोटिफिकेशन अनुमति चालू हो गई है!', icon: './ranknagar-192.png' };
          if (swReg && swReg.showNotification) swReg.showNotification('🔔 RANKNAGAR अलर्ट चालू!', opts);
          else new Notification('🔔 RANKNAGAR अलर्ट चालू!', opts);
        } catch (e) {}
        if (!$('modalBg').classList.contains('hidden')) window.v164OpenNotifCenter(true);
      } else {
        alert('नोटिफिकेशन की अनुमति बंद है। चालू करने के लिए फोन/ब्राउज़र की Site Settings → Notifications में Allow करें।');
      }
    } catch (e) { alert('नोटिफिकेशन अनुमति नहीं मिल सकी।'); }
  };

  window.v164NotifAction = function(type, targetKey) {
    closeModal();
    if (!isStuIn()) { openUnifiedLogin('student'); return; }
    if (type === 'FULL') {
      ps16TileClick('full');
    } else if (type === 'DAILY') {
      psAppTab = 'tests';
      if (typeof syncAppUi_ === 'function') syncAppUi_();
      showStudentTab('daily');
      if (targetKey) v11OpenDailyFolder(targetKey);
      else renderDailyCards();
    } else {
      ps16SwitchNav('tests');
    }
  };

  // Open Notification Center Modal & Mark All Active Items as SEEN (Starts 24-hr Auto-Remove Clock)
  window.v164OpenNotifCenter = function(skipMark) {
    injectV164Css_();
    if (!isStuIn()) {
      openUnifiedLogin('student');
      return;
    }

    const active = getActiveNotifs_();
    const seenMap = loadMap_(seenKey_());
    const now = Date.now();
    let changed = false;

    if (!skipMark) {
      active.forEach(n => {
        if (!seenMap[n.NotifId]) {
          seenMap[n.NotifId] = now;
          changed = true;
        }
      });
      if (changed) saveMap_(seenKey_(), seenMap);
    }

    const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    const hasOs = !!String((PUB && PUB.oneSignalAppId) || '').trim();
    const permHtml = (perm === 'granted' && (!hasOs || OS_SUBSCRIBED))
      ? (hasOs ? '<span class="badge b-on">✅ बैकग्राउंड Push चालू (ऐप बंद होने पर भी आएगा)</span>' : '<span class="badge b-warn">⚠️ केवल इन-ऐप अलर्ट (एडमिन OneSignal सेट करें)</span>')
      : '<button type="button" class="btn btn-green btn-sm" onclick="v164EnablePhoneAlerts()">🔔 बैकग्राउंड अलर्ट चालू करें</button>';

    const listHtml = active.length
      ? active.map(n => {
          const wasUnread = n._isUnread;
          const seenTs = Number(seenMap[n.NotifId] || now);
          const remMs = Math.max(0, EXPIRE_MS - (now - seenTs));
          const typeIc = n.Type === 'FULL' ? '💻' : (n.Type === 'DAILY' ? '⚡' : '📢');
          const isPdfNotif = String(n.TargetKey || '') === 'PDF_DAILY';
          const actBtn = isPdfNotif
            ? `<button type="button" class="btn btn-green btn-sm" onclick="v164NotifAction('PDF','PDF_DAILY')">📄 PDF खोलें →</button>`
            : ((n.Type === 'DAILY' || n.Type === 'FULL')
                ? `<button type="button" class="btn btn-blue btn-sm" onclick="v164NotifAction('${escJs(n.Type)}','${escJs(n.TargetKey || '')}')">🚀 टेस्ट खोलें →</button>`
                : '');
          return `<div class="ps164-item ${wasUnread ? 'unread' : 'seen'}">
            <div class="between" style="align-items:flex-start;">
              <b style="font-size:13.5px;color:#0f172a;">${typeIc} ${esc(n.Title)}</b>
              ${wasUnread ? '<span class="badge b-info">नया</span>' : '<span class="badge b-off">देखा गया</span>'}
            </div>
            <div style="font-size:12.5px;color:#334155;margin-top:4px;line-height:1.45;">${esc(n.Body)}</div>
            <div class="ps164-meta">
              <span>🕒 ${esc(n.CreatedAt || '')} • ⏳ ${esc(fmtRemHours_(remMs))} में स्वतः हटेगा</span>
              ${actBtn}
            </div>
          </div>`;
        }).join('')
      : `<div class="alert a-info" style="text-align:center;">🎉 अभी <b>${esc(PROF.PostFolder || '')}</b> के लिए कोई नया नोटिफिकेशन नहीं है।<br><small style="color:#475569;">जैसे ही इस भर्ती का नया मिनी मॉक या फुल मॉक तैयार होगा, यहीं दिखेगा।</small></div>`;

    openModal(
      '<div class="between mb">' +
        '<h3 style="color:var(--navy);">🔔 नोटिफिकेशन सेंटर</h3>' +
        '<button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button>' +
      '</div>' +
      '<div class="ps164-perm-box">' +
        '<div style="font-size:12px;color:#1e3a8a;"><b>🎯 सक्रिय भर्ती:</b> ' + esc(PROF.PostFolder || PROF.Bharti || '') + '<div style="font-size:11px;color:#475569;">देखे गए नोटिफिकेशन 24 घंटे बाद अपने-आप हट जाएँगे</div></div>' +
        permHtml +
      '</div>' +
      '<div style="max-height:60vh;overflow-y:auto;">' + listHtml + '</div>'
    );

    updateBellBadge_();
  };

  async function refreshStudentNotifs_(force) {
    if (!isStuIn()) { NOTIFS = []; updateBellBadge_(); return; }
    const fk = `${PROF.Bharti}||${PROF.PostFolder}`;
    if (!force && fk === LAST_FETCH_KEY && NOTIFS.length) { updateBellBadge_(); return; }
    LAST_FETCH_KEY = fk;
    try {
      const r = await rpc('getStudentNotifications', PROF.Bharti, PROF.PostFolder, PROF.RegNo || '', PROF.Email || '');
      if (r && r.ok) {
        NOTIFS = Array.isArray(r.notifications) ? r.notifications : [];
        if (r.oneSignalAppId) initOneSignalIfConfigured_(r.oneSignalAppId);
        updateBellBadge_();
        fireDeviceAlerts_(getActiveNotifs_());
      }
    } catch (e) {}
  }

  // --- ADMIN NOTIFICATION BROADCAST & ONESIGNAL SETTINGS CARD ---
  window.v164FillNotifPosts = function() {
    const b = $('v164_nb') ? $('v164_nb').value : 'ALL';
    const pSel = $('v164_np');
    if (!pSel) return;
    if (b === 'ALL') { pSel.innerHTML = '<option value="ALL">सभी पोस्ट (ALL)</option>'; return; }
    const cfg = (ADM_DATA && ADM_DATA.bhartiConfig) || {};
    const ps = (cfg[b] && cfg[b].posts) || [];
    pSel.innerHTML = '<option value="ALL">इस भर्ती की सभी पोस्ट</option>' + ps.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
  };

  window.v164AdmSendNotif = async function() {
    const b = $('v164_nb').value, p = $('v164_np').value;
    const t = ($('v164_nt').value || '').trim(), m = ($('v164_nm').value || '').trim();
    if (!t || !m) return alert('❌ कृपया शीर्षक और संदेश लिखें।');
    const r = await admCall('नोटिफिकेशन भेजा जा रहा है...', 'adminSendNotification', ADM_PASS, b, p, t, m, 'ADMIN');
    if (r && r.ok) {
      $('v164_nt').value = ''; $('v164_nm').value = '';
      alert(r.message);
      refreshAdminData();
    }
  };

  window.v164AdmDelNotif = async function(nid) {
    if (!confirm('यह नोटिफिकेशन हटाएँ?')) return;
    const r = await admCall('हटाया जा रहा है...', 'adminDeleteNotification', ADM_PASS, nid);
    if (r && r.ok) refreshAdminData();
  };

  window.v164SaveOneSignal = async function() {
    const appId = ($('v164_os_id').value || '').trim(), apiKey = ($('v164_os_key').value || '').trim();
    const r = await admCall('OneSignal सेटिंग सेव हो रही है...', 'adminSaveSettings', ADM_PASS, {
      oneSignalAppId: appId, oneSignalApiKey: apiKey
    });
    if (r && r.ok) {
      if (PUB) { PUB.oneSignalAppId = appId; savePub(PUB); }
      alert('✅ OneSignal Web Push सेटिंग सेव हो गई! अब नीचे "टेस्ट Background Push भेजें" दबाकर ऐप बंद करके जाँच लें।');
      refreshAdminData();
    }
  };

  window.v178TestBackgroundPush = async function() {
    const r = await admCall('OneSignal के ज़रिए टेस्ट Background Push भेजा जा रहा है...', 'adminTestBackgroundPush', ADM_PASS);
    if (r && r.ok) alert(r.message);
  };

  function renderAdminNotifCard_() {
    const tab = $('atab-email');
    if (!tab || !ADM_DATA) return;
    let card = $('v164AdmNotifCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'v164AdmNotifCard';
      card.className = 'card';
      card.style.borderColor = '#93c5fd';
      tab.insertBefore(card, tab.firstChild);
    }
    const cfg = ADM_DATA.bhartiConfig || {}, s = ADM_DATA.settings || {};
    const bOpts = '<option value="ALL">सभी भर्तियाँ (ALL Students)</option>' + Object.keys(cfg).map(k => `<option value="${k}">${esc(cfg[k].label || k)}</option>`).join('');
    const list = Array.isArray(ADM_DATA.notifications) ? ADM_DATA.notifications : [];
    const rows = list.slice(0, 15).map(n =>
      `<tr><td><b>${esc(n.Title)}</b><br><small>${esc(n.Body)}</small></td><td>${esc(n.PostFolder === 'ALL' ? n.Bharti : n.PostFolder)}</td><td><small>${esc(n.CreatedAt || '')}</small></td><td><button type="button" class="btn btn-red btn-sm" onclick="v164AdmDelNotif('${escJs(n.NotifId)}')">🗑️</button></td></tr>`
    );

    card.innerHTML =
      '<h3 class="mb">🔔 फ्री नोटिफिकेशन सेंटर (ऑटो + कस्टम भेजें)</h3>' +
      '<div class="alert a-ok" style="margin-top:0;">जैसे ही कोई मिनी मॉक या फुल मॉक तैयार होता है, उस भर्ती के छात्रों के ऐप 🔔 बेल पर नोटिफिकेशन अपने-आप पहुँचता है और देखने के 24 घंटे बाद स्वतः हट जाता है।</div>' +
      '<div class="grid g2">' +
        '<div><label>भर्ती चुनें</label><select id="v164_nb" onchange="v164FillNotifPosts()">' + bOpts + '</select></div>' +
        '<div><label>पोस्ट चुनें</label><select id="v164_np"><option value="ALL">सभी पोस्ट (ALL)</option></select></div>' +
        '<div><label>नोटिफिकेशन शीर्षक</label><input id="v164_nt" placeholder="जैसे: नया मिनी मॉक लाइव है!"></div>' +
        '<div><label>संदेश</label><input id="v164_nm" placeholder="जैसे: आज का सामान्य ज्ञान मिनी मॉक अभी दें।"></div>' +
      '</div>' +
      '<button type="button" class="btn btn-blue mt mb" onclick="v164AdmSendNotif()">📢 नोटिफिकेशन भेजें</button>' +
      tbl(['शीर्षक / संदेश','लक्ष्य भर्ती','समय','हटाएँ'], rows, 'अभी कोई नोटिफिकेशन नहीं है।') +
      '<details class="ps-folder mt"><summary><span>🚀 वैकल्पिक: ऐप बंद होने पर भी फ्री Background Push (OneSignal Web Push)</span><span class="badge b-info">Optional</span></summary><div class="ps-folder-body">' +
        '<div class="grid g2"><div><label>OneSignal App ID</label><input id="v164_os_id" value="' + esc(s.oneSignalAppId || '') + '" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"></div><div><label>OneSignal REST API Key</label><input id="v164_os_key" type="password" value="' + esc(s.oneSignalApiKey || '') + '" placeholder="os_v2_app_..."></div></div>' +
        '<button type="button" class="btn btn-green btn-sm mt" onclick="v164SaveOneSignal()">💾 OneSignal सेव करें</button>' +
      '</div></details>';
  }

  // --- HOOK EXISTING LIFECYCLE FUNCTIONS CLEANLY ---
  const _v164OrigApplySync = window.applySync;
  if (typeof _v164OrigApplySync === 'function') {
    window.applySync = function(res, pw) {
      _v164OrigApplySync(res, pw);
      if (res && Array.isArray(res.notifications)) {
        NOTIFS = res.notifications;
        LAST_FETCH_KEY = `${PROF.Bharti}||${PROF.PostFolder}`;
      }
      if (res && res.oneSignalAppId) initOneSignalIfConfigured_(res.oneSignalAppId);
      syncOneSignalTags_();
      updateBellBadge_();
      fireDeviceAlerts_(getActiveNotifs_());
    };
  }

  const _v164OrigGrid = window.renderAppHomeGrid_;
  if (typeof _v164OrigGrid === 'function') {
    window.renderAppHomeGrid_ = function() {
      _v164OrigGrid();
      updateBellBadge_();
      renderBgPushPromptBanner_();
    };
  }

  const _v164OrigSyncUi = window.syncAppUi_;
  if (typeof _v164OrigSyncUi === 'function') {
    window.syncAppUi_ = function() {
      _v164OrigSyncUi();
      updateBellBadge_();
    };
  }

  const _v164OrigAdm = window.renderAdminDashboard;
  if (typeof _v164OrigAdm === 'function') {
    window.renderAdminDashboard = function() {
      _v164OrigAdm();
      renderAdminNotifCard_();
    };
  }

  const _v164OrigLogout = window.studentLogout;
  if (typeof _v164OrigLogout === 'function') {
    window.studentLogout = function() {
      _v164OrigLogout();
      if (!isStuIn()) { NOTIFS = []; LAST_FETCH_KEY = ''; updateBellBadge_(); }
    };
  }

  // Periodic 60s expiry sweep + silent notification refresh on visibility/focus
  setInterval(() => {
    updateBellBadge_();
  }, 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isStuIn()) refreshStudentNotifs_(true);
  });

  setTimeout(() => {
    if (PUB && PUB.oneSignalAppId) initOneSignalIfConfigured_(PUB.oneSignalAppId);
    if (isStuIn()) refreshStudentNotifs_(true);
    else updateBellBadge_();
    // v17.20: Admin notification card positioned & folderized cleanly inside renderAdminDashboard
  }, 500);
})();

// =========================================================================
// v16.5 AUTO-NOTIFICATION UI UPGRADE (ZERO MANUAL TYPING + EXACT SUBJECT/DATE JUMP)
// Hides manual Title/Message form inside Optional collapse; adds 1-click Auto-Sync
// =========================================================================

(function() {
  // 1. Direct tap on Notification opens the exact Subject Folder or Full Mock immediately
  window.v164NotifAction = function(type, targetKey) {
    closeModal();
    if (!isStuIn()) { openUnifiedLogin('student'); return; }
    const parts = String(targetKey || '').split('|');
    const mainKey = parts[0] || '';
    if (type === 'PDF' || mainKey === 'PDF_DAILY') {
      if (typeof window.v1613OpenPdfExplorer === 'function') window.v1613OpenPdfExplorer('DAILY');
      return;
    }
    if (type === 'FULL') {
      ps16TileClick('full');
    } else if (type === 'DAILY') {
      psAppTab = 'tests';
      if (typeof syncAppUi_ === 'function') syncAppUi_();
      showStudentTab('daily');
      if (mainKey) v11OpenDailyFolder(mainKey);
      else renderDailyCards();
    } else {
      ps16SwitchNav('tests');
    }
  };

  // 2. 1-Click Admin Auto-Sync for already-saved Mini Mocks & Full Mocks
  window.v165SyncAutoNotifs = async function() {
    const r = await admCall('सभी मिनी मॉक व फुल मॉक के ऑटो नोटिफिकेशन सिंक हो रहे हैं...', 'adminSyncAllAutoNotifs', ADM_PASS);
    if (r && r.ok) {
      alert(r.message);
      refreshAdminData();
    }
  };

  // 3. Upgrade Admin Notification Card so it NEVER asks Admin to type Title/Message
  function upgradeAdminNotifUi_() {
    const card = $('v164AdmNotifCard');
    if (!card || !ADM_DATA) return;
    const cfg = ADM_DATA.bhartiConfig || {}, s = ADM_DATA.settings || {};
    const bOpts = '<option value="ALL">सभी भर्तियाँ (ALL Students)</option>' + Object.keys(cfg).map(k => `<option value="${k}">${esc(cfg[k].label || k)}</option>`).join('');
    const list = Array.isArray(ADM_DATA.notifications) ? ADM_DATA.notifications : [];
    const rows = list.slice(0, 20).map(n =>
      `<tr><td><b>${esc(n.Title)}</b><br><small>${esc(n.Body)}</small></td><td>${esc(n.PostFolder === 'ALL' ? n.Bharti : n.PostFolder)}</td><td><small>${esc(n.CreatedAt || '')}</small></td><td><button type="button" class="btn btn-red btn-sm" onclick="v164AdmDelNotif('${escJs(n.NotifId)}')">🗑️</button></td></tr>`
    );

    card.innerHTML =
      '<div class="between mb">' +
        '<h3>🔔 ऑटोमैटिक मॉक नोटिफिकेशन (100% Auto)</h3>' +
        '<span class="badge b-on">✅ ऑटो चालू है</span>' +
      '</div>' +
      '<div class="alert a-ok" style="margin-top:0;">' +
        '<b>आपको शीर्षक या संदेश लिखने की ज़रूरत नहीं है!</b> जैसे ही किसी भर्ती के किसी भी विषय (गणित, रीजनिंग, GK, हिंदी, घटना चक्र आदि) का <b>मिनी मॉक</b> या <b>फुल CBT मॉक</b> तैयार होता है, <b>भर्ती + विषय + तारीख (DD-MM-YYYY)</b> के साथ नोटिफिकेशन उस भर्ती के छात्रों को अपने-आप चला जाता है और देखने के <b>24 घंटे बाद स्वतः हट जाता है</b>।' +
      '</div>' +
      '<div class="flex mb">' +
        '<button type="button" class="btn btn-green" onclick="v165SyncAutoNotifs()">🔄 पहले से सेव्ड सभी मॉक के नोटिफिकेशन सिंक करें</button>' +
      '</div>' +
      tbl(['ऑटो जारी नोटिफिकेशन (भर्ती + विषय + तारीख)', 'लक्ष्य भर्ती / पोस्ट', 'समय', 'हटाएँ'], rows, 'अभी कोई नोटिफिकेशन नहीं है — ऊपर सिंक बटन दबाएँ या कोई नया मॉक बनाएँ।') +
      '<details class="ps-folder mt"><summary><span>📢 वैकल्पिक: अलग से कस्टम सूचना भेजें (Optional)</span><span class="badge b-off">Manual</span></summary><div class="ps-folder-body">' +
        '<div class="grid g2">' +
          '<div><label>भर्ती चुनें</label><select id="v164_nb" onchange="v164FillNotifPosts()">' + bOpts + '</select></div>' +
          '<div><label>पोस्ट चुनें</label><select id="v164_np"><option value="ALL">सभी पोस्ट (ALL)</option></select></div>' +
          '<div><label>शीर्षक (वैकल्पिक)</label><input id="v164_nt" placeholder="जैसे: कल सुबह 8 बजे विशेष टेस्ट"></div>' +
          '<div><label>संदेश (वैकल्पिक)</label><input id="v164_nm" placeholder="अपनी कस्टम सूचना लिखें..."></div>' +
        '</div>' +
        '<button type="button" class="btn btn-blue btn-sm mt" onclick="v164AdmSendNotif()">📢 कस्टम सूचना भेजें</button>' +
      '</div></details>' +
      '<div style="background:linear-gradient(135deg,#ecfdf5,#eff6ff);border:1.5px solid #3b82f6;border-radius:10px;padding:11px;margin-top:10px;">' +
        '<div class="between mb"><b>🚀 बैकग्राउंड Push (ऐप बंद होने पर भी फोन पर नोटिफिकेशन — 100% Free OneSignal Web Push)</b><span class="badge ' + ((s.oneSignalAppId && s.oneSignalApiKey) ? 'b-on' : 'b-red') + '">' + ((s.oneSignalAppId && s.oneSignalApiKey) ? '✅ लिंक है' : '❌ सेट करना ज़रूरी') + '</span></div>' +
        '<div style="font-size:12px;color:#334155;margin-bottom:8px;">ऐप बंद होने पर नोटिफिकेशन भेजने के लिए: (1) GitHub में <code>push/onesignal/OneSignalSDKWorker.js</code> अपलोड करें, (2) OneSignal (Free: 10,000 Web Subscribers) से App ID व REST API Key नीचे सेव करें।</div>' +
        '<div class="grid g2"><div><label>OneSignal App ID</label><input id="v164_os_id" value="' + esc(s.oneSignalAppId || '') + '" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"></div><div><label>OneSignal REST API Key</label><input id="v164_os_key" type="password" value="' + esc(s.oneSignalApiKey || '') + '" placeholder="os_v2_app_..."></div></div>' +
        '<div class="flex mt" style="gap:8px;flex-wrap:wrap;"><button type="button" class="btn btn-green btn-sm" onclick="v164SaveOneSignal()">💾 OneSignal सेव करें</button><button type="button" class="btn btn-purp btn-sm" onclick="v178TestBackgroundPush()">🧪 टेस्ट Background Push भेजें</button></div>' +
      '</div>';
  }

  const _v165OrigAdm = window.renderAdminDashboard;
  if (typeof _v165OrigAdm === 'function') {
    window.renderAdminDashboard = function() {
      _v165OrigAdm();
      upgradeAdminNotifUi_();
    };
  }
  // v17.20: Handled synchronously in renderAdminDashboard before renderAdminNotifFolders_
})();

// =========================================================================
// v16.7 100% BRANDED "RANKNAGAR" DIALOGS (PERMANENT FIX FOR "rahul7830-stack.github.io says")
// Overrides BOTH window.alert AND window.confirm (including active-exam Back button confirm!)
// =========================================================================

(function() {
  let queue = [];
  let activeDlg = null;
  let bypassConfirm = false;
  let lastExamExitTs = 0;

  function injectV167Css_() {
    if ($('v167BrandDlgCss')) return;
    const st = document.createElement('style');
    st.id = 'v167BrandDlgCss';
    st.textContent =
      '#ps167Dlg{border:none;border-radius:16px;padding:0;width:min(400px,calc(100vw - 28px));max-width:94vw;box-shadow:0 20px 50px rgba(15,23,42,.35);background:#fff;overflow:hidden;margin:auto;}' +
      '#ps167Dlg::backdrop{background:rgba(15,23,42,.58);backdrop-filter:blur(2px);}' +
      '.ps167-fallback-bg{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.58);display:flex;align-items:center;justify-content:center;padding:14px;}' +
      '.ps167-fallback-bg.hidden{display:none !important;}' +
      '.ps167-card{background:#fff;border-radius:16px;width:min(400px,100%);overflow:hidden;box-shadow:0 20px 50px rgba(15,23,42,.35);}' +
      '.ps167-hdr{background:linear-gradient(135deg,#1565c0,#1e3a8a);color:#fff;padding:12px 15px;display:flex;align-items:center;gap:10px;}' +
      '.ps167-hdr img{width:28px;height:28px;border-radius:7px;object-fit:cover;border:1px solid rgba(255,255,255,.4);background:#1e3a8a;}' +
      '.ps167-hdr-t{font-size:15px;font-weight:800;letter-spacing:.2px;}' +
      '.ps167-body{padding:16px 16px 12px;font-size:14px;color:#0f172a;line-height:1.55;white-space:pre-line;word-break:break-word;max-height:60vh;overflow-y:auto;}' +
      '.ps167-foot{padding:10px 15px 14px;display:flex;justify-content:flex-end;gap:8px;background:#f8fafc;border-top:1px solid #e2e8f0;}';
    document.head.appendChild(st);
  }

  function ensureDlgNode_() {
    injectV167Css_();
    let dlg = $('ps167Dlg');
    if (dlg) return dlg;
    const useNative = typeof HTMLDialogElement === 'function' && typeof document.createElement('dialog').showModal === 'function';
    if (useNative) {
      dlg = document.createElement('dialog');
      dlg.id = 'ps167Dlg';
      dlg.setAttribute('role', 'alertdialog');
      dlg.setAttribute('aria-labelledby', 'ps167Title');
      dlg.setAttribute('aria-describedby', 'ps167Msg');
      dlg.innerHTML =
        '<div class="ps167-hdr">' +
          '<img src="./ranknagar-192.png" alt="RANKNAGAR" onerror="this.style.display=\'none\'">' +
          '<span id="ps167Title" class="ps167-hdr-t">RANKNAGAR</span>' +
        '</div>' +
        '<div id="ps167Msg" class="ps167-body"></div>' +
        '<div id="ps167Foot" class="ps167-foot"></div>';
      dlg.addEventListener('cancel', ev => {
        ev.preventDefault();
        closeCurrent_(false);
      });
      document.body.appendChild(dlg);
      return dlg;
    }

    const bg = document.createElement('div');
    bg.id = 'ps167Dlg';
    bg.className = 'ps167-fallback-bg hidden';
    bg.setAttribute('role', 'alertdialog');
    bg.innerHTML =
      '<div class="ps167-card">' +
        '<div class="ps167-hdr">' +
          '<img src="./ranknagar-192.png" alt="RANKNAGAR" onerror="this.style.display=\'none\'">' +
          '<span id="ps167Title" class="ps167-hdr-t">RANKNAGAR</span>' +
        '</div>' +
        '<div id="ps167Msg" class="ps167-body"></div>' +
        '<div id="ps167Foot" class="ps167-foot"></div>' +
      '</div>';
    document.body.appendChild(bg);
    return bg;
  }

  function closeCurrent_(val) {
    const dlg = $('ps167Dlg');
    if (dlg) {
      if (dlg.tagName === 'DIALOG') { if (dlg.open) dlg.close(); }
      else dlg.classList.add('hidden');
    }
    const cur = activeDlg;
    activeDlg = null;
    if (cur && typeof cur.resolve === 'function') cur.resolve(!!val);
    setTimeout(pumpQueue_, 15);
  }

  function pumpQueue_() {
    if (activeDlg || !queue.length) return;
    const item = queue.shift();
    activeDlg = item;
    const dlg = ensureDlgNode_();
    $('ps167Title').textContent = item.title || 'RANKNAGAR';
    $('ps167Msg').textContent = String(item.msg == null ? '' : item.msg);
    const foot = $('ps167Foot');
    foot.innerHTML = '';

    if (item.mode === 'confirm') {
      const noBtn = document.createElement('button');
      noBtn.type = 'button';
      noBtn.className = 'btn btn-out';
      noBtn.textContent = item.cancelText || 'रद्द करें';
      noBtn.onclick = () => closeCurrent_(false);

      const yesBtn = document.createElement('button');
      yesBtn.type = 'button';
      yesBtn.className = item.danger ? 'btn btn-red' : 'btn btn-green';
      yesBtn.textContent = item.okText || 'हाँ, ठीक है';
      yesBtn.onclick = () => closeCurrent_(true);

      foot.appendChild(noBtn);
      foot.appendChild(yesBtn);
      if (dlg.tagName === 'DIALOG') { if (!dlg.open) dlg.showModal(); }
      else dlg.classList.remove('hidden');
      yesBtn.focus();
    } else {
      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'btn btn-blue';
      okBtn.textContent = item.okText || 'ठीक है (OK)';
      okBtn.onclick = () => closeCurrent_(true);
      foot.appendChild(okBtn);
      if (dlg.tagName === 'DIALOG') { if (!dlg.open) dlg.showModal(); }
      else dlg.classList.remove('hidden');
      okBtn.focus();
    }
  }

  window.psAlert = function(msg, title) {
    return new Promise(resolve => {
      queue.push({ mode: 'alert', msg, title: title || 'RANKNAGAR', resolve });
      pumpQueue_();
    });
  };

  window.psConfirm = function(msg, opts) {
    opts = opts || {};
    if (opts._fromExamBack !== true && /बाहर निकलना चाहते हैं/.test(String(msg || '')) && (Date.now() - lastExamExitTs) < 500) {
      return Promise.resolve(false);
    }
    return new Promise(resolve => {
      queue.push({
        mode: 'confirm',
        msg,
        title: opts.title || 'RANKNAGAR',
        okText: opts.okText || 'हाँ, आगे बढ़ें',
        cancelText: opts.cancelText || 'रद्द करें',
        danger: !!opts.danger,
        resolve
      });
      pumpQueue_();
    });
  };

  function exitActiveExam_(isDailyHall, isCbtHall) {
    if (isDailyHall) {
      clearInterval(DL_TMR);
      DAILY = null;
      if ($('dailyHallCard')) $('dailyHallCard').classList.add('hidden');
      if ($('dailyMenuCard')) $('dailyMenuCard').classList.remove('hidden');
      if ($('studentTabsBar')) $('studentTabsBar').classList.remove('hidden');
      if (typeof syncAppUi_ === 'function') syncAppUi_();
      if (typeof renderDailyCards === 'function') renderDailyCards();
    } else if (isCbtHall) {
      clearInterval(CBT_TMR);
      CBT = null;
      if ($('cbtHallCard')) $('cbtHallCard').classList.add('hidden');
      if ($('fullMenuCard')) $('fullMenuCard').classList.remove('hidden');
      if ($('studentTabsBar')) $('studentTabsBar').classList.remove('hidden');
      if (typeof syncAppUi_ === 'function') syncAppUi_();
      if (typeof renderFullMocksList === 'function') renderFullMocksList();
    }
    if (typeof window.v162PopActiveHall === 'function') window.v162PopActiveHall();
  }

  // 1. Override BOTH window.alert AND window.confirm globally (ZERO native domain popups possible!)
  window.alert = function(msg) {
    window.psAlert(msg, 'RANKNAGAR');
  };

  window.confirm = function(msg) {
    if (bypassConfirm) return true;
    const isDailyHall = !!($('dailyHallCard') && !$('dailyHallCard').classList.contains('hidden') && DAILY);
    const isCbtHall = !!($('cbtHallCard') && !$('cbtHallCard').classList.contains('hidden') && CBT);

    // Intercept v16.2 active-exam Back button confirm() cleanly!
    if ((isDailyHall || isCbtHall) && /बाहर निकलना चाहते हैं/.test(String(msg || ''))) {
      if ((Date.now() - lastExamExitTs) > 500) {
        lastExamExitTs = Date.now();
        setTimeout(() => {
          window.psConfirm(String(msg || ''), {
            title: 'RANKNAGAR',
            okText: 'हाँ, बाहर निकलें',
            cancelText: 'टेस्ट जारी रखें',
            danger: true,
            _fromExamBack: true
          }).then(ok => {
            if (ok) exitActiveExam_(isDailyHall, isCbtHall);
          });
        }, 40);
      }
      return false;
    }

    window.psAlert(msg, 'RANKNAGAR');
    return false;
  };

  // 2. Branded async wrappers for all Student & Admin confirmation actions
  window.confirmSubmitDaily = async function() {
    if (!DAILY) return;
    const total = DAILY.questions.length;
    const done = Object.keys(DAILY.responses || {}).length;
    const ok = await window.psConfirm(
      `आपने ${total} में से ${done} प्रश्न हल किए हैं।\nक्या आप मिनी मॉक टेस्ट सबमिट करना चाहते हैं?`,
      { okText: '✅ हाँ, सबमिट करें', cancelText: 'वापस जाएँ' }
    );
    if (ok) submitDaily();
  };

  window.confirmSubmitCBT = async function() {
    if (!CBT) return;
    const done = Object.keys(CBT.responses || {}).length;
    const ok = await window.psConfirm(
      `आपने कुल ${done} प्रश्न हल किए हैं।\nक्या आप फुल CBT परीक्षा सबमिट करना चाहते हैं?`,
      { okText: '✅ हाँ, सबमिट करें', cancelText: 'वापस जाएँ' }
    );
    if (ok) submitCBT();
  };

  window.studentLogout = async function() {
    const ok = await window.psConfirm('क्या आप अपने खाते से लॉगआउट करना चाहते हैं?', {
      okText: '🚪 लॉगआउट करें', cancelText: 'रद्द करें', danger: true
    });
    if (!ok) return;
    bypassConfirm = true;
    try {
      clearInterval(DL_TMR); clearInterval(CBT_TMR);
      DAILY = null; CBT = null; LAST_KEY = null;
      DAILY_MEM = {}; FULL_MEM = {};
      if ($('dailyHallCard')) $('dailyHallCard').classList.add('hidden');
      if ($('cbtHallCard')) $('cbtHallCard').classList.add('hidden');
      if (typeof window.v1715CloseInstructions === 'function' && $('rn1715InstOverlay') && $('rn1715InstOverlay').classList.contains('open')) window.v1715CloseInstructions();
      if (typeof window.v1614CloseAllPdf === 'function' && $('ps1614PdfOverlay') && $('ps1614PdfOverlay').classList.contains('open')) window.v1614CloseAllPdf();
      PROF = null;
      psAppTab = 'home';
      try { localStorage.removeItem(K_PROF); } catch (e) {}
      if (typeof window.v179OnStudentLogout === 'function') window.v179OnStudentLogout();
      if (typeof setView === 'function') setView('public');
      if (typeof renderPublicHome === 'function') renderPublicHome();
    } finally {
      bypassConfirm = false;
    }
  };

  window.reattemptDaily = async function(subKey, dtOpt) {
    const dt = String(dtOpt || (DAILY && DAILY.dateKey) || (PUB && PUB.today) || '').slice(0, 10);
    const dtLbl = typeof fmtDateIN_ === 'function' ? fmtDateIN_(dt) : dt;
    const ok = await window.psConfirm(`क्या आप ${dtLbl} का यह मिनी मॉक दोबारा (Re-attempt) देना चाहते हैं?`, {
      okText: '🔁 हाँ, दोबारा दें', cancelText: 'रद्द करें'
    });
    if (ok) startDaily(subKey, dt);
  };

  window.reattemptFull = async function(mid) {
    const ok = await window.psConfirm(`क्या आप फुल मॉक (${mid}) दोबारा देना चाहते हैं?`, {
      okText: '🔁 हाँ, दोबारा दें', cancelText: 'रद्द करें'
    });
    if (ok) {
      psAppTab = 'tests';
      if (typeof syncAppUi_ === 'function') syncAppUi_();
      showStudentTab('full');
      startFullMock(mid, true);
    }
  };

  function wrapAdmConfirm_(fnName, msgFn, danger) {
    const orig = window[fnName];
    if (typeof orig !== 'function') return;
    window[fnName] = async function(...args) {
      const ok = await window.psConfirm(msgFn(...args), {
        okText: danger ? '🗑️ हाँ, हटाएँ' : '✅ हाँ, आगे बढ़ें',
        cancelText: 'रद्द करें',
        danger: !!danger
      });
      if (!ok) return;
      bypassConfirm = true;
      try { return await orig.apply(this, args); }
      finally { bypassConfirm = false; }
    };
  }

  wrapAdmConfirm_('v11AdmDelDailyExact', dt => `${typeof fmtDateIN_ === 'function' ? fmtDateIN_(dt) : dt} का यह मिनी मॉक डिलीट करें?`, true);
  wrapAdmConfirm_('admDelCustom', () => 'क्या आप इस कस्टम भर्ती / पोस्ट को हटाना चाहते हैं?', true);
  wrapAdmConfirm_('admDelSingleSample', (_, __, ___, fn) => `क्या आप सैंपल पेपर "${fn || ''}" को हटाना चाहते हैं?`, true);
  wrapAdmConfirm_('admDelBp', () => 'क्या आप इस पोस्ट का पूरा सिलेबस और सभी सैंपल पेपर्स हटाना चाहते हैं?', true);
  wrapAdmConfirm_('admDelStu', reg => `क्या आप छात्र (${reg || ''}) को हटाना चाहते हैं?`, true);
  wrapAdmConfirm_('admDelFull', mid => `क्या आप फुल मॉक (${mid || ''}) को हटाना चाहते हैं?`, true);
  wrapAdmConfirm_('v164AdmDelNotif', () => 'क्या आप यह नोटिफिकेशन हटाना चाहते हैं?', true);
  wrapAdmConfirm_('v16RunCleanAndSchedule', () => 'पुराने अधूरे/गलत मॉक हटाकर, घटना चक्र फ़ोल्डर सिंक करें और रात का ऑटो शेड्यूल चालू करें?', false);
})();

// =========================================================================
// v16.8 FIX: CLEAR FULL-PDF UPLOAD LOADER (NO CONFUSING "1/1")
// + RESTORE PER-SAMPLE-PAPER EASY / MODERATE / HARD % & RECURRING TOPICS BADGES
// =========================================================================

(function() {
  // 1. Clean PDF Upload Loader (shows "सभी पेज एक साथ" instead of misleading "(1/1)")
  window.admUploadPdf = async function() {
    const fEl = $('adm_pdf_file'), files = fEl && fEl.files ? Array.from(fEl.files) : [];
    if (!files.length) return alert('कृपया PDF फाइल चुनें।');
    for (let i = 0; i < files.length; i++) {
      if (files[i].size > 15 * 1024 * 1024) return alert(`"${files[i].name}" का साइज 15 MB से बड़ा है। कृपया 15 MB से कम की PDF चुनें।`);
    }
    const b = $('adm_pdf_b').value, p = $('adm_pdf_p').value;
    const isSyl = $('adm_pdf_type').value === 'SYLLABUS';
    const fn = isSyl ? 'adminUploadSyllabusPdf' : 'adminUploadSamplePdf';
    const logs = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const fileTag = files.length > 1 ? ` (फाइल ${i + 1}/${files.length})` : ' (सभी पेज एक साथ)';
      showLoader(true, `[${p}] ${isSyl ? 'पूरा सिलेबस' : 'पूरा सैंपल पेपर'}${fileTag} "${f.name}" पढ़ा व विश्लेषित किया जा रहा है...`);
      try {
        const b64 = await readDataUrl_(f);
        const r = await rpc(fn, ADM_PASS, b, p, f.name, b64);
        logs.push(r && r.ok ? r.message : `❌ ${f.name}: ${(r && r.error) || 'अपलोड असफल'}`);
      } catch (e) {
        logs.push(`❌ ${f.name}: ${e.message || 'त्रुटि'}`);
      }
      if (i < files.length - 1) await sleep(1200);
    }
    showLoader(false);
    fEl.value = '';
    alert(logs.join('\n\n'));
    refreshAdminData();
  };

  // 2. Restore full Per-Paper Easy / Moderate / Hard % badges & recurringTopics in Blueprints table
  function renderRichBlueprints_() {
    const box = $('admBlueprintsTable');
    if (!box || !ADM_DATA) return;
    const bps = ADM_DATA.blueprints || [];
    if (!bps.length) return;
    const rows = bps.map(bp => {
      const papers = Array.isArray(bp.samplePapers) ? bp.samplePapers : [];
      const df = bp.combinedDifficulty || { easy: 35, moderate: 45, hard: 20 };
      const stB = bp.isReady ? `<span class="badge b-on">✅ LIVE (${papers.length} सैंपल)</span>` : `<span class="badge b-warn">⏳ DRAFT</span>`;
      const caB = bp.hasCurrentAffairs ? `<span class="badge b-info" style="margin-left:4px;">📰 घटना चक्र</span>` : '';
      const syl = bp.syllabusUploaded
        ? `<div style="font-size:12px;color:#166534;"><b>सिलेबस:</b> ${esc(bp.syllabusFile || 'OK')} (<b>${bp.totalQuestions}Q / ${bp.durationMinutes}m</b>)</div>`
        : `<div style="font-size:12px;color:#b91c1c;"><b>सिलेबस:</b> ❌ अपलोड बाकी</div>`;
      const tr = papers.length
        ? `<div style="font-size:12px;background:#eff6ff;padding:6px 8px;border-radius:6px;margin:6px 0;color:#1e3a8a;"><b>📊 संयुक्त ट्रेंड (${papers.length} पेपर):</b> सरल ${df.easy}% • मध्यम ${df.moderate}% • कठिन ${df.hard}%<br><small>${esc(bp.combinedTrendSummary || '')}</small></div>`
        : `<div style="font-size:12px;color:#b91c1c;margin:4px 0;"><b>सैंपल पेपर:</b> ❌ कम से कम 1 अपलोड करें</div>`;
      const listHtml = papers.map((sp, i) => {
        const sd = sp.difficulty || { easy: 35, moderate: 45, hard: 20 };
        const nm = sp.driveUrl
          ? `<a href="${esc(sp.driveUrl)}" target="_blank" style="color:var(--blue);font-weight:700;text-decoration:none;">📄 ${i + 1}. ${esc(sp.fileName)}</a>`
          : `<b>📄 ${i + 1}. ${esc(sp.fileName)}</b>`;
        return `<div class="between" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:5px 8px;margin-top:4px;font-size:12px;">
          <div>${nm} <span class="badge b-info">सरल:${sd.easy}% मध्यम:${sd.moderate}% कठिन:${sd.hard}%</span>${sp.recurringTopics ? `<div style="color:#475569;font-size:11px;margin-top:2px;"><b>टॉपिक:</b> ${esc(sp.recurringTopics)}</div>` : ''}</div>
          <button type="button" class="btn btn-red btn-sm" onclick="admDelSingleSample('${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}','${escJs(sp.id)}','${escJs(sp.fileName)}')">🗑️</button>
        </div>`;
      }).join('');
      return `<tr>
        <td><b>${esc(bp.PostFolder)}</b><br><small>${esc(bp.Bharti)}</small><div style="margin-top:4px;">${stB}${caB}</div></td>
        <td>${syl}${tr}${listHtml}</td>
        <td><div class="flex"><button type="button" class="btn btn-blue btn-sm" onclick="v14OpenEditBharti('${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}')">✏️ एडिट</button><button type="button" class="btn btn-red btn-sm" onclick="admDelBp('${escJs(bp.BlueprintKey)}','${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}')">सब हटाएँ</button></div></td>
      </tr>`;
    });
    box.innerHTML = tbl(['भर्ती / पोस्ट', 'सिलेबस, E/M/H% ट्रेंड व अलग-अलग सैंपल पेपर्स', 'कार्रवाई'], rows, 'कोई रिकॉर्ड नहीं है।');
  }

  const _v168OrigAdm = window.renderAdminDashboard;
  if (typeof _v168OrigAdm === 'function') {
    window.renderAdminDashboard = function() {
      _v168OrigAdm();
      renderRichBlueprints_();
    };
  }
  if (typeof ADM_DATA !== 'undefined' && ADM_DATA) renderRichBlueprints_();
})();

// =========================================================================
// DI BOX STYLES + XML-SAFE SVG CLEANER + ADMIN PUBLISH TODAY CONTROL
// =========================================================================
(function() {
  function injectV169Css_() {
    if ($('v169DiCss')) return;
    const st = document.createElement('style');
    st.id = 'v169DiCss';
    st.textContent =
      '.ps169-di-box{margin:8px 0 10px;padding:10px 12px;background:#f8fafc;border:1.5px solid #93c5fd;border-radius:10px;}' +
      '.ps169-di-title{font-size:13px;font-weight:800;color:#1e3a8a;margin-bottom:6px;display:flex;align-items:center;gap:6px;}' +
      '.ps169-di-text{font-size:13px;color:#1e293b;line-height:1.5;margin-bottom:8px;white-space:pre-line;}' +
      '.ps169-di-tbl-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;margin:6px 0;border-radius:8px;border:1px solid #cbd5e1;background:#fff;}' +
      '.ps169-di-tbl{width:100%;border-collapse:collapse;font-size:12.5px;}' +
      '.ps169-di-tbl th{background:#e0e7ff;color:#1e3a8a;font-weight:800;padding:6px 8px;border:1px solid #cbd5e1;text-align:center;}' +
      '.ps169-di-tbl td{padding:6px 8px;border:1px solid #e2e8f0;text-align:center;color:#0f172a;}' +
      '.ps169-di-tbl tr:nth-child(even) td{background:#f8fafc;}';
    document.head.appendChild(st);
  }
  injectV169Css_();

  window.cleanSvg_ = function(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const m = raw.trim().match(/<svg[\s\S]*<\/svg>/i); if (!m) return '';
    let s = m[0]
      .replace(/<!DOCTYPE[\s\S]*?>/gi, '').replace(/<\?[\s\S]*?\?>/gi, '').replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<(script|foreignObject|iframe|object|embed|style|link|meta|audio|video|animate|set|animateTransform|animateMotion|a|image|feImage|use|switch)[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<(script|foreignObject|iframe|object|embed|style|link|meta|audio|video|animate|set|animateTransform|animateMotion|a|image|feImage|use|switch)[^>]*\/?>/gi, '')
      .replace(/\s+on[a-z0-9_-]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/\s+(?:xlink:)?href\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/javascript\s*:/gi, '').replace(/data\s*:/gi, '')
      .replace(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[0-9a-fA-F]+;)/g, '&amp;');
    s = s.replace(/&nbsp;/gi, ' ');
    if (!/xmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/i.test(s)) s = s.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    if (!/viewBox\s*=/i.test(s)) s = s.replace(/^<svg\b/i, '<svg viewBox="0 0 300 185"');
    const vbM = s.match(/viewBox\s*=\s*["']\s*-?\d+(?:\.\d+)?[\s,]+-?\d+(?:\.\d+)?[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)\s*["']/i);
    const wDef = vbM ? Math.round(Number(vbM[1])) : 300, hDef = vbM ? Math.round(Number(vbM[2])) : 185;
    if (!/<svg[^>]*\bwidth\s*=/i.test(s)) s = s.replace(/^<svg\b/i, `<svg width="${wDef}"`);
    if (!/<svg[^>]*\bheight\s*=/i.test(s)) s = s.replace(/^<svg\b/i, `<svg height="${hDef}"`);
    try {
      const doc = new DOMParser().parseFromString(s, 'image/svg+xml');
      if (!doc || !doc.documentElement || doc.querySelector('parsererror') || String(doc.documentElement.localName || '').toLowerCase() !== 'svg') return '';
      return new XMLSerializer().serializeToString(doc.documentElement);
    } catch (e) { return ''; }
  };

  window.v169PublishTodayNow = async function() {
    showLoader(true, 'आज के सभी बचे टेस्ट पब्लिश किए जा रहे हैं (Auto-Resume सहित)... कृपया प्रतीक्षा करें');
    try {
      const r = await rpc('adminPublishAllTodayNow', ADM_PASS);
      showLoader(false);
      if (!r || !r.ok) return alert('❌ ' + ((r && r.error) || 'पब्लिश नहीं हो सका।'));
      alert(r.message);
      refreshAdminData();
    } catch (e) {
      showLoader(false);
      alert('❌ ' + (e.message || e));
    }
  };

  function renderV169AutoCard_() {
    const tc = $('admAutoTriggerCard');
    if (!tc || !ADM_DATA) return;
    const trList = Array.isArray(ADM_DATA.activeTriggers) ? ADM_DATA.activeTriggers : [];
    const isOn = trList.indexOf('v16_staggeredMorningRun_') !== -1;
    const pD = Number(ADM_DATA.todayPendingDaily || 0), pF = Number(ADM_DATA.todayPendingFull || 0), pTot = pD + pF;
    const statusLine = pTot > 0
      ? `<span class="badge b-warn">⏳ आज शेष: ${pD} मिनी${pF ? ' + ' + pF + ' फुल' : ''}</span>`
      : `<span class="badge b-on">✅ आज के सभी टेस्ट पब्लिश हैं</span>`;
    tc.innerHTML =
      `<div class="between mb"><h3 style="color:var(--navy);">⏰ सुबह 7 AM से पहले 100% ऑटो-पब्लिश + सेम-डे ऑटो-रिज़्यूम</h3><div class="flex">${statusLine}<span class="badge ${isOn ? 'b-on' : 'b-red'}">${isOn ? '✅ 15-मि. ट्रिगर चालू' : '❌ ट्रिगर बंद'}</span></div></div>` +
      `<div class="alert ${pTot === 0 && isOn ? 'a-ok' : 'a-info'}" style="margin-top:0;">• <b>हर 15 मिनट स्मार्ट ट्रिगर + 2-मिनट ऑटो-रिज़्यूम:</b> रात 12:00 AM से सभी भर्तियों के मिनी मॉक एक के बाद एक तैयार होकर सुबह 7:00 बजे से पहले पब्लिश हो जाते हैं।<br>• <b>कोई टेस्ट बीच में रुके तो कल का इंतज़ार नहीं:</b> जहाँ रुका था ठीक वहीं से 2 मिनट बाद दोबारा चलकर <b>आज ही</b> पूरा पब्लिश होगा।</div>` +
      `<div class="flex">` +
        `<button type="button" class="btn btn-green" onclick="v169PublishTodayNow()">🚀 आज के सभी बचे टेस्ट अभी पब्लिश करें (${pTot})</button>` +
        `<button type="button" class="btn btn-purp" onclick="admSetupTriggers()">⏰ 15-मिनट ऑटो ट्रिगर चालू/रीसेट करें</button>` +
        `<button type="button" class="btn btn-amber" onclick="v16RunCleanAndSchedule()">🧹 अधूरे मॉक हटाएँ + घटना चक्र सिंक</button>` +
      `</div>`;
  }

  const _v169OrigAdm = window.renderAdminDashboard;
  if (typeof _v169OrigAdm === 'function') {
    window.renderAdminDashboard = function() { _v169OrigAdm(); renderV169AutoCard_(); };
  }
  if (typeof ADM_DATA !== 'undefined' && ADM_DATA) renderV169AutoCard_();
})();

// =========================================================================
// v16.10 DISTRACTION-FREE FULL-SCREEN EXAM MODE + HOME-ONLY BHARTI SWITCHER
// + ADMIN 1-CLICK OLD MOCK REPAIR & TOMORROW PRE-READY STATUS
// =========================================================================

(function() {
  function injectV1610Css_() {
    if ($('v1610ExamFocusCss')) return;
    const st = document.createElement('style');
    st.id = 'v1610ExamFocusCss';
    st.textContent =
      /* 1. DISTRACTION-FREE EXAM FOCUS MODE: ONLY question, DI data/figure, options, timer, palette & submit! */
      'body.ps1610-exam-focus{padding:0 !important;margin:0 !important;background:#f1f5f9 !important;}' +
      'body.ps1610-exam-focus header.hdr,' +
      'body.ps1610-exam-focus #ps16AppBar,' +
      'body.ps1610-exam-focus #ps16AppHome,' +
      'body.ps1610-exam-focus #ps16PillNav,' +
      'body.ps1610-exam-focus #ps16Drawer,' +
      'body.ps1610-exam-focus #ps16DrawerBg,' +
      'body.ps1610-exam-focus #studentTabsBar,' +
      'body.ps1610-exam-focus #studentPortalView > .card:first-child{display:none !important;}' +
      'body.ps1610-exam-focus .wrap{max-width:860px !important;margin:0 auto !important;padding:8px 8px 20px !important;}' +
      'body.ps1610-exam-focus #dailyHallCard, body.ps1610-exam-focus #cbtHallCard{margin:0 !important;border-radius:12px !important;min-height:calc(100dvh - 16px);}' +
      /* 2. Hide Switch Bharti card on Tests/Results tabs (Switch Bharti stays ONLY on Home tab!) */
      '#studentPortalView > .card:first-child.ps1610-home-only-hide{display:none !important;}' +
      /* 3. Clean Switch Bharti card inside Home tab */
      '#ps1610HomeSwitch{background:#fff;border:1.5px solid #bfdbfe;border-radius:14px;padding:11px 12px;margin-bottom:12px;box-shadow:0 4px 12px rgba(15,23,42,.05);}' +
      '.ps1610-sw-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;}' +
      '@media(max-width:460px){.ps1610-sw-grid{grid-template-columns:1fr;}}';
    document.head.appendChild(st);
  }

  function isExamRunningNow_() {
    const dh = $('dailyHallCard'), ch = $('cbtHallCard');
    return !!(
      (dh && !dh.classList.contains('hidden')) ||
      (ch && !ch.classList.contains('hidden'))
    );
  }

  function syncHomeSwitchBox_() {
    const home = $('ps16AppHome');
    if (!home) return;
    let box = $('ps1610HomeSwitch');
    if (!isStuIn()) {
      if (box) box.remove();
      return;
    }
    if (!box) {
      box = document.createElement('div');
      box.id = 'ps1610HomeSwitch';
    }
    const cfg = (PUB && PUB.bhartiConfig) || {}, bKeys = Object.keys(cfg);
    if (!bKeys.length) return;
    const curB = cfg[PROF.Bharti] ? PROF.Bharti : bKeys[0];
    const ps = (cfg[curB] && cfg[curB].posts) || [PROF.PostFolder];
    const curP = ps.indexOf(PROF.PostFolder) !== -1 ? PROF.PostFolder : ps[0];

    box.innerHTML =
      '<div class="between" style="margin-bottom:7px;">' +
        '<span style="font-size:12.5px;font-weight:800;color:#1e3a8a;">🔄 भर्ती व पोस्ट चुनें (Switch Exam)</span>' +
        '<span class="badge b-on" style="font-size:11px;">👤 ' + esc(PROF.Name || '') + '</span>' +
      '</div>' +
      '<div class="ps1610-sw-grid">' +
        '<div><label style="font-size:11px;margin-bottom:2px;">भर्ती (Bharti)</label><select id="ps1610_h_b" onchange="v1610HomeBhartiChange()">' +
          bKeys.map(k => `<option value="${k}" ${k===curB?'selected':''}>${esc(cfg[k].label || k)}</option>`).join('') +
        '</select></div>' +
        '<div><label style="font-size:11px;margin-bottom:2px;">पोस्ट (Post)</label><select id="ps1610_h_p" onchange="v1610HomePostChange()">' +
          ps.map(p => `<option value="${esc(p)}" ${p===curP?'selected':''}>${esc(p)}</option>`).join('') +
        '</select></div>' +
      '</div>';

    const grid = home.querySelector('.ps16-grid');
    if (grid && box.parentNode !== home) home.insertBefore(box, grid);
    else if (!grid && box.parentNode !== home) home.appendChild(box);
  }

  window.v1610HomeBhartiChange = function() {
    const nb = $('ps1610_h_b').value, cfg = (PUB && PUB.bhartiConfig) || {};
    const ps = (cfg[nb] && cfg[nb].posts) || [];
    if ($('ps1610_h_p')) $('ps1610_h_p').innerHTML = ps.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
    window.v1610HomePostChange();
  };

  window.v1610HomePostChange = function() {
    if (!PROF) return;
    const nb = $('ps1610_h_b').value, np = $('ps1610_h_p').value;
    if ($('sw_bharti')) $('sw_bharti').value = nb;
    if ($('sw_post')) {
      const cfg = (PUB && PUB.bhartiConfig) || {};
      $('sw_post').innerHTML = ((cfg[nb] && cfg[nb].posts) || []).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
      $('sw_post').value = np;
    }
    onSwitchPostChange();
  };

  function applyExamFocusAndHomeSwitch_() {
    injectV1610Css_();
    const inExam = isExamRunningNow_();
    document.body.classList.toggle('ps1610-exam-focus', inExam);

    const stuTopCard = document.querySelector('#studentPortalView > .card:first-child');
    if (stuTopCard) stuTopCard.classList.add('ps1610-home-only-hide');

    if (!inExam && psAppTab === 'home') syncHomeSwitchBox_();
    if (inExam) window.scrollTo({ top: 0, behavior: 'instant' });
  }

  const _v1610OrigSync = window.syncAppUi_;
  if (typeof _v1610OrigSync === 'function') {
    window.syncAppUi_ = function() { _v1610OrigSync(); applyExamFocusAndHomeSwitch_(); };
  }
  const _v1610OrigGrid = window.renderAppHomeGrid_;
  if (typeof _v1610OrigGrid === 'function') {
    window.renderAppHomeGrid_ = function() { _v1610OrigGrid(); applyExamFocusAndHomeSwitch_(); };
  }
  const _v1610OrigOpenDH = window.openDailyHall;
  if (typeof _v1610OrigOpenDH === 'function') {
    window.openDailyHall = function(res, subKey) { _v1610OrigOpenDH(res, subKey); applyExamFocusAndHomeSwitch_(); };
  }
  const _v1610OrigOpenFH = window.openFullHall_;
  if (typeof _v1610OrigOpenFH === 'function') {
    window.openFullHall_ = function(pl) { _v1610OrigOpenFH(pl); applyExamFocusAndHomeSwitch_(); };
  }
  const _v1610OrigSubD = window.submitDaily;
  if (typeof _v1610OrigSubD === 'function') {
    window.submitDaily = function() { _v1610OrigSubD(); applyExamFocusAndHomeSwitch_(); };
  }
  const _v1610OrigSubC = window.submitCBT;
  if (typeof _v1610OrigSubC === 'function') {
    window.submitCBT = async function() { await _v1610OrigSubC(); applyExamFocusAndHomeSwitch_(); };
  }

  // Admin 1-Click Repair Existing Broken Published Mocks + Tomorrow Pre-Ready Status
  window.v1610RepairOldMocks = async function(modeOpt) {
    const mode = modeOpt || 'SAFE';
    const isRebAll = mode === 'REBUILD_UNATTEMPTED_ALL';
    const msg = isRebAll
      ? '0-Attempt वाले सभी पुराने पब्लिश टेस्ट (जिन्हें किसी छात्र ने अभी तक नहीं दिया है) हटाकर नए 100% सिलेबस-फर्स्ट इंजन से दोबारा बनाएँ?\n(छात्रों द्वारा दिए जा चुके टेस्ट 100% सुरक्षित रहेंगे!)'
      : 'पहले से पब्लिश टेस्ट का सुरक्षित ऑडिट करें?\n• छात्रों द्वारा दिए जा चुके टेस्ट: खराब प्रश्नों पर BONUS + सभी छात्रों के स्कोर/रैंक ऑटो-अपडेट\n• 0-Attempt वाले खराब टेस्ट: हटाकर नए सिलेबस से दोबारा जनरेट';
    const ok = await (typeof window.psConfirm === 'function'
      ? window.psConfirm(msg, { okText: isRebAll ? '🔄 हाँ, 0-Attempt रीबिल्ड करें' : '🔧 हाँ, सुरक्षित सुधार करें', cancelText: 'रद्द करें' })
      : Promise.resolve(true));
    if (!ok) return;
    showLoader(true, isRebAll ? '0-Attempt वाले पुराने टेस्ट हटाकर नए सिलेबस से तैयार हो रहे हैं...' : 'पब्लिश टेस्ट का सुरक्षित ऑडिट, BONUS व स्कोर री-कैलकुलेट हो रहा है...');
    try {
      const r = await rpc('adminRepairBrokenMocksNow', ADM_PASS, mode);
      showLoader(false);
      if (!r || !r.ok) return alert('❌ ' + ((r && r.error) || 'रिपेयर असफल।'));
      alert(r.message);
      refreshAdminData();
    } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
  };

  function patchAdminV1610_() {
    const tc = $('admAutoTriggerCard');
    if (!tc || !ADM_DATA) return;
    const tmrwRem = Number(ADM_DATA.tomorrowPendingDaily || 0);
    const tmrwDt = ADM_DATA.tomorrowDate ? fmtDateIN_(ADM_DATA.tomorrowDate) : 'कल';
    const hdrFlex = tc.querySelector('.between .flex');
    if (hdrFlex && !$('v1610TmrwBadge')) {
      const sp = document.createElement('span');
      sp.id = 'v1610TmrwBadge';
      sp.className = tmrwRem === 0 ? 'badge b-on' : 'badge b-info';
      sp.textContent = tmrwRem === 0 ? `✅ कल (${tmrwDt}) के सभी प्री-रेडी` : `🕒 कल (${tmrwDt}) शेष: ${tmrwRem}`;
      hdrFlex.appendChild(sp);
    }
    const btnRow = tc.querySelector('.flex:last-child');
    if (btnRow && !$('v1610RepairBtn')) {
      const rb = document.createElement('button');
      rb.id = 'v1610RepairBtn';
      rb.type = 'button';
      rb.className = 'btn btn-blue';
      rb.textContent = '🔧 पब्लिश टेस्ट सुरक्षित सुधार (Bonus + स्कोर अपडेट)';
      rb.onclick = () => window.v1610RepairOldMocks('SAFE');
      btnRow.appendChild(rb);
    }
    if (btnRow && !$('v1714RebuildZeroBtn')) {
      const zCnt = (Array.isArray(ADM_DATA.dailyBanks) ? ADM_DATA.dailyBanks.filter(x => Number(x.attemptCount || 0) === 0).length : 0)
        + (Array.isArray(ADM_DATA.mocks) ? ADM_DATA.mocks.filter(x => Number(x.attemptCount || 0) === 0).length : 0);
      const zb = document.createElement('button');
      zb.id = 'v1714RebuildZeroBtn';
      zb.type = 'button';
      zb.className = 'btn btn-red';
      zb.textContent = `🔄 0-Attempt पब्लिश टेस्ट नए सिलेबस से रीबिल्ड (${zCnt})`;
      zb.onclick = () => window.v1610RepairOldMocks('REBUILD_UNATTEMPTED_ALL');
      btnRow.appendChild(zb);
    }
  }

  const _v1610OrigAdm = window.renderAdminDashboard;
  if (typeof _v1610OrigAdm === 'function') {
    window.renderAdminDashboard = function() { _v1610OrigAdm(); patchAdminV1610_(); };
  }

  setTimeout(() => { applyExamFocusAndHomeSwitch_(); patchAdminV1610_(); }, 250);
})();

// =========================================================================
// v16.13 HOME PAGE "PDF" FOLDER (VISIBLE BOTH BEFORE & AFTER LOGIN!)
// 5 Sub-Folders (1 Month / 3 Months / 6 Months / 2 Years / 2+ Years)
// Separate Hindi & English PDFs + In-App Viewer + Direct Download + Admin PDF Manager
// =========================================================================

(function() {
  const PDF_FOLDERS = [
    { key: '1M',      ic: '📅', bg: '#eff6ff', title: 'पिछले 1 माह की PDF',       sub: 'Last 1 Month Current Affairs' },
    { key: '3M',      ic: '📆', bg: '#ecfdf5', title: 'पिछले 3 महीनों की PDF',    sub: 'Last 3 Months Current Affairs' },
    { key: '6M',      ic: '📘', bg: '#fef3c7', title: 'पिछले 6 माह की PDF',       sub: 'Last 6 Months Current Affairs' },
    { key: '2Y',      ic: '📚', bg: '#f3e8ff', title: 'पिछले 2 वर्ष की PDF',       sub: 'Last 2 Years Current Affairs' },
    { key: '2Y_PLUS', ic: '🗂️', bg: '#fee2e2', title: '2 वर्ष से अधिक की PDF',    sub: 'More Than 2 Years (Hindi & English)' }
  ];

  let PDF_LIST = [];
  let PDF_LOADED = false;
  let PDF_ACTIVE_FOLDER = '';
  let PDF_ACTIVE_LANG = 'ALL'; // ALL | HI | EN

  function injectV1613Css_() {
    if ($('v1613PdfCss')) return;
    const st = document.createElement('style');
    st.id = 'v1613PdfCss';
    st.textContent =
      '.ps1613-pdf-tile{border:1.5px solid #93c5fd !important;background:linear-gradient(145deg,#ffffff,#eff6ff) !important;}' +
      '.ps1613-fgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-top:8px;}' +
      '.ps1613-fcard{background:#fff;border:1.5px solid #cbd5e1;border-radius:12px;padding:12px;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:5px;transition:transform .12s,border-color .12s;}' +
      '.ps1613-fcard:hover{border-color:#1d4ed8;transform:translateY(-2px);}' +
      '.ps1613-lang-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0;}' +
      '.ps1613-ltab{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:99px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;}' +
      '.ps1613-ltab.act{background:#1d4ed8;color:#fff;border-color:#1d4ed8;}' +
      '.ps1613-prow{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;margin-bottom:8px;}' +
      '.ps1613-viewer-frame{width:100%;height:70vh;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc;}' +
      '.modal-box.ps1613-wide{max-width:740px !important;}';
    document.head.appendChild(st);
  }

  function syncPdfListFromState_() {
    if (Array.isArray(window.__RN_PDF_LIST)) { PDF_LIST = window.__RN_PDF_LIST; PDF_LOADED = true; }
    else if (PUB && Array.isArray(PUB.pdfLibrary)) { PDF_LIST = PUB.pdfLibrary; PDF_LOADED = true; window.__RN_PDF_LIST = PDF_LIST; }
  }

  async function ensurePdfListLoaded_(force) {
    syncPdfListFromState_();
    if (PDF_LOADED && !force) return PDF_LIST;
    try {
      if (!force && window.__RN_PDF_INFLIGHT) {
        const shared = await window.__RN_PDF_INFLIGHT;
        if (Array.isArray(shared)) { PDF_LIST = shared; PDF_LOADED = true; return PDF_LIST; }
      }
      const p = rpc('getPdfLibrary', '', '').then(r => {
        if (r && r.ok && Array.isArray(r.pdfs)) {
          window.__RN_PDF_LIST = r.pdfs;
          if (PUB) { PUB.pdfLibrary = r.pdfs; savePub(PUB); }
          return r.pdfs;
        }
        return null;
      }).finally(() => { if (window.__RN_PDF_INFLIGHT === p) window.__RN_PDF_INFLIGHT = null; });
      window.__RN_PDF_INFLIGHT = p;
      const got = await p;
      if (Array.isArray(got)) { PDF_LIST = got; PDF_LOADED = true; }
    } catch (e) {}
    return PDF_LIST;
  }

  function countFor_(fKey, langOpt) {
    return (PDF_LIST || []).filter(p => p.FolderKey === fKey && (!langOpt || p.Lang === langOpt)).length;
  }

  // --- 1. HOME PAGE "PDF" TILE + DRAWER BUTTON (VISIBLE BOTH BEFORE & AFTER LOGIN!) ---
  function mountPdfTileAndDrawer_() {
    injectV1613Css_();
    syncPdfListFromState_();
    const totalPdf = (PDF_LIST || []).length;
    const allowCA = !isStuIn() || (typeof curPostHasCA_ === 'function' ? curPostHasCA_() : true);

    const homeGrid = document.querySelector('#ps16AppHome .ps16-grid');
    if (homeGrid) {
      let tile = $('ps1613HomePdfTile');
      if (!allowCA) {
        if (tile) tile.remove();
      } else {
        if (!tile) {
          tile = document.createElement('div');
          tile.id = 'ps1613HomePdfTile';
          tile.className = 'ps16-tile ps1613-pdf-tile';
          tile.onclick = () => window.v1613OpenPdfExplorer('');
          const refTile = homeGrid.children[3] || null;
          if (refTile) homeGrid.insertBefore(tile, refTile);
          else homeGrid.appendChild(tile);
        }
        tile.innerHTML =
          '<div class="ps16-tile-ic" style="background:#dbeafe;">📄</div>' +
          '<div class="ps16-tile-lbl">PDF फ़ोल्डर</div>' +
          '<div class="ps16-tile-sub">' + (totalPdf ? (totalPdf + ' CA PDFs (HI/EN)') : '1M • 3M • 6M • 2Y+') + '</div>';
      }
    }

    const dr = $('ps16Drawer');
    if (dr) {
      let btn = $('ps1613DrPdfBtn');
      if (!btn) {
        btn = document.createElement('button');
        btn.id = 'ps1613DrPdfBtn';
        btn.type = 'button';
        btn.className = 'ps16-dr-item';
        btn.onclick = () => { if (typeof ps16DrawerToggle === 'function') ps16DrawerToggle(false); window.v1613OpenPdfExplorer(''); };
        btn.innerHTML = '📄 PDF फ़ोल्डर (Current Affairs)';
        const caDr = dr.querySelector('button[onclick*="\'ca\'"]');
        if (caDr) dr.insertBefore(btn, caDr.nextSibling);
        else dr.appendChild(btn);
      }
      btn.style.display = allowCA ? '' : 'none';
    }

    const pubHome = $('publicHomeView');
    if (pubHome && !$('ps1613PubPdfCard')) {
      const card = document.createElement('div');
      card.id = 'ps1613PubPdfCard';
      card.className = 'card';
      card.style.background = 'linear-gradient(135deg,#eff6ff,#f8fafc)';
      card.style.borderColor = '#93c5fd';
      card.innerHTML =
        '<div class="between">' +
          '<div><h3 style="color:var(--navy);margin-bottom:4px;">📄 PDF फ़ोल्डर — करंट अफेयर्स (हिंदी व English अलग-अलग)</h3>' +
          '<p style="font-size:13px;color:var(--gray);">पिछले 1 माह, 3 माह, 6 माह, 2 वर्ष व 2 वर्ष से अधिक की सभी करंट अफेयर्स PDF निःशुल्क पढ़ें व डाउनलोड करें।</p></div>' +
          '<button type="button" class="btn btn-blue" onclick="v1613OpenPdfExplorer(\'\')">📁 PDF फ़ोल्डर खोलें</button>' +
        '</div>';
      const firstCard = pubHome.querySelector('.card:not(.hero)');
      if (firstCard) pubHome.insertBefore(card, firstCard);
      else pubHome.appendChild(card);
    }
  }

  // --- 2. PUBLIC & STUDENT PDF FOLDER EXPLORER MODAL (5 SUB-FOLDERS + HI/EN SEPARATE + IN-APP VIEWER) ---
  window.v1613OpenPdfExplorer = async function(folderKey) {
    injectV1613Css_();
    PDF_ACTIVE_FOLDER = folderKey || '';
    PDF_ACTIVE_LANG = 'ALL';
    if (!PDF_LOADED) {
      showLoader(true);
      await ensurePdfListLoaded_(true);
      showLoader(false);
    }
    renderPdfExplorerModal_();
  };

  window.v1613SetPdfLang = function(lang) {
    PDF_ACTIVE_LANG = lang || 'ALL';
    renderPdfExplorerModal_();
  };

  window.v1613PreviewPdf = function(pdfId) {
    const p = (PDF_LIST || []).find(x => x.PdfId === pdfId);
    if (!p) return;
    const prevUrl = p.PreviewUrl || `https://drive.google.com/file/d/${p.DriveFileId}/preview`;
    const dlUrl = p.DownloadUrl || `https://drive.google.com/uc?export=download&id=${p.DriveFileId}`;
    openModal(
      '<div class="between mb">' +
        '<div><h3 style="color:var(--navy);font-size:15px;">📄 ' + esc(p.Title) + '</h3><small style="color:#475569;">' + esc(p.PeriodLabel || '') + ' • ' + (p.Lang === 'EN' ? '🇬🇧 English' : '🇮🇳 हिंदी') + '</small></div>' +
        '<div class="flex"><button type="button" class="btn btn-out btn-sm" onclick="v1613OpenPdfExplorer(\'' + escJs(p.FolderKey) + '\')">⬅️ वापस</button><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>' +
      '</div>' +
      '<iframe class="ps1613-viewer-frame" src="' + esc(prevUrl) + '" allow="autoplay"></iframe>' +
      '<div class="between mt">' +
        '<a href="' + esc(prevUrl) + '" target="_blank" rel="noopener" class="btn btn-out btn-sm" style="text-decoration:none;">🔗 नई विंडो में खोलें</a>' +
        '<a href="' + esc(dlUrl) + '" target="_blank" rel="noopener" class="btn btn-green btn-sm" style="text-decoration:none;">📥 PDF डाउनलोड करें</a>' +
      '</div>'
    );
    if ($('modalBox')) $('modalBox').classList.add('ps1613-wide');
  };

  function renderPdfExplorerModal_() {
    let bodyHtml = '';
    if (!PDF_ACTIVE_FOLDER) {
      const cards = PDF_FOLDERS.map(f => {
        const tot = countFor_(f.key, ''), hiC = countFor_(f.key, 'HI'), enC = countFor_(f.key, 'EN');
        return `<button type="button" class="ps1613-fcard" onclick="v1613OpenPdfExplorer('${f.key}')">
          <div class="between"><span style="font-size:24px;background:${f.bg};padding:6px 9px;border-radius:10px;">${f.ic}</span><span class="badge b-info">${tot} PDF</span></div>
          <b style="font-size:13.5px;color:#0f172a;margin-top:4px;">${esc(f.title)}</b>
          <span style="font-size:11px;color:#64748b;">${esc(f.sub)}</span>
          <div class="flex" style="gap:4px;margin-top:4px;"><span class="badge b-on">🇮🇳 हिंदी: ${hiC}</span><span class="badge b-warn">🇬🇧 EN: ${enC}</span></div>
        </button>`;
      }).join('');
      bodyHtml =
        '<div class="between mb"><h3 style="color:var(--navy);">📁 PDF फ़ोल्डर (Current Affairs)</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>' +
        '<div class="alert a-info" style="margin-top:0;">अपनी आवश्यकता के अनुसार समय-अवधि का फ़ोल्डर चुनें — हर फ़ोल्डर के अंदर <b>हिंदी PDF</b> और <b>English PDF</b> अलग-अलग मिलेंगी।</div>' +
        '<div class="ps1613-fgrid">' + cards + '</div>';
    } else {
      const fMeta = PDF_FOLDERS.find(x => x.key === PDF_ACTIVE_FOLDER) || PDF_FOLDERS[0];
      const allInF = (PDF_LIST || []).filter(p => p.FolderKey === fMeta.key);
      const hiCnt = allInF.filter(p => p.Lang === 'HI').length;
      const enCnt = allInF.filter(p => p.Lang === 'EN').length;
      const shown = PDF_ACTIVE_LANG === 'ALL' ? allInF : allInF.filter(p => p.Lang === PDF_ACTIVE_LANG);

      const tabs =
        `<div class="ps1613-lang-tabs">` +
          `<button type="button" class="ps1613-ltab ${PDF_ACTIVE_LANG==='ALL'?'act':''}" onclick="v1613SetPdfLang('ALL')">📋 सभी (${allInF.length})</button>` +
          `<button type="button" class="ps1613-ltab ${PDF_ACTIVE_LANG==='HI'?'act':''}" onclick="v1613SetPdfLang('HI')">🇮🇳 केवल हिंदी PDF (${hiCnt})</button>` +
          `<button type="button" class="ps1613-ltab ${PDF_ACTIVE_LANG==='EN'?'act':''}" onclick="v1613SetPdfLang('EN')">🇬🇧 Only English PDF (${enCnt})</button>` +
        `</div>`;

      const rowsHtml = shown.length
        ? shown.map(p => {
            const dlUrl = p.DownloadUrl || `https://drive.google.com/uc?export=download&id=${p.DriveFileId}`;
            const lBadge = p.Lang === 'EN' ? '<span class="badge b-warn">🇬🇧 English</span>' : '<span class="badge b-on">🇮🇳 हिंदी</span>';
            return `<div class="ps1613-prow">
              <div style="flex:1;min-width:190px;">
                <div style="font-weight:800;font-size:13.5px;color:#0f172a;">📄 ${esc(p.Title)} ${lBadge}</div>
                <div style="font-size:11.5px;color:#475569;margin-top:2px;">${esc(p.PeriodLabel || '')} • ${esc((p.CreatedAt || '').slice(0, 10))}</div>
              </div>
              <div class="flex">
                <button type="button" class="btn btn-blue btn-sm" onclick="v1613PreviewPdf('${escJs(p.PdfId)}')">👁️ पढ़ें</button>
                <a href="${esc(dlUrl)}" target="_blank" rel="noopener" class="btn btn-green btn-sm" style="text-decoration:none;">📥 डाउनलोड</a>
              </div>
            </div>`;
          }).join('')
        : `<div class="alert a-info">इस फ़ोल्डर में अभी ${PDF_ACTIVE_LANG==='HI'?'हिंदी':(PDF_ACTIVE_LANG==='EN'?'English':'कोई')} PDF अपलोड नहीं है — जल्द ही उपलब्ध होगी।</div>`;

      bodyHtml =
        '<div class="between mb">' +
          '<div class="flex"><button type="button" class="btn btn-out btn-sm" onclick="v1613OpenPdfExplorer(\'\')">⬅️ सभी PDF फ़ोल्डर</button><h3 style="color:var(--navy);font-size:15px;">' + fMeta.ic + ' ' + esc(fMeta.title) + '</h3></div>' +
          '<button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button>' +
        '</div>' +
        tabs +
        '<div style="max-height:60vh;overflow-y:auto;">' + rowsHtml + '</div>';
    }

    openModal(bodyHtml);
    if ($('modalBox')) $('modalBox').classList.add('ps1613-wide');
  }

  const _v1613OrigCloseM = window.closeModal;
  if (typeof _v1613OrigCloseM === 'function') {
    window.closeModal = function() {
      if ($('modalBox')) $('modalBox').classList.remove('ps1613-wide');
      _v1613OrigCloseM();
    };
  }

  // --- 3. ADMIN PANEL: 1-CLICK AI PDF GENERATOR + MANUAL UPLOAD + DELETE ---
  window.v1613AdmGenPdf = async function() {
    const fk = $('v1613_af').value, lg = $('v1613_al').value, ttl = ($('v1613_at').value || '').trim();
    const langs = lg === 'BOTH' ? ['HI', 'EN'] : [lg];
    const msgs = [];
    for (let i = 0; i < langs.length; i++) {
      const curL = langs[i];
      showLoader(true, `AI द्वारा ${curL === 'EN' ? 'English' : 'हिंदी'} PDF (${fk}) तैयार की जा रही है (${i + 1}/${langs.length})...`);
      try {
        const r = await rpc('adminGenerateCaPdf', ADM_PASS, fk, curL, ttl);
        msgs.push(r && r.ok ? r.message : ('❌ ' + ((r && r.error) || 'त्रुटि')));
      } catch (e) { msgs.push('❌ ' + (e.message || e)); }
      if (i < langs.length - 1) await sleep(1200);
    }
    showLoader(false);
    $('v1613_at').value = '';
    alert(msgs.join('\n\n'));
    PDF_LOADED = false;
    refreshAdminData();
  };

  window.v1613AdmUploadPdf = async function() {
    const fEl = $('v1613_ufile'), f = fEl && fEl.files ? fEl.files[0] : null;
    if (!f) return alert('कृपया PDF फाइल चुनें।');
    if (f.size > 15 * 1024 * 1024) return alert('PDF 15 MB से कम होनी चाहिए।');
    const fk = $('v1613_af').value, lg = $('v1613_al').value === 'EN' ? 'EN' : 'HI', ttl = ($('v1613_at').value || '').trim();
    showLoader(true, `"${f.name}" अपलोड हो रही है...`);
    try {
      const b64 = await readDataUrl_(f);
      const r = await rpc('adminUploadCaPdf', ADM_PASS, fk, lg, ttl, f.name, b64);
      showLoader(false);
      if (!r || !r.ok) return alert('❌ ' + ((r && r.error) || 'अपलोड असफल।'));
      fEl.value = ''; $('v1613_at').value = '';
      alert(r.message);
      PDF_LOADED = false;
      refreshAdminData();
    } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
  };

  window.v1613AdmDelPdf = async function(pdfId, title) {
    const ok = await (typeof window.psConfirm === 'function'
      ? window.psConfirm(`क्या आप "${title || ''}" PDF को हटाना चाहते हैं?`, { okText: '🗑️ हाँ, हटाएँ', cancelText: 'रद्द करें', danger: true })
      : Promise.resolve(true));
    if (!ok) return;
    const r = await admCall('PDF हटाई जा रही है...', 'adminDeleteCaPdf', ADM_PASS, pdfId);
    if (r && r.ok) { PDF_LOADED = false; refreshAdminData(); }
  };

  function renderAdminPdfManager_() {
    const tab = $('atab-records');
    if (!tab || !ADM_DATA) return;
    let card = $('v1613AdmPdfCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'v1613AdmPdfCard';
      card.className = 'card';
      card.style.borderColor = '#93c5fd';
      tab.insertBefore(card, tab.firstChild);
    }
    const list = Array.isArray(ADM_DATA.pdfLibrary) ? ADM_DATA.pdfLibrary : [];
    PDF_LIST = list; PDF_LOADED = true; window.__RN_PDF_LIST = PDF_LIST;
    const fOpts = PDF_FOLDERS.map(f => `<option value="${f.key}">${esc(f.title)} (${f.key})</option>`).join('');
    const rows = list.map(p => {
      const fObj = PDF_FOLDERS.find(x => x.key === p.FolderKey);
      const lB = p.Lang === 'EN' ? '<span class="badge b-warn">English</span>' : '<span class="badge b-on">हिंदी</span>';
      return `<tr>
        <td><b>${esc(p.Title)}</b><br><small>${esc(p.PeriodLabel || '')}</small></td>
        <td>${esc(fObj ? fObj.title : p.FolderKey)}</td>
        <td>${lB}</td>
        <td><div class="flex"><a href="${esc(p.PreviewUrl)}" target="_blank" class="btn btn-out btn-sm" style="text-decoration:none;">👁️</a><button type="button" class="btn btn-red btn-sm" onclick="v1613AdmDelPdf('${escJs(p.PdfId)}','${escJs(p.Title)}')">🗑️</button></div></td>
      </tr>`;
    });

    card.innerHTML =
      '<h3 class="mb">📄 करंट अफेयर्स PDF फ़ोल्डर मैनेजर (1M / 3M / 6M / 2Y / 2Y+ | हिंदी व English अलग)</h3>' +
      '<div class="alert a-info" style="margin-top:0;">यहाँ बनाई या अपलोड की गई PDF होम पेज के <b>📄 PDF फ़ोल्डर</b> में लॉगिन से पहले और बाद दोनों जगह दिखेंगी।</div>' +
      '<div class="grid g3">' +
        '<div><label>PDF फ़ोल्डर चुनें</label><select id="v1613_af">' + fOpts + '</select></div>' +
        '<div><label>भाषा चुनें (हिंदी / English अलग)</label><select id="v1613_al"><option value="BOTH">🇮🇳 हिंदी + 🇬🇧 English (दोनों अलग PDF बनाएँ)</option><option value="HI">🇮🇳 केवल हिंदी PDF</option><option value="EN">🇬🇧 केवल English PDF</option></select></div>' +
        '<div><label>PDF शीर्षक (वैकल्पिक)</label><input id="v1613_at" placeholder="खाली छोड़ने पर ऑटो शीर्षक बनेगा"></div>' +
      '</div>' +
      '<div class="flex mt mb">' +
        '<button type="button" class="btn btn-green" onclick="v1613AdmGenPdf()">🤖 AI से PDF बनाएँ व पब्लिश करें</button>' +
        '<input id="v1613_ufile" type="file" accept="application/pdf" style="max-width:250px;">' +
        '<button type="button" class="btn btn-blue" onclick="v1613AdmUploadPdf()">📤 अपनी PDF अपलोड करें</button>' +
      '</div>' +
      tbl(['शीर्षक / अवधि', 'फ़ोल्डर', 'भाषा', 'कार्रवाई'], rows, 'अभी कोई PDF नहीं है — ऊपर से 1 क्लिक में AI PDF बनाएँ या अपनी PDF अपलोड करें।');
  }

  const _v1613OrigGrid = window.renderAppHomeGrid_;
  if (typeof _v1613OrigGrid === 'function') {
    window.renderAppHomeGrid_ = function() { _v1613OrigGrid(); mountPdfTileAndDrawer_(); };
  }
  const _v1613OrigPub = window.renderPublicHome;
  if (typeof _v1613OrigPub === 'function') {
    window.renderPublicHome = function() { _v1613OrigPub(); mountPdfTileAndDrawer_(); };
  }
  const _v1613OrigSync = window.applySync;
  if (typeof _v1613OrigSync === 'function') {
    window.applySync = function(res, pw) {
      if (res && Array.isArray(res.pdfLibrary)) { PDF_LIST = res.pdfLibrary; PDF_LOADED = true; window.__RN_PDF_LIST = PDF_LIST; }
      _v1613OrigSync(res, pw);
      mountPdfTileAndDrawer_();
    };
  }
  const _v1613OrigAdm = window.renderAdminDashboard;
  if (typeof _v1613OrigAdm === 'function') {
    window.renderAdminDashboard = function() { _v1613OrigAdm(); renderAdminPdfManager_(); };
  }

  setTimeout(() => {
    mountPdfTileAndDrawer_();
    if (!PDF_LOADED) ensurePdfListLoaded_(false).then(mountPdfTileAndDrawer_);
    if (typeof ADM_DATA !== 'undefined' && ADM_DATA) renderAdminPdfManager_();
  }, 450);
})();

(function() {
  function injectV1614Css_() {
    if ($('v1614PdfFullCss')) return;
    const st = document.createElement('style');
    st.id = 'v1614PdfFullCss';
    st.textContent =
      /* 1. Raise #modalBg ABOVE #ps16AppBar (920) & #ps16PillNav (930) so NO popup is ever overlapped! */
      '.modal-bg{z-index:1200 !important;}' +
      '.loader-bg{z-index:2900 !important;}' +
      /* 2. Dedicated 100% Full-Screen PDF Overlay (zero conflict with #modalBg -> smooth step-by-step Back!) */
      '#ps1614PdfOverlay{position:fixed;inset:0;width:100vw;height:100dvh;z-index:2500;background:#f4f7fb;display:none;flex-direction:column;overflow:hidden;}' +
      '#ps1614PdfOverlay.open{display:flex !important;}' +
      'body.ps1614-pdf-open{overflow:hidden !important;}' +
      'body.ps1614-pdf-open #ps16AppBar,' +
      'body.ps1614-pdf-open #ps16PillNav,' +
      'body.ps1614-pdf-open #ps16Drawer,' +
      'body.ps1614-pdf-open #ps16DrawerBg,' +
      'body.ps1614-pdf-open header.hdr{display:none !important;}' +
      '.ps1614-bar{flex-shrink:0;background:linear-gradient(135deg,#0f172a,#1e3a8a);color:#fff;padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;box-shadow:0 2px 8px rgba(0,0,0,.22);}' +
      '.ps1614-bar-title{flex:1;min-width:0;font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.ps1614-bar-sub{font-size:11px;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.ps1614-body{flex:1;overflow-y:auto;padding:12px;max-width:860px;width:100%;margin:0 auto;}' +
      '.ps1614-reader-wrap{flex:1;width:100%;height:100%;display:flex;flex-direction:column;background:#1e293b;overflow:hidden;}' +
      '.ps1614-reader-frame{flex:1;width:100%;height:100%;border:none;background:#ffffff;display:block;}' +
      '.ps1614-btn{border:none;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;text-decoration:none;}' +
      '.ps1614-btn-light{background:rgba(255,255,255,.16);color:#fff;}' +
      '.ps1614-btn-green{background:#16a34a;color:#fff;}' +
      '.ps1614-fgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-top:8px;}' +
      '.ps1614-fcard{position:relative;overflow:hidden;background:linear-gradient(155deg,#ffffff 0%,#f0f7ff 68%,#e0edff 100%);border:1.5px solid #93c5fd;border-radius:4px 15px 15px 15px;padding:18px 12px 12px;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:5px;transition:transform .15s,border-color .15s,box-shadow .15s;box-shadow:0 4px 12px rgba(30,58,138,.07);}' +'.ps1614-fcard::before{content:"";position:absolute;top:0;left:0;width:46%;height:5px;background:linear-gradient(90deg,#1565c0,#2563eb,#38bdf8);border-radius:0 0 8px 0;}' +'.ps1614-fcard::after{content:"";position:absolute;right:-8px;bottom:-8px;width:62px;height:62px;background:url(./ranknagar-192.png) center/contain no-repeat;opacity:.10;pointer-events:none;border-radius:50%;}' +
      '.ps1614-fcard:hover{border-color:#1d4ed8;transform:translateY(-2px);}' +
      '.ps1614-prow{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:11px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;margin-bottom:9px;box-shadow:0 1px 4px rgba(15,23,42,.04);}' +
      '.ps1614-date-tag{display:inline-block;background:#e0e7ff;color:#1e3a8a;font-size:11px;font-weight:800;padding:2px 7px;border-radius:6px;margin-right:4px;}';
    document.head.appendChild(st);
  }

  injectV1614Css_();
})();

// =========================================================================
// v16.15 DAILY DATE-WISE SUB-FOLDERS (3 PDFs: HI + EN + BILINGUAL)
// + BILINGUAL TAB ON ALL PERIOD FOLDERS + ADMIN SAMPLE PDF BUTTON + STRICT CA CLEANUP
// =========================================================================

(function() {
  const PDF_FOLDERS_15 = [
    { key: 'DAILY',   ic: '📰', bg: '#dbeafe', title: 'दैनिक करंट अफेयर्स PDF',    sub: 'Date-Wise (HI + EN + द्विभाषी + ⚡ वन-लाइनर)' },
    { key: '1M',      ic: '📅', bg: '#eff6ff', title: 'पिछले 1 माह की PDF',        sub: 'मासिक संकलन (HI + EN + द्विभाषी + वन-लाइनर)' },
    { key: '3M',      ic: '📆', bg: '#ecfdf5', title: 'पिछले 3 महीनों की PDF',     sub: 'त्रैमासिक संकलन (HI + EN + द्विभाषी + वन-लाइनर)' },
    { key: '6M',      ic: '📘', bg: '#fef3c7', title: 'पिछले 6 माह की PDF',        sub: 'अर्धवार्षिक संकलन (HI + EN + द्विभाषी + वन-लाइनर)' },
    { key: '1Y',      ic: '📙', bg: '#ffedd5', title: 'पिछले 1 वर्ष की PDF',       sub: 'वार्षिक संकलन (HI + EN + द्विभाषी + वन-लाइनर)' },
    { key: '2Y',      ic: '📚', bg: '#f3e8ff', title: 'पिछले 2 वर्ष की PDF',       sub: '2 वर्षीय संकलन (HI + EN + द्विभाषी + वन-लाइनर)' },
    { key: '2Y_PLUS', ic: '🗂️', bg: '#fee2e2', title: '2 वर्ष से अधिक की PDF',     sub: 'पुराना संग्रह (HI + EN + द्विभाषी + वन-लाइनर)' }
  ];

  let PDF_LIST = [];
  let PDF_LOADED = false;
  let PDF_STEP = '';     // '' | 'root' | 'folder' | 'date_group' | 'viewer'
  let PDF_FOLDER = '';
  let PDF_GROUP = '';
  let PDF_LANG = 'ALL';  // 'ALL' | 'HI' | 'EN' | 'BI'
  let PDF_VIEW_ID = '';
  let PDF_DEPTH = 0;
  let PDF_IN_POP = false;
  let PDF_SKIP_POP = false;

  const basePath_ = () => location.pathname + location.search;
  const langLabel_ = lg => lg === 'OL' ? '⚡ वन-लाइनर स्पेशल (HI + EN)' : (lg === 'BI' ? '🌐 द्विभाषी (HI + EN)' : (lg === 'EN' ? '🇬🇧 English' : '🇮🇳 हिंदी'));
  const langBadge_ = lg => lg === 'OL'
    ? '<span class="badge b-red">⚡ वन-लाइनर</span>'
    : (lg === 'BI'
        ? '<span class="badge b-info">🌐 द्विभाषी (HI+EN)</span>'
        : (lg === 'EN' ? '<span class="badge b-warn">🇬🇧 English</span>' : '<span class="badge b-on">🇮🇳 हिंदी</span>'));

  function syncList_() {
    if (Array.isArray(window.__RN_PDF_LIST)) { PDF_LIST = window.__RN_PDF_LIST; PDF_LOADED = true; }
    else if (PUB && Array.isArray(PUB.pdfLibrary)) { PDF_LIST = PUB.pdfLibrary; PDF_LOADED = true; window.__RN_PDF_LIST = PDF_LIST; }
  }

  async function ensureLoaded_(force) {
    syncList_();
    if (PDF_LOADED && !force) return PDF_LIST;
    try {
      if (!force && window.__RN_PDF_INFLIGHT) {
        const shared = await window.__RN_PDF_INFLIGHT;
        if (Array.isArray(shared)) { PDF_LIST = shared; PDF_LOADED = true; return PDF_LIST; }
      }
      const p = rpc('getPdfLibrary', '', '').then(r => {
        if (r && r.ok && Array.isArray(r.pdfs)) {
          window.__RN_PDF_LIST = r.pdfs;
          if (PUB) { PUB.pdfLibrary = r.pdfs; savePub(PUB); }
          return r.pdfs;
        }
        return null;
      }).finally(() => { if (window.__RN_PDF_INFLIGHT === p) window.__RN_PDF_INFLIGHT = null; });
      window.__RN_PDF_INFLIGHT = p;
      const got = await p;
      if (Array.isArray(got)) { PDF_LIST = got; PDF_LOADED = true; }
    } catch (e) {}
    return PDF_LIST;
  }

  function ensureOverlayEl_() {
    let el = $('ps1614PdfOverlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ps1614PdfOverlay';
      el.className = 'no-print';
      document.body.appendChild(el);
    }
    return el;
  }

  function pushPdfState_(step, folderKey, groupKey, pdfId) {
    if (PDF_IN_POP) return;
    PDF_DEPTH++;
    try {
      history.pushState({
        psNav: 1, psPdf15: 1,
        view: isAdmOpen() ? 'admin' : (isStuIn() ? 'student' : 'public'),
        appTab: (typeof psAppTab !== 'undefined' ? psAppTab : 'home'),
        stuTab: 'daily',
        step, folderKey: folderKey || '', groupKey: groupKey || '', pdfId: pdfId || '', depth: PDF_DEPTH
      }, '', basePath_());
    } catch (e) {}
  }

  function hideOverlayLocal_() {
    const el = $('ps1614PdfOverlay');
    if (el) { el.classList.remove('open'); el.innerHTML = ''; }
    document.body.classList.remove('ps1614-pdf-open');
    PDF_STEP = ''; PDF_FOLDER = ''; PDF_GROUP = ''; PDF_VIEW_ID = '';
  }

  window.v1614CloseAllPdf = function() {
    const d = PDF_DEPTH;
    PDF_DEPTH = 0;
    hideOverlayLocal_();
    if (d > 0) {
      PDF_SKIP_POP = true;
      try { history.go(-d); } catch (e) { PDF_SKIP_POP = false; }
      setTimeout(() => { PDF_SKIP_POP = false; }, 500);
    }
  };

  window.v1614StepBack = function() {
    if (PDF_DEPTH > 0) { history.back(); return; }
    if (PDF_STEP === 'viewer') { PDF_STEP = (PDF_FOLDER === 'DAILY' && PDF_GROUP) ? 'date_group' : 'folder'; renderOverlay15_(); }
    else if (PDF_STEP === 'date_group') { PDF_STEP = 'folder'; PDF_GROUP = ''; renderOverlay15_(); }
    else if (PDF_STEP === 'folder') { PDF_STEP = 'root'; PDF_FOLDER = ''; renderOverlay15_(); }
    else hideOverlayLocal_();
  };

  function pdfRowHtml_(p) {
    const dlUrl = p.DownloadUrl || `https://drive.google.com/uc?export=download&id=${p.DriveFileId}`;
    const dtLbl = typeof fmtDateIN_ === 'function' ? fmtDateIN_(p.DateKey || p.CreatedAt) : String(p.DateKey || '').slice(0, 10);
    return `<div class="ps1614-prow">
      <div style="flex:1;min-width:190px;">
        <div style="font-weight:800;font-size:13.5px;color:#0f172a;">📄 ${esc(p.Title)} ${langBadge_(p.Lang)}</div>
        <div style="font-size:11.5px;color:#475569;margin-top:3px;"><span class="ps1614-date-tag">📅 ${esc(dtLbl)}</span> ${esc(p.PeriodLabel || '')}</div>
      </div>
      <div class="flex">
        <button type="button" class="btn btn-blue btn-sm" onclick="v1613PreviewPdf('${escJs(p.PdfId)}')">👁️ फुल स्क्रीन पढ़ें</button>
        <a href="${esc(dlUrl)}" target="_blank" rel="noopener" class="btn btn-green btn-sm" style="text-decoration:none;">📥 डाउनलोड</a>
      </div>
    </div>`;
  }

  function renderOverlay15_() {
    const el = ensureOverlayEl_();
    if (!PDF_STEP) { hideOverlayLocal_(); return; }
    document.body.classList.add('ps1614-pdf-open');
    el.classList.add('open');

    // LEVEL 4: 100% FULL-SCREEN PDF READER
    if (PDF_STEP === 'viewer') {
      const p = (PDF_LIST || []).find(x => x.PdfId === PDF_VIEW_ID);
      if (!p) { PDF_STEP = PDF_GROUP ? 'date_group' : (PDF_FOLDER ? 'folder' : 'root'); renderOverlay15_(); return; }
      const prevUrl = p.PreviewUrl || `https://drive.google.com/file/d/${p.DriveFileId}/preview`;
      const dlUrl = p.DownloadUrl || `https://drive.google.com/uc?export=download&id=${p.DriveFileId}`;
      el.innerHTML =
        '<div class="ps1614-bar">' +
          '<button type="button" class="ps1614-btn ps1614-btn-light" onclick="v1614StepBack()">⬅️ वापस</button>' +
          '<div style="flex:1;min-width:0;">' +
            '<div class="ps1614-bar-title">📄 ' + esc(p.Title) + '</div>' +
            '<div class="ps1614-bar-sub">' + esc(p.PeriodLabel || '') + ' • ' + langLabel_(p.Lang) + '</div>' +
          '</div>' +
          '<a href="' + esc(dlUrl) + '" target="_blank" rel="noopener" class="ps1614-btn ps1614-btn-green">📥 डाउनलोड</a>' +
          '<button type="button" class="ps1614-btn ps1614-btn-light" onclick="v1614CloseAllPdf()">✕</button>' +
        '</div>' +
        '<div class="ps1614-reader-wrap">' +
          '<iframe class="ps1614-reader-frame" src="' + esc(prevUrl) + '" allow="autoplay; fullscreen" allowfullscreen></iframe>' +
        '</div>';
      return;
    }

    // LEVEL 1: ALL 7 PDF FOLDERS
    if (PDF_STEP === 'root') {
      const cards = PDF_FOLDERS_15.map(f => {
        const listF = (PDF_LIST || []).filter(p => p.FolderKey === f.key);
        const hiC = listF.filter(p => p.Lang === 'HI').length;
        const enC = listF.filter(p => p.Lang === 'EN').length;
        const biC = listF.filter(p => p.Lang === 'BI').length;
        const olC = listF.filter(p => p.Lang === 'OL').length;
        return `<button type="button" class="ps1614-fcard" onclick="v1613OpenPdfExplorer('${f.key}')">
          <div class="between" style="position:relative;z-index:1;">${rnFolderLogo_(f.ic)}<span class="badge b-info">${listF.length} PDF</span></div>
          <b style="font-size:13.5px;color:#0f172a;margin-top:4px;">${esc(f.title)}</b>
          <span style="font-size:11px;color:#64748b;">${esc(f.sub)}</span>
          <div class="flex" style="gap:4px;margin-top:4px;flex-wrap:wrap;">
            <span class="badge b-on">हि:${hiC}</span><span class="badge b-warn">EN:${enC}</span><span class="badge b-info">दोनों:${biC}</span><span class="badge b-red">⚡1L:${olC}</span>
          </div>
        </button>`;
      }).join('');

      el.innerHTML =
        '<div class="ps1614-bar">' +
          '<button type="button" class="ps1614-btn ps1614-btn-light" onclick="v1614StepBack()">⬅️ होम</button>' +
          '<div class="ps1614-bar-title">📁 PDF फ़ोल्डर — करंट अफेयर्स (हिंदी • English • द्विभाषी)</div>' +
          '<button type="button" class="ps1614-btn ps1614-btn-light" onclick="v1614CloseAllPdf()">✕</button>' +
        '</div>' +
        '<div class="ps1614-body">' +
          '<div class="alert a-info" style="margin-top:0;">हर फ़ोल्डर में <b>हिंदी PDF</b>, <b>English PDF</b> और <b>द्विभाषी (HI + EN) PDF</b> उपलब्ध हैं — सभी छात्रों के लिए 100% निःशुल्क।</div>' +
          '<div class="ps1614-fgrid">' + cards + '</div>' +
        '</div>';
      return;
    }
    const fMeta = PDF_FOLDERS_15.find(x => x.key === PDF_FOLDER) || PDF_FOLDERS_15[0];
    const allInF = (PDF_LIST || [])
      .filter(p => p.FolderKey === fMeta.key)
      .slice()
      .sort((a, b) => String(b.DateKey || b.CreatedAt || '').localeCompare(String(a.DateKey || a.CreatedAt || '')));

    // LEVEL 2 (DAILY ONLY): DATE-WISE SUB-FOLDERS (Each Date Folder contains its 3 PDFs: HI + EN + BI)
    if (PDF_STEP === 'folder' && fMeta.key === 'DAILY') {
      const byDate = {};
      allInF.forEach(p => {
        const dk = String(p.GroupKey || p.DateKey || p.CreatedAt || '').slice(0, 10) || 'Other';
        if (!byDate[dk]) byDate[dk] = [];
        byDate[dk].push(p);
      });
      const dateKeys = Object.keys(byDate).sort((a, b) => b.localeCompare(a));
      const dCards = dateKeys.length
        ? '<div class="ps1614-fgrid">' + dateKeys.map(dk => {
            const arr = byDate[dk];
            const dtIN = typeof fmtDateIN_ === 'function' ? fmtDateIN_(dk) : dk;
            const hasHi = arr.some(x => x.Lang === 'HI'), hasEn = arr.some(x => x.Lang === 'EN'), hasBi = arr.some(x => x.Lang === 'BI'), hasOl = arr.some(x => x.Lang === 'OL');
            return `<button type="button" class="ps1614-fcard" onclick="v1615OpenDateFolder('${escJs(dk)}')">
              <div class="between" style="position:relative;z-index:1;">${rnFolderLogo_('📰')}<span class="badge b-info">${arr.length} PDF</span></div>
              <b style="font-size:14.5px;color:#0f172a;margin-top:4px;">📅 ${esc(dtIN)}</b>
              <span style="font-size:11px;color:#64748b;">दैनिक करंट अफेयर्स + वन-लाइनर</span>
              <div class="flex" style="gap:4px;margin-top:4px;flex-wrap:wrap;">
                ${hasHi ? '<span class="badge b-on">🇮🇳 हिंदी</span>' : ''}
                ${hasEn ? '<span class="badge b-warn">🇬🇧 EN</span>' : ''}
                ${hasBi ? '<span class="badge b-info">🌐 दोनों</span>' : ''}
                ${hasOl ? '<span class="badge b-red">⚡ वन-लाइनर</span>' : ''}
              </div>
            </button>`;
          }).join('') + '</div>'
        : '<div class="alert a-info">अभी कोई दैनिक PDF तैयार नहीं हुई है — जल्द ही आज की तारीख की 4 PDF (हिंदी, English, द्विभाषी व ⚡ वन-लाइनर) उपलब्ध होंगी।</div>';

      el.innerHTML =
        '<div class="ps1614-bar">' +
          '<button type="button" class="ps1614-btn ps1614-btn-light" onclick="v1614StepBack()">⬅️ सभी फ़ोल्डर</button>' +
          '<div class="ps1614-bar-title">📰 दैनिक करंट अफेयर्स — तारीख़ चुनें</div>' +
          '<button type="button" class="ps1614-btn ps1614-btn-light" onclick="v1614CloseAllPdf()">✕</button>' +
        '</div>' +
        '<div class="ps1614-body">' + dCards + '</div>';
      return;
    }

    // LEVEL 3 (DAILY DATE FOLDER): SHOW THE 3 PDFs INSIDE THAT DATE FOLDER (HI + EN + BI)
    if (PDF_STEP === 'date_group' && fMeta.key === 'DAILY') {
      const dtIN = typeof fmtDateIN_ === 'function' ? fmtDateIN_(PDF_GROUP) : PDF_GROUP;
      const inDate = allInF.filter(p => String(p.GroupKey || p.DateKey || p.CreatedAt || '').slice(0, 10) === PDF_GROUP);
      const order = { HI: 1, EN: 2, BI: 3, OL: 4 };
      inDate.sort((a, b) => (order[a.Lang] || 9) - (order[b.Lang] || 9));
      el.innerHTML =
        '<div class="ps1614-bar">' +
          '<button type="button" class="ps1614-btn ps1614-btn-light" onclick="v1614StepBack()">⬅️ तारीखें</button>' +
          '<div class="ps1614-bar-title">📁 📅 ' + esc(dtIN) + ' — दैनिक PDF (' + inDate.length + ')</div>' +
          '<button type="button" class="ps1614-btn ps1614-btn-light" onclick="v1614CloseAllPdf()">✕</button>' +
        '</div>' +
        '<div class="ps1614-body">' +
          '<div class="alert a-ok" style="margin-top:0;">इस तारीख़ की <b>हिंदी</b>, <b>English</b>, <b>द्विभाषी</b> और <b>⚡ वन-लाइनर स्पेशल</b> चारों PDF नीचे दी गई हैं:</div>' +
          (inDate.map(pdfRowHtml_).join('') || '<div class="alert a-info">इस तारीख़ की कोई PDF नहीं मिली।</div>') +
        '</div>';
      return;
    }

    // LEVEL 2 (1M / 3M / 6M / 1Y / 2Y / 2Y+): LANGUAGE TABS (ALL / HI / EN / BI)
    const hiC = allInF.filter(p => p.Lang === 'HI').length;
    const enC = allInF.filter(p => p.Lang === 'EN').length;
    const biC = allInF.filter(p => p.Lang === 'BI').length;
    const olC = allInF.filter(p => p.Lang === 'OL').length;
    const shown = PDF_LANG === 'ALL' ? allInF : allInF.filter(p => p.Lang === PDF_LANG);
    const tabs =
      `<div class="ps1613-lang-tabs">` +
        `<button type="button" class="ps1613-ltab ${PDF_LANG==='ALL'?'act':''}" onclick="v1613SetPdfLang('ALL')">📋 सभी (${allInF.length})</button>` +
        `<button type="button" class="ps1613-ltab ${PDF_LANG==='HI'?'act':''}" onclick="v1613SetPdfLang('HI')">🇮🇳 हिंदी (${hiC})</button>` +
        `<button type="button" class="ps1613-ltab ${PDF_LANG==='EN'?'act':''}" onclick="v1613SetPdfLang('EN')">🇬🇧 English (${enC})</button>` +
        `<button type="button" class="ps1613-ltab ${PDF_LANG==='BI'?'act':''}" onclick="v1613SetPdfLang('BI')">🌐 द्विभाषी (${biC})</button>` +
        `<button type="button" class="ps1613-ltab ${PDF_LANG==='OL'?'act':''}" onclick="v1613SetPdfLang('OL')">⚡ वन-लाइनर (${olC})</button>` +
      `</div>`;

    el.innerHTML =
      '<div class="ps1614-bar">' +
        '<button type="button" class="ps1614-btn ps1614-btn-light" onclick="v1614StepBack()">⬅️ फ़ोल्डर</button>' +
        '<div class="ps1614-bar-title">' + fMeta.ic + ' ' + esc(fMeta.title) + '</div>' +
        '<button type="button" class="ps1614-btn ps1614-btn-light" onclick="v1614CloseAllPdf()">✕</button>' +
      '</div>' +
      '<div class="ps1614-body">' + tabs + (shown.length ? shown.map(pdfRowHtml_).join('') : '<div class="alert a-info">इस भाषा की PDF अभी उपलब्ध नहीं है।</div>') + '</div>';
  }

  window.v1613OpenPdfExplorer = async function(folderKey) {
    if (isStuIn() && typeof curPostHasCA_ === 'function' && !curPostHasCA_()) {
      alert(`आपकी सक्रिय भर्ती (${PROF.PostFolder}) के सिलेबस में Current Affairs शामिल नहीं है। CA PDF देखने के लिए पहले CA सिलेबस वाली भर्ती चुनें।`);
      return;
    }
    if (!PDF_LOADED) { showLoader(true); await ensureLoaded_(true); showLoader(false); }
    else {
      syncList_();
      ensureLoaded_(true).then(() => { if (PDF_STEP && PDF_STEP !== 'viewer') renderOverlay15_(); }).catch(() => {});
    }
    const fk = String(folderKey || '').trim().toUpperCase();
    if (!fk) {
      const wasClosed = !PDF_STEP;
      PDF_STEP = 'root'; PDF_FOLDER = ''; PDF_GROUP = ''; PDF_LANG = 'ALL'; PDF_VIEW_ID = '';
      if (wasClosed) pushPdfState_('root', '', '', '');
      renderOverlay15_();
    } else {
      if (!PDF_STEP) pushPdfState_('root', '', '', '');
      PDF_STEP = 'folder'; PDF_FOLDER = fk; PDF_GROUP = ''; PDF_LANG = 'ALL'; PDF_VIEW_ID = '';
      pushPdfState_('folder', fk, '', '');
      renderOverlay15_();
    }
  };

  window.v1615OpenDateFolder = function(dateKey) {
    PDF_STEP = 'date_group';
    PDF_FOLDER = 'DAILY';
    PDF_GROUP = dateKey;
    pushPdfState_('date_group', 'DAILY', dateKey, '');
    renderOverlay15_();
  };

  window.v1613SetPdfLang = function(lg) { PDF_LANG = lg || 'ALL'; renderOverlay15_(); };

  window.v1613PreviewPdf = function(pdfId) {
    const p = (PDF_LIST || []).find(x => x.PdfId === pdfId);
    if (!p) return;
    PDF_STEP = 'viewer';
    PDF_FOLDER = p.FolderKey || PDF_FOLDER;
    PDF_VIEW_ID = pdfId;
    pushPdfState_('viewer', PDF_FOLDER, PDF_GROUP, pdfId);
    renderOverlay15_();
  };

  window.addEventListener('popstate', function(ev) {
    if (PDF_SKIP_POP) { ev.stopImmediatePropagation(); PDF_SKIP_POP = false; return; }
    if (PDF_IN_POP) { ev.stopImmediatePropagation(); return; }
    const st = ev.state;
    if (st && st.psPdf15 === 1) {
      ev.stopImmediatePropagation();
      PDF_IN_POP = true;
      PDF_DEPTH = Number(st.depth || 0);
      PDF_STEP = st.step || 'root';
      PDF_FOLDER = st.folderKey || '';
      PDF_GROUP = st.groupKey || '';
      PDF_VIEW_ID = st.pdfId || '';
      renderOverlay15_();
      PDF_IN_POP = false;
      return;
    }
    if (PDF_STEP) {
      ev.stopImmediatePropagation();
      PDF_DEPTH = 0;
      hideOverlayLocal_();
    }
  }, true);

  window.v1615UploadSamplePdf = async function() {
    const fEl = $('v1615_sample_file'), f = fEl && fEl.files ? fEl.files[0] : null;
    if (!f) return alert('कृपया अपनी सैंपल करंट अफेयर्स PDF फाइल चुनें।');
    if (f.size > 15 * 1024 * 1024) return alert('सैंपल PDF 15 MB से कम होनी चाहिए।');
    showLoader(true, `सैंपल PDF "${f.name}" का डिज़ाइन व फॉर्मेट विश्लेषित किया जा रहा है...`);
    try {
      const b64 = await readDataUrl_(f);
      const r = await rpc('adminUploadCaSamplePdf', ADM_PASS, f.name, b64);
      showLoader(false);
      if (!r || !r.ok) return alert('❌ ' + ((r && r.error) || 'विश्लेषण असफल।'));
      fEl.value = '';
      alert(r.message);
      refreshAdminData();
    } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
  };

  window.v1615DelSamplePdf = async function() {
    const ok = await (typeof window.psConfirm === 'function'
      ? window.psConfirm('क्या आप सैंपल PDF टेम्पलेट हटाना चाहते हैं?', { okText: '🗑️ हटाएँ', cancelText: 'रद्द करें', danger: true })
      : Promise.resolve(true));
    if (!ok) return;
    const r = await admCall('हटाया जा रहा है...', 'adminDeleteCaSamplePdf', ADM_PASS);
    if (r && r.ok) { alert(r.message); refreshAdminData(); }
  };

  window.v177ReanalyzeCaSample = async function() {
    const r = await admCall('आपकी अपलोड की हुई सैंपल CA PDF का पूरा फॉर्मेट दोबारा डीप-एनालाइज़ हो रहा है...', 'adminReanalyzeCaSamplePdf', ADM_PASS);
    if (r && r.ok) { alert(r.message); refreshAdminData(); }
  };

  window.v177CreateWatermarkDoc = async function() {
    const r = await admCall('RANKNAGAR Watermark Master Google Doc तैयार हो रही है...', 'adminSetupCaWatermarkDoc', ADM_PASS, 'CREATE', '');
    if (r && r.ok) {
      alert(r.message);
      refreshAdminData();
      if (r.watermark && r.watermark.docUrl) { try { window.open(r.watermark.docUrl, '_blank', 'noopener'); } catch (e) {} }
    }
  };

  window.v177LinkWatermarkDoc = async function() {
    const val = ($('v177_wm_input') ? $('v177_wm_input').value : '').trim();
    if (!val) return alert('कृपया Google Doc का लिंक या ID पेस्ट करें।');
    const r = await admCall('Watermark Master Doc लिंक हो रही है...', 'adminSetupCaWatermarkDoc', ADM_PASS, 'LINK', val);
    if (r && r.ok) { alert(r.message); refreshAdminData(); }
  };

  window.v177ClearWatermarkDoc = async function() {
    const r = await admCall('वॉटरमार्क लिंक हट रहा है...', 'adminSetupCaWatermarkDoc', ADM_PASS, 'CLEAR', '');
    if (r && r.ok) { alert(r.message); refreshAdminData(); }
  };

  window.v1615CleanupNonSyllabusCA = async function() {
    const r = await admCall('सिलेबस के अनुसार CA फ़ोल्डर साफ़ किए जा रहे हैं...', 'adminCleanupNonSyllabusCA', ADM_PASS);
    if (r && r.ok) { alert(r.message); refreshAdminData(); }
  };

  window.v1613AdmGenPdf = async function(forceFolderOpt) {
    const fk = forceFolderOpt || ($('v1613_af') ? $('v1613_af').value : 'DAILY');
    const ttl = forceFolderOpt ? '' : (($('v1613_at') ? $('v1613_at').value : '') || '').trim();
    showLoader(true, `लाइव भारत सरकार (PIB + RBI + SEBI + DD News) समाचार + Google Search से 4 PDF (हिंदी + English + द्विभाषी + ⚡ वन-लाइनर) तैयार हो रही हैं...`);
    try {
      const r = await rpc('adminGenerateCaPdf', ADM_PASS, fk, 'ALL4', ttl);
      showLoader(false);
      if (!r || !r.ok) return alert('❌ ' + ((r && r.error) || 'त्रुटि'));
      if ($('v1613_at')) $('v1613_at').value = '';
      alert(r.message);
      PDF_LOADED = false;
      await ensureLoaded_(true);
      refreshAdminData();
    } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
  };

  window.v1613AdmDelPdf = async function(pdfId, title) {
    const ok = await (typeof window.psConfirm === 'function'
      ? window.psConfirm(`क्या आप "${title || ''}" PDF को हटाना चाहते हैं?`, { okText: '🗑️ हाँ, हटाएँ', cancelText: 'रद्द करें', danger: true })
      : Promise.resolve(true));
    if (!ok) return;
    const r = await admCall('PDF हटाई जा रही है...', 'adminDeleteCaPdf', ADM_PASS, pdfId);
    if (r && r.ok) { PDF_LOADED = false; await ensureLoaded_(true); refreshAdminData(); }
  };

  window.v1613AdmUploadPdf = async function() {
    const fEl = $('v1613_ufile'), f = fEl && fEl.files ? fEl.files[0] : null;
    if (!f) return alert('कृपया PDF फाइल चुनें।');
    if (f.size > 15 * 1024 * 1024) return alert('PDF 15 MB से कम होनी चाहिए।');
    const fk = $('v1613_af').value, lg = $('v1613_al').value || 'HI', ttl = ($('v1613_at').value || '').trim();
    showLoader(true, `"${f.name}" अपलोड हो रही है...`);
    try {
      const b64 = await readDataUrl_(f);
      const r = await rpc('adminUploadCaPdf', ADM_PASS, fk, lg, ttl, f.name, b64);
      showLoader(false);
      if (!r || !r.ok) return alert('❌ ' + ((r && r.error) || 'अपलोड असफल।'));
      fEl.value = ''; $('v1613_at').value = '';
      alert(r.message);
      PDF_LOADED = false;
      refreshAdminData();
    } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
  };

  function upgradeAdminPdfCard15_() {
    const card = $('v1613AdmPdfCard');
    if (!card || !ADM_DATA) return;
    const list = Array.isArray(ADM_DATA.pdfLibrary) ? ADM_DATA.pdfLibrary : [];
    PDF_LIST = list; PDF_LOADED = true; window.__RN_PDF_LIST = PDF_LIST;
    const smp = ADM_DATA.caPdfSample || null;
    const fOpts = PDF_FOLDERS_15.map(f => `<option value="${f.key}">${esc(f.title)} (${f.key})</option>`).join('');
    const rows = list.slice(0, 35).map(p => {
      const fObj = PDF_FOLDERS_15.find(x => x.key === p.FolderKey);
      return `<tr>
        <td><b>${esc(p.Title)}</b><br><small>${esc(p.PeriodLabel || '')}</small></td>
        <td>${esc(fObj ? fObj.title : p.FolderKey)}</td>
        <td>${langBadge_(p.Lang)}</td>
        <td><div class="flex"><a href="${esc(p.PreviewUrl)}" target="_blank" class="btn btn-out btn-sm" style="text-decoration:none;">👁️</a><button type="button" class="btn btn-red btn-sm" onclick="v1613AdmDelPdf('${escJs(p.PdfId)}','${escJs(p.Title)}')">🗑️</button></div></td>
      </tr>`;
    });

    const wm = ADM_DATA.caWatermark || {};
    const smpBox = smp
      ? `<div class="alert a-ok between" style="margin-bottom:10px;gap:8px;flex-wrap:wrap;">
          <div>
            <b>🎨 सक्रिय सैंपल PDF फॉर्मेट:</b> ${esc(smp.fileName)} <span class="badge b-info">${esc(smp.layoutMode || 'LEGACY')}</span><br>
            <small><b>ब्लॉक क्रम:</b> ${esc((smp.blockOrder || []).join(' → ') || 'री-एनालाइज़ करें')} • <b>रंग:</b> ${esc(smp.primaryHex || '#1e3a8a')} / ${esc(smp.accentHex || '#d97706')}</small><br>
            <small><b>सेक्शन:</b> ${esc((smp.sectionsOrder || []).join(', ') || 'सैंपल अनुसार')}</small>
          </div>
          <div class="flex">
            <button type="button" class="btn btn-blue btn-sm" onclick="v177ReanalyzeCaSample()">🔄 फॉर्मेट री-एनालाइज़</button>
            <button type="button" class="btn btn-red btn-sm" onclick="v1615DelSamplePdf()">🗑️ हटाएँ</button>
          </div>
        </div>`
      : `<div class="alert a-info" style="margin-bottom:10px;">नीचे अपनी कोई भी <b>सैंपल करंट अफेयर्स PDF</b> अपलोड करें — आगे बनने वाली सभी दैनिक व मासिक PDFs ठीक उसी फॉर्मेट और हर पेज पर RANKNAGAR लोगो वॉटरमार्क के साथ बनेंगी।</div>`;

    const wmBox = `<div style="background:#eff6ff;border:1px solid #93c5fd;border-radius:10px;padding:9px 11px;margin-bottom:10px;font-size:12px;">
      <div class="between" style="gap:8px;flex-wrap:wrap;">
        <div><b>💧 हर पेज बैकग्राउंड लोगो वॉटरमार्क:</b> ${wm.ready ? '<span class="badge b-on">✅ Native Google Docs Watermark चालू</span>' : '<span class="badge b-info">✅ Auto Logo Watermark (HTML Engine) चालू</span>'}</div>
        <div class="flex">
          ${wm.ready
            ? `<a href="${esc(wm.docUrl)}" target="_blank" rel="noopener" class="btn btn-blue btn-sm" style="text-decoration:none;">📄 Watermark Doc खोलें</a><button type="button" class="btn btn-out btn-sm" onclick="v177ClearWatermarkDoc()">Auto मोड</button>`
            : `<button type="button" class="btn btn-purp btn-sm" onclick="v177CreateWatermarkDoc()">📄 Native Google Docs Watermark Doc बनाएँ</button>`}
        </div>
      </div>
      <div class="flex mt" style="gap:6px;">
        <input id="v177_wm_input" type="text" placeholder="या अपनी किसी Watermark Google Doc का URL/ID पेस्ट करें..." style="flex:1;font-size:12px;">
        <button type="button" class="btn btn-out btn-sm" onclick="v177LinkWatermarkDoc()">🔗 लिंक करें</button>
      </div>
    </div>`;

    card.innerHTML =
      '<div class="between mb"><h3>📄 करंट अफेयर्स PDF मैनेजर (सैंपल स्टाइल + सिंगल लोगो वॉटरमार्क + 4 PDF प्रति तारीख + ऑटो Roll-up)</h3><button type="button" class="btn btn-amber btn-sm" onclick="v1615CleanupNonSyllabusCA()">🧹 बिना CA सिलेबस वाली भर्तियों से CA मॉक हटाएँ</button></div>' +
      smpBox + wmBox +
      '<div class="flex mb" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px;">' +
        '<input id="v1615_sample_file" type="file" accept="application/pdf" style="max-width:290px;">' +
        '<button type="button" class="btn btn-purp" onclick="v1615UploadSamplePdf()">📎 सैंपल PDF दें (इसी के आधार पर PDF बनेगी)</button>' +
      '</div>' +
      '<div class="grid g3">' +
        '<div><label>PDF फ़ोल्डर चुनें (1M/3M/6M/1Y/2Y दैनिक से ऑटो संकलित)</label><select id="v1613_af">' + fOpts + '</select></div>' +
        '<div><label>अपलोड हेतु भाषा (केवल मैनुअल अपलोड के लिए)</label><select id="v1613_al"><option value="HI">🇮🇳 हिंदी PDF</option><option value="EN">🇬🇧 English PDF</option><option value="BI">🌐 द्विभाषी PDF</option><option value="OL">⚡ वन-लाइनर PDF</option></select></div>' +
        '<div><label>PDF शीर्षक (वैकल्पिक)</label><input id="v1613_at" placeholder="खाली छोड़ने पर ऑटो शीर्षक बनेगा"></div>' +
      '</div>' +
      '<div class="flex mt mb">' +
        '<button type="button" class="btn btn-green" onclick="v1613AdmGenPdf()">🤖 4 PDF बनाएँ (HI + EN + द्विभाषी + ⚡ वन-लाइनर)</button>' +
        '<button type="button" class="btn btn-purp" onclick="v1613AdmGenPdf(\'DAILY\')">🔄 आज की Daily CA PDF अपडेट करें</button>' +
        '<input id="v1613_ufile" type="file" accept="application/pdf" multiple onchange="v1720OnCaFilesPick(this)" style="max-width:240px;">' +
        '<span id="v1720_ca_fcnt" class="badge b-info" style="display:none;">0 PDF</span>' +
        '<button type="button" class="btn btn-blue" onclick="v1613AdmUploadPdf()">📤 PDF अपलोड करें (1 या अनेक)</button>' +
      '</div>' +
      tbl(['शीर्षक / अवधि', 'फ़ोल्डर', 'भाषा', 'कार्रवाई'], rows, 'अभी कोई PDF नहीं है।');
  }

  const _v1615OrigAdm = window.renderAdminDashboard;
  if (typeof _v1615OrigAdm === 'function') {
    window.renderAdminDashboard = function() { _v1615OrigAdm(); upgradeAdminPdfCard15_(); };
  }
  const _v1615OrigSync = window.applySync;
  if (typeof _v1615OrigSync === 'function') {
    window.applySync = function(res, pw) {
      if (res && Array.isArray(res.pdfLibrary)) { PDF_LIST = res.pdfLibrary; PDF_LOADED = true; window.__RN_PDF_LIST = PDF_LIST; }
      _v1615OrigSync(res, pw);
    };
  }

  setTimeout(() => {
    syncList_(); if (!PDF_LOADED && !Array.isArray(window.__RN_PDF_LIST)) ensureLoaded_(false);
    // v17.20: upgradeAdminPdfCard15_ runs synchronously inside renderAdminDashboard
  }, 550);
})();

// =========================================================================
// v16.18 ADMIN EDITABLE MIXED-SUBJECT SPLIT & PASSAGE CONTROL UI
// Adds "⚖️ स्प्लिट" button to EVERY Blueprint row -> Choose AUTO (Sample + Shift Rotation)
// or FIXED (e.g. 2 Passages = 10Q, or Physics 12Q + Maths 18Q) for ANY future exam!
// =========================================================================

(function() {
  let SPLIT_CTX = null;

  const KIND_OPTS = [
    ['reasoning', 'Reasoning (तर्कशक्ति)'],
    ['english_rc', 'English Reading Comprehension'],
    ['math', 'Mathematics (गणित)'],
    ['science', 'Basic Science / Physics'],
    ['di', 'Data Analysis & DI'],
    ['gk_gs', 'GK / GS'],
    ['hindi', 'Hindi (हिंदी)'],
    ['english', 'English'],
    ['computer', 'Computer'],
    ['current_affairs', 'Current Affairs (समसामयिकी)'],
    ['other', 'Other (अन्य)']
  ];

  function defaultSubPartsFor_(s) {
    const nm = `${s.key || ''} ${s.name || ''} ${s.topics || ''}`.toLowerCase();
    const fc = Number(s.fullCount || s.miniCount || 20);
    if (/(basic\s*science|physics|भौतिक|बुनियादी\s*विज्ञान)/.test(nm) && /(math|गणित)/.test(nm)) {
      const mCnt = Math.round(fc * 0.65);
      return [
        { name: 'गणित (Mathematics)', kind: 'math', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: mCnt, minCount: Math.max(5, Math.round(fc * 0.53)), maxCount: Math.round(fc * 0.73), topics: '' },
        { name: 'बुनियादी विज्ञान (Basic Science)', kind: 'science', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: fc - mCnt, minCount: Math.max(4, Math.round(fc * 0.27)), maxCount: Math.round(fc * 0.47), topics: '' }
      ];
    }
    if (/(logical|तार्किक)/.test(nm) && /(reading\s*comprehension|comprehension|गद्यांश|पठन)/.test(nm)) {
      const rcC = Math.min(10, Math.max(5, fc - 5));
      return [
        { name: 'तार्किक तर्कशक्ति (Logical Reasoning)', kind: 'reasoning', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: Math.max(5, fc - rcC), minCount: 5, maxCount: Math.max(5, fc - 5), topics: '' },
        { name: 'Reading Comprehension (English Only)', kind: 'english_rc', lang: 'EN_ONLY', format: 'PASSAGE_5Q', count: rcC, minCount: 5, maxCount: Math.min(15, Math.max(5, fc - 5)), topics: '' }
      ];
    }
    if (/(gk|gs|सामान्य\s*(ज्ञान|अध्ययन))/.test(nm) && /(computer|कंप्यूटर|कम्प्यूटर)/.test(nm)) {
      const cCnt = Math.max(4, Math.round(fc * 0.25));
      return [
        { name: 'सामान्य ज्ञान / अध्ययन (GK/GS)', kind: 'gk_gs', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: fc - cCnt, minCount: Math.max(5, fc - cCnt - 4), maxCount: fc - 3, topics: '' },
        { name: 'कंप्यूटर ज्ञान (Computer)', kind: 'computer', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: cCnt, minCount: 3, maxCount: cCnt + 4, topics: '' }
      ];
    }
    if (/(math|गणित|संख्यात्मक|numerical)/.test(nm) && /(reason|तर्क|मानसिक\s*योग्यता|mental\s*ability)/.test(nm)) {
      const mCnt = Math.round(fc * 0.5);
      return [
        { name: 'संख्यात्मक योग्यता (Mathematics)', kind: 'math', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: mCnt, minCount: Math.max(5, mCnt - 4), maxCount: mCnt + 4, topics: '' },
        { name: 'मानसिक योग्यता / तर्कशक्ति (Reasoning)', kind: 'reasoning', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: fc - mCnt, minCount: Math.max(5, fc - mCnt - 4), maxCount: fc - mCnt + 4, topics: '' }
      ];
    }
    if (/(gk|gs|सामान्य\s*(ज्ञान|जागरूकता))/.test(nm) && /(science|विज्ञान)/.test(nm)) {
      const sCnt = Math.max(4, Math.round(fc * 0.35));
      return [
        { name: 'सामान्य ज्ञान (GK / GA)', kind: 'gk_gs', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: fc - sCnt, minCount: Math.max(5, fc - sCnt - 4), maxCount: fc - 4, topics: '' },
        { name: 'सामान्य विज्ञान (General Science)', kind: 'science', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: sCnt, minCount: 4, maxCount: sCnt + 4, topics: '' }
      ];
    }
    return [];
  }

  function updateSumBadge_(si) {
    if (!SPLIT_CTX || !SPLIT_CTX.subjects[si]) return;
    const s = SPLIT_CTX.subjects[si], el = $('v1618_sum_' + si);
    if (!el) return;
    const sum = (s._parts || []).reduce((a, x) => a + (Number(x.count) || 0), 0);
    el.className = 'badge ' + (sum === Number(s.fullCount) ? 'b-on' : 'b-red');
    el.textContent = `योग: ${sum}/${s.fullCount}Q`;
  }

  function renderSplitModal_() {
    if (!SPLIT_CTX) return;
    const { p, subjects, learnedSplits } = SPLIT_CTX;
    const cardsHtml = subjects.map((s, si) => {
      const mode = s._mode || 'AUTO';
      const parts = Array.isArray(s._parts) ? s._parts : [];
      const learned = learnedSplits && learnedSplits[s.key];
      const learnedHtml = learned && Array.isArray(learned.subParts)
        ? `<div style="font-size:11.5px;color:#1e40af;background:#eff6ff;padding:5px 8px;border-radius:6px;margin:6px 0;">📊 <b>सैंपल पेपर (${learned.papersCount}) से सीखा औसत:</b> ${learned.subParts.map(x => `${esc(x.name)}: ~${x.count}Q`).join(' + ')}</div>`
        : '';
      const sumFixed = parts.reduce((a, x) => a + (Number(x.count) || 0), 0);
      const sumBadge = mode === 'FIXED' && parts.length
        ? `<span id="v1618_sum_${si}" class="badge ${sumFixed === Number(s.fullCount) ? 'b-on' : 'b-red'}">योग: ${sumFixed}/${s.fullCount}Q</span>`
        : '';

      const partRows = mode === 'NONE' ? '' : parts.map((sp, pi) => {
        const kOpts = KIND_OPTS.map(([val, lbl]) => `<option value="${val}" ${sp.kind===val?'selected':''}>${lbl}</option>`).join('');
        const isFixed = mode === 'FIXED';
        return `<div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:8px;margin-top:6px;">
          <div class="grid g3">
            <div><label style="font-size:11px;">उप-भाग का नाम</label><input value="${esc(sp.name)}" oninput="v1618SetField(${si},${pi},'name',this.value)"></div>
            <div><label style="font-size:11px;">विषय प्रकार (Kind)</label><select onchange="v1618SetField(${si},${pi},'kind',this.value)">${kOpts}</select></div>
            <div><label style="font-size:11px;">भाषा (Language)</label><select onchange="v1618SetField(${si},${pi},'lang',this.value)">
              <option value="BILINGUAL" ${sp.lang==='BILINGUAL'?'selected':''}>🌐 द्विभाषी (HI + EN)</option>
              <option value="EN_ONLY" ${sp.lang==='EN_ONLY'?'selected':''}>🇬🇧 केवल English</option>
              <option value="HI_ONLY" ${sp.lang==='HI_ONLY'?'selected':''}>🇮🇳 केवल हिंदी</option>
            </select></div>
          </div>
          <div class="grid g3 mt">
            <div><label style="font-size:11px;">फॉर्मेट (Format)</label><select onchange="v1618SetField(${si},${pi},'format',this.value)">
              <option value="TEXT_MCQ" ${sp.format==='TEXT_MCQ'?'selected':''}>📝 सामान्य MCQ</option>
              <option value="PASSAGE_5Q" ${sp.format==='PASSAGE_5Q'?'selected':''}>📖 1 पैसेज = 5 प्रश्न</option>
              <option value="DI_TABLE" ${sp.format==='DI_TABLE'?'selected':''}>📊 DI तालिका/चार्ट</option>
              <option value="SVG_FIGURE" ${sp.format==='SVG_FIGURE'?'selected':''}>📐 आकृति (SVG)</option>
            </select></div>
            ${isFixed
              ? `<div><label style="font-size:11px;">फिक्स प्रश्न संख्या</label><input type="number" min="1" max="${s.fullCount}" value="${sp.count || 5}" oninput="v1618SetNum(${si},${pi},'count',this.value)"></div>`
              : `<div class="grid g2"><div><label style="font-size:11px;">न्यूनतम Q</label><input type="number" min="1" max="${s.fullCount}" value="${sp.minCount || 5}" oninput="v1618SetNum(${si},${pi},'minCount',this.value)"></div><div><label style="font-size:11px;">अधिकतम Q</label><input type="number" min="1" max="${s.fullCount}" value="${sp.maxCount || 15}" oninput="v1618SetNum(${si},${pi},'maxCount',this.value)"></div></div>`}
            <div style="display:flex;align-items:flex-end;justify-content:flex-end;">
              <button type="button" class="btn btn-red btn-sm" onclick="v1618DelPart(${si},${pi})">🗑️ हटाएँ</button>
            </div>
          </div>
        </div>`;
      }).join('');

      return `<div style="border:1.5px solid #cbd5e1;border-radius:10px;padding:10px;margin-bottom:10px;background:#fff;">
        <div class="between">
          <div><b>${esc(s.name)}</b> <span class="badge b-info">${s.fullCount}Q</span> ${sumBadge}</div>
          <select style="max-width:240px;font-size:12px;" onchange="v1618SetMode(${si},this.value)">
            <option value="AUTO" ${mode==='AUTO'?'selected':''}>🔄 ऑटो (सैंपल + शिफ्ट रोटेशन)</option>
            <option value="FIXED" ${mode==='FIXED'?'selected':''}>📌 फिक्स (अपनी तय गिनती)</option>
            <option value="NONE" ${mode==='NONE'?'selected':''}>➖ सामान्य एकल विषय (कोई स्प्लिट नहीं)</option>
          </select>
        </div>
        ${learnedHtml}
        ${partRows}
        ${mode !== 'NONE' ? `<button type="button" class="btn btn-out btn-sm mt" onclick="v1618AddPart(${si})">➕ उप-भाग (Sub-Part) जोड़ें</button>` : ''}
      </div>`;
    }).join('');

    openModal(
      `<div class="between mb"><h3 style="color:var(--navy);">⚖️ मिक्स्ड विषय स्प्लिट व पैसेज कंट्रोल — ${esc(p)}</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>` +
      `<div class="alert a-info" style="margin-top:0;">• <b>ऑटो मोड (डिफ़ॉल्ट):</b> सैंपल पेपर/PYQ से सीखा अनुपात या अलग-अलग शिफ्ट के अनुसार ऑटो-रोटेशन (जैसे 1, 2 या 3 पैसेज)।<br>• <b>फिक्स मोड:</b> परीक्षा की असली शिफ्ट देखकर आप यहाँ से ठीक 2 पैसेज (10Q) या अपनी मर्ज़ी की सटीक गिनती फिक्स कर सकते हैं।</div>` +
      `<div style="max-height:58vh;overflow-y:auto;">${cardsHtml}</div>` +
      `<div class="between mt"><button type="button" class="btn btn-out" onclick="closeModal()">रद्द करें</button><button type="button" class="btn btn-green" onclick="v1618SaveSplits()">💾 स्प्लिट नियम सेव करें</button></div>`
    );
    if ($('modalBox')) $('modalBox').classList.add('ps1613-wide');
  }

  window.v1618OpenSplitModal = function(b, p) {
    const bpAdm = (ADM_DATA && Array.isArray(ADM_DATA.blueprints)) ? ADM_DATA.blueprints.find(x => x.Bharti === b && x.PostFolder === p) : null;
    const bpPub = (PUB && PUB.blueprintPatterns) ? PUB.blueprintPatterns[b + '__' + p] : null;
    const bp = (bpAdm && Array.isArray(bpAdm.subjects) && bpAdm.subjects.length) ? bpAdm : (bpPub || bpAdm);
    if (!bp || !Array.isArray(bp.subjects)) return alert('इस पोस्ट का ब्लूप्रिंट नहीं मिला।');

    const subs = bp.subjects.filter(s => Number(s.fullCount || 0) > 0).map(s => {
      const hasExisting = Array.isArray(s.subParts) && s.subParts.length >= 2;
      const autoDef = hasExisting ? s.subParts.map(x => Object.assign({}, x)) : defaultSubPartsFor_(s);
      const md = s.splitMode || (autoDef.length >= 2 ? 'AUTO' : 'NONE');
      return Object.assign({}, s, { _mode: md, _parts: autoDef });
    });
    SPLIT_CTX = { b, p, subjects: subs, learnedSplits: bp.learnedSplits || {} };
    renderSplitModal_();
  };

  window.v1618SetMode = function(si, val) {
    if (!SPLIT_CTX || !SPLIT_CTX.subjects[si]) return;
    const s = SPLIT_CTX.subjects[si];
    s._mode = val;
    if (val !== 'NONE' && (!s._parts || s._parts.length < 2)) {
      const def = defaultSubPartsFor_(s);
      s._parts = def.length >= 2 ? def : [
        { name: s.name + ' (भाग 1)', kind: 'other', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: Math.ceil(s.fullCount / 2), minCount: 4, maxCount: Math.max(5, s.fullCount - 4), topics: '' },
        { name: s.name + ' (भाग 2)', kind: 'other', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: Math.floor(s.fullCount / 2), minCount: 4, maxCount: Math.max(5, s.fullCount - 4), topics: '' }
      ];
    }
    renderSplitModal_();
  };

  window.v1618SetField = function(si, pi, k, v) {
    if (SPLIT_CTX && SPLIT_CTX.subjects[si] && SPLIT_CTX.subjects[si]._parts[pi]) SPLIT_CTX.subjects[si]._parts[pi][k] = v;
  };
  window.v1618SetNum = function(si, pi, k, v) {
    if (SPLIT_CTX && SPLIT_CTX.subjects[si] && SPLIT_CTX.subjects[si]._parts[pi]) {
      SPLIT_CTX.subjects[si]._parts[pi][k] = Math.max(0, Number(v) || 0);
      if (k === 'count') updateSumBadge_(si);
    }
  };
  window.v1618AddPart = function(si) {
    if (!SPLIT_CTX || !SPLIT_CTX.subjects[si]) return;
    SPLIT_CTX.subjects[si]._parts.push({ name: 'नया उप-भाग', kind: 'other', lang: 'BILINGUAL', format: 'TEXT_MCQ', count: 5, minCount: 5, maxCount: 10, topics: '' });
    renderSplitModal_();
  };
  window.v1618DelPart = function(si, pi) {
    if (!SPLIT_CTX || !SPLIT_CTX.subjects[si]) return;
    SPLIT_CTX.subjects[si]._parts.splice(pi, 1);
    renderSplitModal_();
  };

  window.v1618SaveSplits = async function() {
    if (!SPLIT_CTX) return;
    const map = {};
    for (let i = 0; i < SPLIT_CTX.subjects.length; i++) {
      const s = SPLIT_CTX.subjects[i];
      if (s._mode === 'FIXED') {
        if (!s._parts || s._parts.length < 2) return alert(`"${s.name}" के फिक्स मोड में कम से कम 2 उप-भाग होने चाहिए।`);
        const sum = s._parts.reduce((a, x) => a + (Number(x.count) || 0), 0);
        if (sum !== Number(s.fullCount)) return alert(`"${s.name}" में उप-भागों का योग (${sum}) कुल प्रश्नों (${s.fullCount}) के बराबर होना चाहिए।`);
      }
      map[s.key] = { splitMode: s._mode, subParts: s._mode === 'NONE' ? [] : s._parts };
    }
    const r = await admCall('मिक्स्ड विषय स्प्लिट नियम सेव हो रहे हैं...', 'adminSaveSubjectSplits', ADM_PASS, SPLIT_CTX.b, SPLIT_CTX.p, map);
    if (r && r.ok) {
      closeModal();
      alert(r.message);
      refreshAdminData();
    }
  };

  window.v172ReanalyzeOneBp = async function(b, p) {
    const ok = await (typeof window.psConfirm === 'function'
      ? window.psConfirm(`[${p}] के पहले से अपलोड सिलेबस और सैंपल पेपर्स को Google Drive से दोबारा पढ़कर (बिना फिर अपलोड किए) नए मिक्स्ड-सिलेबस सिस्टम में अपडेट करें?`, { okText: '🔄 हाँ, री-चेक करें', cancelText: 'रद्द करें' })
      : Promise.resolve(true));
    if (!ok) return;
    const r = await admCall(`[${p}] के पहले से अपलोड PDFs Google Drive से दोबारा विश्लेषित हो रहे हैं...`, 'adminReanalyzeBlueprint', ADM_PASS, b, p);
    if (r && r.ok) { alert(r.message); refreshAdminData(); }
  };

  window.v172ReanalyzeAllBps = async function() {
    const bps = (ADM_DATA && Array.isArray(ADM_DATA.blueprints)) ? ADM_DATA.blueprints : [];
    if (!bps.length) return alert('कोई अपलोड भर्ती ब्लूप्रिंट नहीं मिला।');
    const ok = await (typeof window.psConfirm === 'function'
      ? window.psConfirm(`सभी ${bps.length} भर्तियों के पहले से अपलोड सिलेबस व PYQ पेपर्स को एक-एक करके Google Drive से दोबारा चेक व अपडेट करें?`, { okText: '🔄 सभी री-चेक करें', cancelText: 'रद्द करें' })
      : Promise.resolve(true));
    if (!ok) return;
    const report = [];
    for (let i = 0; i < bps.length; i++) {
      const bp = bps[i];
      showLoader(true, `(${i + 1}/${bps.length}) [${bp.PostFolder}] के पुराने PDF री-चेक हो रहे हैं...`);
      try {
        const r = await rpc('adminReanalyzeBlueprint', ADM_PASS, bp.Bharti, bp.PostFolder);
        report.push(r && r.ok ? `✅ ${bp.PostFolder}: ${r.sylReanalyzed ? 'सिलेबस OK' : 'पुराना सुरक्षित'} | सैंपल ${r.smpReanalyzed}/${r.smpTotal}` : `❌ ${bp.PostFolder}: ${(r && r.error) || 'त्रुटि'}`);
      } catch (e) { report.push(`❌ ${bp.PostFolder}: ${e.message || e}`); }
      if (i < bps.length - 1) await sleep(1000);
    }
    showLoader(false);
    alert('🔄 सभी भर्तियों का री-चेक पूरा!\n\n' + report.join('\n'));
    refreshAdminData();
  };

  function attachSplitButtons_() {
    const box = $('admBlueprintsTable');
    if (!box || !ADM_DATA || !Array.isArray(ADM_DATA.blueprints)) return;
    if (ADM_DATA.blueprints.length && !$('v172ReanalyzeAllBar')) {
      const bar = document.createElement('div');
      bar.id = 'v172ReanalyzeAllBar';
      bar.className = 'between mb';
      bar.style.cssText = 'background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:8px 10px;';
      bar.innerHTML = '<span style="font-size:12px;color:#166534;"><b>📂 पहले से अपलोड सभी भर्तियाँ:</b> दोबारा अपलोड किए बिना Google Drive से सभी सिलेबस व PYQ पेपर्स री-चेक करें।</span>' +
        '<button type="button" class="btn btn-green btn-sm" onclick="v172ReanalyzeAllBps()">🔄 सभी पुरानी भर्तियाँ री-चेक करें (' + ADM_DATA.blueprints.length + ')</button>';
      box.insertBefore(bar, box.firstChild);
    }
    box.querySelectorAll('button[onclick*="v14OpenEditBharti"]').forEach(btn => {
      const m = (btn.getAttribute('onclick') || '').match(/v14OpenEditBharti\('([^']*)','([^']*)'\)/);
      if (!m) return;
      if (btn.parentNode && !btn.parentNode.querySelector('.ps1618-split-btn')) {
        const sb = document.createElement('button');
        sb.type = 'button';
        sb.className = 'btn btn-purp btn-sm ps1618-split-btn';
        sb.textContent = '⚖️ स्प्लिट';
        sb.onclick = () => window.v1618OpenSplitModal(m[1], m[2]);
        btn.parentNode.insertBefore(sb, btn.nextSibling);
      }
      if (btn.parentNode && !btn.parentNode.querySelector('.ps172-recheck-btn')) {
        const rb = document.createElement('button');
        rb.type = 'button';
        rb.className = 'btn btn-green btn-sm ps172-recheck-btn';
        rb.textContent = '🔄 री-चेक';
        rb.title = 'Google Drive से पहले से अपलोड सिलेबस व PYQ दोबारा चेक करें';
        rb.onclick = () => window.v172ReanalyzeOneBp(m[1], m[2]);
        btn.parentNode.insertBefore(rb, btn.nextSibling);
      }
    });
  }

  // v17.20: Handled cleanly inside renderAdminSyllabusFolders_ (zero duplicate bars/buttons!)
})();

// =========================================================================
// v16.19 DETERMINISTIC JSON-TO-SVG CHART RENDERER (PIE / BAR / LINE / SCATTER)
// + ZERO DUPLICATE CHART FIX (REMOVES DOUBLE PIE CHART FOREVER!)
// + CLEAN DIFFICULTY PILL IN RESULT / ANSWER KEY REVIEW ONLY
// =========================================================================

(function() {
  const PALETTE = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2', '#ea580c', '#db2777'];

  function injectV1619Css_() {
    if ($('v1619ChartCss')) return;
    const st = document.createElement('style');
    st.id = 'v1619ChartCss';
    st.textContent =
      '.ps1619-chart-card{background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:8px;margin-top:6px;}' +
      '.ps1619-chart-svg{width:100%;max-width:440px;height:auto;display:block;margin:0 auto;}' +
      '.ps1619-legend{display:flex;flex-wrap:wrap;gap:6px 10px;justify-content:center;margin-top:8px;padding-top:7px;border-top:1px dashed #e2e8f0;font-size:12px;color:#0f172a;}' +
      '.ps1619-leg-item{display:inline-flex;align-items:center;gap:5px;font-weight:700;background:#f8fafc;padding:2px 7px;border-radius:6px;border:1px solid #e2e8f0;}' +
      '.ps1619-dot{width:10px;height:10px;border-radius:3px;display:inline-block;flex-shrink:0;}' +
      '.ps1619-total-note{text-align:center;font-size:12px;font-weight:800;color:#1e3a8a;margin-bottom:4px;}' +
      '.ps1619-diff-pill{display:inline-block;font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:99px;margin-left:6px;}' +
      '.ps1619-d-easy{background:#dcfce7;color:#166534;}' +
      '.ps1619-d-mod{background:#fef3c7;color:#92400e;}' +
      '.ps1619-d-hard{background:#fee2e2;color:#991b1b;}';
    document.head.appendChild(st);
  }

  function escXml_(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function polar_(cx, cy, r, deg) {
    const rad = (deg - 90) * Math.PI / 180;
    return { x: +(cx + r * Math.cos(rad)).toFixed(2), y: +(cy + r * Math.sin(rad)).toFixed(2) };
  }

  // Deterministic, 100% Labelled SVG Chart Builder (Works offline, zero clipping, exact math!)
  function renderChartHtml_(ch) {
    if (!ch || typeof ch !== 'object' || !ch.type) return '';
    injectV1619Css_();
    const tp = String(ch.type).toLowerCase();

    if (tp === 'pie' && Array.isArray(ch.items) && ch.items.length >= 2) {
      const items = ch.items.filter(x => x && Number(x.value) > 0);
      const total = items.reduce((a, x) => a + Number(x.value), 0);
      if (total <= 0) return '';
      const cx = 130, cy = 115, r = 92;
      let startAng = 0, paths = '', sliceLabels = '', legItems = '';
      const unit = String(ch.unit || '%');

      items.forEach((it, i) => {
        const val = Number(it.value), pct = (val / total) * 100;
        const sweep = (val / total) * 360;
        const endAng = startAng + sweep;
        const col = PALETTE[i % PALETTE.length];
        if (sweep >= 359.9) {
          paths += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}" stroke="#fff" stroke-width="2"/>`;
        } else {
          const p1 = polar_(cx, cy, r, startAng), p2 = polar_(cx, cy, r, endAng);
          const la = sweep > 180 ? 1 : 0;
          paths += `<path d="M ${cx} ${cy} L ${p1.x} ${p1.y} A ${r} ${r} 0 ${la} 1 ${p2.x} ${p2.y} Z" fill="${col}" stroke="#fff" stroke-width="2"/>`;
        }
        const midAng = startAng + sweep / 2;
        if (pct >= 6) {
          const lp = polar_(cx, cy, r * 0.64, midAng);
          const txtVal = unit === '%' ? `${Math.round(pct * 10) / 10}%` : `${val}`;
          sliceLabels += `<text x="${lp.x}" y="${lp.y}" text-anchor="middle" dominant-baseline="central" fill="#ffffff" font-size="11.5" font-weight="800" font-family="sans-serif">${escXml_(txtVal)}</text>`;
        }
        const legVal = unit === '%' ? `${val}%` : `${val}${unit ? ' ' + unit : ''} (${Math.round(pct)}%)`;
        legItems += `<span class="ps1619-leg-item"><span class="ps1619-dot" style="background:${col};"></span>${esc(it.label)}: ${esc(legVal)}</span>`;
        startAng = endAng;
      });

      const totNote = ch.totalLabel ? `<div class="ps1619-total-note">📌 ${esc(ch.totalLabel)}</div>` : '';
      return `<div class="ps1619-chart-card">${totNote}<svg class="ps1619-chart-svg" viewBox="0 0 260 230" xmlns="http://www.w3.org/2000/svg">${paths}${sliceLabels}</svg><div class="ps1619-legend">${legItems}</div></div>`;
    }

    if (tp === 'bar' && Array.isArray(ch.labels) && Array.isArray(ch.series) && ch.labels.length && ch.series.length) {
      const labels = ch.labels, series = ch.series;
      const W = 400, H = 225, padL = 44, padR = 14, padT = 24, padB = 34;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      let maxV = 0;
      series.forEach(s => (s.values || []).forEach(v => { if (Number(v) > maxV) maxV = Number(v); }));
      if (maxV <= 0) maxV = 10;
      const topV = Math.ceil((maxV * 1.15) / 5) * 5;
      let grid = '', bars = '', xLbls = '', leg = '';

      for (let g = 0; g <= 4; g++) {
        const y = +(padT + plotH - (plotH * g) / 4).toFixed(1);
        const gv = Math.round((topV * g) / 4);
        grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
        grid += `<text x="${padL - 5}" y="${y + 3}" text-anchor="end" fill="#475569" font-size="10" font-family="sans-serif">${gv}</text>`;
      }
      const grpW = plotW / labels.length;
      const barW = Math.min(28, Math.max(10, (grpW * 0.72) / series.length));

      labels.forEach((lbl, li) => {
        const gx = padL + li * grpW;
        const totalBarsW = series.length * barW + (series.length - 1) * 3;
        const startX = gx + (grpW - totalBarsW) / 2;
        series.forEach((sr, si) => {
          const val = Number((sr.values && sr.values[li]) || 0);
          const bh = Math.max(2, (val / topV) * plotH);
          const bx = +(startX + si * (barW + 3)).toFixed(1);
          const by = +(padT + plotH - bh).toFixed(1);
          const col = PALETTE[si % PALETTE.length];
          bars += `<rect x="${bx}" y="${by}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${col}"/>`;
          bars += `<text x="${(bx + barW / 2).toFixed(1)}" y="${Math.max(12, by - 4).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="9.5" font-weight="700" font-family="sans-serif">${val}</text>`;
        });
        xLbls += `<text x="${(gx + grpW / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="#1e293b" font-size="10.5" font-weight="700" font-family="sans-serif">${escXml_(lbl)}</text>`;
      });
      series.forEach((sr, si) => {
        leg += `<span class="ps1619-leg-item"><span class="ps1619-dot" style="background:${PALETTE[si % PALETTE.length]};"></span>${esc(sr.name)}${ch.unit ? ' (' + esc(ch.unit) + ')' : ''}</span>`;
      });
      return `<div class="ps1619-chart-card"><svg class="ps1619-chart-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${grid}<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.5"/><line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.5"/>${bars}${xLbls}</svg><div class="ps1619-legend">${leg}</div></div>`;
    }

    if (tp === 'line' && Array.isArray(ch.labels) && Array.isArray(ch.series) && ch.labels.length && ch.series.length) {
      const labels = ch.labels, series = ch.series;
      const W = 400, H = 225, padL = 44, padR = 20, padT = 24, padB = 34;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      let maxV = 0;
      series.forEach(s => (s.values || []).forEach(v => { if (Number(v) > maxV) maxV = Number(v); }));
      if (maxV <= 0) maxV = 10;
      const topV = Math.ceil((maxV * 1.15) / 5) * 5;
      let grid = '', lines = '', xLbls = '', leg = '';

      for (let g = 0; g <= 4; g++) {
        const y = +(padT + plotH - (plotH * g) / 4).toFixed(1);
        grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
        grid += `<text x="${padL - 5}" y="${y + 3}" text-anchor="end" fill="#475569" font-size="10" font-family="sans-serif">${Math.round((topV * g) / 4)}</text>`;
      }
      const stepX = labels.length > 1 ? plotW / (labels.length - 1) : plotW;
      labels.forEach((lbl, li) => {
        const x = +(padL + li * stepX).toFixed(1);
        xLbls += `<text x="${x}" y="${H - 12}" text-anchor="middle" fill="#1e293b" font-size="10.5" font-weight="700" font-family="sans-serif">${escXml_(lbl)}</text>`;
      });
      series.forEach((sr, si) => {
        const col = PALETTE[si % PALETTE.length], pts = [];
        let dots = '';
        (sr.values || []).slice(0, labels.length).forEach((v, li) => {
          const val = Number(v || 0);
          const x = +(padL + li * stepX).toFixed(1);
          const y = +(padT + plotH - (val / topV) * plotH).toFixed(1);
          pts.push(`${x},${y}`);
          const yOff = si % 2 === 0 ? -8 : 14;
          dots += `<circle cx="${x}" cy="${y}" r="4" fill="${col}" stroke="#fff" stroke-width="1.5"/>`;
          dots += `<text x="${x}" y="${Math.max(12, Math.min(padT + plotH - 4, y + yOff)).toFixed(1)}" text-anchor="middle" fill="${col}" font-size="9.5" font-weight="800" font-family="sans-serif">${val}</text>`;
        });
        lines += `<polyline fill="none" stroke="${col}" stroke-width="2.5" points="${pts.join(' ')}"/>${dots}`;
        leg += `<span class="ps1619-leg-item"><span class="ps1619-dot" style="background:${col};"></span>${esc(sr.name)}${ch.unit ? ' (' + esc(ch.unit) + ')' : ''}</span>`;
      });
      return `<div class="ps1619-chart-card"><svg class="ps1619-chart-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${grid}<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.5"/><line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.5"/>${lines}${xLbls}</svg><div class="ps1619-legend">${leg}</div></div>`;
    }

    if (tp === 'scatter' && Array.isArray(ch.points) && ch.points.length >= 2) {
      const pts = ch.points;
      const W = 400, H = 230, padL = 46, padR = 20, padT = 20, padB = 38;
      const plotW = W - padL - padR, plotH = H - padT - padB;
      let maxX = 0, maxY = 0;
      pts.forEach(p => { if (Number(p.x) > maxX) maxX = Number(p.x); if (Number(p.y) > maxY) maxY = Number(p.y); });
      maxX = Math.ceil((maxX * 1.15) / 5) * 5 || 10;
      maxY = Math.ceil((maxY * 1.15) / 5) * 5 || 10;
      let grid = '', dots = '';
      for (let g = 0; g <= 4; g++) {
        const y = +(padT + plotH - (plotH * g) / 4).toFixed(1);
        const x = +(padL + (plotW * g) / 4).toFixed(1);
        grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
        grid += `<text x="${padL - 5}" y="${y + 3}" text-anchor="end" fill="#475569" font-size="9.5" font-family="sans-serif">${Math.round((maxY * g) / 4)}</text>`;
        grid += `<line x1="${x}" y1="${padT}" x2="${x}" y2="${padT + plotH}" stroke="#f1f5f9" stroke-width="1"/>`;
        grid += `<text x="${x}" y="${padT + plotH + 14}" text-anchor="middle" fill="#475569" font-size="9.5" font-family="sans-serif">${Math.round((maxX * g) / 4)}</text>`;
      }
      pts.forEach(p => {
        const cx = +(padL + (Number(p.x) / maxX) * plotW).toFixed(1);
        const cy = +(padT + plotH - (Number(p.y) / maxY) * plotH).toFixed(1);
        const tag = `${p.label ? p.label + ' ' : ''}(${p.x},${p.y})`;
        dots += `<circle cx="${cx}" cy="${cy}" r="4.5" fill="#2563eb" stroke="#fff" stroke-width="1.5"/>`;
        dots += `<text x="${cx}" y="${Math.max(12, cy - 8).toFixed(1)}" text-anchor="middle" fill="#1e3a8a" font-size="9" font-weight="700" font-family="sans-serif">${escXml_(tag)}</text>`;
      });
      const axLbl = `<text x="${padL + plotW / 2}" y="${H - 5}" text-anchor="middle" fill="#0f172a" font-size="10.5" font-weight="800" font-family="sans-serif">${escXml_(ch.xLabel || 'X')}</text>` +
                    `<text x="12" y="${padT + plotH / 2}" text-anchor="middle" fill="#0f172a" font-size="10.5" font-weight="800" font-family="sans-serif" transform="rotate(-90 12 ${padT + plotH / 2})">${escXml_(ch.yLabel || 'Y')}</text>`;
      return `<div class="ps1619-chart-card"><svg class="ps1619-chart-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${grid}<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.5"/><line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#64748b" stroke-width="1.5"/>${dots}${axLbl}</svg></div>`;
    }
    return '';
  }

  function hasRealTbl19_(q) { return !!(q && q.di_table && Array.isArray(q.di_table.rows) && q.di_table.rows.length >= 2); }
  function hasChart19_(q) { return !!(q && q.chart_data && q.chart_data.type); }
  function hasVisualData21_(q) { return !!(q && q.visual_data && typeof q.visual_data === 'object' && q.visual_data.type); }

  // v17.21 DETERMINISTIC REASONING/MATH VISUAL ENGINE (3D Isometric Dice, Open Dice Net, Grid Matrix, Venn)
  function renderVisualData21_(vd) {
    if (!vd || typeof vd !== 'object' || !vd.type) return '';
    injectV1619Css_();
    const tp = String(vd.type).toLowerCase().trim();

    if (tp === 'dice_views' && Array.isArray(vd.views) && vd.views.length >= 2) {
      const views = vd.views.slice(0, 4), n = views.length;
      const cellW = 115, padX = 12, W = n * cellW + padX * 2, H = 136;
      let body = '';
      views.forEach((vw, idx) => {
        const cx = padX + idx * cellW + cellW / 2, cy = 62, r = 36;
        const dx = 31, dy = 18;
        // Isometric Cube vertices: center(cx,cy), top(cx,cy-2*dy), topLeft(cx-dx,cy-dy), topRight(cx+dx,cy-dy), botLeft(cx-dx,cy+dy), botRight(cx+dx,cy+dy), bot(cx,cy+2*dy)
        const pTop = `${cx},${cy - 2 * dy} ${cx + dx},${cy - dy} ${cx},${cy} ${cx - dx},${cy - dy}`;
        const pFront = `${cx - dx},${cy - dy} ${cx},${cy} ${cx},${cy + 2 * dy} ${cx - dx},${cy + dy}`;
        const pRight = `${cx},${cy} ${cx + dx},${cy - dy} ${cx + dx},${cy + dy} ${cx},${cy + 2 * dy}`;
        const fSz = s => String(s || '').length >= 3 ? 11 : 15;
        body +=
          `<polygon points="${pTop}" fill="#dbeafe" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>` +
          `<polygon points="${pFront}" fill="#ffffff" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>` +
          `<polygon points="${pRight}" fill="#e2e8f0" stroke="#1e3a8a" stroke-width="2" stroke-linejoin="round"/>` +
          `<text x="${cx}" y="${cy - dy}" text-anchor="middle" dominant-baseline="central" fill="#0f172a" font-size="${fSz(vw.top)}" font-weight="900" font-family="sans-serif">${escXml_(vw.top)}</text>` +
          `<text x="${cx - dx / 2}" y="${cy + dy / 2}" text-anchor="middle" dominant-baseline="central" fill="#0f172a" font-size="${fSz(vw.front)}" font-weight="900" font-family="sans-serif">${escXml_(vw.front)}</text>` +
          `<text x="${cx + dx / 2}" y="${cy + dy / 2}" text-anchor="middle" dominant-baseline="central" fill="#1e3a8a" font-size="${fSz(vw.right)}" font-weight="900" font-family="sans-serif">${escXml_(vw.right)}</text>` +
          `<text x="${cx}" y="${H - 12}" text-anchor="middle" fill="#334155" font-size="11.5" font-weight="800" font-family="sans-serif">(${escXml_(vw.label || String(idx + 1))})</text>`;
      });
      return `<div class="ps1619-chart-card"><svg class="ps1619-chart-svg" style="max-width:${Math.min(460, W + 40)}px;" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${body}</svg></div>`;
    }

    if (tp === 'dice_net' && Array.isArray(vd.cells) && vd.cells.length === 6) {
      let minR = 99, maxR = -1, minC = 99, maxC = -1;
      vd.cells.forEach(cl => {
        if (cl.r < minR) minR = cl.r; if (cl.r > maxR) maxR = cl.r;
        if (cl.c < minC) minC = cl.c; if (cl.c > maxC) maxC = cl.c;
      });
      const sz = 44, pad = 14, cols = (maxC - minC + 1), rows = (maxR - minR + 1);
      const W = cols * sz + pad * 2, H = rows * sz + pad * 2;
      let body = '';
      vd.cells.forEach((cl, i) => {
        const x = pad + (cl.c - minC) * sz, y = pad + (cl.r - minR) * sz;
        const bg = i % 2 === 0 ? '#eff6ff' : '#ffffff';
        body +=
          `<rect x="${x}" y="${y}" width="${sz}" height="${sz}" rx="4" fill="${bg}" stroke="#1e3a8a" stroke-width="2"/>` +
          `<text x="${x + sz / 2}" y="${y + sz / 2}" text-anchor="middle" dominant-baseline="central" fill="#0f172a" font-size="${String(cl.val || '').length >= 3 ? 12 : 17}" font-weight="900" font-family="sans-serif">${escXml_(cl.val)}</text>`;
      });
      return `<div class="ps1619-chart-card"><svg class="ps1619-chart-svg" style="max-width:${Math.min(340, W + 30)}px;" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${body}</svg></div>`;
    }

    if (tp === 'grid_matrix' && Array.isArray(vd.rows) && vd.rows.length >= 2) {
      const trs = vd.rows.map(r => '<tr>' + (Array.isArray(r) ? r : []).map(cell => {
        const s = String(cell == null ? '' : cell).trim(), isQ = s === '?' || s === '？';
        return `<td style="min-width:52px;height:42px;font-size:15px;font-weight:900;text-align:center;border:2px solid #1e3a8a;background:${isQ ? '#fef3c7' : '#ffffff'};color:${isQ ? '#b45309' : '#0f172a'};">${esc(s)}</td>`;
      }).join('') + '</tr>').join('');
      return `<div class="ps1619-chart-card" style="display:flex;justify-content:center;"><table style="border-collapse:collapse;margin:4px auto;"><tbody>${trs}</tbody></table></div>`;
    }

    if (tp === 'venn' && Array.isArray(vd.labels) && vd.labels.length >= 2) {
      const lbs = vd.labels, regs = Array.isArray(vd.regions) ? vd.regions : [];
      if (lbs.length === 2) {
        const W = 320, H = 180;
        const svg =
          `<circle cx="122" cy="96" r="62" fill="rgba(37,99,235,0.16)" stroke="#2563eb" stroke-width="2.2"/>` +
          `<circle cx="198" cy="96" r="62" fill="rgba(22,163,74,0.16)" stroke="#16a34a" stroke-width="2.2"/>` +
          `<text x="92" y="22" text-anchor="middle" fill="#1e3a8a" font-size="12" font-weight="800" font-family="sans-serif">${escXml_(lbs[0])}</text>` +
          `<text x="228" y="22" text-anchor="middle" fill="#166534" font-size="12" font-weight="800" font-family="sans-serif">${escXml_(lbs[1])}</text>` +
          (regs[0] ? `<text x="96" y="98" text-anchor="middle" fill="#0f172a" font-size="14" font-weight="900" font-family="sans-serif">${escXml_(regs[0])}</text>` : '') +
          (regs[1] ? `<text x="160" y="98" text-anchor="middle" fill="#0f172a" font-size="14" font-weight="900" font-family="sans-serif">${escXml_(regs[1])}</text>` : '') +
          (regs[2] ? `<text x="224" y="98" text-anchor="middle" fill="#0f172a" font-size="14" font-weight="900" font-family="sans-serif">${escXml_(regs[2])}</text>` : '');
        return `<div class="ps1619-chart-card"><svg class="ps1619-chart-svg" style="max-width:340px;" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${svg}</svg></div>`;
      }
      const W = 340, H = 220;
      const pts = [[126,86],[214,86],[170,152],[170,74],[136,126],[204,126],[170,112]];
      let regTxt = '';
      pts.forEach((pt, idx) => { if (regs[idx]) regTxt += `<text x="${pt[0]}" y="${pt[1]}" text-anchor="middle" dominant-baseline="central" fill="#0f172a" font-size="13" font-weight="900" font-family="sans-serif">${escXml_(regs[idx])}</text>`; });
      const svg =
        `<circle cx="138" cy="88" r="58" fill="rgba(37,99,235,0.14)" stroke="#2563eb" stroke-width="2"/>` +
        `<circle cx="202" cy="88" r="58" fill="rgba(22,163,74,0.14)" stroke="#16a34a" stroke-width="2"/>` +
        `<circle cx="170" cy="142" r="58" fill="rgba(245,158,11,0.16)" stroke="#d97706" stroke-width="2"/>` +
        `<text x="92" y="22" text-anchor="middle" fill="#1e3a8a" font-size="11.5" font-weight="800" font-family="sans-serif">${escXml_(lbs[0])}</text>` +
        `<text x="248" y="22" text-anchor="middle" fill="#166534" font-size="11.5" font-weight="800" font-family="sans-serif">${escXml_(lbs[1])}</text>` +
        `<text x="170" y="213" text-anchor="middle" fill="#92400e" font-size="11.5" font-weight="800" font-family="sans-serif">${escXml_(lbs[2])}</text>` + regTxt;
      return `<div class="ps1619-chart-card"><svg class="ps1619-chart-svg" style="max-width:360px;" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${svg}</svg></div>`;
    }
    return '';
  }

  function safeSvg19_(q) {
    if (!q || !q.svg || hasChart19_(q) || hasVisualData21_(q)) return '';
    const c = (typeof window.cleanSvg_ === 'function') ? window.cleanSvg_(q.svg) : '';
    return c ? ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c)) : '';
  }
  function isValidPassage19_(q) {
    if (!q || !q.di_text) return false;
    const s = String(q.di_text).trim();
    if (!s || s.length < 180) return false;
    if (/(सूत्र|formula|hint|संकेत|ट्रिक|पूर्ण\s*वृत्त|360\s*°|उत्तर\s*:|answer\s*:)/i.test(s)) return false;
    if (q.lang_lock === 'HI') return s.length >= 350;
    if (q.lang_lock === 'EN') return s.length >= 450;
    return s.length >= 220 && !/[=×÷]/.test(s);
  }

  function buildSingleCleanBox19_(q) {
    if (!q) return '';
    const hasTbl = hasRealTbl19_(q), hasCh = hasChart19_(q), hasVis = hasVisualData21_(q), svgUri = safeSvg19_(q), hasCtx = isValidPassage19_(q);
    if (!hasTbl && !hasCh && !hasVis && !svgUri && !hasCtx) return '';

    const isEnRc = q.lang_lock === 'EN';
    const rawTitle = String(q.di_title || (q.visual_data && q.visual_data.title) || (q.chart_data && q.chart_data.title) || '').trim();
    const safeTitle = (rawTitle && !/(गणना|व्याख्या|सूत्र|formula|hint|संकेत|ट्रिक)/i.test(rawTitle))
      ? rawTitle
      : (isEnRc ? 'Reading Comprehension Passage (English Only)' : (hasTbl ? 'दिया गया डेटा (तालिका)' : (hasCh ? 'दिया गया ग्राफ / चार्ट' : ((hasVis || svgUri) ? 'दिया गया आरेख / आकृति' : 'गद्यांश / निर्देश'))));
    const icon = isEnRc ? '📖' : ((hasTbl || hasCh) ? '📊' : (hasVis ? '🎲' : (hasCtx ? '📖' : '📐')));

    let inner = `<div class="ps169-di-title">${icon} ${esc(safeTitle)}${isEnRc ? ' <span class="badge b-warn" style="margin-left:auto;font-size:10px;">English Only</span>' : ''}</div>`;
    if (hasCtx) inner += `<div class="ps169-di-text" style="${isEnRc ? 'font-size:13.5px;line-height:1.65;color:#0f172a;text-align:justify;' : ''}">${esc(String(q.di_text).trim())}</div>`;
    if (hasTbl) {
      const ths = Array.isArray(q.di_table.headers) && q.di_table.headers.length ? `<thead><tr>${q.di_table.headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>` : '';
      const trs = `<tbody>${q.di_table.rows.map(r => `<tr>${(Array.isArray(r) ? r : [r]).map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;
      inner += `<div class="ps169-di-tbl-wrap"><table class="ps169-di-tbl">${ths}${trs}</table></div>`;
    }
    if (hasVis) inner += renderVisualData21_(q.visual_data);
    else if (hasCh) inner += renderChartHtml_(q.chart_data);
    else if (svgUri) inner += `<div class="ps13-fig-wrap" style="margin:6px 0 0;"><img class="ps13-fig-img" src="${svgUri}" alt="प्रश्न आकृति / ग्राफ" loading="eager"></div>`;

    return `<div class="ps169-di-box" data-ps1619="1" style="${isEnRc ? 'background:#fffbeb;border-color:#f59e0b;' : ''}">${inner}</div>`;
  }

  window.figBoxHtml_ = function(q) { return buildSingleCleanBox19_(q); };

  // ZERO DUPLICATE FIX: Removes BOTH older .ps169-di-box AND stray raw .ps13-fig-wrap before rendering ONCE!
  function renderCleanSingleQuestion19_(rootEl, list, idx) {
    if (!rootEl || !Array.isArray(list) || !list[idx]) return;
    const cur = list[idx];
    rootEl.querySelectorAll('.ps169-di-box').forEach(b => b.remove());
    Array.from(rootEl.children).forEach(ch => { if (ch.classList && ch.classList.contains('ps13-fig-wrap')) ch.remove(); });
    rootEl.querySelectorAll(':scope > div > .ps13-fig-wrap').forEach(w => { if (!w.closest('.ps13-opt-grid')) w.remove(); });

    let targetQ = cur;
    if (!hasRealTbl19_(cur) && !hasChart19_(cur) && !hasVisualData21_(cur) && !safeSvg19_(cur) && !isValidPassage19_(cur)) {
      const g = String(cur.di_group || '').trim();
      if (g) {
        const donor = list.find(x => x && String(x.di_group || '').trim() === g && (hasRealTbl19_(x) || hasChart19_(x) || safeSvg19_(x) || isValidPassage19_(x)));
        if (donor) {
          targetQ = Object.assign({}, cur, {
            di_title: donor.di_title || '', di_text: donor.di_text || '',
            di_table: donor.di_table || null, chart_data: donor.chart_data || null, visual_data: donor.visual_data || null,
            svg: donor.svg || '', lang_lock: cur.lang_lock || donor.lang_lock || ''
          });
        }
      }
    }

    const qTxt19 = (String(cur.q || '') + ' ' + String(cur.q_en || '')).toLowerCase();
    const isFigQ19 = /(आकृति|चित्र|पासा|पासे|घन|दर्पण|जल\s*प्रतिबिंब|कागज|वेन|मैट्रिक्स|आव्यूह|त्रिभुज|वर्ग|पैटर्न|figure|diagram|dice|cube|mirror|water|paper|shape|pattern|embedded|venn|matrix)/i.test(qTxt19);
    if (!isFigQ19 && /(बैठक\s*व्यवस्था|पंक्ति\s*में\s*बैठे|वृत्ताकार\s*मेज|रैंकिंग|कोड\s*भाषा|कूट\s*भाषा|रक्त\s*संबंध|sitting\s*arrangement|seating\s*arrangement|coding[\s-]*decoding|blood\s*relation)/i.test(qTxt19) && targetQ.svg && !hasRealTbl19_(targetQ) && !hasChart19_(targetQ) && !hasVisualData21_(targetQ)) {
      targetQ = Object.assign({}, targetQ, { svg: '' });
    }
    const html = buildSingleCleanBox19_(targetQ);
    if (html) {
      const firstOpt = rootEl.querySelector('.opt, .ps13-opt-grid');
      if (firstOpt) firstOpt.insertAdjacentHTML('beforebegin', html);
      else rootEl.insertAdjacentHTML('beforeend', html);
    }
  }

  function diffPillHtml_(diff) {
    if (!diff) return '';
    const d = String(diff).toLowerCase();
    if (d === 'hard') return '<span class="ps1619-diff-pill ps1619-d-hard">🔴 कठिन</span>';
    if (d === 'easy') return '<span class="ps1619-diff-pill ps1619-d-easy">🟢 सरल</span>';
    return '<span class="ps1619-diff-pill ps1619-d-mod">🟡 मध्यम</span>';
  }

  function patchResultCard19_(rootEl, getInfo) {
    if (!rootEl) return;
    injectV1619Css_();
    rootEl.querySelectorAll('.ps12-qcard').forEach(card => {
      const info = getInfo(card);
      if (!info || !info.list || !info.list[info.idx]) return;
      const q = info.list[info.idx];
      if (q.diff && !card.querySelector('.ps1619-diff-pill')) {
        const b = card.querySelector('b');
        if (b) b.insertAdjacentHTML('afterend', diffPillHtml_(q.diff));
      }
      card.querySelectorAll('.ps169-di-box').forEach(x => x.remove());
      Array.from(card.children).forEach(ch => { if (ch.classList && ch.classList.contains('ps13-fig-wrap')) ch.remove(); });
      const html = buildSingleCleanBox19_(q);
      if (html) {
        const opts = card.querySelector('.ps12-opts');
        if (opts) opts.insertAdjacentHTML('beforebegin', html);
      }
    });
  }

  const _v1619OrigDQ = window.renderDailyQ;
  if (typeof _v1619OrigDQ === 'function') {
    window.renderDailyQ = function() { _v1619OrigDQ(); if (DAILY && Array.isArray(DAILY.questions)) renderCleanSingleQuestion19_($('dlQBody'), DAILY.questions, DAILY.qIdx); };
  }
  const _v1619OrigCBT = window.renderCBT;
  if (typeof _v1619OrigCBT === 'function') {
    window.renderCBT = function() { _v1619OrigCBT(); if (CBT && CBT.secs && CBT.secs[CBT.secIdx]) renderCleanSingleQuestion19_($('cbtQBody'), CBT.questions[CBT.secs[CBT.secIdx].key] || [], CBT.qIdx); };
  }
  const _v1619OrigDR = window.renderDailyResult;
  if (typeof _v1619OrigDR === 'function') {
    window.renderDailyResult = function() {
      _v1619OrigDR();
      if (DAILY && Array.isArray(DAILY.questions)) {
        patchResultCard19_($('dailyResultCard'), card => {
          const b = card.querySelector('b'), m = b && String(b.textContent || '').match(/^Q(\d+)\./);
          return m ? { list: DAILY.questions, idx: Number(m[1]) - 1 } : null;
        });
      }
    };
  }
  const _v1619OrigAK = window.renderAnswerKey;
  if (typeof _v1619OrigAK === 'function') {
    window.renderAnswerKey = function(d) {
      _v1619OrigAK(d);
      if (!d || !d.questions) return;
      const secs = buildSecs(d.questions, d.subjects), byName = {};
      secs.forEach(s => { byName[String(s.name || '').trim()] = s.key; });
      patchResultCard19_($('keyContent'), card => {
        const dSec = card.dataset && card.dataset.sec, dQi = card.dataset && card.dataset.qi;
        if (dSec && dQi !== undefined && d.questions[dSec]) return { list: d.questions[dSec], idx: Number(dQi) };
        const btn = card.querySelector('button[onclick*="openObjModal"]');
        if (btn) {
          const m = (btn.getAttribute('onclick') || '').match(/openObjModal\('[^']*','([^']*)',(\d+),/);
          if (m && d.questions[m[1]]) return { list: d.questions[m[1]], idx: Number(m[2]) };
        }
        const bdg = card.querySelector('.between .badge.b-info'), qm = card.textContent.match(/\bQ(\d+)\./);
        const sk = bdg ? byName[String(bdg.textContent || '').trim()] : (secs.length === 1 ? secs[0].key : '');
        return (sk && qm && d.questions[sk]) ? { list: d.questions[sk], idx: Number(qm[1]) - 1 } : null;
      });
    };
  }
})();

// =========================================================================
// v16.22 BULLETPROOF ADMIN OBJECTIONS UI FIX (TAB-ID INDEPENDENT!)
// Fixes buttons & Q/A-B-C-D options not showing when tab ID is atab-obj / etc.
// Scans ANY table row matching OBJ... using MutationObserver + Tab Click + Render hook
// =========================================================================

(function() {
  function injectV1622Css_() {
    if ($('v1622ObjCss')) return;
    const st = document.createElement('style');
    st.id = 'v1622ObjCss';
    st.textContent =
      '.ps1620-qbox{background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;margin:6px 0;font-size:12px;line-height:1.45;text-align:left;}' +
      '.ps1620-qt{font-weight:800;color:#0f172a;margin-bottom:5px;}' +
      '.ps1620-olist{display:flex;flex-direction:column;gap:4px;}' +
      '.ps1620-opt{padding:4px 7px;border-radius:6px;border:1px solid #e2e8f0;background:#fff;color:#1e293b;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}' +
      '.ps1620-opt-off{background:#f0fdf4;border-color:#86efac;color:#166534;font-weight:700;}' +
      '.ps1620-opt-clm{background:#fefce8;border-color:#fde047;color:#854d0e;font-weight:700;}' +
      '.ps1620-opt-both{background:#eff6ff;border-color:#93c5fd;color:#1e3a8a;font-weight:700;}' +
      '.ps1620-warn{background:#fef2f2;border:1px solid #fca5a5;color:#991b1b;font-weight:700;padding:4px 7px;border-radius:6px;margin-top:5px;font-size:11.5px;}' +
      '.ps1620-sol{font-size:11.5px;color:#334155;margin-top:5px;padding-top:5px;border-top:1px dashed #cbd5e1;}' +
      '.ps1622-actbar{margin-top:7px;padding-top:6px;border-top:1px dashed #cbd5e1;}';
    document.head.appendChild(st);
  }

  function fmtRem24h22_(isoStr) {
    if (!isoStr) return '';
    const t = Date.parse(String(isoStr).replace(' ', 'T'));
    if (isNaN(t)) return '';
    const remMs = (t + 24 * 60 * 60 * 1000) - Date.now();
    if (remMs <= 0) return '⏰ 24 घंटे पूरे — AI स्वतः निर्णय प्रक्रिया में';
    const hrs = Math.floor(remMs / 3600000), mins = Math.floor((remMs % 3600000) / 60000);
    return `⏳ एडमिन निर्णय हेतु ${hrs} घंटे ${mins} मिनट शेष (फिर AI स्वतः निर्णय लेगा)`;
  }

  function buildQBox22_(o) {
    if (!o || (!o.QuestionText && (!Array.isArray(o.OptionsList) || !o.OptionsList.length))) return '';
    const oIdx = Number(o.OfficialAns), cIdx = (o.ClaimedAns !== undefined && o.ClaimedAns !== '') ? Number(o.ClaimedAns) : -1;
    const optsHtml = (Array.isArray(o.OptionsList) ? o.OptionsList : []).map((op, i) => {
      const ch = String.fromCharCode(65 + i);
      const isOff = !isNaN(oIdx) && i === oIdx, isClm = !isNaN(cIdx) && i === cIdx;
      const cls = (isOff && isClm) ? 'ps1620-opt ps1620-opt-both' : (isOff ? 'ps1620-opt ps1620-opt-off' : (isClm ? 'ps1620-opt ps1620-opt-clm' : 'ps1620-opt'));
      const enPart = (Array.isArray(o.OptionsEnList) && o.OptionsEnList[i] && String(o.OptionsEnList[i]).trim() !== String(op).trim()) ? ` / ${esc(o.OptionsEnList[i])}` : '';
      let bdg = '';
      if (isOff) bdg += '<span class="badge b-on" style="font-size:10px;">✅ आधिकारिक (' + ch + ')</span> ';
      if (isClm) bdg += '<span class="badge b-warn" style="font-size:10px;">🚩 छात्र दावा (' + ch + ')</span>';
      return `<div class="${cls}"><span><b>(${ch})</b> ${esc(op)}${enPart}</span><span>${bdg}</span></div>`;
    }).join('');
    return `<div class="ps1620-qbox">` +
      (o.QuestionText ? `<div class="ps1620-qt">❓ ${esc(o.QuestionText)}${o.QuestionTextEn ? '<div style="font-weight:500;color:#475569;margin-top:2px;">' + esc(o.QuestionTextEn) + '</div>' : ''}</div>` : '') +
      `<div class="ps1620-olist">${optsHtml}</div>` +
      (o.OptionsWarning ? `<div class="ps1620-warn">${esc(o.OptionsWarning)}</div>` : '') +
      (o.CurrentSol ? `<div class="ps1620-sol"><b>व्याख्या:</b> ${esc(o.CurrentSol)}</div>` : '') +
    `</div>`;
  }

  window.v1621SubmitDecideModal = async function(oid, decision, clmAns) {
    const inp = $('v1621DecideNote');
    const note = inp ? inp.value.trim() : '';
    closeModal();
    const r = await admCall('निर्णय सेव हो रहा है व छात्र को नोटिफिकेशन जा रहा है...', 'adminDecideObjectionV21', ADM_PASS, oid, decision, clmAns, note);
    if (r && r.ok) { alert(r.message); refreshAdminData(); }
  };

  window.v1621AdminDecide = function(oid, decision, clmAns) {
    const lblMap = { APPROVED: '✅ दावा स्वीकार (Approve)', BONUS: '🎁 बोनस अंक दें (Bonus)', REJECTED: '❌ अस्वीकृत करें (Reject)' };
    openModal(
      '<div class="between mb"><h3 style="color:var(--navy);">' + esc(lblMap[decision] || decision) + ' (' + esc(oid) + ')</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>' +
      '<div class="grid">' +
        '<div><label>छात्र को भेजने हेतु संक्षिप्त कारण लिखें (वैकल्पिक)</label><textarea id="v1621DecideNote" rows="3" placeholder="जैसे: NCERT संदर्भ के अनुसार उत्तर संशोधित / बोनस स्वीकृत..."></textarea></div>' +
        '<div class="flex" style="justify-content:flex-end;gap:8px;">' +
          '<button type="button" class="btn btn-out" onclick="closeModal()">रद्द करें</button>' +
          '<button type="button" class="btn ' + (decision === 'REJECTED' ? 'btn-red' : 'btn-green') + '" onclick="v1621SubmitDecideModal(\'' + escJs(oid) + '\',\'' + escJs(decision) + '\',' + Number(clmAns) + ')">✅ निर्णय सेव करें</button>' +
        '</div>' +
      '</div>'
    );
    setTimeout(() => { const el = $('v1621DecideNote'); if (el) el.focus(); }, 60);
  };

  window.v1621AdminReverify = async function(oid) {
    const r = await admCall('AI प्रश्न, चारों विकल्प व अपलोड फ़ाइल की पुनः जाँच कर रहा है...', 'adminReverifyObjectionV21', ADM_PASS, oid);
    if (r && r.ok) { alert(r.message); refreshAdminData(); }
  };

  let _v1622Timer = null;
  function mountObjectionsUI22_() {
    injectV1622Css_();
    const list = (typeof ADM_DATA !== 'undefined' && ADM_DATA && Array.isArray(ADM_DATA.objections))
      ? ADM_DATA.objections
      : ((typeof ADM_DATA !== 'undefined' && ADM_DATA && Array.isArray(ADM_DATA.objs)) ? ADM_DATA.objs : []);
    const byId = {};
    list.forEach(o => {
      if (o && o.ObjId) byId[String(o.ObjId).replace(/\s+/g, '').toUpperCase()] = o;
    });

    // Scan ALL table rows (works regardless of whether tab ID is atab-obj, atab-objections, or anything else!)
    document.querySelectorAll('table tbody tr').forEach(tr => {
      const tds = tr.querySelectorAll('td');
      if (tds.length < 6) return;
      const oidClean = String(tds[0].textContent || '').replace(/\s+/g, '').trim();
      if (!/^OBJ/i.test(oidClean) && !byId[oidClean.toUpperCase()]) return;

      const o = byId[oidClean.toUpperCase()] || { ObjId: oidClean, ClaimedAns: 0 };
      const realOid = o.ObjId || oidClean;

      // 1. Mount Full Question + All 4 Options (A, B, C, D) in column 4 (दावा, तर्क व प्रमाण)
      if (!tds[3].querySelector('.ps1620-qbox')) {
        const qBox = buildQBox22_(o);
        if (qBox) tds[3].insertAdjacentHTML('afterbegin', qBox);
      }

      // 2. Style Status badge in column 5 (स्थिति)
      const st = String(o.Status || '').toUpperCase();
      if (st === 'PENDING_ADMIN' && !tds[4].dataset.ps1622St) {
        tds[4].innerHTML = '<span class="badge b-warn">⏳ एडमिन निर्णय लंबित (24h)</span>';
        tds[4].dataset.ps1622St = '1';
      } else if (st === 'BONUS' && !tds[4].dataset.ps1622St) {
        tds[4].innerHTML = '<span class="badge b-info">🎁 BONUS</span>';
        tds[4].dataset.ps1622St = '1';
      }

      // 3. Mount AI Proof Report + 24h SLA + 4 Action Buttons in column 6 (कार्रवाई) — remove legacy 3 buttons if present
      if (!tds[5].querySelector('.ps1622-actbar')) {
        tds[5].querySelectorAll('button[onclick*="admAIObj"],button[onclick*="admResObj"]').forEach(b => {
          const wrap = b.closest('.flex');
          if (wrap && tds[5].contains(wrap)) wrap.remove(); else b.remove();
        });
        const proofHtml = o.AiProofReport
          ? `<div style="background:#eff6ff;border:1px solid #93c5fd;border-radius:6px;padding:5px 7px;margin:4px 0;font-size:11.5px;color:#1e3a8a;"><b>📎 AI फ़ाइल जाँच:</b> ${esc(o.AiProofReport)}</div>`
          : '';
        const slaHtml = st === 'PENDING_ADMIN'
          ? `<div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:6px;padding:4px 7px;margin:4px 0;font-size:11px;font-weight:700;color:#92400e;">${esc(fmtRem24h22_(o.PendingSince || o.CreatedAt))}</div>`
          : '';
        const clmA = (o.ClaimedAns !== undefined && o.ClaimedAns !== '') ? Number(o.ClaimedAns) : 0;
        const bar = document.createElement('div');
        bar.className = 'ps1622-actbar';
        bar.innerHTML =
          proofHtml + slaHtml +
          `<div class="flex" style="gap:5px;flex-wrap:wrap;margin-top:6px;">` +
            `<button type="button" class="btn btn-green btn-sm" onclick="v1621AdminDecide('${escJs(realOid)}','APPROVED',${clmA})">✅ Approve</button>` +
            `<button type="button" class="btn btn-blue btn-sm" onclick="v1621AdminDecide('${escJs(realOid)}','BONUS',-1)">🎁 बोनस</button>` +
            `<button type="button" class="btn btn-red btn-sm" onclick="v1621AdminDecide('${escJs(realOid)}','REJECTED',-1)">❌ Reject</button>` +
            `<button type="button" class="btn btn-purp btn-sm" onclick="v1621AdminReverify('${escJs(realOid)}')">🤖 AI + फ़ाइल जाँच</button>` +
          `</div>`;
        tds[5].appendChild(bar);
      }

      const card = tr.closest('.card');
      const h3 = card && card.querySelector('h3');
      if (h3 && !h3.querySelector('.ps1622-ver')) {
        h3.insertAdjacentHTML('beforeend', ' <span class="badge b-on ps1622-ver" style="font-size:10px;margin-left:6px;">AI फ़ाइल जाँच + 24h SLA सक्रिय</span>');
      }
    });
  }

  function scheduleMount22_() {
    if (_v1622Timer) clearTimeout(_v1622Timer);
    _v1622Timer = setTimeout(mountObjectionsUI22_, 60);
  }

  const _v1622OrigAdm = window.renderAdminDashboard;
  if (typeof _v1622OrigAdm === 'function') {
    window.renderAdminDashboard = function() { _v1622OrigAdm(); scheduleMount22_(); };
  }

  document.addEventListener('click', function(ev) {
    if (ev.target && ev.target.closest && ev.target.closest('button')) scheduleMount22_();
  }, true);

  if (typeof MutationObserver !== 'undefined') {
    const obs = new MutationObserver(function(muts) {
      for (let i = 0; i < muts.length; i++) {
        if (muts[i].addedNodes && muts[i].addedNodes.length) { scheduleMount22_(); break; }
      }
    });
    const startObs = () => {
      const root = $('adminPortalView') || document.body;
      if (root) obs.observe(root, { childList: true, subtree: true });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startObs);
    else startObs();
  }

  setTimeout(mountObjectionsUI22_, 350);
  setTimeout(mountObjectionsUI22_, 1200);
})();

// =========================================================================
// v17.1 RANKNAGAR CLEAN FULL-SCREEN EXAM + OPTION ALIGNMENT + MOBILE LOCK
// =========================================================================
(function() {
  function injectV171Css_() {
    if ($('rn171MasterCss')) return;
    const st = document.createElement('style');
    st.id = 'rn171MasterCss';
    st.textContent = [
      'html,body{max-width:100%!important;overflow-x:clip!important;overscroll-behavior-x:none!important;touch-action:pan-y;}',
      '.wrap,.hdr{max-width:100%!important;overflow-x:clip!important;}',
      '.card,.q-box,.modal-box{max-width:100%!important;word-wrap:break-word;overflow-wrap:break-word;}',
      'img,svg{max-width:100%;height:auto;}',
      '.brand-logo{width:38px!important;height:38px!important;}',
      '.tbl-wrap,.ps169-di-tbl-wrap{max-width:100%!important;overflow-x:auto!important;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;}',
      /* Option (A)/(B)/(C)/(D) never wraps onto a second line */
      '.opt{display:flex!important;align-items:flex-start!important;gap:9px!important;line-height:1.45!important;}',
      '.opt > b:first-child,.opt > strong:first-child,.opt > span:first-child{white-space:nowrap!important;flex-shrink:0!important;overflow-wrap:normal!important;word-break:normal!important;}',
      '.opt > *:last-child{min-width:0;flex:1;overflow-wrap:break-word;}',
      /* Clean Full-Screen Exam Focus Mode */
      'body.ps1610-exam-focus{background:#ffffff!important;}',
      'body.ps1610-exam-focus .wrap{max-width:860px!important;margin:0 auto!important;padding:0!important;}',
      'body.ps1610-exam-focus #dailyHallCard:not(.hidden),body.ps1610-exam-focus #cbtHallCard:not(.hidden){min-height:100dvh!important;margin:0!important;border:none!important;border-radius:0!important;box-shadow:none!important;padding:8px 10px calc(72px + env(safe-area-inset-bottom,0px))!important;background:#ffffff!important;}',
      'body.ps1610-exam-focus .q-box{background:#ffffff!important;border:none!important;padding:4px 2px!important;margin:4px 0!important;}',
      'body.ps1610-exam-focus .rn171-lang-slim{padding:5px 8px!important;margin:0 0 8px!important;border-radius:8px!important;display:flex!important;align-items:center!important;gap:6px!important;flex-wrap:wrap!important;background:#f8fafc!important;border:1px solid #e2e8f0!important;}',
      'body.ps1610-exam-focus .rn171-lang-slim > span:first-child{display:none!important;}',
      'body.ps1610-exam-focus .rn171-lang-slim button{padding:4px 9px!important;font-size:12px!important;}',
      'body.ps1610-exam-focus .rn171-nav-pin{position:fixed!important;left:0;right:0;bottom:0;z-index:50;background:#ffffff!important;border-top:1px solid #cbd5e1!important;padding:8px 10px calc(8px + env(safe-area-inset-bottom,0px))!important;margin:0!important;box-shadow:0 -3px 12px rgba(15,23,42,.08);display:flex!important;justify-content:space-between!important;align-items:center!important;gap:6px!important;}'
    ].join('');
    (document.head || document.documentElement).appendChild(st);
  }

  function enhanceExamBar_() {
    const dl = $('dailyHallCard'), cbt = $('cbtHallCard');
    const hall = (dl && !dl.classList.contains('hidden')) ? dl : ((cbt && !cbt.classList.contains('hidden')) ? cbt : null);
    if (!hall) return;
    hall.querySelectorAll('div').forEach(d => {
      const txt = d.textContent || '';
      if (!d.classList.contains('rn171-lang-slim') && d.children.length <= 4 && /भाषा\s*\(Language\)/i.test(txt) && d.querySelectorAll('button').length >= 2 && !d.querySelector('.opt')) {
        d.classList.add('rn171-lang-slim');
      }
      if (!d.classList.contains('rn171-nav-pin') && d.children.length <= 4 && d.querySelectorAll('button').length >= 2 && /पिछला/.test(txt) && /अगला/.test(txt) && !d.querySelector('.q-box')) {
        d.classList.add('rn171-nav-pin');
      }
    });
  }

  injectV171Css_();
  const _origDQ171 = window.renderDailyQ;
  if (typeof _origDQ171 === 'function') window.renderDailyQ = function() { _origDQ171(); enhanceExamBar_(); };
  const _origCBT171 = window.renderCBT;
  if (typeof _origCBT171 === 'function') window.renderCBT = function() { _origCBT171(); enhanceExamBar_(); };
  const _origSync171 = window.syncAppUi_;
  if (typeof _origSync171 === 'function') window.syncAppUi_ = function() { _origSync171(); enhanceExamBar_(); };
})();

// =========================================================================
// v17.15 PRE-EXAM INSTRUCTIONS SCREEN (DAILY MINI MOCK + FULL CBT MOCK)
// Shows Total Questions, Duration, Max Marks, Syllabus Negative Marking,
// Bilingual Rules, Mandatory Declaration Checkbox + Full Back-Button Support
// =========================================================================
(function() {
  let INST_CTX = null;
  let INST_STARTING = false;
  let INST_PUSHED = false;
  let INST_SKIP_POP = false;
  let INST_AFTER_POP = null;

  function injectV1715InstCss_() {
    if ($('rn1715InstCss')) return;
    const st = document.createElement('style');
    st.id = 'rn1715InstCss';
    st.textContent =
      '#rn1715InstOverlay{position:fixed;inset:0;width:100vw;height:100dvh;z-index:2600;background:#f4f7fb;display:none;flex-direction:column;overflow:hidden;}' +
      '#rn1715InstOverlay.open{display:flex !important;}' +
      'body.rn1715-inst-open{overflow:hidden !important;}' +
      'body.rn1715-inst-open #ps16AppBar,body.rn1715-inst-open #ps16PillNav,body.rn1715-inst-open header.hdr{display:none !important;}' +
      '.rn1715-ibar{flex-shrink:0;background:linear-gradient(135deg,#0f172a,#1e3a8a,#1d4ed8);color:#fff;padding:11px 14px;display:flex;align-items:center;gap:10px;box-shadow:0 2px 10px rgba(15,23,42,.22);}' +
      '.rn1715-ilogo{width:34px;height:34px;border-radius:9px;object-fit:cover;border:1.5px solid rgba(255,255,255,.5);background:#fff;flex-shrink:0;}' +
      '.rn1715-ibody{flex:1;overflow-y:auto;padding:14px 12px 24px;max-width:860px;width:100%;margin:0 auto;}' +
      '.rn1715-stat-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:12px 0 14px;}' +
      '@media(max-width:640px){.rn1715-stat-grid{grid-template-columns:repeat(2,1fr);gap:8px;}}' +
      '.rn1715-scard{background:#fff;border:1.5px solid #dbeafe;border-radius:12px;padding:12px 11px;display:flex;align-items:center;gap:10px;box-shadow:0 2px 8px rgba(15,23,42,.05);}' +
      '.rn1715-sic{width:40px;height:40px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;}' +
      '.rn1715-slbl{font-size:11.5px;color:#64748b;font-weight:700;line-height:1.2;}' +
      '.rn1715-sval{font-size:16px;font-weight:800;color:#0f172a;margin-top:2px;line-height:1.2;}' +
      '.rn1715-tcard{background:#fff;border:1.5px solid #e2e8f0;border-radius:14px;padding:14px 15px;box-shadow:0 3px 12px rgba(15,23,42,.05);}' +
      '.rn1715-tlist{list-style:none;padding:0;margin:10px 0 0;display:flex;flex-direction:column;gap:9px;}' +
      '.rn1715-tlist li{display:flex;align-items:flex-start;gap:9px;font-size:13.2px;color:#1e293b;line-height:1.5;}' +
      '.rn1715-tnum{min-width:22px;height:22px;border-radius:6px;background:#dcfce7;color:#15803d;font-weight:800;font-size:11.5px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px;}' +
      '.rn1715-ifoot{flex-shrink:0;background:#ffffff;border-top:1.5px solid #cbd5e1;padding:11px 14px calc(11px + env(safe-area-inset-bottom,0px));box-shadow:0 -4px 16px rgba(15,23,42,.08);}' +
      '.rn1715-ifoot-in{max-width:860px;margin:0 auto;display:flex;flex-direction:column;gap:9px;}' +
      '.rn1715-chk{display:flex;align-items:flex-start;gap:9px;cursor:pointer;font-size:13px;color:#0f172a;font-weight:600;line-height:1.4;}' +
      '.rn1715-chk input{width:18px;height:18px;margin-top:2px;accent-color:#15803d;flex-shrink:0;cursor:pointer;}' +
      '.rn1715-go-btn{width:100%;padding:12px;border:none;border-radius:10px;background:linear-gradient(135deg,#1565c0,#1d4ed8);color:#fff;font-size:15px;font-weight:800;cursor:pointer;transition:opacity .15s;}' +
      '.rn1715-go-btn:disabled{background:#94a3b8;cursor:not-allowed;opacity:.75;}';
    document.head.appendChild(st);
  }

  function ensureInstOverlay_() {
    injectV1715InstCss_();
    let el = $('rn1715InstOverlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rn1715InstOverlay';
      el.className = 'no-print';
      document.body.appendChild(el);
    }
    return el;
  }

  function hideInstLocal_() {
    const el = $('rn1715InstOverlay');
    if (el) { el.classList.remove('open'); el.innerHTML = ''; }
    document.body.classList.remove('rn1715-inst-open');
    INST_CTX = null;
    INST_STARTING = false;
  }

  window.v1715CloseInstructions = function() {
    const wasPushed = INST_PUSHED;
    INST_PUSHED = false;
    INST_AFTER_POP = null;
    hideInstLocal_();
    if (wasPushed) {
      INST_SKIP_POP = true;
      try { history.back(); } catch (e) { INST_SKIP_POP = false; }
      setTimeout(() => { INST_SKIP_POP = false; }, 400);
    }
  };

  window.v1715ToggleAgree = function(checked) {
    const btn = $('rn1715GoBtn');
    if (btn) btn.disabled = !checked;
  };

  window.v1715ProceedExam = function() {
    if (!INST_CTX || INST_STARTING) return;
    INST_STARTING = true;
    const ctx = INST_CTX;
    const hadPush = INST_PUSHED;
    INST_PUSHED = false;
    hideInstLocal_();
    let launched = false;
    const goNow = () => {
      if (launched) return;
      launched = true;
      INST_AFTER_POP = null;
      if (ctx.kind === 'DAILY') {
        openDailyHall(ctx.res, ctx.subKey);
      } else if (ctx.kind === 'FULL') {
        openFullHall_(ctx.payload);
      }
    };
    if (hadPush) {
      INST_SKIP_POP = true;
      INST_AFTER_POP = goNow;
      try { history.back(); } catch (e) { INST_SKIP_POP = false; goNow(); return; }
      setTimeout(() => { INST_SKIP_POP = false; goNow(); }, 250);
    } else {
      goNow();
    }
  };

  function openInstructionsScreen_(meta) {
    const el = ensureInstOverlay_();
    const prevChecked = !!($('rn1715AgreeChk') && $('rn1715AgreeChk').checked);
    INST_CTX = meta;
    INST_STARTING = false;
    const neg = Number(meta.neg || 0);
    const lg = getExamLang_();
    const isHi = lg === 'hi', isEn = lg === 'en';
    const pick = (hi, en) => isEn ? en : (isHi ? hi : `${hi}<div style="font-size:12px;color:#475569;margin-top:2px;">${en}</div>`);

    const negValStr = neg > 0 ? `-${neg}` : (isEn ? '0 (No Negative)' : '0 (No Neg.)');
    const negRuleHi = neg > 0
      ? `सिलेबस के अनुसार प्रत्येक सही उत्तर पर <b>+1.00 अंक</b> और प्रत्येक गलत उत्तर पर <b>-${neg} अंक</b> की नेगेटिव मार्किंग होगी। छोड़े गए प्रश्नों के 0 अंक होंगे।`
      : `सिलेबस के अनुसार प्रत्येक सही उत्तर पर <b>+1.00 अंक</b> मिलेंगे। इस परीक्षा में <b>कोई नेगेटिव मार्किंग (0) नहीं</b> है।`;
    const negRuleEn = neg > 0
      ? `As per syllabus, <b>+1.00 mark</b> for each correct answer and <b>-${neg} negative marking</b> for each wrong answer. Unattempted questions carry 0 marks.`
      : `As per syllabus, <b>+1.00 mark</b> for each correct answer and <b>NO negative marking (0)</b>.`;

    const rules = [
      pick(
        `<b>स्थिर इंटरनेट कनेक्शन:</b> टेस्ट शुरू करने से पहले अपना इंटरनेट कनेक्शन स्थिर रखें।`,
        `<b>Stable Internet Connection:</b> Ensure a stable internet connection before starting the test.`
      ),
      pick(
        `<b>कुल प्रश्न व समय:</b> इस परीक्षा में कुल <b>${meta.totalQ} प्रश्न</b> हैं जिन्हें <b>${meta.duration} मिनट</b> के निर्धारित समय में हल करना है।`,
        `<b>Total Questions &amp; Duration:</b> This test contains <b>${meta.totalQ} questions</b> to be completed within <b>${meta.duration} minutes</b>.`
      ),
      pick(
        `<b>अंक योजना व नेगेटिव मार्किंग:</b> ${negRuleHi}`,
        `<b>Marking Scheme &amp; Negative Marking:</b> ${negRuleEn}`
      ),
      pick(
        `<b>ऑटो-सबमिट टाइमर:</b> परीक्षा स्क्रीन पर ऊपर <b>बाईं ओर (Left Side)</b> लाइव काउंटडाउन टाइमर चलेगा। समय समाप्त होते ही आपका टेस्ट अपने-आप सबमिट हो जाएगा।`,
        `<b>Auto-Submit Timer:</b> A live countdown timer runs on the <b>top-left</b> of the exam screen. The test auto-submits automatically when time expires.`
      ),
      pick(
        `<b>प्रश्न पैलेट व मार्क फ़ॉर रिव्यू:</b> ऊपर दाईं ओर दिए <b>📋 पैलेट</b> से आप किसी भी प्रश्न पर सीधे जा सकते हैं और कठिन प्रश्नों को <b>🟣 मार्क फ़ॉर रिव्यू</b> कर सकते हैं।`,
        `<b>Question Palette &amp; Mark for Review:</b> Use the top-right <b>📋 Palette</b> button to jump to any question and <b>🟣 Mark for Review</b> to flag questions for later.`
      ),
      pick(
        `<b>द्विभाषी विकल्प (हिंदी / English):</b> परीक्षा के दौरान ऊपर दिए भाषा बटन से आप कभी भी हिंदी, English या दोनों भाषाएँ चुन सकते हैं।`,
        `<b>Bilingual Language Toggle:</b> You can switch between Hindi, English, or Both (HI + EN) anytime during the test.`
      ),
      pick(
        `<b>ईमानदारी एवं सुरक्षा नियम:</b> परीक्षा के दौरान किसी भी अनुचित साधन, नकल या स्क्रीनशॉट का प्रयोग न करें तथा टेस्ट पूरा होने से पहले विंडो बंद न करें।`,
        `<b>Fair Exam Conduct:</b> Do not use unfair means, copy content, or take screenshots, and do not close the exam window before submitting.`
      )
    ];

    const secInfoHtml = meta.sectionsNote
      ? `<div class="alert a-info" style="margin:0 0 10px;font-size:12.5px;"><b>📚 ${isEn ? 'Included Sections (As per Syllabus)' : (isHi ? 'शामिल विषय (सिलेबस अनुसार)' : 'शामिल विषय / Included Sections')}:</b> ${esc(meta.sectionsNote)}</div>`
      : '';

    el.innerHTML =
      '<div class="rn1715-ibar">' +
        '<button type="button" class="ps1614-btn ps1614-btn-light" onclick="v1715CloseInstructions()">⬅️ ' + (isEn ? 'Back' : 'वापस') + '</button>' +
        '<img src="./ranknagar-192.png" alt="RANKNAGAR" class="rn1715-ilogo" onerror="this.style.display=\'none\'">' +
        '<div style="flex:1;min-width:0;">' +
          '<div style="font-size:14.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(meta.title) + '</div>' +
          '<div style="font-size:11.5px;color:#dbeafe;">RANKNAGAR • ' + (isEn ? 'Exam Instructions' : (isHi ? 'परीक्षा निर्देश' : 'परीक्षा निर्देश (Exam Instructions)')) + '</div>' +
        '</div>' +
        '<select id="rn1719InstLangSel" class="rn1719-lang-sel" onchange="v1719SetAppLang(this.value)" title="Language">' +
          '<option value="both"' + (lg === 'both' ? ' selected' : '') + '>🌐 HI+EN</option>' +
          '<option value="hi"' + (lg === 'hi' ? ' selected' : '') + '>🇮🇳 हिंदी</option>' +
          '<option value="en"' + (lg === 'en' ? ' selected' : '') + '>🇬🇧 EN</option>' +
        '</select>' +
      '</div>' +
      '<div class="rn1715-ibody">' +
        '<div style="font-size:17px;font-weight:800;color:#0f172a;margin-bottom:2px;">' + esc(meta.title) + '</div>' +
        '<div style="font-size:12.5px;color:#475569;">🎯 ' + esc(meta.postFolder || '') + (meta.dateLbl ? ' • 📅 ' + esc(meta.dateLbl) : '') + '</div>' +
        '<div class="rn1715-stat-grid">' +
          '<div class="rn1715-scard"><div class="rn1715-sic" style="background:#ffedd5;">⏱️</div><div><div class="rn1715-slbl">' + (isEn ? 'Duration' : (isHi ? 'समय' : 'Duration / समय')) + '</div><div class="rn1715-sval">' + esc(String(meta.duration)) + (isEn ? ' Min' : ' मिनट') + '</div></div></div>' +
          '<div class="rn1715-scard"><div class="rn1715-sic" style="background:#dbeafe;">📋</div><div><div class="rn1715-slbl">' + (isEn ? 'Total Questions' : (isHi ? 'कुल प्रश्न' : 'Total Questions / कुल प्रश्न')) + '</div><div class="rn1715-sval">' + esc(String(meta.totalQ)) + (isEn ? ' Qs' : ' प्रश्न') + '</div></div></div>' +
          '<div class="rn1715-scard"><div class="rn1715-sic" style="background:#fef3c7;">🏆</div><div><div class="rn1715-slbl">' + (isEn ? 'Maximum Marks' : (isHi ? 'अधिकतम अंक' : 'Max Marks / अधिकतम अंक')) + '</div><div class="rn1715-sval">' + esc(String(meta.totalQ)) + (isEn ? ' Marks' : ' अंक') + '</div></div></div>' +
          '<div class="rn1715-scard" style="border-color:' + (neg > 0 ? '#fecaca' : '#bbf7d0') + ';"><div class="rn1715-sic" style="background:' + (neg > 0 ? '#fee2e2' : '#dcfce7') + ';">' + (neg > 0 ? '⛔' : '✅') + '</div><div><div class="rn1715-slbl">' + (isEn ? 'Negative Marking' : (isHi ? 'नेगेटिव मार्किंग' : 'Negative / नेगेटिव')) + '</div><div class="rn1715-sval" style="color:' + (neg > 0 ? '#b91c1c' : '#15803d') + ';">' + esc(negValStr) + '</div></div></div>' +
        '</div>' +
        secInfoHtml +
        '<div class="rn1715-tcard">' +
          '<div style="font-size:15px;font-weight:800;color:var(--navy);border-bottom:1px solid #e2e8f0;padding-bottom:8px;">📜 ' + (isEn ? 'General Exam Instructions &amp; Terms' : (isHi ? 'परीक्षा के सामान्य निर्देश एवं नियम' : 'परीक्षा के सामान्य निर्देश एवं नियम (Exam Instructions &amp; Terms)')) + '</div>' +
          '<ul class="rn1715-tlist">' + rules.map((r, i) => `<li><span class="rn1715-tnum">${i + 1}</span><span>${r}</span></li>`).join('') + '</ul>' +
        '</div>' +
      '</div>' +
      '<div class="rn1715-ifoot">' +
        '<div class="rn1715-ifoot-in">' +
          '<label class="rn1715-chk"><input id="rn1715AgreeChk" type="checkbox"' + (prevChecked ? ' checked' : '') + ' onchange="v1715ToggleAgree(this.checked)"><span>' +
            (isEn
              ? 'I have read all instructions, total questions, duration, and syllabus negative marking rules above, and I agree to continue.'
              : (isHi
                  ? 'मैंने ऊपर दिए गए सभी निर्देश, कुल प्रश्न, समय और सिलेबस अनुसार नेगेटिव मार्किंग नियम पढ़ लिए हैं और मैं सहमत हूँ।'
                  : 'मैंने ऊपर दिए गए सभी निर्देश, कुल प्रश्न, समय और नेगेटिव मार्किंग नियम पढ़ लिए हैं और मैं सहमत हूँ। (I have read and agree to all Terms &amp; Conditions.)')) +
          '</span></label>' +
          '<button type="button" id="rn1715GoBtn" class="rn1715-go-btn"' + (prevChecked ? '' : ' disabled') + ' onclick="v1715ProceedExam()">🚀 ' +
            (isEn ? 'Agree &amp; Start Test' : (isHi ? 'सहमत हूँ — परीक्षा शुरू करें' : 'सहमत हूँ — परीक्षा शुरू करें (Agree &amp; Continue)')) +
          '</button>' +
        '</div>' +
      '</div>';

    document.body.classList.add('rn1715-inst-open');
    el.classList.add('open');
    if (!INST_PUSHED) {
      INST_PUSHED = true;
      try { history.pushState({ psNav: 1, rnInst15: 1 }, '', location.pathname + location.search); } catch (e) {}
    }
  }

  window.v1719RerenderInst_ = function() {
    if (INST_CTX && $('rn1715InstOverlay') && $('rn1715InstOverlay').classList.contains('open')) {
      openInstructionsScreen_(INST_CTX);
    }
  };

  // Override startDaily -> fetch data (with RegNo for Paid Gate), then open Instructions screen
  window.startDaily = async function(subKey, dtOpt) {
    if (!PROF) return openUnifiedLogin('student');
    if (INST_STARTING) return;
    if (typeof window.v1719ClientPaidBlocked_ === 'function' && window.v1719ClientPaidBlocked_()) {
      return window.v1719OpenPaidModal('यह मिनी मॉक Paid Version में है। सभी भर्तियों के टेस्ट अनलॉक करने के लिए Paid Pass सक्रिय करें।');
    }
    const dt = String(dtOpt || (DAILY && DAILY.dateKey) || (PUB && PUB.today) || '').slice(0, 10);
    const b = PROF.Bharti, p = PROF.PostFolder, k = `${dt}|${b}|${p}`;
    stuDailySub = subKey;
    let res = (DAILY_MEM[k] && DAILY_MEM[k][subKey]) || null;
    if (!res) {
      showLoader(true);
      try {
        const r = await rpc('getDailyMiniTest', subKey, dt, b, p, PROF.RegNo || '');
        showLoader(false);
        if (r && r.paidRequired) return window.v1719OpenPaidModal(r.error);
        if (!r || !r.ok) return alert(safeErr(r && r.error));
        if (!DAILY_MEM[k]) DAILY_MEM[k] = {};
        DAILY_MEM[k][subKey] = r;
        res = r;
      } catch (e) { showLoader(false); return alert('कृपया थोड़ी देर बाद प्रयास करें।'); }
    }
    const tdNow = (PUB && PUB.today) || '';
    const exp = Number(res.expectedCount || (res.questions && res.questions.length) || 0);
    if (!Array.isArray(res.questions) || !res.questions.length || (tdNow && res.dateKey === tdNow && exp > 0 && res.questions.length < exp)) {
      return alert('⚠️ यह मिनी मॉक अभी पूरा तैयार नहीं है। कृपया थोड़ी देर बाद प्रयास करें।');
    }
    const sm = getSubsFor(b, p, '').find(x => x.key === subKey);
    const patNow = getPat(b, p);
    const negR = (res.negativeMarking !== undefined && !isNaN(Number(res.negativeMarking)))
      ? Number(res.negativeMarking)
      : ((patNow && patNow.negativeMarking !== undefined && !isNaN(Number(patNow.negativeMarking))) ? Number(patNow.negativeMarking) : 0);
    const subTitle = res.subjectName || (sm ? sm.name : subKey);
    openInstructionsScreen_({
      kind: 'DAILY',
      res, subKey,
      title: `${subTitle} — ${getExamLang_() === 'en' ? 'Mini Mock' : 'मिनी मॉक'} (${fmtDateIN_(res.dateKey || dt)})`,
      postFolder: p,
      dateLbl: fmtDateIN_(res.dateKey || dt),
      totalQ: res.questions.length,
      duration: Number(res.durationMinutes || 25),
      neg: negR
    });
  };

  // Override startFullMock -> fetch & validate (with Paid Gate), then open Instructions screen BEFORE timer starts!
  window.startFullMock = async function(mid, allowRe) {
    if (!PROF || INST_STARTING) return;
    if (typeof window.v1719ClientPaidBlocked_ === 'function' && window.v1719ClientPaidBlocked_()) {
      return window.v1719OpenPaidModal('यह फुल CBT मॉक Paid Version में है। सभी भर्तियों के टेस्ट अनलॉक करने के लिए Paid Pass सक्रिय करें।');
    }
    if (!allowRe && getFA()[mid]) {
      const a = getFA()[mid];
      return openModal(`<h3>✅ यह फुल मॉक (${esc(mid)}) आप दे चुके हैं</h3><div class="alert a-ok"><b>प्राप्तांक:</b> ${a.finalScore} अंक</div><div class="flex" style="justify-content:flex-end;"><button type="button" class="btn btn-out" onclick="closeModal()">बंद</button><button type="button" class="btn btn-green" onclick="closeModal();viewFullResult('${escJs(mid)}')">📊 View Result</button><button type="button" class="btn btn-amber" onclick="closeModal();reattemptFull('${escJs(mid)}')">🔁 Re-attempt</button></div>`);
    }
    const cached = FULL_MEM[mid] || null;
    showLoader(true);
    try {
      const r = await rpc('startSundayExam', PROF.RegNo, PROF.Password, mid, !!cached, !!allowRe);
      showLoader(false);
      if (r && r.paidRequired) return window.v1719OpenPaidModal(r.error);
      if (!r || !r.ok) {
        if (r && r.alreadyAttempted) {
          const fm = getFA();
          if (!fm[r.mockId]) { fm[r.mockId] = { mockId: r.mockId, finalScore: '-' }; setFA(fm); renderFullMocksList(); }
          return window.startFullMock(r.mockId, false);
        }
        return alert(safeErr(r && r.error));
      }
      let fq = r.questions, sa = r.subjects || [];
      if (r.questionsSkipped && cached) { fq = cached.questions; if (!sa.length) sa = cached.subjects || []; }
      else if (!fq) {
        showLoader(true);
        const qr = await rpc('getSafeFullMockQuestions', r.roll.MockId, PROF.RegNo || '');
        showLoader(false);
        if (qr && qr.paidRequired) return window.v1719OpenPaidModal(qr.error);
        if (!qr || !qr.ok) return alert('यह टेस्ट अभी उपलब्ध नहीं है।');
        fq = qr.questions; if (!sa.length) sa = qr.subjects || [];
      }
      FULL_MEM[r.roll.MockId] = { questions: fq, subjects: sa };
      const secs = buildSecs(fq, sa);
      if (!secs.length) return alert('यह टेस्ट अभी उपलब्ध नहीं है।');
      const totalQ = secs.reduce((sum, s) => sum + ((fq[s.key] && fq[s.key].length) || 0), 0);
      const dur = Number(r.durationMinutes || 120);
      const negR = Number(r.negativeMarking || 0);
      openInstructionsScreen_({
        kind: 'FULL',
        payload: { r, fq, secs, dur, allowRe },
        title: `${r.mockTitle} (${r.roll.MockId})`,
        postFolder: (r.student && r.student.PostFolder) || PROF.PostFolder,
        dateLbl: fmtDateIN_(r.roll && r.roll.ExamDate),
        totalQ,
        duration: dur,
        neg: negR,
        sectionsNote: secs.map(s => `${s.name} (${(fq[s.key] || []).length}Q)`).join(' • ')
      });
    } catch (e) { showLoader(false); alert('कृपया थोड़ी देर बाद प्रयास करें।'); }
  };

  window.addEventListener('popstate', function(ev) {
    if (INST_SKIP_POP) {
      ev.stopImmediatePropagation();
      INST_SKIP_POP = false;
      const cb = INST_AFTER_POP;
      INST_AFTER_POP = null;
      if (typeof cb === 'function') setTimeout(cb, 0);
      return;
    }
    if ($('rn1715InstOverlay') && $('rn1715InstOverlay').classList.contains('open')) {
      ev.stopImmediatePropagation();
      INST_PUSHED = false;
      hideInstLocal_();
    }
  }, true);

  document.addEventListener('keydown', function(ev) {
    if (ev.key === 'Escape' && $('rn1715InstOverlay') && $('rn1715InstOverlay').classList.contains('open')) {
      window.v1715CloseInstructions();
    }
  });
})();

// =========================================================================
// v17.18 UNIVERSAL AI & CUSTOM MODEL CONTROLLER (FUTURE-PROOF ADMIN PANEL)
// 1. Custom Gemini Model Name input (works with ANY future Free/Paid Gemini model — 0 code edits!)
// 2. Auto-adds latest Free & Paid Gemini options (4 Hydrogen, 3.8 Flash, 4 Carbon, 4 Neon, 3.1 Pro)
// 3. Optional Multi-AI Provider Switcher (OpenAI/ChatGPT, Groq, DeepSeek, OpenRouter, Custom URL)
// 4. 1-Click "Test AI Connection" button right in Admin Panel
// =========================================================================
(function() {
  const GEMINI_OPTS = [
    ['gemini-4-hydrogen',      'Gemini 4 Hydrogen (Free / Paid — डिफ़ॉल्ट)'],
    ['gemini-3.8-flash',       'Gemini 3.8 Flash (Free / Paid — तेज़ व सटीक)'],
    ['gemini-3.6-flash',       'Gemini 3.6 Flash (Free / Paid)'],
    ['gemini-3.5-flash-lite',  'Gemini 3.5 Flash-Lite (Free / सबसे सस्ता)'],
    ['gemini-3.1-flash-lite',  'Gemini 3.1 Flash-Lite (Free / अल्ट्रा सस्ता)'],
    ['gemini-4-carbon',        'Gemini 4 Carbon (Paid Tier Only — सबसे शक्तिशाली)'],
    ['gemini-4-neon',          'Gemini 4 Neon (Paid Tier Only — हाई रीजनिंग)'],
    ['gemini-3.1-pro-preview', 'Gemini 3.1 Pro Preview (Paid Tier Only)']
  ];

  const PROV_PRESETS = {
    GEMINI:        { url: '', modelHint: 'gemini-4-hydrogen' },
    OPENAI:        { url: 'https://api.openai.com/v1/chat/completions', modelHint: 'gpt-4o-mini / gpt-4o / gpt-5 / gpt-6.1-sol' },
    GROQ:          { url: 'https://api.groq.com/openai/v1/chat/completions', modelHint: 'llama-3.3-70b-versatile / openai/gpt-oss-120b' },
    DEEPSEEK:      { url: 'https://api.deepseek.com/v1/chat/completions', modelHint: 'deepseek-chat / deepseek-reasoner' },
    OPENROUTER:    { url: 'https://openrouter.ai/api/v1/chat/completions', modelHint: 'openai/gpt-4o-mini / anthropic/claude-sonnet-5.5' },
    CUSTOM_OPENAI: { url: '', modelHint: 'कोई भी OpenAI-compatible मॉडल नाम' }
  };

  window.v1718OnProviderChange = function() {
    const prov = ($('v1718_provider') ? $('v1718_provider').value : 'GEMINI') || 'GEMINI';
    const extra = $('v1718_other_wrap');
    if (extra) extra.style.display = (prov === 'GEMINI') ? 'none' : 'grid';
    const pre = PROV_PRESETS[prov] || PROV_PRESETS.CUSTOM_OPENAI;
    const urlInp = $('v1718_ai_url'), mdlInp = $('v1718_ai_model');
    if (urlInp) {
      if (prov !== 'CUSTOM_OPENAI' && pre.url) urlInp.value = pre.url;
      urlInp.readOnly = (prov !== 'CUSTOM_OPENAI');
    }
    if (mdlInp) mdlInp.placeholder = 'जैसे: ' + pre.modelHint;
  };

  function collectAiPayload_() {
    const prov = ($('v1718_provider') ? $('v1718_provider').value : 'GEMINI') || 'GEMINI';
    return {
      geminiApiKey: ($('adm_api_key') ? $('adm_api_key').value : '').trim(),
      geminiModel: ($('adm_api_model') ? $('adm_api_model').value : 'gemini-4-hydrogen').trim(),
      geminiCustomModel: ($('v1718_custom_model') ? $('v1718_custom_model').value : '').replace(/^models\//, '').trim(),
      aiProvider: prov,
      aiProviderKey: ($('v1718_ai_key') ? $('v1718_ai_key').value : '').trim(),
      aiProviderModel: ($('v1718_ai_model') ? $('v1718_ai_model').value : '').trim(),
      aiBaseUrl: ($('v1718_ai_url') ? $('v1718_ai_url').value : '').trim()
    };
  }

  window.v1718TestAiConnection = async function() {
    const payload = collectAiPayload_();
    const r = await admCall('AI कनेक्शन की लाइव जाँच हो रही है...', 'adminTestAiConnection', ADM_PASS, payload);
    if (r && r.ok) alert(r.message);
  };

  window.admSaveApiKey = async function() {
    const payload = collectAiPayload_(), prov = payload.aiProvider;
    if (prov !== 'GEMINI' && !payload.aiProviderKey) {
      return alert(`❌ ${prov} के लिए उसकी API Key दर्ज करना ज़रूरी है।`);
    }
    if (prov === 'CUSTOM_OPENAI' && !/^https?:\/\//i.test(payload.aiBaseUrl)) {
      return alert('❌ Custom Provider के लिए सही https:// Endpoint URL दर्ज करें।');
    }
    const r = await admCall('AI सेटिंग्स सेव हो रही हैं...', 'adminSaveSettings', ADM_PASS, payload);
    if (r && r.ok) {
      if (ADM_DATA && ADM_DATA.settings) Object.assign(ADM_DATA.settings, payload);
      const actMdl = prov === 'GEMINI' ? (payload.geminiCustomModel || payload.geminiModel) : (payload.aiProviderModel || 'Default');
      alert(`✅ AI सेटिंग्स सेव हो गईं!\n• सक्रिय प्रोवाइडर: ${prov}\n• सक्रिय मॉडल: ${actMdl}\nअब "🧪 AI कनेक्शन टेस्ट करें" दबाकर लाइव चेक कर लें।`);
    }
  };

  function mountUniversalAiUi_() {
    if (!ADM_DATA) return;
    const s = ADM_DATA.settings || {};
    const mdlSel = $('adm_api_model');
    if (mdlSel) {
      GEMINI_OPTS.forEach(([val, lbl]) => {
        if (!Array.from(mdlSel.options).some(o => o.value === val)) {
          const opt = document.createElement('option');
          opt.value = val;
          opt.textContent = lbl;
          mdlSel.appendChild(opt);
        }
      });
      const saved = s.geminiModel || 'gemini-4-hydrogen';
      if (Array.from(mdlSel.options).some(o => o.value === saved)) mdlSel.value = saved;
    }

    const saveBtn = document.querySelector('#atab-ai button[onclick*="admSaveApiKey"]');
    const apiCard = (mdlSel && mdlSel.closest('.card')) || (saveBtn && saveBtn.closest('.card'));
    if (!apiCard) return;

    let box = $('v1718UniversalAiBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'v1718UniversalAiBox';
      box.style.cssText = 'margin-top:10px;padding:11px 12px;background:#f8fafc;border:1.5px solid #93c5fd;border-radius:10px;';
      if (saveBtn && saveBtn.parentNode) {
        const refEl = (saveBtn.closest('.flex') && apiCard.contains(saveBtn.closest('.flex'))) ? saveBtn.closest('.flex') : saveBtn;
        if (refEl && refEl.parentNode) refEl.parentNode.insertBefore(box, refEl);
        else apiCard.appendChild(box);
      } else {
        apiCard.appendChild(box);
      }
    }

    const curProv = String(s.aiProvider || 'GEMINI').toUpperCase();
    const curCustomMdl = String(s.geminiCustomModel || '');
    const curOtherKey = String(s.aiProviderKey || '');
    const curOtherMdl = String(s.aiProviderModel || '');
    const curOtherUrl = String(s.aiBaseUrl || (PROV_PRESETS[curProv] && PROV_PRESETS[curProv].url) || '');

    box.innerHTML =
      '<div class="between" style="margin-bottom:8px;gap:6px;flex-wrap:wrap;">' +
        '<b style="font-size:13px;color:var(--navy);">🚀 फ्यूचर-प्रूफ AI कंट्रोल (कस्टम Gemini मॉडल + Paid API + ChatGPT / अन्य AI)</b>' +
        '<span class="badge ' + (curProv === 'GEMINI' ? 'b-on' : 'b-info') + '">सक्रिय: ' + esc(curProv) + (curProv === 'GEMINI' && curCustomMdl ? ' • ' + esc(curCustomMdl) : '') + '</span>' +
      '</div>' +
      '<div class="grid g2" style="gap:8px;margin-bottom:8px;">' +
        '<div>' +
          '<label style="font-size:12px;">✨ कस्टम Gemini मॉडल नाम (वैकल्पिक — नया Free/Paid मॉडल सीधे लिखें)</label>' +
          '<input id="v1718_custom_model" type="text" value="' + esc(curCustomMdl) + '" placeholder="जैसे: gemini-4-carbon, gemini-4-neon, gemini-5-flash (खाली = ऊपर वाला)">' +
        '</div>' +
        '<div>' +
          '<label style="font-size:12px;">🤖 सक्रिय AI प्रोवाइडर चुनें</label>' +
          '<select id="v1718_provider" onchange="v1718OnProviderChange()">' +
            '<option value="GEMINI"' + (curProv === 'GEMINI' ? ' selected' : '') + '>Google Gemini (Free / Paid API — सर्वश्रेष्ठ)</option>' +
            '<option value="OPENAI"' + (curProv === 'OPENAI' ? ' selected' : '') + '>OpenAI / ChatGPT API (GPT-4o / GPT-5 / GPT-6)</option>' +
            '<option value="GROQ"' + (curProv === 'GROQ' ? ' selected' : '') + '>Groq API (Llama / GPT-OSS — Fast)</option>' +
            '<option value="DEEPSEEK"' + (curProv === 'DEEPSEEK' ? ' selected' : '') + '>DeepSeek API (deepseek-chat)</option>' +
            '<option value="OPENROUTER"' + (curProv === 'OPENROUTER' ? ' selected' : '') + '>OpenRouter (Multi-AI Gateway)</option>' +
            '<option value="CUSTOM_OPENAI"' + (curProv === 'CUSTOM_OPENAI' ? ' selected' : '') + '>Custom OpenAI-Compatible Endpoint</option>' +
          '</select>' +
        '</div>' +
      '</div>' +
      '<div id="v1718_other_wrap" class="grid g3" style="gap:8px;margin-bottom:8px;display:' + (curProv === 'GEMINI' ? 'none' : 'grid') + ';">' +
        '<div><label style="font-size:11.5px;">प्रोवाइडर API Key *</label><input id="v1718_ai_key" type="password" value="' + esc(curOtherKey) + '" placeholder="sk-... / gsk_..."></div>' +
        '<div><label style="font-size:11.5px;">मॉडल नाम (Model ID) *</label><input id="v1718_ai_model" type="text" value="' + esc(curOtherMdl) + '" placeholder="जैसे: gpt-4o-mini"></div>' +
        '<div><label style="font-size:11.5px;">API Endpoint URL</label><input id="v1718_ai_url" type="url" value="' + esc(curOtherUrl) + '" placeholder="https://api.openai.com/v1/chat/completions"></div>' +
      '</div>' +
      '<div style="font-size:11.5px;color:#475569;line-height:1.45;">💡 <b>Paid Gemini API के लिए:</b> बस Google AI Studio में Billing चालू करें या Paid Key ऊपर डालें (कोड बदलने की ज़रूरत नहीं)। यदि आप ChatGPT/Groq/DeepSeek चुनें तो PDF पढ़ने के लिए ऊपर Gemini Key भी सेव रखना उपयोगी रहता है।</div>';

    if (saveBtn && !$('v1718TestAiBtn')) {
      const tb = document.createElement('button');
      tb.id = 'v1718TestAiBtn';
      tb.type = 'button';
      tb.className = 'btn btn-purp';
      tb.style.marginLeft = '8px';
      tb.textContent = '🧪 AI कनेक्शन टेस्ट करें';
      tb.onclick = () => window.v1718TestAiConnection();
      saveBtn.insertAdjacentElement('afterend', tb);
    }
    window.v1718OnProviderChange();
  }

  const _v1718OrigAdm = window.renderAdminDashboard;
  if (typeof _v1718OrigAdm === 'function') {
    window.renderAdminDashboard = function() { _v1718OrigAdm(); mountUniversalAiUi_(); };
  }
  // v17.20: mountUniversalAiUi_ runs synchronously inside renderAdminDashboard
})();

// =========================================================================
// v17.20 CLEAN REVISED MASTER FRONTEND MODULE
// 1) Visual Solution Diagram CSS (.rn1720-sol-fig) for ALL Bhartis & ALL Tests
// 2) Full-App Bilingual Engine (Registration + Top Bar + Drawer + Home + Exam Controls + Results)
// 3) Full-Background Subtle Logo Watermark (Visible on Home + Active Exam + Everywhere)
// 4) Clean Exam Top Bar (Timer LEFT, Palette + Submit RIGHT, No Title/Post)
// 5) Clean Student Tests View (No Top Tabs Bar, No Back/Breadcrumb Line)
// 6) Admin Folders & Exact Ordering:
//    - Syllabus Tab: Bharti-Wise Folders (Zero Duplicate Bars/Buttons)
//    - AI Tab: API/Universal AI -> Generator -> Auto-Schedule -> Difficulty Folders (VERY BOTTOM)
//    - Settings Tab: Admin Settings -> Security & Query Desk -> Paid Control -> Email Logs -> Notifications Folders (VERY BOTTOM)
// 7) Unlimited Multi-PDF Upload for CA PDFs (with File Counter & Safe Pacing)
// 8) Student Query / Help Desk (Admin Live / Off Toggle)
// 9) Paid Version / Subscription UI (localStorage persistence + UPI Deep-Link + UTR + VIP Grant)
// 10) Screenshot Protection Shield (Website + Android FLAG_SECURE Bridge + Admin Toggle)
// =========================================================================
(function() {
  let ADM_SYL_BHARTI = '';
  let ADM_DIFF_ROOT_OPEN = false;
  let ADM_DIFF_BHARTI = '';
  let ADM_NOTIF_ROOT_OPEN = false;
  let ADM_NOTIF_BHARTI = '';
  let PAID_STATUS = null;

  const paidKey_ = () => 'ps1720_paid_' + ownTag();
  function loadCachedPaid_() {
    try { return JSON.parse(localStorage.getItem(paidKey_()) || 'null'); } catch (e) { return null; }
  }
  function saveCachedPaid_(st) {
    PAID_STATUS = st || null;
    try {
      if (st) localStorage.setItem(paidKey_(), JSON.stringify(st));
      else localStorage.removeItem(paidKey_());
    } catch (e) {}
  }

  function getAppLang_() {
    const v = (PROF && PROF.PrefLang) || getExamLang_();
    return (v === 'hi' || v === 'en' || v === 'both') ? v : 'both';
  }
  function tr_(hi, en) {
    const l = getAppLang_();
    if (l === 'en') return en;
    if (l === 'hi') return hi;
    return hi + ' / ' + en;
  }

  window.v1720OnCaFilesPick = function(inp) {
    const badge = $('v1720_ca_fcnt');
    if (!badge) return;
    const cnt = (inp && inp.files) ? inp.files.length : 0;
    if (cnt > 0) {
      badge.style.display = 'inline-block';
      badge.textContent = `📎 ${cnt} PDF चयनित`;
    } else {
      badge.style.display = 'none';
    }
  };

  window.v1719ClientPaidBlocked_ = function() {
    if (!PROF) return false;
    const cfg = (PUB && PUB.paidConfigPublic) || {};
    if (!cfg.enabled) return false;
    const isBhartiPaid = cfg.scope !== 'CUSTOM_BHARTI' || (Array.isArray(cfg.bhartis) && cfg.bhartis.indexOf(PROF.Bharti) !== -1);
    if (!isBhartiPaid) return false;
    const st = PAID_STATUS || loadCachedPaid_();
    if (st && st.active) return false;
    const used = Object.keys(getDA()).length + Object.keys(getFA()).length;
    return used >= Number(cfg.freePreviewCount || 0);
  };

  window.v1719SetAppLang = function(lang) {
    const lg = (lang === 'hi' || lang === 'en' || lang === 'both') ? lang : 'both';
    setExamLanguage(lg);
    if (PROF) {
      PROF.PrefLang = lg;
      saveProf(PROF);
      rpc('updateStudentLang', PROF.RegNo, lg).catch(() => {});
    }
    syncAppUi_();
    applyExamButtonLang_();
    if (!$('dailyMenuCard').classList.contains('hidden')) renderDailyCards();
    if (!$('fullMenuCard').classList.contains('hidden')) renderFullMocksList();
    if (typeof window.v1719RerenderInst_ === 'function') window.v1719RerenderInst_();
  };

  function injectV1719Css_() {
    if ($('rn1719MasterCss')) return;
    const st = document.createElement('style');
    st.id = 'rn1719MasterCss';
    st.textContent = [
      /* Full-Background Subtle Logo Watermark — Visible on Home Screen, Exam Hall & Everywhere */
      '#rn1719BgWm{position:fixed;inset:0;z-index:15;pointer-events:none;display:flex;align-items:center;justify-content:center;overflow:hidden;mix-blend-mode:multiply;}',
      '#rn1719BgWm img{width:min(70vw,410px);height:min(70vw,410px);object-fit:contain;opacity:0.068;user-select:none;-webkit-user-drag:none;}',

      /* Visual Solution Diagram Box (Shown ONLY in Result / Answer Key Solution — NEVER during Exam!) */
      '.rn1720-sol-fig{margin-top:9px;padding:9px;background:#ffffff;border:1.5px solid #93c5fd;border-radius:10px;text-align:center;}',
      '.rn1720-sol-fig-lbl{font-size:11.5px;font-weight:800;color:#1e3a8a;margin-bottom:6px;text-align:left;}',

      /* Hide Top Student Tabs Bar & Student Breadcrumb/Back Line across ALL Student Tests */
      '#studentTabsBar{display:none!important;}',
      '#studentPortalView .ps11-bar{display:none!important;}',

      /* Exam Hall Top Bar: Timer LEFT, Palette + Submit RIGHT, Title/Post Removed */
      '#dailyHallCard #dlHallTitle,#cbtHallCard #cbtTitle,#cbtHallCard #cbtMeta,#cbtHallCard #cbtNegBadge{display:none!important;}',
      '#dailyHallCard .ps163-top-hdr,#cbtHallCard .ps163-top-hdr{align-items:center!important;padding-bottom:8px!important;margin-bottom:6px!important;}',
      '#dlTimer,#cbtTimer{font-size:15px!important;font-weight:900!important;padding:5px 13px!important;border-radius:999px!important;background:#dc2626!important;color:#fff!important;letter-spacing:0.4px;}',

      /* App Bar Language Selector */
      '.rn1719-lang-sel{background:rgba(255,255,255,0.18);color:#fff;border:1px solid rgba(255,255,255,0.45);border-radius:999px;padding:4px 8px;font-size:11.5px;font-weight:800;cursor:pointer;outline:none;}',
      '.rn1719-lang-sel option{color:#0f172a;background:#fff;}',

      /* Admin Folder Cards Grid */
      '.rn1719-fgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:10px;margin-top:8px;}',
      '.rn1719-fcard{text-align:left;background:#fff;border:1.5px solid #cbd5e1;border-radius:12px;padding:12px;cursor:pointer;transition:transform .12s,border-color .15s;box-shadow:0 2px 6px rgba(15,23,42,.04);width:100%;}',
      '.rn1719-fcard:hover{border-color:#2563eb;transform:translateY(-1px);}',

      /* Screenshot Protection Shield (Active ONLY for Students when Admin enables it) */
      'body.rn1719-ss-block,body.rn1719-ss-block *{-webkit-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;}',
      'body.rn1719-ss-block input,body.rn1719-ss-block textarea,body.rn1719-ss-block select{-webkit-user-select:text!important;user-select:text!important;}',
      '@media print{body.rn1719-ss-block *{display:none!important;}body.rn1719-ss-block::before{content:"Screenshots & Printing are disabled by RANKNAGAR Admin.";display:block;font-size:20px;padding:40px;text-align:center;}}',
      '#rn1719SsVeil{position:fixed;inset:0;z-index:99999;background:#0f172a;color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;}',
      '#rn1719SsVeil.on{display:flex!important;}',
      '#rn1719StuWm{position:fixed;inset:0;z-index:9000;pointer-events:none;display:none;align-items:flex-end;justify-content:center;padding-bottom:74px;opacity:0.15;font-size:11.5px;font-weight:800;color:#1e3a8a;letter-spacing:1px;}',
      'body.rn1719-ss-block #rn1719StuWm{display:flex!important;}'
    ].join('');
    document.head.appendChild(st);

    if (!$('rn1719BgWm')) {
      const wm = document.createElement('div');
      wm.id = 'rn1719BgWm';
      wm.innerHTML = '<img src="./ranknagar-192.png" alt="" onerror="this.style.display=\'none\'">';
      document.body.appendChild(wm);
    }
    if (!$('rn1719SsVeil')) {
      const vl = document.createElement('div');
      vl.id = 'rn1719SsVeil';
      vl.innerHTML = '<div style="font-size:44px;margin-bottom:10px;">🔒</div><h3 style="margin:0 0 8px;">Screenshot / Screen Capture Blocked</h3><p style="font-size:13px;color:#cbd5e1;max-width:340px;">एडमिन द्वारा स्क्रीनशॉट व स्क्रीन कैप्चर बंद किया गया है।</p>';
      document.body.appendChild(vl);
    }
    if (!$('rn1719StuWm')) {
      const sw = document.createElement('div');
      sw.id = 'rn1719StuWm';
      document.body.appendChild(sw);
    }
  }

  // --- SCREENSHOT PROTECTION ENGINE ---
  function isScreenshotBlocked_() {
    if ($('adminPortalView') && !$('adminPortalView').classList.contains('hidden')) return false;
    return !!(PUB && PUB.screenshotBlocked === true);
  }
  function flashSsVeil_() {
    const vl = $('rn1719SsVeil');
    if (!vl) return;
    vl.classList.add('on');
    setTimeout(() => vl.classList.remove('on'), 2000);
  }
  function syncScreenshotShield_() {
    injectV1719Css_();
    const on = isScreenshotBlocked_();
    document.body.classList.toggle('rn1719-ss-block', on);
    const sw = $('rn1719StuWm');
    if (sw) sw.textContent = PROF ? `${PROF.RegNo || ''} • ${PROF.Mobile || ''} • RANKNAGAR` : 'RANKNAGAR';
    try {
      if (window.AndroidApp && typeof window.AndroidApp.setSecureFlag === 'function') window.AndroidApp.setSecureFlag(on);
      if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.setSecureFlag) window.webkit.messageHandlers.setSecureFlag.postMessage(on);
    } catch (e) {}
  }

  document.addEventListener('contextmenu', e => { if (isScreenshotBlocked_()) e.preventDefault(); });
  document.addEventListener('keydown', e => {
    if (!isScreenshotBlocked_()) return;
    const k = String(e.key || '').toLowerCase();
    const isPrintScr = k === 'printscreen' || e.keyCode === 44;
    const isBlockedCombo = (e.ctrlKey && ['p', 's', 'u', 'c'].indexOf(k) !== -1) ||
      (e.ctrlKey && e.shiftKey && ['s', 'i', 'j', 'c'].indexOf(k) !== -1) ||
      (e.metaKey && e.shiftKey && ['3', '4', '5'].indexOf(k) !== -1) ||
      k === 'f12';
    if (isPrintScr || isBlockedCombo) {
      e.preventDefault();
      e.stopPropagation();
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(''); } catch (err) {}
      flashSsVeil_();
    }
  }, true);
  window.addEventListener('blur', () => {
    const inExam = ($('dailyHallCard') && !$('dailyHallCard').classList.contains('hidden')) || ($('cbtHallCard') && !$('cbtHallCard').classList.contains('hidden'));
    if (isScreenshotBlocked_() && inExam) {
      const vl = $('rn1719SsVeil'); if (vl) vl.classList.add('on');
    }
  });
  window.addEventListener('focus', () => {
    const vl = $('rn1719SsVeil'); if (vl) vl.classList.remove('on');
  });

  // --- REGISTRATION LANGUAGE SELECT ---
  const _v1719OrigLogin = window.openUnifiedLogin;
  if (typeof _v1719OrigLogin === 'function') {
    window.openUnifiedLogin = function(tab) {
      _v1719OrigLogin(tab);
      if (tab === 'signup') {
        const pw2 = $('su_pw2');
        if (pw2 && !$('su_lang')) {
          const div = document.createElement('div');
          div.innerHTML =
            '<label>8. पसंदीदा भाषा / Preferred Language *</label>' +
            '<select id="su_lang">' +
              '<option value="both">🌐 हिंदी + English (Bilingual)</option>' +
              '<option value="hi">🇮🇳 केवल हिंदी (Hindi)</option>' +
              '<option value="en">🇬🇧 Only English</option>' +
            '</select>';
          pw2.parentNode.insertAdjacentElement('afterend', div);
        }
      }
    };
  }

  window.doOneTimeRegister = async function() {
    const pw1 = ($('su_pw').value || '').trim(), pw2 = ($('su_pw2').value || '').trim();
    const prefLang = ($('su_lang') ? $('su_lang').value : 'both') || 'both';
    const form = {
      name: ($('su_name').value || '').trim(),
      mobile: ($('su_mob').value || '').trim(),
      category: $('su_cat').value,
      state: $('su_state').value,
      email: ($('su_email').value || '').trim(),
      password: pw1,
      prefLang: prefLang
    };
    if (!form.name || form.mobile.replace(/\D/g, '').length !== 10 || !form.email) return alert('कृपया सही नाम, 10 अंकों का मोबाइल नंबर और Gmail ID भरें।');
    if (pw1.length < 4) return alert('कृपया कम से कम 4 अक्षरों का पासवर्ड बनाएँ।');
    if (pw1 !== pw2) return alert('दोनों पासवर्ड एक जैसे नहीं हैं।');
    showLoader(true);
    try {
      const r = await rpc('registerStudent', form); showLoader(false);
      if (!r || !r.ok) return alert(safeErr(r && r.error));
      setExamLanguage(prefLang);
      closeModal();
      alert(`पंजीकरण सफल!\n\nछात्र ID: ${r.student.RegNo}\nअब आप मोबाइल या Gmail और पासवर्ड से लॉगिन कर सकते हैं।`);
      await syncStudent(r.student.RegNo, pw1, '', '', false);
    } catch (e) { showLoader(false); alert(e.message || 'कृपया थोड़ी देर बाद प्रयास करें।'); }
  };

  // --- FULL-APP LANGUAGE CHROME (TOP BAR, NAV, DRAWER, HOME TILES & EXAM CONTROLS) ---
  function applyExamButtonLang_() {
    const isEn = getAppLang_() === 'en';
    const setTxt = (id, hi, en) => { const el = $(id); if (el) el.textContent = isEn ? en : hi; };
    setTxt('v163_dl_topSub', '✅ सबमिट करें', '✅ Submit');
    setTxt('v163_cbt_topSub', '✅ सबमिट करें', '✅ Submit');
    document.querySelectorAll('#dailyHallCard button[onclick*="dlNav(-1)"], #cbtHallCard button[onclick*="cbtNav(-1)"]').forEach(b => {
      b.textContent = isEn ? '⬅️ Previous' : '⬅️ पिछला';
    });
    document.querySelectorAll('#dailyHallCard button[onclick*="dlNav(1)"], #cbtHallCard button[onclick*="cbtNav(1)"]').forEach(b => {
      b.textContent = isEn ? 'Next ➡️' : 'अगला ➡️';
    });
  }

  function applyAppLanguageChrome_() {
    const lg = getAppLang_(), isEn = lg === 'en';
    const navMap = { home: isEn ? 'Home' : 'होम', tests: isEn ? 'Tests' : 'टेस्ट्स', results: isEn ? 'Results' : 'परिणाम', profile: isEn ? 'Profile' : 'प्रोफ़ाइल' };
    document.querySelectorAll('#ps16PillNav .ps16-pnav-btn').forEach(b => {
      const sp = b.querySelector('span:last-child');
      if (sp && navMap[b.dataset.tab]) sp.textContent = navMap[b.dataset.tab];
    });

    // Translate Home Switcher header if present
    const swHdr = document.querySelector('#ps1610HomeSwitch .between > span:first-child');
    if (swHdr) swHdr.textContent = isEn ? '🔄 Select Exam & Post' : (lg === 'hi' ? '🔄 भर्ती व पोस्ट चुनें' : '🔄 भर्ती व पोस्ट चुनें (Switch Exam)');

    const barR = $('ps16BarRight');
    if (barR && isStuIn()) {
      let sel = $('rn1719TopLang');
      if (!sel) {
        sel = document.createElement('select');
        sel.id = 'rn1719TopLang';
        sel.className = 'rn1719-lang-sel';
        sel.title = 'Language / भाषा बदलें';
        sel.innerHTML = '<option value="both">🌐 HI+EN</option><option value="hi">🇮🇳 हिंदी</option><option value="en">🇬🇧 EN</option>';
        sel.onchange = () => window.v1719SetAppLang(sel.value);
        barR.insertBefore(sel, barR.firstChild);
      }
      sel.value = lg;
    }

    const dr = $('ps16Drawer');
    if (dr && isStuIn()) {
      let dq = $('rn1719DrQuery');
      if (PUB && PUB.querySystemOpen) {
        if (!dq) {
          dq = document.createElement('button');
          dq.id = 'rn1719DrQuery';
          dq.type = 'button';
          dq.className = 'ps16-dr-item';
          dq.onclick = () => { if (typeof ps16DrawerToggle === 'function') ps16DrawerToggle(false); window.v1719OpenStudentQueryModal(); };
          dr.appendChild(dq);
        }
        dq.textContent = '💬 ' + tr_('सहायता / संदेश', 'Help / Query');
      } else if (dq) dq.remove();

      let dp = $('rn1719DrPaid');
      if (PUB && PUB.paidConfigPublic && PUB.paidConfigPublic.enabled) {
        if (!dp) {
          dp = document.createElement('button');
          dp.id = 'rn1719DrPaid';
          dp.type = 'button';
          dp.className = 'ps16-dr-item';
          dp.onclick = () => { if (typeof ps16DrawerToggle === 'function') ps16DrawerToggle(false); window.v1719OpenPaidModal(); };
          dr.appendChild(dp);
        }
        const st = PAID_STATUS || loadCachedPaid_();
        dp.textContent = (st && st.active) ? ('👑 ' + tr_('PRO पास सक्रिय', 'PRO Pass Active')) : ('👑 ' + tr_('Paid पास अनलॉक करें', 'Unlock Paid Pass'));
      } else if (dp) dp.remove();
    }
    applyExamButtonLang_();
  }

  const _v1719OrigHome = window.renderAppHomeGrid_;
  if (typeof _v1719OrigHome === 'function') {
    window.renderAppHomeGrid_ = function() {
      _v1719OrigHome();
      syncScreenshotShield_();
      applyAppLanguageChrome_();

      const grid = document.querySelector('#ps16AppHome .ps16-grid');
      if (grid && isStuIn()) {
        if (PUB && PUB.querySystemOpen && !grid.querySelector('[data-rn1719="query"]')) {
          const qTile = document.createElement('div');
          qTile.className = 'ps16-tile';
          qTile.dataset.rn1719 = 'query';
          qTile.onclick = () => window.v1719OpenStudentQueryModal();
          qTile.innerHTML = `<div class="ps16-tile-ic" style="background:#e0f2fe;">💬</div><div class="ps16-tile-lbl">${tr_('सहायता / संदेश', 'Help / Query')}</div><div class="ps16-tile-sub">${tr_('एडमिन को संदेश भेजें', 'Message Admin')}</div>`;
          grid.appendChild(qTile);
        }
        if (PUB && PUB.paidConfigPublic && PUB.paidConfigPublic.enabled && !grid.querySelector('[data-rn1719="paid"]')) {
          const st = PAID_STATUS || loadCachedPaid_();
          const isAct = !!(st && st.active);
          const pTile = document.createElement('div');
          pTile.className = 'ps16-tile';
          pTile.dataset.rn1719 = 'paid';
          pTile.onclick = () => window.v1719OpenPaidModal();
          pTile.innerHTML = `<div class="ps16-tile-ic" style="background:#fef3c7;">👑</div><div class="ps16-tile-lbl">${isAct ? tr_('PRO सक्रिय', 'PRO Active') : tr_('Paid पास लें', 'Get Paid Pass')}</div><div class="ps16-tile-sub">${isAct ? ('वैध: ' + esc(st.validUntil)) : tr_('सभी भर्तियाँ अनलॉक', 'Unlock All Exams')}</div>`;
          grid.appendChild(pTile);
        }
      }
    };
  }

  const _v1720OrigDQ = window.renderDailyQ;
  if (typeof _v1720OrigDQ === 'function') window.renderDailyQ = function() { _v1720OrigDQ(); applyExamButtonLang_(); };
  const _v1720OrigCBT = window.renderCBT;
  if (typeof _v1720OrigCBT === 'function') window.renderCBT = function() { _v1720OrigCBT(); applyExamButtonLang_(); };

  // --- STUDENT QUERY / SUPPORT DESK MODAL ---
  window.v1719OpenStudentQueryModal = async function() {
    if (!isStuIn()) return openUnifiedLogin('student');
    openModal('<div class="between mb"><h3 style="color:var(--navy);">💬 ' + tr_('छात्र सहायता डेस्क', 'Student Help Desk') + '</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div><div class="alert a-info">लोड हो रहा है...</div>');
    try {
      const r = await rpc('getStudentQueries', PROF.RegNo);
      const list = (r && r.ok && Array.isArray(r.queries)) ? r.queries : [];
      const rows = list.map(q =>
        `<div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px;margin-bottom:8px;">` +
          `<div class="between"><b>${esc(q.Subject)}</b><span class="badge ${q.Status==='REPLIED'?'b-on':'b-warn'}">${esc(q.Status)}</span></div>` +
          `<div style="font-size:12.5px;color:#334155;margin-top:4px;">${esc(q.Message)}</div>` +
          (q.AdminReply ? `<div class="alert a-ok" style="margin:6px 0 0;font-size:12px;"><b>एडमिन का उत्तर:</b> ${esc(q.AdminReply)}</div>` : '') +
          `<div style="font-size:11px;color:#64748b;margin-top:4px;">🕒 ${esc(q.CreatedAt || '')}</div>` +
        `</div>`
      ).join('') || '<div class="alert a-info">अभी आपने कोई संदेश नहीं भेजा है।</div>';

      openModal(
        `<div class="between mb"><h3 style="color:var(--navy);">💬 ${tr_('एडमिन को संदेश भेजें', 'Send Query to Admin')}</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>` +
        `<div class="grid mb">` +
          `<div><label>${tr_('विषय', 'Subject')} *</label><input id="rn1719_qsub" placeholder="जैसे: मॉक टेस्ट / PDF / लॉगिन समस्या"></div>` +
          `<div><label>${tr_('आपका संदेश', 'Your Message')} *</label><textarea id="rn1719_qmsg" rows="3" placeholder="अपनी समस्या विस्तार से लिखें..."></textarea></div>` +
          `<button type="button" class="btn btn-blue w100" onclick="v1719SendStudentQuery()">📨 ${tr_('संदेश भेजें', 'Send Message')}</button>` +
        `</div>` +
        `<h4 class="mb">📜 ${tr_('मेरे पिछले संदेश', 'My Previous Queries')} (${list.length})</h4><div style="max-height:42vh;overflow-y:auto;">${rows}</div>`
      );
    } catch (e) { closeModal(); alert('सहायता डेस्क अभी लोड नहीं हो सका।'); }
  };

  window.v1719SendStudentQuery = async function() {
    const sub = ($('rn1719_qsub').value || '').trim(), msg = ($('rn1719_qmsg').value || '').trim();
    if (!sub || msg.length < 4) return alert('कृपया विषय और संदेश लिखें।');
    showLoader(true);
    try {
      const r = await rpc('submitStudentQuery', PROF.RegNo, sub, msg);
      showLoader(false);
      if (!r || !r.ok) return alert(safeErr(r && r.error));
      alert('✅ ' + r.message);
      window.v1719OpenStudentQueryModal();
    } catch (e) { showLoader(false); alert('कृपया थोड़ी देर बाद प्रयास करें।'); }
  };

  // --- STUDENT PAID VERSION MODAL (v17.27 QR-ONLY — NO UPI ID / NO ACCOUNT NUMBER / ZERO BANK-LIMIT ERROR) ---
  window.v1727SelectPaidPlan = function(planId) {
    const cfg = (PUB && PUB.paidConfigPublic) || { plans: [], upiId: '', upiName: 'RANKNAGAR' };
    const plans = Array.isArray(cfg.plans) && cfg.plans.length ? cfg.plans : [{ id: 'P30', title: '1 Month All-Exam Pass', days: 30, price: 99 }];
    const pl = plans.find(x => x.id === planId) || plans[0];
    if ($('rn1719_sub_plan')) $('rn1719_sub_plan').value = pl.id;
    document.querySelectorAll('.rn1727-pcard').forEach(el => {
      const act = el.dataset.pid === pl.id;
      el.style.borderColor = act ? '#16a34a' : '#cbd5e1';
      el.style.background = act ? '#f0fdf4' : '#ffffff';
    });
    const qrBox = $('rn1727_qr_box');
    if (!qrBox) return;
    if (!cfg.upiId) {
      qrBox.innerHTML = cfg.paymentLink
        ? `<a href="${esc(cfg.paymentLink)}" target="_blank" rel="noopener" class="btn btn-blue w100" style="text-decoration:none;">💳 Card / UPI / Netbanking से ₹${esc(String(pl.price))} भरें</a>`
        : '<div class="alert a-warn">एडमिन द्वारा भुगतान QR अभी सेट नहीं किया गया है।</div>';
      return;
    }
    const qrPayload = `upi://pay?pa=${encodeURIComponent(cfg.upiId)}&pn=${encodeURIComponent(cfg.upiName || 'RANKNAGAR')}&am=${encodeURIComponent(String(Number(pl.price || 0).toFixed(2)))}&cu=INR&tn=${encodeURIComponent('RANKNAGAR ' + (PROF.RegNo || '') + ' ' + pl.id)}`;
    const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=230x230&margin=10&data=${encodeURIComponent(qrPayload)}`;
    qrBox.innerHTML =
      `<div style="text-align:center;background:#ffffff;border:2px solid #16a34a;border-radius:14px;padding:12px 10px;">` +
        `<div style="font-size:13px;font-weight:800;color:#14532d;margin-bottom:6px;">📲 QR स्कैन करके ₹${esc(String(pl.price))} भुगतान करें (${esc(pl.title)})</div>` +
        `<img src="${esc(qrImgUrl)}" alt="Payment QR Code" style="width:210px;height:210px;border-radius:10px;border:1px solid #e2e8f0;background:#fff;display:block;margin:0 auto;">` +
        `<div style="font-size:11.5px;color:#475569;margin-top:7px;line-height:1.45;">PhonePe / Google Pay / Paytm से इस QR को स्कैन करें (या QR सेव/स्क्रीनशॉट लेकर <b>Scan from Gallery</b> करें)।</div>` +
        `<div class="flex" style="justify-content:center;gap:8px;margin-top:8px;flex-wrap:wrap;">` +
          `<a href="${esc(qrImgUrl)}" target="_blank" rel="noopener" download="RANKNAGAR_QR_${esc(pl.id)}.png" class="btn btn-out btn-sm" style="text-decoration:none;">📥 QR सेव करें</a>` +
          (cfg.paymentLink ? `<a href="${esc(cfg.paymentLink)}" target="_blank" rel="noopener" class="btn btn-blue btn-sm" style="text-decoration:none;">💳 Card / Netbanking</a>` : '') +
        `</div>` +
      `</div>`;
  };

  window.v1719OpenPaidModal = function(customErr) {
    if (!isStuIn()) return openUnifiedLogin('student');
    const cfg = (PUB && PUB.paidConfigPublic) || { plans: [], upiId: '', upiName: 'RANKNAGAR' };
    const plans = Array.isArray(cfg.plans) && cfg.plans.length ? cfg.plans : [{ id: 'P30', title: '1 Month All-Exam Pass', days: 30, price: 99 }];
    const st = PAID_STATUS || loadCachedPaid_() || {};
    const statusBanner = st.active
      ? `<div class="alert a-ok">👑 आपका <b>${esc(st.planTitle)}</b> सक्रिय है — वैधता: <b>${esc(st.validUntil)}</b></div>`
      : (st.pendingSubId ? `<div class="alert a-info">⏳ आपका पिछला भुगतान अनुरोध (<b>${esc(st.pendingSubId)}</b>) एडमिन की पुष्टि के लिए लंबित है।</div>` : '');

    const planCards = plans.map((pl, idx) =>
      `<div class="rn1727-pcard" data-pid="${esc(pl.id)}" onclick="v1727SelectPaidPlan('${escJs(pl.id)}')" style="cursor:pointer;border:1.5px solid ${idx===0?'#16a34a':'#cbd5e1'};border-radius:11px;padding:9px 11px;background:${idx===0?'#f0fdf4':'#fff'};margin-bottom:7px;">` +
        `<div class="between"><b>${esc(pl.title)}</b><span class="badge b-on" style="font-size:13px;">₹${esc(String(pl.price))} / ${esc(String(pl.days))} दिन</span></div>` +
      `</div>`
    ).join('');

    openModal(
      `<div class="between mb"><h3 style="color:var(--navy);">👑 RANKNAGAR Paid Pass</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>` +
      (customErr ? `<div class="alert a-warn" style="margin-top:0;">${esc(customErr)}</div>` : '') +
      statusBanner +
      (cfg.benefits ? `<div style="font-size:12.5px;color:#334155;margin-bottom:8px;">${esc(cfg.benefits)}</div>` : '') +
      `<div style="font-size:12px;font-weight:700;color:#1e3a8a;margin-bottom:5px;">1️⃣ पहले अपना प्लान चुनें:</div>` +
      planCards +
      `<div id="rn1727_qr_box" style="margin:10px 0;"></div>` +
      `<div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px;margin-top:8px;">` +
        `<b style="font-size:13px;">2️⃣ भुगतान के बाद UTR / Transaction ID जमा करें:</b>` +
        `<div class="grid g2 mt">` +
          `<div><label>चुना हुआ प्लान</label><select id="rn1719_sub_plan" onchange="v1727SelectPaidPlan(this.value)">${plans.map(p => `<option value="${esc(p.id)}">${esc(p.title)} (₹${esc(String(p.price))})</option>`).join('')}</select></div>` +
          `<div><label>12-अंकों का UTR / Ref No. *</label><input id="rn1719_sub_utr" placeholder="जैसे: 434712345678"></div>` +
        `</div>` +
        `<button type="button" class="btn btn-green w100 mt" onclick="v1719SubmitPaidUtr()">🚀 भुगतान पुष्टि हेतु जमा करें</button>` +
      `</div>`
    );
    window.v1727SelectPaidPlan(plans[0].id);
  };

  window.v1719SubmitPaidUtr = async function() {
    const pid = $('rn1719_sub_plan').value, utr = ($('rn1719_sub_utr').value || '').trim();
    if (utr.length < 6) return alert('कृपया सही UPI UTR / Transaction ID लिखें।');
    showLoader(true);
    try {
      const r = await rpc('submitPaidRequest', PROF.RegNo, pid, utr);
      showLoader(false);
      if (!r || !r.ok) return alert(safeErr(r && r.error));
      alert('✅ ' + r.message);
      closeModal();
      const sr = await rpc('getStudentPaidStatus', PROF.RegNo);
      if (sr && sr.ok) { saveCachedPaid_(sr.paidStatus); renderAppHomeGrid_(); }
    } catch (e) { showLoader(false); alert('कृपया पुनः प्रयास करें।'); }
  };

  // --- MULTI-PDF UPLOAD FOR CA PDF MANAGER (UNLIMITED PDFs WITH SAFE SEQUENTIAL PACING) ---
  window.v1613AdmUploadPdf = async function() {
    const fEl = $('v1613_ufile');
    const files = fEl && fEl.files ? Array.from(fEl.files) : [];
    if (!files.length) return alert('कृपया कम से कम 1 PDF फाइल चुनें (आप एक साथ जितनी चाहें PDF चुन सकते हैं)।');
    const fk = $('v1613_af').value, lg = $('v1613_al').value || 'HI', baseTtl = ($('v1613_at').value || '').trim();
    const okList = [], errList = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (f.size > 15 * 1024 * 1024) { errList.push(f.name + ' (>15 MB)'); continue; }
      showLoader(true, `📤 CA PDF अपलोड (${i + 1}/${files.length}): "${f.name}"...`);
      try {
        const b64 = await readDataUrl_(f);
        const ttl = files.length === 1 ? baseTtl : (baseTtl ? `${baseTtl} (${i + 1})` : '');
        const r = await rpc('adminUploadCaPdf', ADM_PASS, fk, lg, ttl, f.name, b64);
        if (r && r.ok) okList.push(f.name);
        else errList.push(f.name + ': ' + ((r && r.error) || 'Failed'));
      } catch (e) { errList.push(f.name + ': ' + (e.message || e)); }
      if (i < files.length - 1) await sleep(400);
    }
    showLoader(false);
    fEl.value = ''; $('v1613_at').value = '';
    window.v1720OnCaFilesPick(fEl);
    window.__RN_PDF_LIST = null;
    alert(`📤 मल्टी-PDF अपलोड पूरा!\n✅ सफल: ${okList.length} PDF` + (errList.length ? `\n❌ असफल:\n${errList.join('\n')}` : ''));
    refreshAdminData();
  };

  // --- ADMIN FOLDERS (SYLLABUS + DIFFICULTY AT BOTTOM + NOTIFICATIONS AT BOTTOM) ---
  window.v1719OpenSylFolder = function(bId) { ADM_SYL_BHARTI = bId || ''; renderAdminSyllabusFolders_(); };
  window.v1719OpenDiffRoot = function(open) { ADM_DIFF_ROOT_OPEN = !!open; if (!open) ADM_DIFF_BHARTI = ''; renderAdminDifficultyFolders_(); };
  window.v1719OpenDiffFolder = function(bId) { ADM_DIFF_ROOT_OPEN = true; ADM_DIFF_BHARTI = bId || ''; renderAdminDifficultyFolders_(); };
  window.v1719OpenNotifFolder = function(bId) { ADM_NOTIF_ROOT_OPEN = true; ADM_NOTIF_BHARTI = bId || ''; renderAdminNotifFolders_(); };
  window.v1719CloseNotifRoot = function() { ADM_NOTIF_ROOT_OPEN = false; ADM_NOTIF_BHARTI = ''; renderAdminNotifFolders_(); };

  function renderAdminSyllabusFolders_() {
    const box = $('admBlueprintsTable');
    if (!box || !ADM_DATA) return;
    const bps = Array.isArray(ADM_DATA.blueprints) ? ADM_DATA.blueprints : [];
    const cfg = ADM_DATA.bhartiConfig || {};
    if (!bps.length) return;
    const byB = {};
    bps.forEach(bp => { const b = bp.Bharti || 'OTHER'; if (!byB[b]) byB[b] = []; byB[b].push(bp); });

    const topBar = `<div id="v172ReanalyzeAllBar" class="between mb" style="background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:8px 10px;gap:8px;flex-wrap:wrap;">` +
      `<span style="font-size:12px;color:#166534;"><b>📂 सिलेबस फ़ोल्डर (${Object.keys(byB).length} भर्तियाँ • ${bps.length} पोस्ट)</b></span>` +
      `<button type="button" class="btn btn-green btn-sm" onclick="v172ReanalyzeAllBps()">🔄 सभी पुरानी भर्तियाँ री-चेक करें (${bps.length})</button>` +
    `</div>`;

    if (!ADM_SYL_BHARTI || !byB[ADM_SYL_BHARTI]) {
      ADM_SYL_BHARTI = '';
      const cards = Object.keys(byB).map(bId => {
        const list = byB[bId], liveCnt = list.filter(x => x.isReady).length;
        const lbl = (cfg[bId] && cfg[bId].label) || bId;
        return `<button type="button" class="rn1719-fcard" onclick="v1719OpenSylFolder('${escJs(bId)}')">` +
          `<div class="between"><span style="font-size:22px;">📁</span><span class="badge b-info">${list.length} पोस्ट</span></div>` +
          `<div style="font-weight:800;font-size:13.5px;margin-top:6px;color:#0f172a;">${esc(lbl)}</div>` +
          `<div style="font-size:11.5px;color:#475569;margin-top:3px;">✅ ${liveCnt} LIVE • ⏳ ${list.length - liveCnt} DRAFT</div>` +
        `</button>`;
      }).join('');
      box.innerHTML = topBar + `<div class="rn1719-fgrid">${cards}</div>`;
      return;
    }

    const bLbl = (cfg[ADM_SYL_BHARTI] && cfg[ADM_SYL_BHARTI].label) || ADM_SYL_BHARTI;
    const rows = byB[ADM_SYL_BHARTI].map(bp => {
      const papers = Array.isArray(bp.samplePapers) ? bp.samplePapers : [];
      const df = bp.combinedDifficulty || { easy: 35, moderate: 45, hard: 20 };
      const stB = bp.isReady ? `<span class="badge b-on">✅ LIVE (${papers.length} सैंपल)</span>` : `<span class="badge b-warn">⏳ DRAFT</span>`;
      const caB = bp.hasCurrentAffairs ? `<span class="badge b-info" style="margin-left:4px;">📰 घटना चक्र</span>` : '';
      const syl = bp.syllabusUploaded ? `<div style="font-size:12px;color:#166534;"><b>सिलेबस:</b> ${esc(bp.syllabusFile || 'OK')} (<b>${bp.totalQuestions}Q / ${bp.durationMinutes}m</b>)</div>` : `<div style="font-size:12px;color:#b91c1c;"><b>सिलेबस:</b> ❌ बाकी</div>`;
      const tr = papers.length ? `<div style="font-size:12px;background:#eff6ff;padding:5px 7px;border-radius:6px;margin:5px 0;color:#1e3a8a;"><b>📊 संयुक्त ट्रेंड (${papers.length}):</b> सरल ${df.easy}% • मध्यम ${df.moderate}% • कठिन ${df.hard}%<br><small>${esc(bp.combinedTrendSummary || '')}</small></div>` : `<div style="font-size:12px;color:#b91c1c;"><b>सैंपल पेपर:</b> ❌ बाकी</div>`;
      const smpList = papers.map((sp, i) => {
        const sd = sp.difficulty || { easy: 35, moderate: 45, hard: 20 };
        const nm = sp.driveUrl ? `<a href="${esc(sp.driveUrl)}" target="_blank" style="color:var(--blue);font-weight:700;text-decoration:none;">📄 ${i+1}. ${esc(sp.fileName)}</a>` : `<b>📄 ${i+1}. ${esc(sp.fileName)}</b>`;
        return `<div class="between" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:4px 7px;margin-top:4px;font-size:11.5px;"><div>${nm} <span class="badge b-info">E:${sd.easy}% M:${sd.moderate}% H:${sd.hard}%</span></div><button type="button" class="btn btn-red btn-sm" onclick="admDelSingleSample('${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}','${escJs(sp.id)}','${escJs(sp.fileName)}')">🗑️</button></div>`;
      }).join('');
      return `<tr><td><b>${esc(bp.PostFolder)}</b><div style="margin-top:4px;">${stB}${caB}</div></td><td>${syl}${tr}${smpList}</td><td><div class="flex" style="gap:5px;flex-wrap:wrap;">` +
        `<button type="button" class="btn btn-blue btn-sm" onclick="v14OpenEditBharti('${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}')">✏️ एडिट</button>` +
        `<button type="button" class="btn btn-purp btn-sm ps1618-split-btn" onclick="v1618OpenSplitModal('${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}')">⚖️ स्प्लिट</button>` +
        `<button type="button" class="btn btn-green btn-sm ps172-recheck-btn" onclick="v172ReanalyzeOneBp('${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}')">🔄 री-चेक</button>` +
        `<button type="button" class="btn btn-red btn-sm" onclick="admDelBp('${escJs(bp.BlueprintKey)}','${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}')">सब हटाएँ</button>` +
      `</div></td></tr>`;
    });
    box.innerHTML = topBar +
      `<div class="between mb"><button type="button" class="btn btn-out btn-sm" onclick="v1719OpenSylFolder('')">⬅️ सभी भर्ती फ़ोल्डर</button><b>📁 ${esc(bLbl)}</b></div>` +
      tbl(['पोस्ट','सिलेबस, ट्रेंड व सैंपल पेपर्स','कार्रवाई'], rows, 'कोई पोस्ट नहीं।');
  }

  function renderAdminDifficultyFolders_() {
    const aiTab = $('atab-ai'), dc = $('admDifficultyCard');
    if (!aiTab || !dc || !ADM_DATA) return;
    // ALWAYS place Difficulty Level Card at VERY BOTTOM of AI tab!
    aiTab.appendChild(dc);

    const cfg = ADM_DATA.bhartiConfig || {};
    const dCfg = ADM_DATA.difficultyConfig || { level: 'MODERATE', labelHi: 'मध्यम (सिलेबस मानक स्तर)', easy: 25, moderate: 50, hard: 25, presets: [], rows: [] };
    const presets = (Array.isArray(dCfg.presets) && dCfg.presets.length) ? dCfg.presets : [
      { key: 'EASY', labelHi: '1. सरल (बुनियादी स्तर)', easy: 45, moderate: 40, hard: 15 },
      { key: 'MODERATE', labelHi: '2. मध्यम (सिलेबस मानक स्तर)', easy: 25, moderate: 50, hard: 25 },
      { key: 'HIGH', labelHi: '3. कठिन (उच्च परीक्षा स्तर)', easy: 10, moderate: 45, hard: 45 },
      { key: 'VERY_HARD', labelHi: '4. अति कठिन (मेरिट डिसाइडर)', easy: 5, moderate: 30, hard: 65 },
      { key: 'EXTREME', labelHi: '5. अल्ट्रा हार्ड (उच्चतम स्तर)', easy: 0, moderate: 20, hard: 80 }
    ];
    const mkSelOpts = curLv => presets.map(pr => `<option value="${pr.key}" ${pr.key===curLv?'selected':''}>${esc(pr.labelHi)} (${pr.easy}/${pr.moderate}/${pr.hard})</option>`).join('');
    const lvBadge = lv => lv === 'EASY' ? 'b-on' : (lv === 'MODERATE' ? 'b-info' : (lv === 'HIGH' ? 'b-warn' : 'b-red'));

    let allRows = Array.isArray(dCfg.rows) && dCfg.rows.length ? dCfg.rows : [];
    if (!allRows.length) {
      Object.keys(cfg).forEach(bId => {
        const bObj = cfg[bId];
        (bObj.posts || []).forEach(pN => {
          allRows.push({ bharti: bId, bhartiLabel: bObj.label || bId, postFolder: pN, level: 'MODERATE', labelHi: 'मध्यम (सिलेबस मानक स्तर)', easy: 25, moderate: 50, hard: 25, isCustom: false });
        });
      });
    }
    const byB = {};
    allRows.forEach(rw => { const b = rw.bharti || 'OTHER'; if (!byB[b]) byB[b] = []; byB[b].push(rw); });

    const hdrHtml = `<div class="between mb" style="gap:8px;flex-wrap:wrap;"><h3 style="color:#9a3412;">🎚️ भर्ती-वार प्रश्न कठिनाई स्तर कंट्रोल (फ़ोल्डर अनुसार)</h3><span class="badge b-warn">${Object.keys(byB).length} भर्तियाँ</span></div>`;

    if (!ADM_DIFF_ROOT_OPEN) {
      dc.innerHTML = hdrHtml +
        `<div class="rn1719-fgrid"><button type="button" class="rn1719-fcard" style="background:#fff7ed;border-color:#fb923c;" onclick="v1719OpenDiffRoot(true)">` +
          `<div class="between"><span style="font-size:24px;">📁</span><span class="badge b-warn">${allRows.length + 1} सेटिंग्स</span></div>` +
          `<div style="font-weight:800;font-size:14px;margin-top:6px;color:#9a3412;">🎚️ टेस्ट लेवल कंट्रोल फ़ोल्डर खोलें</div>` +
          `<div style="font-size:11.5px;color:#475569;margin-top:3px;">सभी भर्तियों व CA PDF का कठिनाई स्तर सेट करें →</div>` +
        `</button></div>`;
      return;
    }

    if (!ADM_DIFF_BHARTI) {
      const caCard = `<button type="button" class="rn1719-fcard" style="background:#eff6ff;border-color:#93c5fd;" onclick="v1719OpenDiffFolder('__CA__')">` +
        `<div class="between"><span style="font-size:22px;">📰</span><span class="badge ${lvBadge(dCfg.level)}">${esc(dCfg.level)}</span></div>` +
        `<div style="font-weight:800;font-size:13.5px;margin-top:6px;">दैनिक करंट अफेयर्स PDF</div>` +
        `<div style="font-size:11.5px;color:#475569;margin-top:3px;">E ${dCfg.easy}% • M ${dCfg.moderate}% • H ${dCfg.hard}%</div>` +
      `</button>`;
      const bCards = Object.keys(byB).map(bId => {
        const lbl = (cfg[bId] && cfg[bId].label) || bId;
        return `<button type="button" class="rn1719-fcard" onclick="v1719OpenDiffFolder('${escJs(bId)}')">` +
          `<div class="between"><span style="font-size:22px;">📂</span><span class="badge b-info">${byB[bId].length} पोस्ट</span></div>` +
          `<div style="font-weight:800;font-size:13.5px;margin-top:6px;">${esc(lbl)}</div>` +
          `<div style="font-size:11.5px;color:#475569;margin-top:3px;">लेवल सेट करने के लिए खोलें →</div>` +
        `</button>`;
      }).join('');
      dc.innerHTML = hdrHtml +
        `<div class="between mb"><button type="button" class="btn btn-out btn-sm" onclick="v1719OpenDiffRoot(false)">⬅️ फ़ोल्डर बंद करें</button><b>📁 भर्ती चुनें</b></div>` +
        `<div class="rn1719-fgrid">${caCard}${bCards}</div>`;
      return;
    }

    if (ADM_DIFF_BHARTI === '__CA__') {
      dc.innerHTML = hdrHtml +
        `<div class="between mb"><button type="button" class="btn btn-out btn-sm" onclick="v1719OpenDiffFolder('')">⬅️ सभी भर्ती फ़ोल्डर</button><b>📰 CA PDF लेवल</b></div>` +
        `<div class="between" style="background:#eff6ff;padding:10px;border-radius:10px;flex-wrap:wrap;gap:8px;">` +
          `<div><span class="badge ${lvBadge(dCfg.level)}">${esc(dCfg.labelHi)}</span> <small>E ${dCfg.easy}% • M ${dCfg.moderate}% • H ${dCfg.hard}%</small></div>` +
          `<div class="flex" style="gap:5px;"><button type="button" class="btn btn-amber btn-sm" onclick="v178SetDiffLevel('DOWN','GLOBAL','')">➖</button><button type="button" class="btn btn-red btn-sm" onclick="v178SetDiffLevel('UP','GLOBAL','')">➕</button><select style="max-width:210px;font-size:11.5px;padding:4px 6px;" onchange="v178SetDiffLevel(this.value,'GLOBAL','')">${mkSelOpts(dCfg.level)}</select></div>` +
        `</div>`;
      return;
    }

    const list = byB[ADM_DIFF_BHARTI] || [];
    const bLbl = (cfg[ADM_DIFF_BHARTI] && cfg[ADM_DIFF_BHARTI].label) || ADM_DIFF_BHARTI;
    const rows = list.map(rw => {
      const bJs = escJs(rw.bharti), pJs = escJs(rw.postFolder);
      return `<tr><td><b>${esc(rw.postFolder)}</b></td><td><span class="badge ${lvBadge(rw.level)}">${esc(rw.labelHi)}</span><br><small>E ${rw.easy}% • M ${rw.moderate}% • H ${rw.hard}%</small></td>` +
        `<td><div class="flex" style="gap:5px;flex-wrap:wrap;"><button type="button" class="btn btn-amber btn-sm" onclick="v178SetDiffLevel('DOWN','${bJs}','${pJs}')">➖</button><button type="button" class="btn btn-red btn-sm" onclick="v178SetDiffLevel('UP','${bJs}','${pJs}')">➕</button><select style="max-width:200px;font-size:11.5px;padding:4px 6px;" onchange="v178SetDiffLevel(this.value,'${bJs}','${pJs}')">${mkSelOpts(rw.level)}</select>${rw.isCustom ? `<button type="button" class="btn btn-out btn-sm" onclick="v178SetDiffLevel('RESET','${bJs}','${pJs}')">↺</button>` : ''}</div></td></tr>`;
    });
    dc.innerHTML = hdrHtml +
      `<div class="between mb"><button type="button" class="btn btn-out btn-sm" onclick="v1719OpenDiffFolder('')">⬅️ सभी भर्ती फ़ोल्डर</button><b>📂 ${esc(bLbl)}</b></div>` +
      tbl(['पोस्ट','कठिनाई स्तर','बदलें'], rows, 'कोई पोस्ट नहीं।');
  }

  function renderAdminNotifFolders_() {
    const tab = $('atab-email'), card = $('v164AdmNotifCard');
    if (!tab || !card || !ADM_DATA) return;
    // ALWAYS place Notifications Card at VERY BOTTOM of Settings & Schedule Tab!
    tab.appendChild(card);

    const list = Array.isArray(ADM_DATA.notifications) ? ADM_DATA.notifications : [];
    const cfg = ADM_DATA.bhartiConfig || {};
    const byB = {};
    list.forEach(n => { const k = n.Bharti || 'ALL'; if (!byB[k]) byB[k] = []; byB[k].push(n); });

    let wrap = $('rn1719NotifFolderBox');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'rn1719NotifFolderBox';
      const oldTbl = card.querySelector('.tbl-wrap') || card.querySelector('table');
      if (oldTbl) oldTbl.replaceWith(wrap);
      else card.appendChild(wrap);
    } else {
      card.querySelectorAll('.tbl-wrap').forEach(el => { if (!wrap.contains(el)) el.remove(); });
    }

    if (!ADM_NOTIF_ROOT_OPEN) {
      wrap.innerHTML =
        `<div class="rn1719-fgrid"><button type="button" class="rn1719-fcard" style="background:#eff6ff;border-color:#93c5fd;" onclick="v1719OpenNotifFolder('')">` +
          `<div class="between"><span style="font-size:24px;">📁</span><span class="badge b-info">${list.length} नोटिफिकेशन</span></div>` +
          `<div style="font-weight:800;font-size:14px;margin-top:6px;">🔔 भर्ती-वार नोटिफिकेशन फ़ोल्डर</div>` +
          `<div style="font-size:11.5px;color:#475569;margin-top:3px;">${Object.keys(byB).length} भर्ती फ़ोल्डर खोलने के लिए क्लिक करें →</div>` +
        `</button></div>`;
      return;
    }

    if (!ADM_NOTIF_BHARTI || !byB[ADM_NOTIF_BHARTI]) {
      const fCards = Object.keys(byB).map(bId => {
        const lbl = bId === 'ALL' ? 'सभी भर्तियाँ / CA PDF (ALL)' : ((cfg[bId] && cfg[bId].label) || bId);
        return `<button type="button" class="rn1719-fcard" onclick="v1719OpenNotifFolder('${escJs(bId)}')">` +
          `<div class="between"><span style="font-size:22px;">📂</span><span class="badge b-on">${byB[bId].length}</span></div>` +
          `<div style="font-weight:800;font-size:13px;margin-top:6px;">${esc(lbl)}</div>` +
        `</button>`;
      }).join('') || '<div class="alert a-info">अभी कोई नोटिफिकेशन नहीं है।</div>';
      wrap.innerHTML =
        `<div class="between mb mt"><button type="button" class="btn btn-out btn-sm" onclick="v1719CloseNotifRoot()">⬅️ फ़ोल्डर बंद करें</button><b>📁 भर्ती-वार नोटिफिकेशन फ़ोल्डर</b></div>` +
        `<div class="rn1719-fgrid">${fCards}</div>`;
      return;
    }

    const lbl = ADM_NOTIF_BHARTI === 'ALL' ? 'सभी भर्तियाँ / CA PDF' : ((cfg[ADM_NOTIF_BHARTI] && cfg[ADM_NOTIF_BHARTI].label) || ADM_NOTIF_BHARTI);
    const rows = byB[ADM_NOTIF_BHARTI].map(n =>
      `<tr><td><b>${esc(n.Title)}</b><br><small>${esc(n.Body)}</small></td><td>${esc(n.PostFolder || n.Bharti)}</td><td><small>${esc(n.CreatedAt || '')}</small></td><td><button type="button" class="btn btn-red btn-sm" onclick="v164AdmDelNotif('${escJs(n.NotifId)}')">🗑️</button></td></tr>`
    );
    wrap.innerHTML =
      `<div class="between mb mt"><button type="button" class="btn btn-out btn-sm" onclick="v1719OpenNotifFolder('')">⬅️ भर्ती फ़ोल्डर</button><b>📂 ${esc(lbl)} (${byB[ADM_NOTIF_BHARTI].length})</b></div>` +
      tbl(['शीर्षक / संदेश','पोस्ट','समय','हटाएँ'], rows, 'कोई नोटिफिकेशन नहीं।');
  }

  // --- ADMIN SECURITY (SCREENSHOT TOGGLE) + QUERY DESK + PAID VERSION CARDS + STRICT CARD ORDERING ---
  function mountAdminControlCards_() {
    const tab = $('atab-email');
    if (!tab || !ADM_DATA) return;
    const s = ADM_DATA.settings || {}, cfg = ADM_DATA.bhartiConfig || {};

    let secCard = $('rn1719SecControlCard');
    if (!secCard) {
      secCard = document.createElement('div');
      secCard.id = 'rn1719SecControlCard';
      secCard.className = 'card';
      secCard.style.borderColor = '#818cf8';
      tab.appendChild(secCard);
    }
    const ssOn = String(s.screenshotBlocked || 'false') === 'true';
    const qOn = String(s.querySystemOpen || 'false') === 'true';
    const qList = Array.isArray(ADM_DATA.studentQueries) ? ADM_DATA.studentQueries : [];
    const openQ = qList.filter(x => x.Status === 'OPEN').length;
    const qRows = qList.slice(0, 30).map(q =>
      `<tr><td><b>${esc(q.StudentName)}</b><br><small>${esc(q.RegNo)} • ${esc(q.Mobile)}</small></td>` +
      `<td><b>${esc(q.Subject)}</b><div style="font-size:12px;">${esc(q.Message)}</div>${q.AdminReply ? `<div style="font-size:11.5px;color:#15803d;margin-top:3px;"><b>उत्तर:</b> ${esc(q.AdminReply)}</div>` : ''}</td>` +
      `<td><span class="badge ${q.Status==='OPEN'?'b-warn':'b-on'}">${esc(q.Status)}</span></td>` +
      `<td><button type="button" class="btn btn-blue btn-sm" onclick="v1719AdminReplyModal('${escJs(q.QueryId)}','${escJs(q.Subject)}')">↩️ उत्तर दें</button></td></tr>`
    );

    secCard.innerHTML =
      `<h3 class="mb">🛡️ सुरक्षा कंट्रोल (Screenshot Lock) व 💬 छात्र सवाल डेस्क</h3>` +
      `<div class="grid g2 mb">` +
        `<div class="between" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px;gap:8px;flex-wrap:wrap;">` +
          `<div><b>📸 स्क्रीनशॉट सुरक्षा (Website + App)</b><br><small>${ssOn ? '🔒 अभी छात्रों के लिए Screenshot बंद (Blocked) है' : '🔓 अभी Screenshot चालू (Allowed) है'}</small></div>` +
          `<button type="button" class="btn ${ssOn?'btn-red':'btn-green'} btn-sm" onclick="v1719ToggleSetting('screenshotBlocked','${ssOn?'false':'true'}')">${ssOn?'🔓 Allow करें':'🔒 Block करें'}</button>` +
        `</div>` +
        `<div class="between" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px;gap:8px;flex-wrap:wrap;">` +
          `<div><b>💬 छात्र Query / संदेश सेवा</b> <span class="badge b-warn">${openQ} नए</span><br><small>${qOn ? '✅ अभी LIVE है (छात्र संदेश भेज सकते हैं)' : '❌ अभी बंद है'}</small></div>` +
          `<button type="button" class="btn ${qOn?'btn-red':'btn-green'} btn-sm" onclick="v1719ToggleSetting('querySystemOpen','${qOn?'false':'true'}')">${qOn?'⏹️ बंद करें':'🚀 Live करें'}</button>` +
        `</div>` +
      `</div>` +
      `<details class="ps-folder"><summary><span>💬 छात्र संदेश बॉक्स (${qList.length} कुल • ${openQ} लंबित)</span><span class="badge b-info">खोलें</span></summary><div class="ps-folder-body">` +
        tbl(['छात्र','विषय व संदेश','स्थिति','कार्रवाई'], qRows, 'अभी कोई छात्र संदेश नहीं आया है।') +
      `</div></details>`;

    let paidCard = $('rn1719PaidAdminCard');
    if (!paidCard) {
      paidCard = document.createElement('div');
      paidCard.id = 'rn1719PaidAdminCard';
      paidCard.className = 'card';
      paidCard.style.cssText = 'background:linear-gradient(135deg,#fffbeb,#fefce8);border:1.5px solid #f59e0b;';
      tab.appendChild(paidCard);
    }
    const pc = ADM_DATA.paidConfig || { enabled: false, scope: 'ALL_BHARTI', bhartis: [], freePreviewCount: 1, upiId: '', upiName: 'RANKNAGAR', paymentLink: '', benefits: '', plans: [] };
    const p0 = (pc.plans && pc.plans[0]) || { id: 'P30', title: '1 Month All-Exam Pass', days: 30, price: 99 };
    const p1 = (pc.plans && pc.plans[1]) || { id: 'P90', title: '3 Months All-Exam Pass', days: 90, price: 249 };
    const p2 = (pc.plans && pc.plans[2]) || { id: 'P365', title: '1 Year All-Exam Pass', days: 365, price: 699 };
    const subs = Array.isArray(ADM_DATA.subscriptions) ? ADM_DATA.subscriptions : [];
    const pendSubs = subs.filter(x => x.Status === 'PENDING').length;
    const subRows = subs.slice(0, 35).map(sb =>
      `<tr><td><b>${esc(sb.StudentName)}</b><br><small>${esc(sb.RegNo)} • ${esc(sb.Mobile)}</small></td>` +
      `<td><b>${esc(sb.PlanTitle)}</b><br><small>₹${esc(sb.AmountINR)} • ${esc(sb.DurationDays)}d • UTR: <code>${esc(sb.TxnRef)}</code></small></td>` +
      `<td><span class="badge ${sb.Status==='ACTIVE'?'b-on':(sb.Status==='PENDING'?'b-warn':'b-red')}">${esc(sb.Status)}</span>${sb.ValidUntil ? `<br><small>वैध: ${esc(sb.ValidUntil)}</small>` : ''}</td>` +
      `<td><div class="flex" style="gap:4px;flex-wrap:wrap;">` +
        (sb.Status === 'PENDING' ? `<button type="button" class="btn btn-green btn-sm" onclick="v1719DecideSub('${escJs(sb.SubId)}','APPROVE')">✅ Approve</button><button type="button" class="btn btn-red btn-sm" onclick="v1719DecideSub('${escJs(sb.SubId)}','REJECT')">❌ Reject</button>` : '') +
        (sb.Status === 'ACTIVE' ? `<button type="button" class="btn btn-red btn-sm" onclick="v1719DecideSub('${escJs(sb.SubId)}','REVOKE')">बंद करें</button>` : '') +
      `</div></td></tr>`
    );

    const bChecks = Object.keys(cfg).map(k =>
      `<label style="display:inline-flex;align-items:center;gap:4px;margin-right:10px;font-size:12px;"><input type="checkbox" class="rn1719-pb-chk" value="${esc(k)}" ${(pc.bhartis||[]).indexOf(k)!==-1?'checked':''}> ${esc(cfg[k].label || k)}</label>`
    ).join('');

    paidCard.innerHTML =
      `<div class="between mb" style="gap:8px;flex-wrap:wrap;">` +
        `<h3 style="color:#92400e;">👑 Paid Version व सब्सक्रिप्शन कंट्रोल (Zero Code Edit)</h3>` +
        `<span class="badge ${pc.enabled?'b-on':'b-off'}">${pc.enabled ? '🟢 PAID VERSION LIVE' : '⚪ FREE MODE (बंद)'}</span>` +
      `</div>` +
      `<div class="grid g3 mb">` +
        `<div><label>Paid Version स्थिति</label><select id="rn1719_pm_on"><option value="false" ${!pc.enabled?'selected':''}>⚪ FREE (सबके लिए मुफ्त)</option><option value="true" ${pc.enabled?'selected':''}>👑 PAID VERSION LIVE</option></select></div>` +
        `<div><label>लागू क्षेत्र (Scope)</label><select id="rn1719_pm_scope"><option value="ALL_BHARTI" ${pc.scope!=='CUSTOM_BHARTI'?'selected':''}>सभी भर्तियाँ (All Bhartis)</option><option value="CUSTOM_BHARTI" ${pc.scope==='CUSTOM_BHARTI'?'selected':''}>चुनी हुई भर्तियाँ</option></select></div>` +
        `<div><label>फ्री डेमो टेस्ट संख्या</label><input id="rn1719_pm_free" type="number" min="0" max="20" value="${esc(String(pc.freePreviewCount))}"></div>` +
        `<div><label>UPI ID (भुगतान प्राप्त करने हेतु)</label><input id="rn1719_pm_upi" value="${esc(pc.upiId || '')}" placeholder="yourname@upi"></div>` +
        `<div><label>UPI प्राप्तकर्ता नाम</label><input id="rn1719_pm_upin" value="${esc(pc.upiName || 'RANKNAGAR')}"></div>` +
        `<div><label>Payment Link (वैकल्पिक — Razorpay आदि)</label><input id="rn1719_pm_link" type="url" value="${esc(pc.paymentLink || '')}" placeholder="https://rzp.io/..."></div>` +
      `</div>` +
      `<div style="margin-bottom:8px;font-size:12px;"><b>यदि "चुनी हुई भर्तियाँ" चुना हो:</b><div class="mt">${bChecks}</div></div>` +
      `<div class="grid g3 mb">` +
        `<div><label>प्लान 1 (₹ मूल्य / दिन)</label><div class="flex"><input id="rn1719_p0_pr" type="number" value="${p0.price}" style="width:90px;"><input id="rn1719_p0_dy" type="number" value="${p0.days}" style="width:80px;"></div></div>` +
        `<div><label>प्लान 2 (₹ मूल्य / दिन)</label><div class="flex"><input id="rn1719_p1_pr" type="number" value="${p1.price}" style="width:90px;"><input id="rn1719_p1_dy" type="number" value="${p1.days}" style="width:80px;"></div></div>` +
        `<div><label>प्लान 3 (₹ मूल्य / दिन)</label><div class="flex"><input id="rn1719_p2_pr" type="number" value="${p2.price}" style="width:90px;"><input id="rn1719_p2_dy" type="number" value="${p2.days}" style="width:80px;"></div></div>` +
      `</div>` +
      `<button type="button" class="btn btn-green mb" onclick="v1719SavePaidCfg()">💾 Paid Version सेटिंग सेव / Live करें</button>` +
      `<div class="flex mb" style="background:#fff;border:1px solid #fcd34d;border-radius:8px;padding:8px;gap:6px;flex-wrap:wrap;">` +
        `<b style="font-size:12px;">🎁 डायरेक्ट VIP Pass दें:</b>` +
        `<input id="rn1719_vip_id" placeholder="छात्र ID या मोबाइल" style="max-width:170px;">` +
        `<input id="rn1719_vip_days" type="number" value="30" style="max-width:80px;" title="दिन">` +
        `<button type="button" class="btn btn-amber btn-sm" onclick="v1719GrantVip()">👑 सक्रिय करें</button>` +
      `</div>` +
      `<details class="ps-folder"><summary><span>💳 भुगतान अनुरोध व सक्रिय सदस्य (${subs.length} कुल • ${pendSubs} लंबित)</span><span class="badge b-warn">${pendSubs} Pending</span></summary><div class="ps-folder-body">` +
        tbl(['छात्र','प्लान व UTR','स्थिति','कार्रवाई'], subRows, 'अभी कोई भुगतान अनुरोध नहीं है।') +
      `</div></details>`;

    // Enforce exact clean card order inside #atab-email:
    // 1. Admin Settings (TOP) -> 2. Security/Query -> 3. Paid Control -> 4. ALL Email/Mail Cards inside ONE Folder -> 5. Notifications (VERY BOTTOM)
    const settingsCard = $('set_reg') ? $('set_reg').closest('.card') : null;
    if (settingsCard && settingsCard.parentNode === tab) {
      tab.insertBefore(settingsCard, tab.firstChild);
      settingsCard.insertAdjacentElement('afterend', secCard);
      secCard.insertAdjacentElement('afterend', paidCard);

      let mailFolder = $('rn1727MailFolder');
      if (!mailFolder) {
        mailFolder = document.createElement('details');
        mailFolder.id = 'rn1727MailFolder';
        mailFolder.className = 'ps-folder';
        mailFolder.style.marginTop = '12px';
        mailFolder.innerHTML =
          '<summary><span>📧 ईमेल व मेल लॉग्स फ़ोल्डर (Test Email • Mail Schedule • Email Logs)</span><span class="badge b-info">फ़ोल्डर खोलें</span></summary>' +
          '<div id="rn1727MailFolderBody" class="ps-folder-body"></div>';
      }
      paidCard.insertAdjacentElement('afterend', mailFolder);
      const mfBody = $('rn1727MailFolderBody');
      const notifCard = $('v164AdmNotifCard');
      if (mfBody) {
        Array.from(tab.children).forEach(ch => {
          if (!ch || ch === settingsCard || ch === secCard || ch === paidCard || ch === mailFolder || ch === notifCard) return;
          if (ch.classList && ch.classList.contains('card')) mfBody.appendChild(ch);
        });
      }
    }
  }

  window.v1719ToggleSetting = async function(key, val) {
    const upd = {}; upd[key] = val;
    const r = await admCall('सेटिंग अपडेट हो रही है...', 'adminSaveSettings', ADM_PASS, upd);
    if (r && r.ok) { alert('✅ सेटिंग अपडेट हो गई!'); refreshAdminData(); }
  };

  window.v1719AdminReplyModal = function(qid, sub) {
    openModal(
      `<div class="between mb"><h3 style="color:var(--navy);">↩️ छात्र सवाल का उत्तर दें</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>` +
      `<div class="alert a-info" style="margin-top:0;"><b>विषय:</b> ${esc(sub)}</div>` +
      `<div class="grid">` +
        `<div><label>आपका उत्तर *</label><textarea id="rn1719_adm_rep_txt" rows="3" placeholder="छात्र के लिए स्पष्ट उत्तर लिखें..."></textarea></div>` +
        `<div class="flex" style="justify-content:flex-end;gap:8px;"><button type="button" class="btn btn-out" onclick="closeModal()">रद्द</button><button type="button" class="btn btn-green" onclick="v1719SubmitAdminReply('${escJs(qid)}')">📤 उत्तर भेजें</button></div>` +
      `</div>`
    );
    setTimeout(() => { const el = $('rn1719_adm_rep_txt'); if (el) el.focus(); }, 60);
  };

  window.v1719SubmitAdminReply = async function(qid) {
    const rep = ($('rn1719_adm_rep_txt') ? $('rn1719_adm_rep_txt').value : '').trim();
    if (!rep) return alert('कृपया उत्तर लिखें।');
    closeModal();
    const r = await admCall('उत्तर भेजा जा रहा है...', 'adminReplyQuery', ADM_PASS, qid, rep, 'REPLIED');
    if (r && r.ok) { alert('✅ ' + r.message); refreshAdminData(); }
  };

  window.v1719SavePaidCfg = async function() {
    const bhartis = Array.from(document.querySelectorAll('.rn1719-pb-chk:checked')).map(c => c.value);
    const payload = {
      enabled: $('rn1719_pm_on').value === 'true',
      scope: $('rn1719_pm_scope').value,
      bhartis: bhartis,
      freePreviewCount: Number($('rn1719_pm_free').value || 0),
      upiId: ($('rn1719_pm_upi').value || '').trim(),
      upiName: ($('rn1719_pm_upin').value || 'RANKNAGAR').trim(),
      paymentLink: ($('rn1719_pm_link').value || '').trim(),
      plans: [
        { id: 'P30',  title: '1 Month All-Exam Pass',  price: Number($('rn1719_p0_pr').value || 99),  days: Number($('rn1719_p0_dy').value || 30),  tag: 'Monthly' },
        { id: 'P90',  title: '3 Months All-Exam Pass', price: Number($('rn1719_p1_pr').value || 249), days: Number($('rn1719_p1_dy').value || 90),  tag: 'Popular' },
        { id: 'P365', title: '1 Year All-Exam Pass',   price: Number($('rn1719_p2_pr').value || 699), days: Number($('rn1719_p2_dy').value || 365), tag: 'Best Value' }
      ]
    };
    const r = await admCall('Paid Version सेव हो रहा है...', 'adminSavePaidConfig', ADM_PASS, payload);
    if (r && r.ok) { alert(r.message); refreshAdminData(); }
  };

  window.v1719DecideSub = async function(sid, act) {
    const ok = await window.psConfirm(`क्या आप इस भुगतान अनुरोध (${sid}) को ${act} करना चाहते हैं?`, {
      okText: act === 'APPROVE' ? '✅ हाँ, Approve करें' : '⚠️ हाँ, आगे बढ़ें',
      cancelText: 'रद्द करें',
      danger: act !== 'APPROVE'
    });
    if (!ok) return;
    const r = await admCall('अपडेट हो रहा है...', 'adminDecideSubscription', ADM_PASS, sid, act, '');
    if (r && r.ok) { alert(r.message); refreshAdminData(); }
  };

  window.v1719GrantVip = async function() {
    const id = ($('rn1719_vip_id').value || '').trim(), days = Number($('rn1719_vip_days').value || 30);
    if (!id) return alert('कृपया छात्र ID या मोबाइल नंबर लिखें।');
    const r = await admCall('VIP Pass सक्रिय हो रहा है...', 'adminGrantManualSub', ADM_PASS, id, days, 'Admin VIP Pass');
    if (r && r.ok) { alert(r.message); $('rn1719_vip_id').value = ''; refreshAdminData(); }
  };

  // --- HOOK LIFECYCLE CLEANLY ---
  const _v1719OrigSync = window.applySync;
  if (typeof _v1719OrigSync === 'function') {
    window.applySync = function(res, pw) {
      if (res && res.student && res.student.PrefLang) {
        try { localStorage.setItem(LANG_KEY, res.student.PrefLang); } catch (e) {}
      }
      _v1719OrigSync(res, pw);
      if (res && res.paidStatus) saveCachedPaid_(res.paidStatus);
      if (PUB && res) {
        if (res.paidConfigPublic) PUB.paidConfigPublic = res.paidConfigPublic;
        if (res.querySystemOpen !== undefined) PUB.querySystemOpen = res.querySystemOpen;
        if (res.screenshotBlocked !== undefined) PUB.screenshotBlocked = res.screenshotBlocked;
        savePub(PUB);
      }
      if (PROF && res && res.student && res.student.PrefLang) {
        PROF.PrefLang = res.student.PrefLang;
        saveProf(PROF);
      }
      renderAppHomeGrid_();
      syncScreenshotShield_();
    };
  }

  const _v1719OrigAdm = window.renderAdminDashboard;
  if (typeof _v1719OrigAdm === 'function') {
    window.renderAdminDashboard = function() {
      _v1719OrigAdm();
      const uEl = $('v1613_ufile');
      if (uEl) uEl.setAttribute('multiple', 'multiple');
      renderAdminSyllabusFolders_();
      renderAdminDifficultyFolders_();
      mountAdminControlCards_();
      renderAdminNotifFolders_();
      syncScreenshotShield_();
    };
  }

  injectV1719Css_();
  PAID_STATUS = loadCachedPaid_();
  setTimeout(syncScreenshotShield_, 300);
})();

// =========================================================================
// v17.22 ADMIN MOCK STUDIO UI: PDF -> MOCK CONVERTER & MANUAL MCQ BUILDER
// Supports Daily Mini Mock, Full CBT Mock & Current Affairs (All Bhartis!)
// =========================================================================
(function() {
  let STUDIO_TAB = 'pdf';
  let MANUAL_QS = [];

  function fillStudioPosts_() {
    const bSel = $('rn1722_b'), pSel = $('rn1722_p');
    if (!bSel || !pSel || !ADM_DATA) return;
    const cfg = ADM_DATA.bhartiConfig || {}, b = bSel.value;
    const ps = (cfg[b] && cfg[b].posts) || [];
    pSel.innerHTML = ps.map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
    fillStudioSubs_();
  }

  function fillStudioSubs_() {
    const bSel = $('rn1722_b'), pSel = $('rn1722_p'), sSel = $('rn1722_s'), mSel = $('rn1722_m');
    if (!bSel || !pSel || !sSel || !ADM_DATA) return;
    const mode = mSel ? mSel.value : 'DAILY';
    if (mode === 'CA_DAILY') {
      sSel.innerHTML = '<option value="current_affairs">📰 समसामयिकी / करंट अफेयर्स (Current Affairs)</option>';
      return;
    }
    const bps = Array.isArray(ADM_DATA.blueprints) ? ADM_DATA.blueprints : [];
    const bp = bps.find(x => x.Bharti === bSel.value && x.PostFolder === pSel.value);
    const subs = (bp && Array.isArray(bp.subjects) && bp.subjects.length)
      ? bp.subjects
      : [{ key: 'gk', name: 'सामान्य ज्ञान (GK)' }, { key: 'math', name: 'गणित (Math)' }, { key: 'reasoning', name: 'तर्कशक्ति (Reasoning)' }, { key: 'hindi', name: 'हिंदी (Hindi)' }, { key: 'current_affairs', name: 'समसामयिकी (CA)' }];
    sSel.innerHTML = (mode === 'FULL' ? '<option value="">ऑटो (सभी सेक्शन PDF अनुसार)</option>' : '') +
      subs.map(s => `<option value="${esc(s.key)}">${esc(s.name)}</option>`).join('');
  }

  window.v1722OnBhartiChange = fillStudioPosts_;
  window.v1722OnPostOrModeChange = fillStudioSubs_;
  window.v1722SwitchStudioTab = function(t) { STUDIO_TAB = t === 'manual' ? 'manual' : 'pdf'; renderStudioCard_(); };

  window.v1722ConvertPdfToMock = async function() {
    const fEl = $('rn1722_pdf_file'), f = fEl && fEl.files ? fEl.files[0] : null;
    if (!f) return alert('कृपया प्रश्न-पत्र की PDF फाइल चुनें।');
    if (f.size > 15 * 1024 * 1024) return alert('PDF फाइल 15 MB से कम होनी चाहिए।');
    const mode = $('rn1722_m').value, b = $('rn1722_b').value, p = $('rn1722_p').value;
    const subKey = $('rn1722_s').value, dt = $('rn1722_dt').value || (PUB && PUB.today) || '';
    const title = ($('rn1722_ttl').value || '').trim();
    showLoader(true, `📄 "${f.name}" से सभी MCQ, 4-विकल्प व्याख्या व चित्र सहित हल निकाले जा रहे हैं...`);
    try {
      const b64 = await readDataUrl_(f);
      const r = await rpc('adminConvertPdfToMock', ADM_PASS, mode, b, p, subKey, dt, f.name, b64, title);
      showLoader(false);
      if (!r || !r.ok) return alert('❌ ' + ((r && r.error) || 'कन्वर्ट नहीं हो सका।'));
      fEl.value = ''; $('rn1722_ttl').value = '';
      alert(r.message);
      refreshAdminData();
    } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
  };

  window.v1722AddManualQ = function() {
    const q = ($('rn1722_mq').value || '').trim();
    const o0 = ($('rn1722_mo0').value || '').trim(), o1 = ($('rn1722_mo1').value || '').trim();
    const o2 = ($('rn1722_mo2').value || '').trim(), o3 = ($('rn1722_mo3').value || '').trim();
    const ans = Number($('rn1722_mans').value || 0);
    const sol = ($('rn1722_msol').value || '').trim();
    if (!q || !o0 || !o1 || !o2 || !o3) return alert('कृपया प्रश्न और चारों विकल्प (A, B, C, D) भरें।');
    const optExp = [
      ($('rn1722_me0').value || '').trim(), ($('rn1722_me1').value || '').trim(),
      ($('rn1722_me2').value || '').trim(), ($('rn1722_me3').value || '').trim()
    ];
    MANUAL_QS.push({
      q, q_en: ($('rn1722_mqen').value || '').trim(),
      o: [o0, o1, o2, o3], ans,
      sol: sol || `सही उत्तर (${String.fromCharCode(65 + ans)}) है।`,
      opt_exp: optExp.some(Boolean) ? optExp : null,
      extra_facts: ($('rn1722_mext').value || '').trim(),
      sol_svg: ($('rn1722_msvg').value || '').trim()
    });
    ['rn1722_mq','rn1722_mqen','rn1722_mo0','rn1722_mo1','rn1722_mo2','rn1722_mo3','rn1722_msol','rn1722_me0','rn1722_me1','rn1722_me2','rn1722_me3','rn1722_mext','rn1722_msvg'].forEach(id => { if ($(id)) $(id).value = ''; });
    renderManualList_();
  };

  window.v1722RemoveManualQ = function(idx) {
    MANUAL_QS.splice(idx, 1);
    renderManualList_();
  };

  window.v1722PublishManualMock = async function() {
    if (!MANUAL_QS.length) return alert('कृपया पहले कम से कम 1 प्रश्न सूची में जोड़ें।');
    const mode = $('rn1722_m').value, b = $('rn1722_b').value, p = $('rn1722_p').value;
    const subKey = $('rn1722_s').value, dt = $('rn1722_dt').value || (PUB && PUB.today) || '';
    const title = ($('rn1722_ttl').value || '').trim();
    const r = await admCall('मैनुअल मॉक टेस्ट सेव व पब्लिश हो रहा है...', 'adminSaveManualMock', ADM_PASS, mode, b, p, subKey, dt, MANUAL_QS, title);
    if (r && r.ok) {
      MANUAL_QS = [];
      alert(r.message);
      refreshAdminData();
    }
  };

  function renderManualList_() {
    const box = $('rn1722_mlist');
    if (!box) return;
    if (!MANUAL_QS.length) { box.innerHTML = '<div class="alert a-info" style="margin:6px 0;">अभी 0 प्रश्न जुड़े हैं। ऊपर प्रश्न भरकर "➕ सूची में जोड़ें" दबाएँ।</div>'; return; }
    box.innerHTML = MANUAL_QS.map((q, i) =>
      `<div class="between" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:7px 9px;margin-top:6px;font-size:12px;">` +
        `<div><b>Q${i + 1}.</b> ${esc(q.q.slice(0, 95))} <span class="badge b-on">उत्तर: ${String.fromCharCode(65 + q.ans)}</span></div>` +
        `<button type="button" class="btn btn-red btn-sm" onclick="v1722RemoveManualQ(${i})">🗑️</button>` +
      `</div>`
    ).join('');
  }

  function renderStudioCard_() {
    const aiTab = $('atab-ai');
    if (!aiTab || !ADM_DATA) return;
    let card = $('rn1722MockStudioCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'rn1722MockStudioCard';
      card.className = 'card';
      card.style.cssText = 'background:linear-gradient(135deg,#f0fdf4,#eff6ff);border:1.5px solid #22c55e;';
      const diffCard = $('admDifficultyCard');
      if (diffCard && diffCard.parentNode === aiTab) aiTab.insertBefore(card, diffCard);
      else aiTab.appendChild(card);
    }

    const cfg = ADM_DATA.bhartiConfig || {};
    const bOpts = Object.keys(cfg).map(k => `<option value="${k}">${esc(cfg[k].label || k)}</option>`).join('');
    const defDt = (PUB && PUB.today) || new Date().toISOString().slice(0, 10);

    const bodyHtml = STUDIO_TAB === 'pdf'
      ? `<div style="background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:11px;">` +
          `<div class="alert a-ok" style="margin-top:0;font-size:12px;">कोई भी प्रश्न-पत्र PDF (किसी भी भर्ती या Current Affairs की) अपलोड करें — AI उससे सभी प्रश्न, 4-विकल्प विस्तृत व्याख्या, इतिहास/तथ्य व चित्र सहित हल निकालकर सीधे LIVE मॉक टेस्ट बना देगा!</div>` +
          `<div class="flex" style="gap:8px;flex-wrap:wrap;align-items:center;">` +
            `<input id="rn1722_pdf_file" type="file" accept="application/pdf" style="max-width:290px;">` +
            `<button type="button" class="btn btn-green" onclick="v1722ConvertPdfToMock()">🚀 PDF को LIVE मॉक टेस्ट में बदलें</button>` +
          `</div>` +
        `</div>`
      : `<div style="background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:11px;">` +
          `<div class="grid g2 mb">` +
            `<div><label>प्रश्न (हिंदी) *</label><textarea id="rn1722_mq" rows="2" placeholder="यहाँ प्रश्न लिखें..."></textarea></div>` +
            `<div><label>Question (English — वैकल्पिक)</label><textarea id="rn1722_mqen" rows="2" placeholder="Optional English translation..."></textarea></div>` +
          `</div>` +
          `<div class="grid g2 mb">` +
            `<div><label>विकल्प (A) *</label><input id="rn1722_mo0" placeholder="Option A"></div>` +
            `<div><label>विकल्प (B) *</label><input id="rn1722_mo1" placeholder="Option B"></div>` +
            `<div><label>विकल्प (C) *</label><input id="rn1722_mo2" placeholder="Option C"></div>` +
            `<div><label>विकल्प (D) *</label><input id="rn1722_mo3" placeholder="Option D"></div>` +
          `</div>` +
          `<div class="grid g2 mb">` +
            `<div><label>सही उत्तर *</label><select id="rn1722_mans"><option value="0">(A)</option><option value="1">(B)</option><option value="2">(C)</option><option value="3">(D)</option></select></div>` +
            `<div><label>मुख्य विस्तृत हल (Solution) *</label><input id="rn1722_msol" placeholder="सही उत्तर की स्पष्ट व्याख्या..."></div>` +
          `</div>` +
          `<details class="ps-folder mb"><summary><span>🔍 चारों विकल्पों की व्याख्या + अतिरिक्त इतिहास/तथ्य + चित्र SVG (वैकल्पिक)</span><span class="badge b-info">खोलें</span></summary><div class="ps-folder-body">` +
            `<div class="grid g2 mb">` +
              `<div><label>(A) की व्याख्या</label><input id="rn1722_me0" placeholder="विकल्प A के बारे में..."></div>` +
              `<div><label>(B) की व्याख्या</label><input id="rn1722_me1" placeholder="विकल्प B के बारे में..."></div>` +
              `<div><label>(C) की व्याख्या</label><input id="rn1722_me2" placeholder="विकल्प C के बारे में..."></div>` +
              `<div><label>(D) की व्याख्या</label><input id="rn1722_me3" placeholder="विकल्प D के बारे में..."></div>` +
            `</div>` +
            `<div class="mb"><label>📚 अतिरिक्त जानकारी / इतिहास / ट्रिक</label><textarea id="rn1722_mext" rows="2" placeholder="जैसे नदी का उद्गम, लंबाई, सहायक नदियाँ व पूरा इतिहास..."></textarea></div>` +
            `<div><label>📐 Solution Diagram SVG (वैकल्पिक)</label><textarea id="rn1722_msvg" rows="2" placeholder="<svg viewBox='0 0 320 185' ...>...</svg>"></textarea></div>` +
          `</div></details>` +
          `<div class="flex mb" style="gap:8px;flex-wrap:wrap;">` +
            `<button type="button" class="btn btn-blue" onclick="v1722AddManualQ()">➕ प्रश्न सूची में जोड़ें</button>` +
            `<button type="button" class="btn btn-green" onclick="v1722PublishManualMock()">💾 सभी जुड़े प्रश्नों को LIVE मॉक सेव करें</button>` +
          `</div>` +
          `<div id="rn1722_mlist"></div>` +
        `</div>`;

    card.innerHTML =
      `<div class="between mb" style="gap:8px;flex-wrap:wrap;">` +
        `<h3 style="color:#166534;">📝 एडमिन मॉक स्टूडियो: PDF से मॉक बनाएँ या मैनुअल MCQ टाइप करें (सभी भर्तियाँ + CA)</h3>` +
        `<div class="flex" style="gap:6px;">` +
          `<button type="button" class="btn btn-sm ${STUDIO_TAB==='pdf'?'btn-green':'btn-out'}" onclick="v1722SwitchStudioTab('pdf')">📄 PDF → मॉक</button>` +
          `<button type="button" class="btn btn-sm ${STUDIO_TAB==='manual'?'btn-blue':'btn-out'}" onclick="v1722SwitchStudioTab('manual')">✍️ मैनुअल MCQ (${MANUAL_QS.length})</button>` +
        `</div>` +
      `</div>` +
      `<div class="grid g3 mb">` +
        `<div><label>मॉक प्रकार (Mode)</label><select id="rn1722_m" onchange="v1722OnPostOrModeChange()"><option value="DAILY">⚡ दैनिक मिनी मॉक (Daily Mini)</option><option value="CA_DAILY">📰 करंट अफेयर्स मॉक (CA Quiz)</option><option value="FULL">💻 साप्ताहिक फुल CBT मॉक</option></select></div>` +
        `<div><label>भर्ती चुनें</label><select id="rn1722_b" onchange="v1722OnBhartiChange()">${bOpts}</select></div>` +
        `<div><label>पोस्ट चुनें</label><select id="rn1722_p" onchange="v1722OnPostOrModeChange()"></select></div>` +
        `<div><label>विषय (Subject)</label><select id="rn1722_s"></select></div>` +
        `<div><label>तारीख (Date)</label><input id="rn1722_dt" type="date" value="${esc(defDt)}"></div>` +
        `<div><label>शीर्षक (वैकल्पिक)</label><input id="rn1722_ttl" placeholder="खाली छोड़ने पर ऑटो शीर्षक"></div>` +
      `</div>` +
      bodyHtml;

    fillStudioPosts_();
    if (STUDIO_TAB === 'manual') renderManualList_();
  }

  const _v1722OrigAdm = window.renderAdminDashboard;
  if (typeof _v1722OrigAdm === 'function') {
    window.renderAdminDashboard = function() {
      _v1722OrigAdm();
      renderStudioCard_();
      const aiTab = $('atab-ai'), dc = $('admDifficultyCard');
      if (aiTab && dc) aiTab.appendChild(dc);
    };
  }
})();

// =========================================================================
// v17.25 SILENT SCREEN WAKE LOCK (EXAM + CA PDF READING — ZERO VISIBLE BADGE!)
// Keeps screen always ON silently while student is giving a test OR reading CA PDF.
// Auto-reacquires on visibilitychange, cleanly releases on exam/PDF exit!
// =========================================================================
(function() {
  let wakeSentinel = null;
  let wakeWanted = false;

  function isScreenStayOnNeeded_() {
    const dh = $('dailyHallCard'), ch = $('cbtHallCard'), pdfOv = $('ps1614PdfOverlay');
    return !!(
      (dh && !dh.classList.contains('hidden')) ||
      (ch && !ch.classList.contains('hidden')) ||
      (pdfOv && pdfOv.classList.contains('open'))
    );
  }

  async function acquireSilentWakeLock_() {
    wakeWanted = true;
    if (!('wakeLock' in navigator) || !navigator.wakeLock || typeof navigator.wakeLock.request !== 'function') return;
    if (document.visibilityState !== 'visible') return;
    if (wakeSentinel && !wakeSentinel.released) return;
    try {
      wakeSentinel = await navigator.wakeLock.request('screen');
      wakeSentinel.addEventListener('release', () => { wakeSentinel = null; });
    } catch (e) {}
  }

  async function releaseSilentWakeLock_() {
    wakeWanted = false;
    if (wakeSentinel) {
      try { await wakeSentinel.release(); } catch (e) {}
      wakeSentinel = null;
    }
  }

  function syncSilentWakeLock_() {
    if (isScreenStayOnNeeded_()) acquireSilentWakeLock_();
    else if (wakeWanted || wakeSentinel) releaseSilentWakeLock_();
  }

  window.v1724AcquireWakeLock = acquireSilentWakeLock_;
  window.v1724ReleaseWakeLock = releaseSilentWakeLock_;

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && (wakeWanted || isScreenStayOnNeeded_())) {
      acquireSilentWakeLock_();
    }
  });

  ['openDailyHall', 'openFullHall_', 'submitDaily', 'submitCBT', 'syncAppUi_', 'v1613OpenPdfExplorer', 'v1613PreviewPdf', 'v1614CloseAllPdf', 'v1614StepBack'].forEach(fnName => {
    const orig = window[fnName];
    if (typeof orig !== 'function') return;
    window[fnName] = function(...args) {
      const r = orig.apply(this, args);
      if (r && typeof r.then === 'function') {
        return r.then(val => { syncSilentWakeLock_(); return val; }, err => { syncSilentWakeLock_(); throw err; });
      }
      syncSilentWakeLock_();
      return r;
    };
  });
})();

// === END OF RANKNAGAR MASTER app.js (v17.25 Admin CA Count + CA PDF Auto-Checker + Silent Wake Lock Master) ===
