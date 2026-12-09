/**
 * परीक्षा सेतु (Pariksha Setu) — Complete & Clean app.js (v7.0)
 * Matches v7.0 index.html & v6.0 Code.gs (+ 5-Field One-Time Registration)
 */

const STATES_IN = [
  'Uttarakhand','Uttar Pradesh','Bihar','Delhi (NCT)','Haryana','Himachal Pradesh','Rajasthan',
  'Madhya Pradesh','Punjab','Jammu and Kashmir','Chandigarh','Jharkhand','Chhattisgarh',
  'Maharashtra','Gujarat','West Bengal','Assam','Odisha','Karnataka','Tamil Nadu','Kerala',
  'Andhra Pradesh','Telangana','Goa','Arunachal Pradesh','Manipur','Meghalaya','Mizoram',
  'Nagaland','Sikkim','Tripura','Andaman and Nicobar Islands',
  'Dadra and Nagar Haveli and Daman and Diu','Ladakh','Lakshadweep','Puducherry'
];

const K_PROF = 'ps7_prof', K_PUB = 'ps7_pub', K_ADM = 'ps7_adm';
let PUB = null, PROF = null, ADM_PASS = '', ADM_DATA = null;
let DAILY_MEM = {}, FULL_MEM = {}, INFLIGHT = {};
let DAILY = null, DL_TMR = null, CBT = null, CBT_TMR = null, LAST_KEY = null;

// --- 1. CORE HELPERS & CLEAN LOADER (Students see ONLY "Please wait...") ---

const $ = id => document.getElementById(id);
const esc = s => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const isAdmOpen = () => !$('adminPortalView').classList.contains('hidden');
const tbl = (ths, rows, emptyMsg) => rows.length
  ? `<div class="tbl-wrap"><table><tr>${ths.map(h => `<th>${h}</th>`).join('')}</tr>${rows.join('')}</table></div>`
  : `<div class="alert a-info">${emptyMsg}</div>`;

function showLoader(show, admMsg) {
  const bg = $('loaderBg');
  if (!bg) return;
  if (!show) { bg.classList.add('hidden'); return; }
  $('loaderTxt').textContent = (isAdmOpen() && admMsg) ? admMsg : 'Please wait...';
  bg.classList.remove('hidden');
}
function openModal(html) { $('modalBox').innerHTML = html; $('modalBg').classList.remove('hidden'); }
function closeModal() { $('modalBg').classList.add('hidden'); }

function safeErr(msg) {
  const s = String(msg || '').trim();
  return (!s || /pdf|सिलेबस|cache|कैश|json|undefined|referenceerror|http|gemini|quota|exec/i.test(s))
    ? 'कृपया थोड़ी देर बाद पुनः प्रयास करें।' : s;
}

async function rpc(fn, ...args) {
  if (!API_URL || API_URL.indexOf('YAHAN_APNA') !== -1) {
    throw new Error('कृपया index.html में अपना Google Apps Script /exec API_URL पेस्ट करें।');
  }
  const r = await fetch(API_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ fn, args })
  });
  return await r.json();
}

const saveProf = p => { PROF = p; try { localStorage.setItem(K_PROF, JSON.stringify(p)); } catch (e) {} };
const loadProf = () => { try { return JSON.parse(localStorage.getItem(K_PROF) || 'null'); } catch (e) { return null; } };
const savePub = s => { PUB = s; try { localStorage.setItem(K_PUB, JSON.stringify(s)); } catch (e) {} };
const loadPub = () => { try { return JSON.parse(localStorage.getItem(K_PUB) || 'null'); } catch (e) { return null; } };

function cleanUrl() {
  try {
    if (!history.replaceState) return;
    const u = new URL(location.href);
    let ch = false;
    ['pass','roll','reg','name','mock','date','bharti','post','tab'].forEach(k => {
      if (u.searchParams.has(k)) { u.searchParams.delete(k); ch = true; }
    });
    if (ch) history.replaceState(null, '', u.pathname + (u.searchParams.toString() ? '?' + u.searchParams.toString() : ''));
  } catch (e) {}
}

// --- 2. ATTEMPT HISTORY (VIEW RESULT & RE-ATTEMPT) ---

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

// --- 3. VIEWS, PUBLIC HOME & UNIFIED LOGIN MODAL ---

function setView(mode) {
  $('publicHomeView').classList.toggle('hidden', mode !== 'public');
  $('studentPortalView').classList.toggle('hidden', mode !== 'student');
  $('adminPortalView').classList.toggle('hidden', mode !== 'admin');
  if (mode === 'public') {
    $('hdrActions').innerHTML = `<button type="button" class="btn btn-white" onclick="openUnifiedLogin('student')">🔐 लॉगिन (छात्र / एडमिन)</button>`;
  } else if (mode === 'student' && PROF) {
    $('hdrActions').innerHTML = `<span class="badge b-on" style="font-size:12px;">👤 ${esc(PROF.Name)}</span> <button type="button" class="btn btn-red btn-sm" onclick="studentLogout()">लॉगआउट</button>`;
  } else if (mode === 'admin') {
    $('hdrActions').innerHTML = `<span class="badge b-warn" style="font-size:12px;">🛡️ Admin</span> <button type="button" class="btn btn-red btn-sm" onclick="adminLogout()">लॉगआउट</button>`;
  }
}

function renderPublicHome() {
  const box = $('publicBhartiCards');
  if (!box) return;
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
      const info = pt ? (' (' + pt.totalQuestions + 'Q / ' + pt.durationMinutes + 'm)') : '';
      return '<span class="badge b-info" style="margin:2px;">' + esc(p) + info + '</span>';
    }).join('');
    return `<div class="stat" style="text-align:left;"><b style="font-size:16px;">🎯 ${esc(b.label || k)}</b><div style="margin:6px 0;">${tags}</div><span>दैनिक विषयवार मिनी मॉक + साप्ताहिक फुल CBT मॉक टेस्ट</span></div>`;
  }).join('');
}

function openUnifiedLogin(tab) {
  const t = tab || 'student';
  const stOpts = STATES_IN.map(s => `<option value="${esc(s)}" ${s==='Uttarakhand'?'selected':''}>${esc(s)}</option>`).join('');
  let body = '';
  if (t === 'student') {
    body = `<div class="grid"><div><label>छात्र ID / मोबाइल नंबर / Gmail</label><input id="ul_id" placeholder="जैसे: PS2026-0001 या 10 अंकों का मोबाइल"></div><div><label>पासवर्ड</label><input id="ul_pw" type="password" placeholder="अपना पासवर्ड दर्ज करें" onkeydown="if(event.key==='Enter')doStudentLogin()"></div><button type="button" class="btn btn-green w100" onclick="doStudentLogin()">🚀 लॉगिन करें</button><div style="text-align:center;font-size:12px;color:var(--gray);">नए छात्र हैं? <a href="javascript:void(0)" onclick="openUnifiedLogin('signup')" style="color:var(--blue);font-weight:700;">One-Time Registration करें</a></div></div>`;
  } else if (t === 'signup') {
    body = `<div class="alert a-info" style="margin-top:0;">केवल एक बार पंजीकरण करें — लॉगिन के बाद आप किसी भी भर्ती में स्विच कर सकते हैं।</div><div class="grid"><div><label>1. छात्र का नाम (Student Name) *</label><input id="su_name" placeholder="अपना पूरा नाम लिखें"></div><div><label>2. मोबाइल नंबर (Mobile Number) *</label><input id="su_mob" placeholder="10 अंकों का मोबाइल नंबर" maxlength="10"></div><div><label>3. वर्ग (Category) *</label><select id="su_cat"><option value="UR">General (UR)</option><option value="OBC">OBC</option><option value="EWS">EWS</option><option value="SC">SC</option><option value="ST">ST</option></select></div><div><label>4. राज्य (State) *</label><select id="su_state">${stOpts}</select></div><div><label>5. Gmail ID *</label><input id="su_email" type="email" placeholder="example@gmail.com"></div><button type="button" class="btn btn-green w100" onclick="doOneTimeRegister()">✅ पंजीकरण पूरा करें</button></div>`;
  } else {
    body = `<div class="grid"><div><label>एडमिन पासवर्ड</label><input id="ul_adm_pw" type="password" placeholder="एडमिन पासवर्ड दर्ज करें" onkeydown="if(event.key==='Enter')doAdminLogin()"></div><button type="button" class="btn btn-blue w100" onclick="doAdminLogin()">🛡️ एडमिन पैनल खोलें</button></div>`;
  }
  openModal(`<div class="between mb"><h3 style="color:var(--navy);">🔐 परीक्षा सेतु प्रवेश</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div><div class="tabs"><button type="button" class="tab-btn ${t==='student'?'active':''}" onclick="openUnifiedLogin('student')">👨‍🎓 छात्र लॉगिन</button><button type="button" class="tab-btn ${t==='signup'?'active':''}" onclick="openUnifiedLogin('signup')">✨ One-Time Registration</button><button type="button" class="tab-btn ${t==='admin'?'active':''}" onclick="openUnifiedLogin('admin')">🛡️ एडमिन</button></div>${body}`);
}

async function doOneTimeRegister() {
  const f = {
    name: ($('su_name').value || '').trim(),
    mobile: ($('su_mob').value || '').trim(),
    category: $('su_cat').value,
    state: $('su_state').value,
    email: ($('su_email').value || '').trim()
  };
  if (!f.name || f.mobile.replace(/\D/g,'').length !== 10 || !f.email) {
    return alert('कृपया सही नाम, 10 अंकों का मोबाइल नंबर और Gmail ID भरें।');
  }
  showLoader(true);
  try {
    const r = await rpc('registerStudent', f);
    showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    closeModal();
    alert(`One-Time Registration सफल!\n\nछात्र ID: ${r.student.RegNo}\nपासवर्ड: ${r.student.Password}\n${r.emailDetail || ''}`);
    await syncStudent(r.student.RegNo, r.student.Password, '', '', false);
  } catch (e) { showLoader(false); alert(e.message || 'कृपया थोड़ी देर बाद प्रयास करें।'); }
}

async function doStudentLogin() {
  const id = ($('ul_id').value || '').trim(), pw = ($('ul_pw').value || '').trim();
  if (!id || !pw) return alert('कृपया छात्र ID/मोबाइल और पासवर्ड दर्ज करें।');
  if (await syncStudent(id, pw, '', '', false)) closeModal();
}

function studentLogout() {
  if (!confirm('क्या आप लॉगआउट करना चाहते हैं?')) return;
  PROF = null;
  try { localStorage.removeItem(K_PROF); } catch (e) {}
  setView('public');
  renderPublicHome();
}

// --- 4. STUDENT SESSION, BHARTI SWITCHER & SILENT PREFETCH ---

function applySync(res, pw) {
  if (res.publicState) savePub(res.publicState);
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
  renderDailyDateDropdown();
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
}

function onSwitchBhartiChange() {
  const b = $('sw_bharti').value, cfg = (PUB && PUB.bhartiConfig) || {};
  $('sw_post').innerHTML = ((cfg[b] && cfg[b].posts) || []).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
  onSwitchPostChange();
}

function onSwitchPostChange() {
  if (!PROF) return;
  PROF.Bharti = $('sw_bharti').value;
  PROF.PostFolder = $('sw_post').value;
  saveProf(PROF);
  renderDailyDateDropdown();
  renderDailyCards();
  renderFullMocksList();
  rpc('switchStudentPost', PROF.RegNo, PROF.Bharti, PROF.PostFolder).then(r => {
    if (r && r.ok) applySync(r, PROF.Password);
  }).catch(() => {});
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
  meta.forEach(m => {
    if (m.b === b && m.p === p && (!dt || m.d === dt) && !seen[m.s]) {
      seen[m.s] = 1;
      out.push({ key: m.s, name: m.sn || m.s.toUpperCase(), miniCount: 0, miniMinutes: 0 });
    }
  });
  return out;
}

function getDatesFor(b, p) {
  const meta = (PUB && PUB.allDailyMeta) || [], byD = {};
  meta.forEach(m => {
    if (m.b === b && m.p === p) {
      if (!byD[m.d]) byD[m.d] = [];
      if (byD[m.d].indexOf(m.s) === -1) byD[m.d].push(m.s);
    }
  });
  return Object.keys(byD).sort().reverse().map(d => ({ dateKey: d, subjects: byD[d] }));
}

function preDaily(b, p, dt) {
  const k = `${dt}|${b}|${p}`;
  if (!b || !p || !dt || DAILY_MEM[k] || INFLIGHT['D_'+k] || !getDatesFor(b, p).some(x => x.dateKey === dt)) return;
  INFLIGHT['D_'+k] = 1;
  rpc('getDailyBundleForPost', b, p, dt).then(r => { if (r && r.ok && r.bundle) DAILY_MEM[k] = r.bundle; }).catch(() => {}).finally(() => delete INFLIGHT['D_'+k]);
}

function preFull(mid) {
  if (!mid || FULL_MEM[mid] || INFLIGHT['F_'+mid]) return;
  INFLIGHT['F_'+mid] = 1;
  rpc('getSafeFullMockQuestions', mid).then(r => { if (r && r.ok && r.questions) FULL_MEM[mid] = { questions: r.questions, subjects: r.subjects || [] }; }).catch(() => {}).finally(() => delete INFLIGHT['F_'+mid]);
}

// --- 5. SHARED QUESTION REVIEW CARD ---

function qReviewCard(item, idx, chosen, objLabel, canObj, mockId, secKey, isDaily) {
  const hasCh = chosen !== undefined && chosen !== null && chosen !== '';
  const ok = item.bonus === true || (hasCh && Number(chosen) === Number(item.ans));
  const bd = item.bonus ? '<span class="badge b-info">बोनस</span>' : (!hasCh ? '<span class="badge b-off">छोड़ा</span>' : (ok ? '<span class="badge b-on">सही</span>' : '<span class="badge b-red">गलत</span>'));
  const objPart = objLabel
    ? `<div style="font-size:12px;color:var(--purp);margin-top:4px;">${esc(objLabel)}</div>`
    : (canObj ? `<button type="button" class="btn btn-out btn-sm mt no-print" onclick="openObjModal('${esc(mockId)}','${esc(secKey)}',${idx},${item.ans},${!!isDaily})">⚠️ आपत्ति दर्ज करें</button>` : '');
  return `<div class="q-box"><div><b>Q${idx + 1}.</b> ${esc(item.q)} ${bd}</div><div style="font-size:13px;margin:5px 0;">आपका उत्तर: <b>${hasCh ? esc(item.o[chosen]) : 'नहीं दिया'}</b> | सही: <b style="color:var(--green);">${esc(item.o[item.ans])}</b></div><div style="font-size:12px;background:#fff;padding:7px;border-radius:6px;border:1px solid #e2e8f0;"><b>हल:</b> ${esc(item.sol || '-')}</div>${objPart}</div>`;
}

// --- 6. DAILY MINI MOCK (DYNAMIC SYLLABUS FOLDERS + VIEW RESULT / RE-ATTEMPT) ---

function renderDailyDateDropdown() {
  if (!PROF || !PUB) return;
  const td = PUB.today || '', ds = getDatesFor(PROF.Bharti, PROF.PostFolder), all = [];
  if (td) all.push(td);
  ds.forEach(x => { if (all.indexOf(x.dateKey) === -1) all.push(x.dateKey); });
  const prev = $('dl_date').value;
  $('dl_date').innerHTML = all.map(d => `<option value="${d}">${d}${d===td?' (आज)':''}</option>`).join('');
  if (prev && all.indexOf(prev) !== -1) $('dl_date').value = prev;
}
function pickDailyDate(dt) { $('dl_date').value = dt; renderDailyCards(); }

function renderDailyCards() {
  if (!PROF || !PUB) return;
  const b = PROF.Bharti, p = PROF.PostFolder, td = PUB.today || '', selD = $('dl_date').value || td;
  $('dailyHeading').textContent = `⚡ दैनिक मिनी मॉक — ${p}`;
  const dates = getDatesFor(b, p), dMap = {};
  dates.forEach(x => { dMap[x.dateKey] = x.subjects; });
  const av = dMap[selD] || [], chips = [];
  if (td) chips.push(td);
  dates.slice(0, 10).forEach(x => { if (chips.indexOf(x.dateKey) === -1) chips.push(x.dateKey); });
  $('dailyDateChips').innerHTML = chips.length > 1 ? chips.map(d => `<button type="button" class="chip ${d===selD?'active':''}" onclick="pickDailyDate('${d}')">📅 ${d}${d===td?' (आज)':''}</button>`).join('') : '';

  const subs = getSubsFor(b, p, selD === td ? '' : selD);
  if (!subs.length) {
    $('dailyCardsGrid').innerHTML = `<div class="alert a-info" style="grid-column:1/-1;">इस भर्ती के नए टेस्ट जल्द ही उपलब्ध होंगे।</div>`;
    return;
  }

  const atts = getDA(), isTd = selD === td;
  $('dailyCardsGrid').innerHTML = subs.map(s => {
    const has = av.indexOf(s.key) !== -1, ok = has || isTd, att = atts[dKey(selD, b, p, s.key)] || null;
    const info = (s.miniCount && s.miniMinutes) ? `${s.miniCount} प्रश्न • ${s.miniMinutes} मिनट` : selD, sk = esc(s.key);
    if (att) {
      return `<div class="stat"><b>${esc(s.name)}</b><span>${info}</span><div style="margin:6px 0;"><span class="badge b-on">✅ पूर्ण (अंक: ${att.score}${att.total?'/'+att.total:''})</span></div><div class="flex" style="justify-content:center;"><button type="button" class="btn btn-green btn-sm" onclick="viewDailyResult('${sk}')">📊 View Result</button><button type="button" class="btn btn-amber btn-sm" onclick="reattemptDaily('${sk}')">🔁 Re-attempt</button></div></div>`;
    }
    return `<div class="stat"><b>${esc(s.name)}</b><span>${info}</span><div style="margin:6px 0;">${has?'<span class="badge b-on">✅ उपलब्ध</span>':(isTd?'<span class="badge b-info">⚡ आज का टेस्ट</span>':'<span class="badge b-off">उपलब्ध नहीं</span>')}</div><button type="button" class="btn btn-blue btn-sm" ${ok?'':'disabled'} onclick="startDaily('${sk}')">${ok?'🚀 शुरू करें':'उपलब्ध नहीं'}</button></div>`;
  }).join('');
  preDaily(b, p, selD);
}

function openDailyHall(res, subKey) {
  const b = PROF.Bharti, p = PROF.PostFolder, dur = Number(res.durationMinutes || 25), sm = getSubsFor(b, p, '').find(x => x.key === subKey);
  DAILY = { subject: subKey, subName: res.subjectName || (sm ? sm.name : subKey), dateKey: res.dateKey, bharti: b, postFolder: p, questions: res.questions, qIdx: 0, responses: {}, objections: {}, secondsLeft: dur * 60 };
  $('dailyMenuCard').classList.add('hidden'); $('dailyResultCard').classList.add('hidden');
  $('dailyHallCard').classList.remove('hidden'); $('studentTabsBar').classList.add('hidden');
  $('dlHallTitle').textContent = `⚡ ${p} — ${DAILY.subName} (${res.questions.length}Q / ${dur}m)`;
  $('dlTimer').textContent = `${String(dur).padStart(2,'0')}:00`;
  $('dlPalTitle').textContent = `प्रश्न पैलेट (1–${DAILY.questions.length})`;
  renderDailyQ();
  clearInterval(DL_TMR);
  DL_TMR = setInterval(() => {
    DAILY.secondsLeft--;
    const m = Math.floor(DAILY.secondsLeft / 60), s = DAILY.secondsLeft % 60;
    $('dlTimer').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    if (DAILY.secondsLeft <= 0) { clearInterval(DL_TMR); submitDaily(); }
  }, 1000);
}

async function startDaily(subKey) {
  const dt = $('dl_date').value || PUB.today, b = PROF.Bharti, p = PROF.PostFolder, k = `${dt}|${b}|${p}`;
  if (DAILY_MEM[k] && DAILY_MEM[k][subKey]) { openDailyHall(DAILY_MEM[k][subKey], subKey); return; }
  showLoader(true);
  try {
    const r = await rpc('getDailyMiniTest', subKey, dt, b, p);
    showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    if (!DAILY_MEM[k]) DAILY_MEM[k] = {};
    DAILY_MEM[k][subKey] = r;
    openDailyHall(r, subKey);
  } catch (e) { showLoader(false); alert('कृपया थोड़ी देर बाद प्रयास करें।'); }
}

function renderDailyQ() {
  const i = DAILY.qIdx, q = DAILY.questions[i], ch = DAILY.responses[i];
  $('dlQBody').innerHTML = `<div style="font-weight:700;font-size:15px;margin-bottom:10px;">Q${i+1}. ${esc(q.q)}</div>` +
    q.o.map((opt, idx) => `<div class="opt ${ch===idx?'sel':''}" onclick="DAILY.responses[${i}]=${idx};renderDailyQ()"><b>(${String.fromCharCode(65+idx)})</b> <span>${esc(opt)}</span></div>`).join('') +
    (ch !== undefined ? `<button type="button" class="btn btn-out btn-sm mt" onclick="delete DAILY.responses[${i}];renderDailyQ()">उत्तर हटाएँ</button>` : '');
  $('dlPalette').innerHTML = DAILY.questions.map((_, idx) => `<button type="button" class="p-dot ${DAILY.responses[idx]!==undefined?'ans':''} ${idx===i?'cur':''}" onclick="DAILY.qIdx=${idx};renderDailyQ()">${idx+1}</button>`).join('');
}
function dlNav(st) { const nx = DAILY.qIdx + st; if (nx >= 0 && nx < DAILY.questions.length) { DAILY.qIdx = nx; renderDailyQ(); } }
function confirmSubmitDaily() { if (confirm(`आपने ${DAILY.questions.length} में से ${Object.keys(DAILY.responses).length} प्रश्न हल किए हैं। सबमिट करें?`)) submitDaily(); }

function submitDaily() {
  clearInterval(DL_TMR);
  let c = 0, w = 0;
  DAILY.questions.forEach((q, i) => {
    if (q.bonus === true) c++;
    else if (DAILY.responses[i] !== undefined) { if (Number(DAILY.responses[i]) === Number(q.ans)) c++; else w++; }
  });
  DAILY.summary = { correct: c, wrong: w };
  const atts = getDA();
  atts[dKey(DAILY.dateKey, DAILY.bharti, DAILY.postFolder, DAILY.subject)] = {
    dateKey: DAILY.dateKey, subject: DAILY.subject, bharti: DAILY.bharti, postFolder: DAILY.postFolder,
    correct: c, wrong: w, score: c, total: DAILY.questions.length,
    responses: Object.assign({}, DAILY.responses), objections: Object.assign({}, DAILY.objections || {}),
    submittedAt: new Date().toLocaleString('en-IN')
  };
  setDA(atts);
  $('dailyHallCard').classList.add('hidden');
  $('studentTabsBar').classList.remove('hidden');
  renderDailyResult();
  rpc('submitDailyMiniTest', {
    regNo: PROF.RegNo, studentName: PROF.Name, dateKey: DAILY.dateKey, subject: DAILY.subject,
    bharti: DAILY.bharti, postFolder: DAILY.postFolder, correct: c, wrong: w, score: c,
    total: DAILY.questions.length, responses: DAILY.responses
  }).catch(() => {});
}

function renderDailyResult() {
  const c = DAILY.summary.correct, w = DAILY.summary.wrong, tot = DAILY.questions.length, u = Math.max(0, tot - c - w);
  const mkId = `DAILY|${DAILY.dateKey}|${DAILY.bharti}|${DAILY.postFolder}`;
  const rows = DAILY.questions.map((q, i) => qReviewCard(q, i, DAILY.responses[i], DAILY.objections[i] ? ('आपत्ति दर्ज: ' + DAILY.objections[i]) : '', true, mkId, DAILY.subject, true)).join('');
  $('dailyResultCard').innerHTML = `<div class="between mb"><h3>📊 रिजल्ट — ${esc(DAILY.subName)} (${DAILY.dateKey})</h3><div class="flex no-print"><button type="button" class="btn btn-out btn-sm" onclick="backToDaily()">⬅️ वापस</button><button type="button" class="btn btn-amber btn-sm" onclick="reattemptDaily('${esc(DAILY.subject)}')">🔁 Re-attempt</button></div></div><div class="alert a-ok"><b>अंक: ${c} / ${tot}</b> • सही: ${c} • गलत: ${w} • छोड़े: ${u}</div>${rows}`;
  $('dailyResultCard').classList.remove('hidden');
}
function backToDaily() { $('dailyResultCard').classList.add('hidden'); $('dailyMenuCard').classList.remove('hidden'); renderDailyCards(); }

async function viewDailyResult(subKey) {
  const dt = $('dl_date').value || PUB.today, b = PROF.Bharti, p = PROF.PostFolder, att = getDA()[dKey(dt, b, p, subKey)];
  if (!att) return alert('रिजल्ट नहीं मिला।');
  const k = `${dt}|${b}|${p}`;
  let data = (DAILY_MEM[k] && DAILY_MEM[k][subKey]) || null;
  if (!data) {
    showLoader(true);
    try {
      const r = await rpc('getDailyMiniTest', subKey, dt, b, p);
      showLoader(false);
      if (!r || !r.ok) return alert(safeErr(r && r.error));
      data = r;
      if (!DAILY_MEM[k]) DAILY_MEM[k] = {};
      DAILY_MEM[k][subKey] = r;
    } catch (e) { showLoader(false); return; }
  }
  const resp = att.responses || {};
  let c = 0, w = 0;
  data.questions.forEach((q, i) => {
    if (q.bonus === true) c++;
    else if (resp[i] != null && resp[i] !== '') { if (Number(resp[i]) === Number(q.ans)) c++; else w++; }
  });
  DAILY = {
    subject: subKey, subName: data.subjectName || subKey, dateKey: data.dateKey || dt, bharti: b, postFolder: p,
    questions: data.questions, qIdx: 0, responses: resp, objections: att.objections || {},
    summary: { correct: Object.keys(resp).length ? c : att.correct, wrong: Object.keys(resp).length ? w : att.wrong }, secondsLeft: 0
  };
  $('dailyMenuCard').classList.add('hidden');
  $('dailyHallCard').classList.add('hidden');
  renderDailyResult();
}
function reattemptDaily(subKey) { if (confirm('क्या आप यह मिनी मॉक दोबारा (Re-attempt) देना चाहते हैं?')) startDaily(subKey); }

// --- 7. FULL CBT MOCK, ANSWER KEY, OBJECTIONS & FINAL MERIT ---

function renderFullMocksList() {
  if (!PROF || !PUB) return;
  const b = PROF.Bharti, p = PROF.PostFolder, pat = getPat(b, p);
  $('fullHeading').textContent = pat ? `💻 फुल CBT मॉक — ${p} (${pat.totalQuestions}Q • ${pat.durationMinutes}m)` : `💻 फुल CBT मॉक — ${p}`;
  const mks = (PUB.savedMocks || []).filter(m => m.Bharti === b && m.PostFolder === p);
  if (mks.length) preFull(mks[0].MockId);
  const fA = getFA();
  $('fullMocksList').innerHTML = tbl(['मॉक ID','शीर्षक','तिथि','कार्रवाई'], mks.map(m => {
    const a = fA[m.MockId];
    const act = a
      ? `<div class="flex"><span class="badge b-on">✅ ${a.finalScore} अंक</span><button type="button" class="btn btn-green btn-sm" onclick="viewFullResult('${m.MockId}')">📊 View Result</button><button type="button" class="btn btn-amber btn-sm" onclick="reattemptFull('${m.MockId}')">🔁 Re-attempt</button></div>`
      : `<button type="button" class="btn btn-blue btn-sm" onclick="startFullMock('${m.MockId}',false)">🚀 शुरू करें</button>`;
    return `<tr><td><b>${esc(m.MockId)}</b></td><td>${esc(m.Title)}</td><td>${esc(m.ExamDate)}</td><td>${act}</td></tr>`;
  }), 'इस भर्ती के नए फुल मॉक टेस्ट जल्द ही उपलब्ध होंगे।');
}

function buildSecs(qObj, subArr) {
  const keys = Object.keys(qObj || {}).filter(k => Array.isArray(qObj[k]) && qObj[k].length), nm = {};
  (subArr || []).forEach(s => { nm[s.key] = s.name; });
  const fb = { gk:'सामान्य ज्ञान', math:'गणित', reasoning:'तर्कशक्ति', hindi:'सामान्य हिंदी' };
  return keys.map(k => ({ key: k, name: nm[k] || fb[k] || k.toUpperCase() }));
}

async function startFullMock(mid, allowRe) {
  if (!PROF) return;
  if (!allowRe && getFA()[mid]) {
    const a = getFA()[mid];
    return openModal(`<h3>✅ यह फुल मॉक (${esc(mid)}) आप दे चुके हैं</h3><div class="alert a-ok"><b>प्राप्तांक:</b> ${a.finalScore} अंक</div><div class="flex" style="justify-content:flex-end;"><button type="button" class="btn btn-out" onclick="closeModal()">बंद</button><button type="button" class="btn btn-green" onclick="closeModal();viewFullResult('${mid}')">📊 View Result</button><button type="button" class="btn btn-amber" onclick="closeModal();reattemptFull('${mid}')">🔁 Re-attempt</button></div>`);
  }
  const cached = FULL_MEM[mid] || null;
  showLoader(true);
  try {
    const r = await rpc('startSundayExam', PROF.RegNo, PROF.Password, mid, !!cached, !!allowRe);
    showLoader(false);
    if (!r || !r.ok) {
      if (r && r.alreadyAttempted) {
        const fm = getFA();
        if (!fm[r.mockId]) { fm[r.mockId] = { mockId: r.mockId, finalScore: '-' }; setFA(fm); renderFullMocksList(); }
        return startFullMock(r.mockId, false);
      }
      return alert(safeErr(r && r.error));
    }
    let fq = r.questions, sa = r.subjects || [];
    if (r.questionsSkipped && cached) { fq = cached.questions; if (!sa.length) sa = cached.subjects || []; }
    else if (!fq) {
      showLoader(true);
      const qr = await rpc('getSafeFullMockQuestions', r.roll.MockId);
      showLoader(false);
      if (!qr || !qr.ok) return alert('यह टेस्ट अभी उपलब्ध नहीं है।');
      fq = qr.questions; if (!sa.length) sa = qr.subjects || [];
    }
    FULL_MEM[r.roll.MockId] = { questions: fq, subjects: sa };
    const secs = buildSecs(fq, sa);
    if (!secs.length) return alert('यह टेस्ट अभी उपलब्ध नहीं है।');
    const dur = Number(r.durationMinutes || 120);
    CBT = { roll: r.roll, student: r.student, mockTitle: r.mockTitle, neg: r.negativeMarking, isReattempt: !!(allowRe || r.isReattempt), questions: fq, secs, secIdx: 0, qIdx: 0, responses: {}, marked: {}, secondsLeft: dur * 60 };
    $('fullMenuCard').classList.add('hidden'); $('fullDoneCard').classList.add('hidden');
    $('cbtHallCard').classList.remove('hidden'); $('studentTabsBar').classList.add('hidden');
    $('cbtTitle').textContent = `${CBT.mockTitle} (${CBT.roll.MockId})`;
    $('cbtMeta').textContent = `${CBT.student.Name} • ${CBT.student.PostFolder}`;
    $('cbtNegBadge').textContent = CBT.neg > 0 ? `नेगेटिव: -${CBT.neg}` : 'नेगेटिव: 0';
    $('cbtTimer').textContent = `${String(dur).padStart(2,'0')}:00`;
    renderCBT();
    clearInterval(CBT_TMR);
    CBT_TMR = setInterval(() => {
      CBT.secondsLeft--;
      const m = Math.floor(CBT.secondsLeft / 60), s = CBT.secondsLeft % 60;
      $('cbtTimer').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      if (CBT.secondsLeft <= 0) { clearInterval(CBT_TMR); submitCBT(); }
    }, 1000);
  } catch (e) { showLoader(false); }
}

function renderCBT() {
  const sec = CBT.secs[CBT.secIdx], list = CBT.questions[sec.key] || [], i = CBT.qIdx, q = list[i], k = `${sec.key}_${i}`, ch = CBT.responses[k];
  $('cbtSecTabs').innerHTML = CBT.secs.map((s, idx) => `<button type="button" class="tab-btn ${idx===CBT.secIdx?'active':''}" onclick="CBT.secIdx=${idx};CBT.qIdx=0;renderCBT()">${esc(s.name)} (${(CBT.questions[s.key]||[]).length})</button>`).join('');
  $('cbtQBody').innerHTML = `<div style="font-weight:700;font-size:15px;margin-bottom:10px;">[${esc(sec.name)}] Q${i+1}. ${esc(q.q)}</div>` +
    q.o.map((opt, idx) => `<div class="opt ${ch===idx?'sel':''}" onclick="CBT.responses['${k}']=${idx};renderCBT()"><b>(${String.fromCharCode(65+idx)})</b> <span>${esc(opt)}</span></div>`).join('') +
    (ch !== undefined ? `<button type="button" class="btn btn-out btn-sm mt" onclick="delete CBT.responses['${k}'];renderCBT()">उत्तर हटाएँ</button>` : '');
  $('cbtPalTitle').textContent = `${sec.name} — प्रश्न पैलेट (1–${list.length})`;
  $('cbtPalette').innerHTML = list.map((_, idx) => {
    const pk = `${sec.key}_${idx}`, cl = CBT.marked[pk] ? 'mrk' : (CBT.responses[pk] !== undefined ? 'ans' : '');
    return `<button type="button" class="p-dot ${cl} ${idx===i?'cur':''}" onclick="CBT.qIdx=${idx};renderCBT()">${idx+1}</button>`;
  }).join('');
}

function cbtNav(st) {
  const sec = CBT.secs[CBT.secIdx], list = CBT.questions[sec.key] || [], nx = CBT.qIdx + st;
  if (nx >= 0 && nx < list.length) { CBT.qIdx = nx; renderCBT(); }
  else if (st > 0 && CBT.secIdx < CBT.secs.length - 1) { CBT.secIdx++; CBT.qIdx = 0; renderCBT(); }
  else if (st < 0 && CBT.secIdx > 0) { CBT.secIdx--; CBT.qIdx = (CBT.questions[CBT.secs[CBT.secIdx].key] || []).length - 1; renderCBT(); }
}
function cbtToggleMark() { const k = `${CBT.secs[CBT.secIdx].key}_${CBT.qIdx}`; if (CBT.marked[k]) delete CBT.marked[k]; else CBT.marked[k] = 1; renderCBT(); }
function confirmSubmitCBT() { if (confirm(`आपने कुल ${Object.keys(CBT.responses).length} प्रश्न हल किए हैं। परीक्षा सबमिट करें?`)) submitCBT(); }

async function submitCBT() {
  clearInterval(CBT_TMR);
  const rn = CBT.roll.RollNo, mid = CBT.roll.MockId, sn = CBT.student.Name, sp = CBT.student.PostFolder, re = !!CBT.isReattempt;
  showLoader(true);
  try {
    const r = await rpc('submitSundayExam', { rollNo: rn, mockId: mid, responses: CBT.responses, isReattempt: re });
    showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    const fm = getFA();
    fm[mid] = { attemptId: r.attemptId, mockId: mid, rollNo: rn, correct: r.correct, wrong: r.wrong, finalScore: r.finalScore, submittedAt: r.submittedAt };
    setFA(fm);
    $('cbtHallCard').classList.add('hidden'); $('studentTabsBar').classList.remove('hidden');
    $('fullDoneCard').innerHTML = `<h3>✅ परीक्षा जमा हो गई!</h3><div class="alert a-ok"><b>${esc(sn)}</b> • ${esc(sp)} (${esc(mid)})<br><b>अंतिम स्कोर: ${r.finalScore} अंक</b> (सही: ${r.correct}, गलत: ${r.wrong})</div><div class="flex"><button type="button" class="btn btn-green" onclick="viewFullResult('${mid}')">📊 View Result व हल</button><button type="button" class="btn btn-amber" onclick="reattemptFull('${mid}')">🔁 Re-attempt</button><button type="button" class="btn btn-out" onclick="$('fullDoneCard').classList.add('hidden');$('fullMenuCard').classList.remove('hidden');renderFullMocksList();">📋 सभी मॉक</button></div>`;
    $('fullDoneCard').classList.remove('hidden');
    CBT = null;
    renderFullMocksList();
  } catch (e) { showLoader(false); }
}

function reattemptFull(mid) { if (confirm(`क्या आप फुल मॉक (${mid}) दोबारा देना चाहते हैं?`)) { showStudentTab('full'); startFullMock(mid, true); } }
async function viewFullResult(mid) {
  if (!PROF) return;
  showLoader(true);
  try {
    const r = await rpc('fetchAnswerKeyAndResponse', PROF.RegNo, PROF.Password, mid || '');
    showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    LAST_KEY = r; showStudentTab('key'); renderAnswerKey(r);
  } catch (e) { showLoader(false); }
}
function loadLatestAnswerKey() { viewFullResult(''); }

function renderAnswerKey(d) {
  const a = d.attempt, qO = d.questions, secs = buildSecs(qO, d.subjects), oM = {};
  (d.myObjections || []).forEach(o => { oM[`${o.Section}_${o.QIndex}`] = o; });
  let h = `<div class="alert a-ok"><b>${esc(a.StudentName)}</b> (${esc(a.RegNo)}) • ${esc(a.PostFolder||'')} (${esc(a.MockId)})<br>सही: <b>${a.Correct}</b> | गलत: <b>${a.Wrong}</b> | छोड़े: <b>${a.Unattempted}</b> | नेगेटिव: <b>-${a.NegativeMarks}</b><br><b style="font-size:16px;">अंतिम स्कोर: ${a.FinalScore} अंक</b></div><button type="button" class="btn btn-amber btn-sm mb no-print" onclick="reattemptFull('${esc(a.MockId)}')">🔁 Re-attempt</button>`;
  secs.forEach(s => {
    const list = qO[s.key] || [];
    h += `<h4 class="mt mb" style="color:var(--navy);">${esc(s.name)} (${list.length} प्रश्न)</h4>`;
    list.forEach((it, i) => {
      const ob = oM[`${s.key}_${i}`];
      h += qReviewCard(it, i, a.Responses[`${s.key}_${i}`], ob ? `आपत्ति (${ob.ObjId}): ${ob.Status}` : '', d.objectionWindowOpen, a.MockId, s.key, false);
    });
  });
  $('keyContent').innerHTML = h;
}

function openObjModal(mid, sec, qi, offAns, isD) {
  openModal(`<h3 class="mb">⚠️ आपत्ति दर्ज करें (Q${qi+1})</h3><div class="grid"><div><label>प्रकार</label><select id="ob_nat"><option>आधिकारिक उत्तर गलत है</option><option>प्रश्न त्रुटिपूर्ण है</option><option>सभी विकल्प गलत हैं</option></select></div><div><label>आपका दावा</label><select id="ob_clm"><option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option></select></div><div><label>तर्क / कारण</label><textarea id="ob_rem" rows="3"></textarea></div><div class="flex" style="justify-content:flex-end;"><button type="button" class="btn btn-out" onclick="closeModal()">रद्द</button><button type="button" class="btn btn-blue" onclick="submitObj('${esc(mid)}','${esc(sec)}',${qi},${offAns},${!!isD})">जमा करें</button></div></div>`);
}

async function submitObj(mid, sec, qi, offAns, isD) {
  const rem = ($('ob_rem').value || '').trim();
  if (!rem) return alert('कृपया कारण लिखें।');
  showLoader(true);
  try {
    const r = await rpc('raiseObjection', { mockId: mid, rollNo: PROF.RegNo, regNo: PROF.RegNo, studentName: PROF.Name, section: sec, qIndex: qi, officialAns: offAns, claimedAns: $('ob_clm').value, nature: $('ob_nat').value, remarks: rem });
    showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    closeModal();
    alert(`आपत्ति दर्ज हो गई (${r.objId})${r.note || ''}`);
    if (isD && DAILY) {
      DAILY.objections[qi] = r.objId;
      const m = getDA(), dk = dKey(DAILY.dateKey, DAILY.bharti, DAILY.postFolder, DAILY.subject);
      if (m[dk]) { m[dk].objections = Object.assign({}, DAILY.objections); setDA(m); }
      renderDailyResult();
    } else if (LAST_KEY) viewFullResult(LAST_KEY.attempt.MockId);
  } catch (e) { showLoader(false); }
}

async function loadFinalMerit() {
  if (!PROF) return;
  showLoader(true);
  try {
    const r = await rpc('fetchFinalResult', PROF.RegNo);
    showLoader(false);
    if (!r || !r.ok) { $('meritContent').innerHTML = `<div class="alert a-info">${esc(safeErr(r && r.error))}</div>`; return; }
    const mn = r.mine ? `<div class="alert a-ok"><b>आपकी स्थिति:</b> ${esc(r.mine.StudentName)} • स्कोर: <b>${r.mine.FinalScore}</b> • कटऑफ: ${r.mine.Cutoff} • <b>${r.mine.Status}</b></div>` : '';
    $('meritContent').innerHTML = mn + tbl(['रैंक','नाम','पोस्ट','वर्ग','स्कोर','स्थिति'], r.merit.slice(0, 50).map((m, i) => `<tr><td>${i+1}</td><td><b>${esc(m.StudentName)}</b></td><td>${esc(m.PostFolder||m.Bharti)}</td><td>${esc(m.Category)}</td><td><b>${m.FinalScore}</b></td><td><span class="badge ${m.Status==='QUALIFIED'?'b-on':'b-red'}">${m.Status}</span></td></tr>`), 'अभी कोई रिकॉर्ड नहीं है।');
  } catch (e) { showLoader(false); }
}

// --- 8. ADMIN PORTAL ---

async function admCall(msg, fn, ...args) {
  showLoader(true, msg);
  try {
    const r = await rpc(fn, ...args);
    showLoader(false);
    if (r && !r.ok && r.error) alert('❌ ' + r.error);
    return r;
  } catch (e) { showLoader(false); alert('❌ ' + (e.message || 'सर्वर त्रुटि')); return null; }
}

async function doAdminLogin() {
  const pw = ($('ul_adm_pw').value || '').trim();
  if (!pw) return alert('एडमिन पासवर्ड दर्ज करें।');
  const r = await admCall('एडमिन पैनल लोड हो रहा है...', 'adminGetDashboard', pw);
  if (r && r.ok) {
    ADM_PASS = pw; ADM_DATA = r;
    try { sessionStorage.setItem(K_ADM, pw); } catch (e) {}
    closeModal(); setView('admin'); renderAdminDashboard();
  }
}

function adminLogout() {
  ADM_PASS = ''; ADM_DATA = null;
  try { sessionStorage.removeItem(K_ADM); } catch (e) {}
  setView('public'); renderPublicHome();
}

function showAdminTab(tab) {
  ['syllabus','ai','records','objs','email'].forEach(t => {
    $('atab-' + t).classList.toggle('hidden', t !== tab);
    document.querySelectorAll('#adminPortalView .tab-btn').forEach(b => b.classList.toggle('active', b.dataset.atab === tab));
  });
}

async function refreshAdminData() {
  if (!ADM_PASS) return;
  const r = await admCall('ताज़ा हो रहा है...', 'adminGetDashboard', ADM_PASS);
  if (r && r.ok) { ADM_DATA = r; renderAdminDashboard(); }
}

function admFillPosts(bId, pId) {
  const b = $(bId).value, cfg = (ADM_DATA && ADM_DATA.bhartiConfig) || {};
  $(pId).innerHTML = ((cfg[b] && cfg[b].posts) || []).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
}

function toggleNewBhartiInput() {
  const nw = $('adm_add_mode').value === 'NEW_BHARTI';
  $('adm_ex_b_wrap').classList.toggle('hidden', nw);
  $('adm_new_b_wrap').classList.toggle('hidden', !nw);
}

function renderAdminDashboard() {
  if (!ADM_DATA) return;
  const d = ADM_DATA, s = d.settings || {}, cfg = d.bhartiConfig || {};
  $('admTopStats').textContent = `छात्र: ${(d.students||[]).length} • फुल मॉक: ${(d.mocks||[]).length} • सिलेबस PDF: ${(d.blueprints||[]).length} • शेष Gmail कोटा: ${d.remainingEmailQuota}`;
  const bOpts = Object.keys(cfg).map(k => `<option value="${k}">${esc(cfg[k].label || k)}</option>`).join('');
  ['adm_ex_bharti','adm_pdf_b','adm_ai_b'].forEach(id => { const old = $(id).value; $(id).innerHTML = bOpts; if (old && cfg[old]) $(id).value = old; });
  admFillPosts('adm_pdf_b','adm_pdf_p'); admFillPosts('adm_ai_b','adm_ai_p');
  if (!$('adm_sun_date').value && PUB && PUB.nextSunday) $('adm_sun_date').value = PUB.nextSunday;

  $('admCustomBhartiList').innerHTML = (d.customBhartiItems || []).map(it => {
    const pHtml = it.customPosts.map(p => '<span class="badge b-on">' + esc(p) + ' <a href="javascript:void(0)" onclick="admDelCustom(\'POST\',\'' + it.bhartiId + '\',\'' + esc(p) + '\')" style="color:var(--red);">✕</a></span>').join(' ');
    const delB = it.isCustomBharti ? '<button type="button" class="btn btn-red btn-sm" onclick="admDelCustom(\'BHARTI\',\'' + it.bhartiId + '\',\'\')">हटाएँ</button>' : '';
    return `<div class="alert a-info between"><span><b>${esc(it.label)}</b>: ${pHtml}</span>${delB}</div>`;
  }).join('');

  $('admBlueprintsTable').innerHTML = tbl(['पोस्ट','फाइल','पैटर्न','हटाएँ'], (d.blueprints || []).map(bp => `<tr><td><b>${esc(bp.PostFolder)}</b><br><small>${esc(bp.Bharti)}</small></td><td>${esc(bp.FileName)}</td><td style="font-size:12px;">${esc(bp.LevelAnalysis)}</td><td><button type="button" class="btn btn-red btn-sm" onclick="admDelBp('${esc(bp.BlueprintKey)}','${esc(bp.Bharti)}','${esc(bp.PostFolder)}')">🗑️</button></td></tr>`), 'अभी कोई सिलेबस PDF अपलोड नहीं है।');

  $('adm_api_key').value = s.geminiApiKey || ''; if (s.geminiModel) $('adm_api_model').value = s.geminiModel;
  $('set_reg').value = s.registrationOpen === 'false' ? 'false' : 'true';
  $('set_key').value = s.answerKeyPublished === 'false' ? 'false' : 'true';
  $('set_obj').value = s.objectionWindowOpen === 'false' ? 'false' : 'true';
  $('set_res').value = s.resultPublished === 'true' ? 'true' : 'false';
  $('set_adm_email').value = s.adminAlertEmail || ''; $('set_adm_pass').value = s.adminPassword || 'admin123';
  $('set_url').value = s.portalUrl || ''; $('set_ur').value = s.cutoff_UR || 65; $('set_obc').value = s.cutoff_OBC || 60;

  $('admStudentsTable').innerHTML = tbl(['ID','नाम','मोबाइल / Gmail','वर्ग / राज्य','पासवर्ड','हटाएँ'], (d.students || []).map(st => `<tr><td><b>${esc(st.RegNo)}</b></td><td>${esc(st.Name)}</td><td>${esc(st.Mobile)}<br><small>${esc(st.Email)}</small></td><td>${esc(st.Category)}${st.State?' / '+esc(st.State):''}</td><td><code>${esc(st.Password)}</code></td><td><button type="button" class="btn btn-red btn-sm" onclick="admDelStu('${esc(st.RegNo)}')">🗑️</button></td></tr>`), 'कोई छात्र नहीं है।');
  $('admFullMocksTable').innerHTML = tbl(['ID','शीर्षक','पोस्ट','तिथि','हटाएँ'], (d.mocks || []).map(m => `<tr><td><b>${esc(m.MockId)}</b></td><td>${esc(m.Title)}</td><td>${esc(m.PostFolder)}</td><td>${esc(m.ExamDate)}</td><td><button type="button" class="btn btn-red btn-sm" onclick="admDelFull('${esc(m.MockId)}')">🗑️</button></td></tr>`), 'कोई फुल मॉक नहीं है।');
  $('admDailyBanksTable').innerHTML = tbl(['तिथि','पोस्ट','विषय','समय','हटाएँ'], (d.dailyBanks || []).slice(0, 60).map((b, i) => `<tr><td><b>${esc(b.DateKey)}</b></td><td>${esc(b.PostFolder)}</td><td>${esc(b.SubjectName||b.Subject)}</td><td>${esc(b.CreatedAt)}</td><td><button type="button" class="btn btn-red btn-sm" onclick="admDelDaily(${i})">🗑️</button></td></tr>`), 'कोई दैनिक मिनी मॉक नहीं है।');
  $('admObjsTable').innerHTML = tbl(['ID','मॉक / Q','छात्र','दावा / तर्क','स्थिति','कार्रवाई'], (d.objections || []).slice().reverse().map(o => {
    const acts = o.Status === 'PENDING' ? '<div class="flex"><button type="button" class="btn btn-purp btn-sm" onclick="admAIObj(\'' + o.ObjId + '\')">🤖 AI</button><button type="button" class="btn btn-green btn-sm" onclick="admResObj(\'' + o.ObjId + '\',\'BONUS\')">बोनस</button><button type="button" class="btn btn-red btn-sm" onclick="admResObj(\'' + o.ObjId + '\',\'REJECT\')">रद्द</button></div>' : esc(o.AdminRemark || '-');
    return `<tr><td><b>${esc(o.ObjId)}</b></td><td>${esc(o.MockId)}<br>${esc(o.Section)} Q${Number(o.QIndex)+1}</td><td>${esc(o.StudentName)}</td><td>दावा: ${esc(o.ClaimedAns)}<br><small>${esc(o.Remarks)}</small></td><td><span class="badge ${o.Status==='PENDING'?'b-warn':'b-on'}">${esc(o.Status)}</span></td><td>${acts}</td></tr>`;
  }), 'कोई आपत्ति नहीं है।');
  $('admLogsTable').innerHTML = tbl(['समय','ईमेल','उद्देश्य','स्थिति','विवरण'], (d.logs || []).map(l => `<tr><td>${esc(l.SentAt)}</td><td>${esc(l.Email)}</td><td>${esc(l.Purpose)}</td><td><span class="badge ${l.Status==='SENT'?'b-on':'b-red'}">${esc(l.Status)}</span></td><td><small>${esc(l.Detail)}</small></td></tr>`), 'कोई ईमेल लॉग नहीं है।');
}

async function admAddBhartiPost() { const r = await admCall('जुड़ रहा है...', 'adminAddBhartiOrPost', ADM_PASS, $('adm_add_mode').value, $('adm_ex_bharti').value, $('adm_new_bharti').value, $('adm_new_post').value, $('adm_new_neg').value); if (r && r.ok) { $('adm_new_bharti').value=''; $('adm_new_post').value=''; alert('✅ ' + r.message); refreshAdminData(); } }
async function admDelCustom(m, b, p) { if (confirm('हटाएँ?')) { const r = await admCall('हटाया जा रहा है...', 'adminDeleteCustomBhartiOrPost', ADM_PASS, m, b, p); if (r && r.ok) { alert('✅ ' + r.message); refreshAdminData(); } } }

async function admUploadPdf() {
  const f = $('adm_pdf_file').files[0];
  if (!f) return alert('PDF फाइल चुनें।');
  if (f.size > 8 * 1024 * 1024) return alert('PDF 8 MB से कम होनी चाहिए।');
  const b = $('adm_pdf_b').value, p = $('adm_pdf_p').value, fn = $('adm_pdf_type').value === 'SYLLABUS' ? 'adminUploadSyllabusPdf' : 'adminUploadSamplePdf';
  const rd = new FileReader();
  rd.onload = async () => {
    const r = await admCall(`[${p}] PDF का सिलेबस पढ़ा जा रहा है...`, fn, ADM_PASS, b, p, f.name, rd.result);
    if (r && r.ok) { $('adm_pdf_file').value = ''; alert('✅ ' + r.message); refreshAdminData(); }
  };
  rd.readAsDataURL(f);
}

async function admDelBp(k, b, p) { if (confirm('PDF हटाएँ?')) { const r = await admCall('हटाया जा रहा है...', 'adminDeleteBlueprint', ADM_PASS, k, b, p); if (r && r.ok) refreshAdminData(); } }
async function admSaveApiKey() { const r = await admCall('सेव हो रहा है...', 'adminSaveSettings', ADM_PASS, { geminiApiKey: $('adm_api_key').value.trim(), geminiModel: $('adm_api_model').value }); if (r && r.ok) alert('✅ API Key सेव हो गई।'); }

async function admGenDaily(force) {
  const b = $('adm_ai_b').value, p = $('adm_ai_p').value;
  showLoader(true, `[${p}] सिलेबस पैटर्न जाँचा जा रहा है...`);
  try {
    const pl = await rpc('adminGetGenerationPlan', ADM_PASS, 'DAILY', '', b, p);
    if (!pl || !pl.ok) { showLoader(false); return alert('❌ ' + ((pl && pl.error) || 'त्रुटि')); }
    const dn = [], er = [];
    for (let i = 0; i < pl.subjects.length; i++) {
      const sk = pl.subjects[i], sn = (pl.subjectNames && pl.subjectNames[sk]) || sk;
      showLoader(true, `[${p}] मिनी मॉक: ${sn} (${pl.counts[sk]}Q) — ${i+1}/${pl.subjects.length}...`);
      const r = await rpc('adminGenerateDailySingleSubject', ADM_PASS, !!force, b, p, sk);
      if (r && r.ok) dn.push(r.message); else er.push(`${sn}: ${(r && r.error) || 'त्रुटि'}`);
      if (i < pl.subjects.length - 1) await sleep(1400);
    }
    showLoader(false);
    alert((dn.length ? '✅ तैयार:\n' + dn.join('\n') + '\n' : '') + (er.length ? '⚠️ असफल:\n' + er.join('\n') : ''));
    refreshAdminData();
  } catch (e) { showLoader(false); }
}

async function admGenFull() {
  const b = $('adm_ai_b').value, p = $('adm_ai_p').value, dt = $('adm_sun_date').value || (PUB && PUB.nextSunday) || '';
  showLoader(true, `[${p}] फुल मॉक पैटर्न जाँचा जा रहा है...`);
  try {
    const pl = await rpc('adminGetGenerationPlan', ADM_PASS, 'FULL', dt, b, p);
    if (!pl || !pl.ok) { showLoader(false); return alert('❌ ' + ((pl && pl.error) || 'त्रुटि')); }
    const dk = 'FM' + Date.now();
    for (let i = 0; i < pl.subjects.length; i++) {
      const sk = pl.subjects[i], sn = (pl.subjectNames && pl.subjectNames[sk]) || sk;
      showLoader(true, `[${p}] फुल मॉक: ${sn} (${pl.counts[sk]}Q) — ${i+1}/${pl.subjects.length}...`);
      const r = await rpc('adminGenerateFullMockSingleSubject', ADM_PASS, dt, b, p, sk, dk);
      if (!r || !r.ok) { showLoader(false); return alert(`❌ ${sn}: ${(r && r.error) || 'त्रुटि'}`); }
      if (i < pl.subjects.length - 1) await sleep(1400);
    }
    showLoader(true, 'फुल मॉक सेव हो रहा है...');
    const fin = await rpc('adminFinalizeFullMock', ADM_PASS, dt, b, p, dk);
    showLoader(false);
    alert(fin && fin.ok ? '✅ ' + fin.message : '❌ ' + ((fin && fin.error) || 'त्रुटि'));
    if (fin && fin.ok) refreshAdminData();
  } catch (e) { showLoader(false); }
}

async function admDelStu(reg) { if (confirm('छात्र हटाएँ?')) { const r = await admCall('हटाया जा रहा है...', 'adminDeleteStudent', ADM_PASS, reg); if (r && r.ok) refreshAdminData(); } }
async function admDelFull(mid) { if (confirm('फुल मॉक हटाएँ?')) { const r = await admCall('हटाया जा रहा है...', 'adminDeleteFullMock', ADM_PASS, mid); if (r && r.ok) refreshAdminData(); } }
async function admDelDaily(idx) { const b = ADM_DATA && ADM_DATA.dailyBanks && ADM_DATA.dailyBanks[idx]; if (b && confirm('मिनी मॉक हटाएँ?')) { const r = await admCall('हटाया जा रहा है...', 'adminDeleteDailyMock', ADM_PASS, b.DateKey, b.Subject, b.Bharti, b.PostFolder); if (r && r.ok) refreshAdminData(); } }
async function admAIObj(id) { const r = await admCall('AI जाँच...', 'adminAIReviewObjection', ADM_PASS, id); if (r && r.ok) { alert('✅ ' + r.status); refreshAdminData(); } }
async function admResObj(id, a) { const r = await admCall('अपडेट...', 'adminResolveObjection', ADM_PASS, id, a, 0, 'एडमिन निर्णय'); if (r && r.ok) refreshAdminData(); }
async function admSaveAllSettings() {
  const r = await admCall('सेव हो रहा है...', 'adminSaveSettings', ADM_PASS, {
    registrationOpen: $('set_reg').value, answerKeyPublished: $('set_key').value,
    objectionWindowOpen: $('set_obj').value, resultPublished: $('set_res').value,
    adminAlertEmail: $('set_adm_email').value.trim(), adminPassword: $('set_adm_pass').value.trim(),
    portalUrl: $('set_url').value.trim(), cutoff_UR: $('set_ur').value, cutoff_OBC: $('set_obc').value
  });
  if (r && r.ok) { ADM_PASS = $('set_adm_pass').value.trim(); alert('✅ सेटिंग्स सेव हो गईं।'); refreshAdminData(); }
}
async function admSetupTriggers() { const r = await admCall('ट्रिगर सेट...', 'setupAutoServerTriggers', ADM_PASS); if (r && r.ok) alert('✅ ' + r.message); }
async function admRunManualEmail(t) { const r = await admCall('ईमेल भेजे जा रहे हैं...', t === 'daily' ? 'adminTriggerDailyManual' : 'adminTriggerSaturdayManual', ADM_PASS); if (r && r.ok) { alert(`✅ ${r.sent}/${r.total} ईमेल भेजे गए।`); refreshAdminData(); } }
async function admSendTestEmail() { const r = await admCall('टेस्ट ईमेल...', 'adminSendTestEmail', ADM_PASS, $('adm_test_em').value.trim()); if (r) alert((r.ok?'✅ ':'❌ ') + (r.detail || r.error || '')); }

// --- 9. BOOTSTRAP ---

(async function boot() {
  const qs = new URLSearchParams(location.search), cp = loadPub();
  if (cp) { PUB = cp; renderPublicHome(); }
  const sp = loadProf(), sa = sessionStorage.getItem(K_ADM) || '';

  if (qs.get('admin') === '1') {
    setView('public'); openUnifiedLogin('admin');
  } else if (sa) {
    ADM_PASS = sa;
    const r = await rpc('adminGetDashboard', ADM_PASS).catch(() => null);
    if (r && r.ok) { ADM_DATA = r; setView('admin'); renderAdminDashboard(); }
    else { sessionStorage.removeItem(K_ADM); setView('public'); }
  } else if (qs.get('reg') || qs.get('roll')) {
    const ok = await syncStudent(qs.get('reg') || qs.get('roll'), qs.get('pass') || '', qs.get('bharti') || '', qs.get('post') || '', false);
    if (ok) { cleanUrl(); if (qs.get('tab') === 'exam') showStudentTab('full'); } else setView('public');
  } else if (sp && sp.RegNo) {
    PROF = sp; setView('student'); renderStudentHeader();
    if (PUB) { renderDailyDateDropdown(); renderDailyCards(); renderFullMocksList(); }
    syncStudent(sp.RegNo, sp.Password, sp.Bharti, sp.PostFolder, true);
  } else {
    setView('public'); renderPublicHome();
  }

  rpc('getPublicState').then(st => {
    if (st && st.portalName) {
      savePub(st);
      if (!$('publicHomeView').classList.contains('hidden')) renderPublicHome();
      if (!$('studentPortalView').classList.contains('hidden') && PROF) {
        renderStudentHeader(); renderDailyDateDropdown(); renderDailyCards(); renderFullMocksList();
      }
    }
  }).catch(() => {});
})();
// =========================================================================
// CUSTOM PASSWORD SIGNUP + FORGOT PASSWORD VIA EMAIL OTP (Paste at Bottom of app.js)
// =========================================================================

let FP_TARGET_ID = '';
let FP_MASKED_EM = '';

function togglePwdVis(inputId, btnEl) {
  const el = $(inputId);
  if (!el) return;
  const show = el.type === 'password';
  el.type = show ? 'text' : 'password';
  if (btnEl) btnEl.textContent = show ? '🙈' : '👁️';
}

function openUnifiedLogin(tab) {
  const t = tab || 'student';
  const stOpts = STATES_IN.map(s => `<option value="${esc(s)}" ${s==='Uttarakhand'?'selected':''}>${esc(s)}</option>`).join('');
  let body = '';

  if (t === 'student') {
    body = `
      <div class="grid">
        <div>
          <label>मोबाइल नंबर या Gmail ID</label>
          <input id="ul_id" autocomplete="username" placeholder="10 अंकों का मोबाइल नंबर या Gmail ID">
        </div>
        <div>
          <label>पासवर्ड</label>
          <div style="display:flex;gap:6px;">
            <input id="ul_pw" type="password" autocomplete="current-password" placeholder="आपका बनाया हुआ पासवर्ड" onkeydown="if(event.key==='Enter')doStudentLogin()">
            <button type="button" class="btn btn-out btn-sm" onclick="togglePwdVis('ul_pw',this)">👁️</button>
          </div>
        </div>
        <div style="text-align:right;margin-top:-6px;">
          <a href="javascript:void(0)" onclick="openForgotModal(1)" style="font-size:12px;color:var(--red);font-weight:700;">पासवर्ड भूल गए? (Forgot Password)</a>
        </div>
        <button type="button" class="btn btn-green w100" onclick="doStudentLogin()">🚀 लॉगिन करें</button>
        <div style="text-align:center;font-size:12px;color:var(--gray);">
          नए छात्र हैं? <a href="javascript:void(0)" onclick="openUnifiedLogin('signup')" style="color:var(--blue);font-weight:700;">One-Time Registration करें</a>
        </div>
      </div>`;
  } else if (t === 'signup') {
    body = `
      <div class="alert a-info" style="margin-top:0;">एक बार खाता बनाएँ और अपना पासवर्ड खुद सेट करें। बाद में मोबाइल नंबर या Gmail ID से लॉगिन करें।</div>
      <div class="grid">
        <div><label>1. छात्र का नाम (Student Name) *</label><input id="su_name" autocomplete="name" placeholder="अपना पूरा नाम लिखें"></div>
        <div><label>2. मोबाइल नंबर (Mobile Number) *</label><input id="su_mob" type="tel" autocomplete="tel" placeholder="10 अंकों का मोबाइल नंबर" maxlength="10"></div>
        <div><label>3. वर्ग (Category) *</label><select id="su_cat"><option value="UR">General (UR)</option><option value="OBC">OBC</option><option value="EWS">EWS</option><option value="SC">SC</option><option value="ST">ST</option></select></div>
        <div><label>4. राज्य (State) *</label><select id="su_state">${stOpts}</select></div>
        <div><label>5. Gmail ID *</label><input id="su_email" type="email" autocomplete="email" placeholder="example@gmail.com"></div>
        <div>
          <label>6. अपना पासवर्ड बनाएँ (Create Password) *</label>
          <div style="display:flex;gap:6px;">
            <input id="su_pw" type="password" autocomplete="new-password" placeholder="कम से कम 4 अक्षर">
            <button type="button" class="btn btn-out btn-sm" onclick="togglePwdVis('su_pw',this)">👁️</button>
          </div>
        </div>
        <div>
          <label>7. पासवर्ड दोबारा लिखें (Confirm Password) *</label>
          <input id="su_pw2" type="password" autocomplete="new-password" placeholder="वही पासवर्ड दोबारा लिखें">
        </div>
        <button type="button" class="btn btn-green w100" onclick="doOneTimeRegister()">✅ पंजीकरण पूरा करें</button>
      </div>`;
  } else {
    body = `
      <div class="grid">
        <div>
          <label>एडमिन पासवर्ड</label>
          <input id="ul_adm_pw" type="password" autocomplete="current-password" placeholder="एडमिन पासवर्ड दर्ज करें" onkeydown="if(event.key==='Enter')doAdminLogin()">
        </div>
        <button type="button" class="btn btn-blue w100" onclick="doAdminLogin()">🛡️ एडमिन पैनल खोलें</button>
      </div>`;
  }

  openModal(`
    <div class="between mb">
      <h3 style="color:var(--navy);">🔐 परीक्षा सेतु प्रवेश</h3>
      <button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button>
    </div>
    <div class="tabs">
      <button type="button" class="tab-btn ${t==='student'?'active':''}" onclick="openUnifiedLogin('student')">👨‍🎓 छात्र लॉगिन</button>
      <button type="button" class="tab-btn ${t==='signup'?'active':''}" onclick="openUnifiedLogin('signup')">✨ One-Time Registration</button>
      <button type="button" class="tab-btn ${t==='admin'?'active':''}" onclick="openUnifiedLogin('admin')">🛡️ एडमिन</button>
    </div>
    ${body}`);
}

async function doOneTimeRegister() {
  const pw1 = ($('su_pw').value || '').trim();
  const pw2 = ($('su_pw2').value || '').trim();
  const form = {
    name: ($('su_name').value || '').trim(),
    mobile: ($('su_mob').value || '').trim(),
    category: $('su_cat').value,
    state: $('su_state').value,
    email: ($('su_email').value || '').trim(),
    password: pw1
  };
  if (!form.name || form.mobile.replace(/\D/g, '').length !== 10 || !form.email) {
    return alert('कृपया सही नाम, 10 अंकों का मोबाइल नंबर और Gmail ID भरें।');
  }
  if (pw1.length < 4) return alert('कृपया कम से कम 4 अक्षरों का पासवर्ड बनाएँ।');
  if (pw1 !== pw2) return alert('दोनों पासवर्ड एक जैसे नहीं हैं। कृपया दोबारा जाँचें।');

  showLoader(true);
  try {
    const r = await rpc('registerStudent', form);
    showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    closeModal();
    alert(`पंजीकरण सफल!\n\nछात्र ID: ${r.student.RegNo}\nअब आप अपने मोबाइल नंबर या Gmail ID और अपने बनाए हुए पासवर्ड से कभी भी लॉगिन कर सकते हैं।`);
    await syncStudent(r.student.RegNo, pw1, '', '', false);
  } catch (e) {
    showLoader(false);
    alert(e.message || 'कृपया थोड़ी देर बाद प्रयास करें।');
  }
}

function openForgotModal(step) {
  if (step === 1) {
    openModal(`
      <div class="between mb">
        <h3 style="color:var(--navy);">🔑 पासवर्ड रीसेट (Forgot Password)</h3>
        <button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button>
      </div>
      <div class="alert a-info" style="margin-top:0;">अपना पंजीकृत मोबाइल नंबर या Gmail ID दर्ज करें। आपके पंजीकृत Gmail पर 6 अंकों का OTP भेजा जाएगा।</div>
      <div class="grid">
        <div>
          <label>पंजीकृत मोबाइल नंबर या Gmail ID</label>
          <input id="fp_id" value="${esc(FP_TARGET_ID)}" placeholder="मोबाइल नंबर या Gmail ID">
        </div>
        <button type="button" class="btn btn-blue w100" onclick="sendForgotOtp()">📧 Gmail पर OTP भेजें</button>
        <button type="button" class="btn btn-out w100" onclick="openUnifiedLogin('student')">⬅️ लॉगिन पर वापस जाएँ</button>
      </div>`);
    return;
  }

  openModal(`
    <div class="between mb">
      <h3 style="color:var(--navy);">🔑 OTP दर्ज करें व नया पासवर्ड बनाएँ</h3>
      <button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button>
    </div>
    <div class="alert a-ok" style="margin-top:0;">OTP आपके Gmail (<b>${esc(FP_MASKED_EM)}</b>) पर भेज दिया गया है। (न दिखे तो Spam/Junk फ़ोल्डर जाँचें)</div>
    <div class="grid">
      <div>
        <label>6 अंकों का OTP *</label>
        <input id="fp_otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="जैसे: 482910">
      </div>
      <div>
        <label>नया पासवर्ड (New Password) *</label>
        <div style="display:flex;gap:6px;">
          <input id="fp_pw1" type="password" autocomplete="new-password" placeholder="कम से कम 4 अक्षर">
          <button type="button" class="btn btn-out btn-sm" onclick="togglePwdVis('fp_pw1',this)">👁️</button>
        </div>
      </div>
      <div>
        <label>नया पासवर्ड दोबारा लिखें *</label>
        <input id="fp_pw2" type="password" autocomplete="new-password" placeholder="नया पासवर्ड दोबारा लिखें">
      </div>
      <button type="button" class="btn btn-green w100" onclick="confirmResetPassword()">✅ पासवर्ड बदलें</button>
      <div class="between">
        <button type="button" class="btn btn-out btn-sm" onclick="openForgotModal(1)">⬅️ ID बदलें / फिर OTP भेजें</button>
        <button type="button" class="btn btn-out btn-sm" onclick="openUnifiedLogin('student')">लॉगिन पर जाएँ</button>
      </div>
    </div>`);
}

async function sendForgotOtp() {
  const id = ($('fp_id').value || '').trim();
  if (!id) return alert('कृपया अपना पंजीकृत मोबाइल नंबर या Gmail ID दर्ज करें।');
  showLoader(true);
  try {
    const r = await rpc('requestPasswordResetOtp', id);
    showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    FP_TARGET_ID = id;
    FP_MASKED_EM = r.maskedEmail || 'आपके Gmail';
    openForgotModal(2);
  } catch (e) {
    showLoader(false);
    alert('कृपया थोड़ी देर बाद प्रयास करें।');
  }
}

async function confirmResetPassword() {
  const otp = ($('fp_otp').value || '').trim();
  const pw1 = ($('fp_pw1').value || '').trim();
  const pw2 = ($('fp_pw2').value || '').trim();
  if (otp.replace(/\D/g, '').length !== 6) return alert('कृपया 6 अंकों का सही OTP दर्ज करें।');
  if (pw1.length < 4) return alert('नया पासवर्ड कम से कम 4 अक्षरों का होना चाहिए।');
  if (pw1 !== pw2) return alert('दोनों नए पासवर्ड एक जैसे नहीं हैं।');

  showLoader(true);
  try {
    const r = await rpc('resetPasswordWithOtp', FP_TARGET_ID, otp, pw1);
    showLoader(false);
    if (!r || !r.ok) return alert(safeErr(r && r.error));
    alert('✅ ' + r.message);
    const loggedIn = await syncStudent(FP_TARGET_ID, pw1, '', '', false);
    if (loggedIn) closeModal();
    else openUnifiedLogin('student');
  } catch (e) {
    showLoader(false);
    alert('कृपया थोड़ी देर बाद प्रयास करें।');
  }
}
// =========================================================================
// v8.0 UI UPDATE: GEMINI 3 DROPDOWN + VISIBLE AUTO-TRIGGER CARD + NO LINK EMAILS
// Paste at the VERY BOTTOM of app.js -> Commit changes
// =========================================================================

(function() {
  const _origRenderAdmin = window.renderAdminDashboard;

  function patchGemini3AndTriggersUI_() {
    // 1. Update Gemini Model dropdown to Gemini 3
    const mdlSel = $('adm_api_model');
    if (mdlSel) {
      mdlSel.innerHTML =
        '<option value="gemini-3.5-flash-lite">Gemini 3.5 Flash-Lite (Fast &amp; Recommended)</option>' +
        '<option value="gemini-3.8-flash">Gemini 3.8 Flash (High Accuracy)</option>';
      const savedM = (ADM_DATA && ADM_DATA.settings && ADM_DATA.settings.geminiModel) ? String(ADM_DATA.settings.geminiModel) : '';
      mdlSel.value = (savedM === 'gemini-3.8-flash') ? 'gemini-3.8-flash' : 'gemini-3.5-flash-lite';
    }

    // 2. Put Auto-Trigger Card directly inside AI Mock Generator tab (clearly visible)
    const aiTab = $('atab-ai');
    if (aiTab) {
      let trigCard = $('admAutoTriggerCard');
      if (!trigCard) {
        trigCard = document.createElement('div');
        trigCard.id = 'admAutoTriggerCard';
        trigCard.className = 'card';
        trigCard.style.background = 'linear-gradient(135deg,#f5f3ff,#eff6ff)';
        trigCard.style.borderColor = '#a78bfa';
        aiTab.appendChild(trigCard);
      }

      const trList = (ADM_DATA && Array.isArray(ADM_DATA.activeTriggers)) ? ADM_DATA.activeTriggers : [];
      const hasDaily = trList.indexOf('runDaily5AmMiniMockAllPosts') !== -1;
      const hasFull = trList.indexOf('runSaturday7AmFullMockAllPosts') !== -1;
      const isOn = hasDaily && hasFull;

      trigCard.innerHTML = `
        <div class="between mb">
          <h3 style="color:var(--navy);">⏰ ऑटो मॉक जनरेशन ट्रिगर (Auto-Resume Batch)</h3>
          <span class="badge ${isOn ? 'b-on' : 'b-red'}">${isOn ? '✅ ऑटो-जनरेशन चालू है' : '❌ अभी चालू नहीं है'}</span>
        </div>
        <div class="alert ${isOn ? 'a-ok' : 'a-info'}" style="margin-top:0;">
          • <b>रोज़ सुबह 5:00 AM:</b> सभी रेडी भर्तियों (सिलेबस + सैंपल PDF अपलोड) के दैनिक मिनी मॉक अपने-आप बनेंगे।<br>
          • <b>हर शनिवार सुबह 7:00 AM:</b> साप्ताहिक फुल CBT मॉक अपने-आप बनेंगे (बड़े बैच पर ऑटो-रिज़्यूम, कोई 6-मिनट टाइमआउट नहीं)।<br>
          • <b>कोई स्टूडेंट मॉक-लिंक ईमेल नहीं:</b> छात्र लॉगिन करते ही सीधे डैशबोर्ड पर नए टेस्ट देख लेंगे।
        </div>
        <button type="button" class="btn btn-purp" onclick="admSetupTriggers()">⏰ ऑटो ट्रिगर चालू / रीसेट करें</button>
      `;
    }

    // 3. Hide unnecessary student mock-link email buttons from Email & Settings tab
    document.querySelectorAll('button[onclick*="admRunManualEmail"]').forEach(b => b.classList.add('hidden'));
    const oldTrigBtn = document.querySelector('#atab-email button[onclick="admSetupTriggers()"]');
    if (oldTrigBtn) oldTrigBtn.textContent = '⏰ ऑटो मॉक ट्रिगर चालू करें (बिना लिंक ईमेल)';

    const emailTabHead = document.querySelector('#atab-email .card:nth-child(2) h3');
    if (emailTabHead) emailTabHead.textContent = '📧 OTP व एडमिन अलर्ट ईमेल (स्टूडेंट मॉक-लिंक ईमेल बंद)';
  }

  window.renderAdminDashboard = function() {
    if (typeof _origRenderAdmin === 'function') _origRenderAdmin();
    patchGemini3AndTriggersUI_();
  };

  window.admSetupTriggers = async function() {
    const r = await admCall('ऑटो ट्रिगर सेट हो रहे हैं...', 'setupAutoServerTriggers', ADM_PASS);
    if (r && r.ok) {
      alert('✅ ' + r.message);
      refreshAdminData();
    }
  };

  if (ADM_DATA) patchGemini3AndTriggersUI_();
})();
// =========================================================================
// v9.0 MULTI-SAMPLE PAPER UI + REMOVE STUDENT REFRESH BTN + AUTO BG REFRESH
// Paste at the VERY BOTTOM of app.js -> Commit changes
// =========================================================================

(function() {
  let v9Ver = '', v9Date = '', v9LastChk = 0, v9Busy = false;

  const escJs = s => esc(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  // --- 1. HIDE STUDENT REFRESH BUTTON COMPLETELY ---
  function hideStuRefresh_() {
    document.querySelectorAll('#studentPortalView button[onclick*="refreshStudentPortal"]').forEach(b => {
      b.style.display = 'none';
    });
  }

  // --- 2. SILENT BACKGROUND AUTO-REFRESH (No Loader, Never Interrupts Active Test) ---
  function isStudentIdle_() {
    if (!PROF || !PROF.RegNo) return false;
    if ($('studentPortalView').classList.contains('hidden')) return false;
    if (!$('dailyHallCard').classList.contains('hidden')) return false;
    if (!$('cbtHallCard').classList.contains('hidden')) return false;
    if (!$('modalBg').classList.contains('hidden')) return false;
    if (document.visibilityState === 'hidden') return false;
    return true;
  }

  async function autoBgCheck_(force) {
    if (v9Busy || !isStudentIdle_()) return;
    const now = Date.now();
    if (!force && (now - v9LastChk) < 25000) return;
    v9LastChk = now;
    v9Busy = true;
    try {
      const r = await rpc('checkPortalVersion');
      if (!r || !r.ok) return;
      if (!v9Ver) { v9Ver = String(r.cacheVer || ''); v9Date = String(r.today || ''); return; }
      const changed = (r.cacheVer && String(r.cacheVer) !== v9Ver) || (r.today && String(r.today) !== v9Date);
      if (changed) {
        v9Ver = String(r.cacheVer || '');
        v9Date = String(r.today || '');
        DAILY_MEM = {};
        FULL_MEM = {};
        if (typeof syncStudent === 'function' && isStudentIdle_()) {
          await syncStudent(PROF.RegNo, PROF.Password, PROF.Bharti, PROF.PostFolder, true);
        }
      }
    } catch (e) {
    } finally {
      v9Busy = false;
    }
  }

  const _origApplySync = window.applySync;
  window.applySync = function(res, pw) {
    if (res && res.cacheVer) v9Ver = String(res.cacheVer);
    if (res && res.publicState && res.publicState.today) v9Date = String(res.publicState.today);
    if (typeof _origApplySync === 'function') _origApplySync(res, pw);
    hideStuRefresh_();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') autoBgCheck_(false);
  });
  window.addEventListener('online', () => autoBgCheck_(true));
  setInterval(() => autoBgCheck_(false), 90000);

  // --- 3. MULTI-SAMPLE PAPER UPLOAD + INDIVIDUAL PAPER DELETE UI ---
  function syncMultiAttr_() {
    const tEl = $('adm_pdf_type'), fEl = $('adm_pdf_file');
    if (!tEl || !fEl) return;
    if (tEl.value === 'SAMPLE') fEl.setAttribute('multiple', 'multiple');
    else fEl.removeAttribute('multiple');
  }

  function readDataUrl_(file) {
    return new Promise((resolve, reject) => {
      const rd = new FileReader();
      rd.onload = () => resolve(rd.result);
      rd.onerror = () => reject(new Error('फाइल पढ़ी नहीं जा सकी।'));
      rd.readAsDataURL(file);
    });
  }

  window.admUploadPdf = async function() {
    const fEl = $('adm_pdf_file');
    const files = fEl && fEl.files ? Array.from(fEl.files) : [];
    if (!files.length) return alert('कृपया PDF फाइल चुनें।');

    const b = $('adm_pdf_b').value, p = $('adm_pdf_p').value;
    const isSyl = $('adm_pdf_type').value === 'SYLLABUS';
    const fn = isSyl ? 'adminUploadSyllabusPdf' : 'adminUploadSamplePdf';

    for (let i = 0; i < files.length; i++) {
      if (files[i].size > 15 * 1024 * 1024) {
        return alert(`"${files[i].name}" का साइज 15 MB से ज्यादा है। कृपया 15 MB से कम की PDF चुनें।`);
      }
    }

    const logs = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const step = files.length > 1 ? ` (${i + 1}/${files.length})` : '';
      showLoader(true, `[${p}] ${isSyl ? 'सिलेबस' : 'सैंपल पेपर'}${step} "${f.name}" अपलोड व विश्लेषण हो रहा है...`);
      try {
        const b64 = await readDataUrl_(f);
        const r = await rpc(fn, ADM_PASS, b, p, f.name, b64);
        logs.push(r && r.ok ? r.message : `❌ ${f.name}: ${(r && r.error) || 'अपलोड असफल'}`);
      } catch (e) {
        logs.push(`❌ ${f.name}: सर्वर त्रुटि`);
      }
      if (i < files.length - 1) await sleep(1200);
    }

    showLoader(false);
    fEl.value = '';
    alert(logs.join('\n\n'));
    refreshAdminData();
  };

  window.admDelSingleSample = async function(bId, pFold, paperId, fileName) {
    if (!confirm(`क्या आप सैंपल पेपर "${fileName}" को हटाना चाहते हैं?\nबाकी पेपर्स से नया संयुक्त ट्रेंड अपने-आप कैलकुलेट हो जाएगा।`)) return;
    const r = await admCall('सैंपल पेपर हटाकर ट्रेंड अपडेट हो रहा है...', 'adminDeleteSingleSamplePaper', ADM_PASS, bId, pFold, paperId);
    if (r && r.ok) {
      alert('✅ ' + r.message);
      refreshAdminData();
    }
  };

  function renderMultiBlueprints_() {
    const tEl = $('adm_pdf_type');
    if (tEl && !tEl.dataset.v9b) { tEl.dataset.v9b = '1'; tEl.addEventListener('change', syncMultiAttr_); }
    syncMultiAttr_();

    const box = $('admBlueprintsTable');
    if (!box || !ADM_DATA) return;
    const bps = ADM_DATA.blueprints || [];
    if (!bps.length) {
      box.innerHTML = '<div class="alert a-info">अभी कोई सिलेबस या सैंपल पेपर PDF अपलोड नहीं है।</div>';
      return;
    }

    const rows = bps.map(bp => {
      const papers = Array.isArray(bp.samplePapers) ? bp.samplePapers : [];
      const d = bp.combinedDifficulty || { easy: 35, moderate: 45, hard: 20 };
      const stB = bp.isReady ? `<span class="badge b-on">✅ LIVE (${papers.length} सैंपल)</span>` : `<span class="badge b-warn">⏳ DRAFT</span>`;
      const syl = bp.syllabusUploaded
        ? `<div style="font-size:12px;color:#166534;"><b>सिलेबस:</b> ${esc(bp.syllabusFile || 'अपलोड है')} (${bp.totalQuestions}Q / ${bp.durationMinutes}m)</div>`
        : `<div style="font-size:12px;color:#b91c1c;"><b>सिलेबस:</b> ❌ अपलोड बाकी</div>`;
      const tr = papers.length
        ? `<div style="font-size:12px;background:#eff6ff;padding:6px 8px;border-radius:6px;margin:6px 0;color:#1e3a8a;"><b>📊 संयुक्त ट्रेंड (${papers.length} पेपर):</b> सरल ${d.easy}% • मध्यम ${d.moderate}% • कठिन ${d.hard}%<br><small>${esc(bp.combinedTrendSummary || '')}</small></div>`
        : `<div style="font-size:12px;color:#b91c1c;margin:4px 0;"><b>सैंपल पेपर:</b> ❌ कम से कम 1 अपलोड करें</div>`;

      const listHtml = papers.map((sp, i) => {
        const sd = sp.difficulty || { easy: 35, moderate: 45, hard: 20 };
        const nm = sp.driveUrl
          ? `<a href="${esc(sp.driveUrl)}" target="_blank" style="color:var(--blue);font-weight:700;text-decoration:none;">📄 ${i + 1}. ${esc(sp.fileName)}</a>`
          : `<b>📄 ${i + 1}. ${esc(sp.fileName)}</b>`;
        return `<div class="between" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:5px 8px;margin-top:4px;font-size:12px;">
          <div>${nm} <span class="badge b-info">E:${sd.easy}% M:${sd.moderate}% H:${sd.hard}%</span>${sp.recurringTopics ? `<div style="color:#475569;font-size:11px;">टॉपिक: ${esc(sp.recurringTopics)}</div>` : ''}</div>
          <button type="button" class="btn btn-red btn-sm" title="केवल यह पेपर हटाएँ" onclick="admDelSingleSample('${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}','${escJs(sp.id)}','${escJs(sp.fileName)}')">🗑️</button>
        </div>`;
      }).join('');

      return `<tr>
        <td><b>${esc(bp.PostFolder)}</b><br><small>${esc(bp.Bharti)}</small><div style="margin-top:4px;">${stB}</div></td>
        <td>${syl}${tr}${listHtml}</td>
        <td><button type="button" class="btn btn-red btn-sm" onclick="admDelBp('${escJs(bp.BlueprintKey)}','${escJs(bp.Bharti)}','${escJs(bp.PostFolder)}')">सब हटाएँ</button></td>
      </tr>`;
    });

    box.innerHTML = tbl(['भर्ती / पोस्ट', 'सिलेबस, संयुक्त ट्रेंड व अलग-अलग सैंपल पेपर्स', 'कार्रवाई'], rows, 'कोई रिकॉर्ड नहीं है।');
  }

  const _origRenderAdmin = window.renderAdminDashboard;
  window.renderAdminDashboard = function() {
    if (typeof _origRenderAdmin === 'function') _origRenderAdmin();
    renderMultiBlueprints_();
  };

  hideStuRefresh_();
  if (typeof ADM_DATA !== 'undefined' && ADM_DATA) renderMultiBlueprints_();
})();
// =========================================================================
// v10.0 BILINGUAL UI + FULL-OPTION OBJECTION + MANDATORY PROOF + 1-CLICK SWITCH
// Paste at the VERY BOTTOM of app.js -> Commit changes
// =========================================================================

(function() {
  let v10Seq = 0;
  const escJs = s => esc(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  // --- 1. BILINGUAL QUESTION & OPTION HELPERS ---
  function v10Q_(qObj) {
    if (!qObj) return '';
    const hi = esc(qObj.q || '');
    const en = qObj.q_en ? `<div style="font-weight:500;font-size:13.5px;color:#334155;margin-top:4px;line-height:1.45;">${esc(qObj.q_en)}</div>` : '';
    return `<div>${hi}</div>${en}`;
  }

  function v10Opt_(qObj, idx) {
    if (!qObj || !Array.isArray(qObj.o)) return '-';
    const hi = esc(qObj.o[idx] || '');
    const enVal = (Array.isArray(qObj.o_en) && qObj.o_en[idx]) ? String(qObj.o_en[idx]).trim() : '';
    if (!enVal || enVal === String(qObj.o[idx] || '').trim()) return `<span>${hi}</span>`;
    return `<span>${hi}<div style="font-size:12.5px;color:#475569;font-weight:400;margin-top:1px;">${esc(enVal)}</div></span>`;
  }

  function v10OptTxt_(qObj, idx) {
    if (!qObj || !Array.isArray(qObj.o) || qObj.o[idx] === undefined) return '';
    const L = String.fromCharCode(65 + Number(idx)), hi = String(qObj.o[idx] || '').trim();
    const en = (Array.isArray(qObj.o_en) && qObj.o_en[idx]) ? String(qObj.o_en[idx]).trim() : '';
    return (en && en !== hi) ? `${L}) ${hi} / ${en}` : `${L}) ${hi}`;
  }

  // --- 2. REMOVE SWITCH BUTTON + INSTANT 1-CLICK BACKGROUND BHARTI SWITCH ---
  function v10HideSwitchBtn_() {
    const btn = document.querySelector('#studentPortalView button[onclick*="onSwitchPostChange"]');
    if (btn && btn.parentElement) {
      btn.parentElement.style.display = 'none';
      const grid = btn.parentElement.parentElement;
      if (grid && grid.classList.contains('g3')) { grid.classList.remove('g3'); grid.classList.add('g2'); }
    }
  }

  window.onSwitchPostChange = function() {
    if (!PROF) return;
    const nb = $('sw_bharti').value, np = $('sw_post').value;
    PROF.Bharti = nb; PROF.PostFolder = np; saveProf(PROF);
    renderDailyDateDropdown(); renderDailyCards(); renderFullMocksList();
    const seq = ++v10Seq;
    rpc('switchStudentPost', PROF.RegNo, nb, np).then(r => {
      if (seq === v10Seq && r && r.ok) applySync(r, PROF.Password);
    }).catch(() => {});
  };

  window.onSwitchBhartiChange = function() {
    const b = $('sw_bharti').value, cfg = (PUB && PUB.bhartiConfig) || {};
    $('sw_post').innerHTML = ((cfg[b] && cfg[b].posts) || []).map(p => `<option value="${esc(p)}">${esc(p)}</option>`).join('');
    window.onSwitchPostChange();
  };

  const _origSetView = window.setView;
  window.setView = function(mode) {
    if (typeof _origSetView === 'function') _origSetView(mode);
    if (mode === 'student') v10HideSwitchBtn_();
  };

  // --- 3. BILINGUAL DAILY MINI MOCK, FULL CBT & ANSWER REVIEW ---
  window.renderDailyQ = function() {
    const i = DAILY.qIdx, q = DAILY.questions[i], ch = DAILY.responses[i];
    $('dlQBody').innerHTML =
      `<div style="font-weight:700;font-size:15px;margin-bottom:10px;"><b>Q${i + 1}.</b> ${v10Q_(q)}</div>` +
      q.o.map((_, idx) => `<div class="opt ${ch===idx?'sel':''}" onclick="DAILY.responses[${i}]=${idx};renderDailyQ()"><b>(${String.fromCharCode(65+idx)})</b> ${v10Opt_(q, idx)}</div>`).join('') +
      (ch !== undefined ? `<button type="button" class="btn btn-out btn-sm mt" onclick="delete DAILY.responses[${i}];renderDailyQ()">उत्तर हटाएँ</button>` : '');
    $('dlPalette').innerHTML = DAILY.questions.map((_, idx) => `<button type="button" class="p-dot ${DAILY.responses[idx]!==undefined?'ans':''} ${idx===i?'cur':''}" onclick="DAILY.qIdx=${idx};renderDailyQ()">${idx+1}</button>`).join('');
  };

  window.renderCBT = function() {
    const sec = CBT.secs[CBT.secIdx], list = CBT.questions[sec.key] || [], i = CBT.qIdx, q = list[i], k = `${sec.key}_${i}`, ch = CBT.responses[k];
    $('cbtSecTabs').innerHTML = CBT.secs.map((s, idx) => `<button type="button" class="tab-btn ${idx===CBT.secIdx?'active':''}" onclick="CBT.secIdx=${idx};CBT.qIdx=0;renderCBT()">${esc(s.name)} (${(CBT.questions[s.key]||[]).length})</button>`).join('');
    $('cbtQBody').innerHTML =
      `<div style="font-weight:700;font-size:15px;margin-bottom:10px;"><b>[${esc(sec.name)}] Q${i + 1}.</b> ${v10Q_(q)}</div>` +
      q.o.map((_, idx) => `<div class="opt ${ch===idx?'sel':''}" onclick="CBT.responses['${k}']=${idx};renderCBT()"><b>(${String.fromCharCode(65+idx)})</b> ${v10Opt_(q, idx)}</div>`).join('') +
      (ch !== undefined ? `<button type="button" class="btn btn-out btn-sm mt" onclick="delete CBT.responses['${k}'];renderCBT()">उत्तर हटाएँ</button>` : '');
    $('cbtPalTitle').textContent = `${sec.name} — प्रश्न पैलेट (1–${list.length})`;
    $('cbtPalette').innerHTML = list.map((_, idx) => { const pk = `${sec.key}_${idx}`, cl = CBT.marked[pk]?'mrk':(CBT.responses[pk]!==undefined?'ans':''); return `<button type="button" class="p-dot ${cl} ${idx===i?'cur':''}" onclick="CBT.qIdx=${idx};renderCBT()">${idx+1}</button>`; }).join('');
  };

  window.qReviewCard = function(item, idx, chosen, objLabel, canObj, mockId, secKey, isDaily) {
    const hasCh = chosen !== undefined && chosen !== null && chosen !== '';
    const ok = item.bonus === true || (hasCh && Number(chosen) === Number(item.ans));
    const bd = item.bonus ? '<span class="badge b-info">बोनस</span>' : (!hasCh ? '<span class="badge b-off">छोड़ा</span>' : (ok ? '<span class="badge b-on">सही</span>' : '<span class="badge b-red">गलत</span>'));
    const objPart = objLabel
      ? `<div style="font-size:12px;color:var(--purp);margin-top:4px;">${esc(objLabel)}</div>`
      : (canObj ? `<button type="button" class="btn btn-out btn-sm mt no-print" onclick="openObjModal('${escJs(mockId)}','${escJs(secKey)}',${idx},${item.ans},${!!isDaily})">⚠️ आपत्ति दर्ज करें</button>` : '');
    return `<div class="q-box">
      <div class="between" style="align-items:flex-start;"><div><b>Q${idx + 1}.</b> ${v10Q_(item)}</div>${bd}</div>
      <div style="font-size:13px;margin:6px 0;">आपका उत्तर: <b>${hasCh ? esc(v10OptTxt_(item, chosen)) : 'नहीं दिया'}</b><br>सही उत्तर: <b style="color:var(--green);">${esc(v10OptTxt_(item, item.ans))}</b></div>
      <div style="font-size:12px;background:#fff;padding:7px;border-radius:6px;border:1px solid #e2e8f0;"><b>हल:</b> ${esc(item.sol || '-')}</div>${objPart}
    </div>`;
  };

  // --- 4. OBJECTION MODAL: FULL OPTION TEXT + MANDATORY PROOF (JPG/PNG/PDF/OTHER) ---
  function findObjQ_(sec, qi, isD) {
    if (isD && DAILY && Array.isArray(DAILY.questions)) return DAILY.questions[qi] || null;
    if (!isD && LAST_KEY && LAST_KEY.questions && Array.isArray(LAST_KEY.questions[sec])) return LAST_KEY.questions[sec][qi] || null;
    return null;
  }

  window.openObjModal = function(mid, sec, qi, offAns, isD) {
    const qIt = findObjQ_(sec, qi, isD);
    const optChoices = qIt && Array.isArray(qIt.o)
      ? qIt.o.map((_, idx) => `<option value="${idx}">${esc(v10OptTxt_(qIt, idx))}</option>`).join('')
      : '<option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option>';
    const offLbl = qIt ? v10OptTxt_(qIt, offAns) : String.fromCharCode(65 + Number(offAns));
    const qBox = qIt ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-size:13px;margin-bottom:8px;"><b>Q${qi + 1}.</b> ${v10Q_(qIt)}<div style="margin-top:5px;font-size:12px;color:#166534;"><b>आधिकारिक उत्तर:</b> ${esc(offLbl)}</div></div>` : '';

    openModal(`
      <div class="between mb"><h3 style="color:var(--navy);">⚠️ आपत्ति दर्ज करें (Q${qi + 1})</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>
      ${qBox}
      <div class="grid">
        <div><label>आपत्ति का प्रकार *</label><select id="ob_nat"><option>आधिकारिक उत्तर गलत है</option><option>प्रश्न त्रुटिपूर्ण / अस्पष्ट है</option><option>सभी विकल्प गलत हैं</option><option>अनुवाद (Hindi/English) में त्रुटि है</option></select></div>
        <div><label>सही उत्तर चुनें (आपका दावा) *</label><select id="ob_clm">${optChoices}</select></div>
        <div><label>स्पष्ट कारण / संदर्भ (किताब व पृष्ठ संख्या आदि) *</label><textarea id="ob_rem" rows="3" placeholder="अपना तर्क लिखें..."></textarea></div>
        <div><label>📎 प्रमाण फाइल — JPG / PNG / PDF / अन्य फॉर्मेट (अनिवार्य, अधिकतम 5 MB) *</label><input id="ob_proof" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.txt,image/*,application/pdf"></div>
        <div class="flex" style="justify-content:flex-end;">
          <button type="button" class="btn btn-out" onclick="closeModal()">रद्द करें</button>
          <button type="button" class="btn btn-blue" onclick="submitObj('${escJs(mid)}','${escJs(sec)}',${qi},${offAns},${!!isD})">📤 प्रमाण सहित जमा करें</button>
        </div>
      </div>`);
  };

  function readFile_(file) {
    return new Promise((res, rej) => { const rd = new FileReader(); rd.onload = () => res(rd.result); rd.onerror = () => rej(new Error('फाइल पढ़ी नहीं जा सकी।')); rd.readAsDataURL(file); });
  }

  window.submitObj = async function(mid, sec, qi, offAns, isD) {
    const rem = ($('ob_rem').value || '').trim(), file = $('ob_proof') && $('ob_proof').files ? $('ob_proof').files[0] : null;
    if (!rem) return alert('कृपया आपत्ति का कारण / संदर्भ लिखें।');
    if (!file) return alert('कृपया आपत्ति का प्रमाण (JPG / PNG / PDF या अन्य फाइल) अनिवार्य रूप से अपलोड करें।');
    if (file.size > 5 * 1024 * 1024) return alert('प्रमाण फाइल का साइज 5 MB से कम होना चाहिए।');

    const qIt = findObjQ_(sec, qi, isD), clmIdx = Number($('ob_clm').value);
    const officialText = qIt ? v10OptTxt_(qIt, offAns) : String.fromCharCode(65 + Number(offAns));
    const claimedText = qIt ? v10OptTxt_(qIt, clmIdx) : String.fromCharCode(65 + clmIdx);

    showLoader(true);
    try {
      const b64 = await readFile_(file);
      const r = await rpc('raiseObjection', {
        mockId: mid, rollNo: PROF.RegNo, regNo: PROF.RegNo, studentName: PROF.Name,
        section: sec, qIndex: qi, officialAns: offAns, claimedAns: clmIdx, officialText, claimedText,
        nature: $('ob_nat').value, remarks: rem, proofName: file.name, proofMime: file.type || 'application/octet-stream', proofData: b64
      });
      showLoader(false);
      if (!r || !r.ok) return alert(safeErr(r && r.error));
      closeModal();
      alert(`आपत्ति प्रमाण सहित दर्ज हो गई (${r.objId})${r.note || ''}`);
      if (isD && DAILY) {
        DAILY.objections[qi] = r.objId;
        const m = getDA(), dk = dKey(DAILY.dateKey, DAILY.bharti, DAILY.postFolder, DAILY.subject);
        if (m[dk]) { m[dk].objections = Object.assign({}, DAILY.objections); setDA(m); }
        renderDailyResult();
      } else if (LAST_KEY) viewFullResult(LAST_KEY.attempt.MockId);
    } catch (e) { showLoader(false); alert('कृपया थोड़ी देर बाद प्रयास करें।'); }
  };

  // --- 5. ADMIN OBJECTIONS TABLE: SHOW FULL CLAIMED TEXT + CLICKABLE PROOF ---
  const _origAdm = window.renderAdminDashboard;
  window.renderAdminDashboard = function() {
    if (typeof _origAdm === 'function') _origAdm();
    if (!ADM_DATA) return;
    const list = (ADM_DATA.objections || []).slice().reverse();
    $('admObjsTable').innerHTML = tbl(['ID','मॉक / प्रश्न','छात्र','दावा, तर्क व प्रमाण','स्थिति','कार्रवाई'], list.map(o => {
      const clm = o.ClaimedText ? esc(o.ClaimedText) : ('विकल्प ' + String.fromCharCode(65 + Number(o.ClaimedAns || 0)));
      const off = o.OfficialText ? `<div style="font-size:11px;color:#475569;">आधिकारिक: ${esc(o.OfficialText)}</div>` : '';
      const prf = o.ProofUrl ? `<div style="margin-top:4px;"><a href="${esc(o.ProofUrl)}" target="_blank" class="btn btn-out btn-sm" style="text-decoration:none;">📎 ${esc(o.ProofName || 'Proof देखें')}</a></div>` : '';
      const acts = o.Status === 'PENDING'
        ? `<div class="flex"><button type="button" class="btn btn-purp btn-sm" onclick="admAIObj('${escJs(o.ObjId)}')">🤖 AI</button><button type="button" class="btn btn-green btn-sm" onclick="admResObj('${escJs(o.ObjId)}','BONUS')">बोनस</button><button type="button" class="btn btn-red btn-sm" onclick="admResObj('${escJs(o.ObjId)}','REJECT')">रद्द</button></div>`
        : esc(o.AdminRemark || '-');
      return `<tr><td><b>${esc(o.ObjId)}</b></td><td>${esc(o.MockId)}<br>${esc(o.Section)} Q${Number(o.QIndex)+1}</td><td>${esc(o.StudentName)}</td><td><b>दावा:</b> ${clm}${off}<div style="font-size:12px;margin-top:3px;">${esc(o.Remarks)}</div>${prf}</td><td><span class="badge ${o.Status==='PENDING'?'b-warn':'b-on'}">${esc(o.Status)}</span></td><td>${acts}</td></tr>`;
    }), 'कोई आपत्ति नहीं है।');
  };

  v10HideSwitchBtn_();
})();
// =========================================================================
// v10.5 EXAM HALL LANGUAGE TOGGLE (Both / Only Hindi / Only English)
// Paste at the VERY BOTTOM of app.js -> Commit changes (No Code.gs/index.html edit needed)
// =========================================================================

(function() {
  const LANG_KEY = 'ps10_exam_lang';
  const escJs = s => esc(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  function getExamLang_() {
    try {
      const v = localStorage.getItem(LANG_KEY);
      if (v === 'both' || v === 'hi' || v === 'en') return v;
    } catch (e) {}
    return 'both';
  }

  function setExamLangVal_(mode) {
    const m = (mode === 'hi' || mode === 'en') ? mode : 'both';
    try { localStorage.setItem(LANG_KEY, m); } catch (e) {}
    return m;
  }

  // --- 1. LANGUAGE-AWARE QUESTION & OPTION RENDERERS ---
  function v105HasEnQ_(qObj) {
    return !!(qObj && qObj.q_en && String(qObj.q_en).trim());
  }

  function v105QHtml_(qObj) {
    if (!qObj) return '';
    const mode = getExamLang_();
    const hi = esc(qObj.q || '');
    const hasEn = v105HasEnQ_(qObj);
    const enTxt = hasEn ? esc(qObj.q_en) : '';

    if (mode === 'hi' || !hasEn) {
      return `<div>${hi}</div>`;
    }
    if (mode === 'en') {
      return `<div>${enTxt}</div>`;
    }
    return `<div>${hi}</div><div style="font-weight:500;font-size:13.5px;color:#334155;margin-top:4px;line-height:1.45;">${enTxt}</div>`;
  }

  function v105OptHtml_(qObj, idx) {
    if (!qObj || !Array.isArray(qObj.o)) return '-';
    const mode = getExamLang_();
    const hiRaw = String(qObj.o[idx] || '').trim();
    const enRaw = (Array.isArray(qObj.o_en) && qObj.o_en[idx]) ? String(qObj.o_en[idx]).trim() : '';
    const hasEn = !!enRaw;

    if (mode === 'hi' || !hasEn) {
      return `<span>${esc(hiRaw)}</span>`;
    }
    if (mode === 'en') {
      return `<span>${esc(enRaw)}</span>`;
    }
    if (enRaw === hiRaw) return `<span>${esc(hiRaw)}</span>`;
    return `<span>${esc(hiRaw)}<div style="font-size:12.5px;color:#475569;font-weight:400;margin-top:1px;">${esc(enRaw)}</div></span>`;
  }

  function v105OptPlain_(qObj, idx) {
    if (!qObj || !Array.isArray(qObj.o) || qObj.o[idx] === undefined) return '';
    const mode = getExamLang_();
    const L = String.fromCharCode(65 + Number(idx));
    const hi = String(qObj.o[idx] || '').trim();
    const en = (Array.isArray(qObj.o_en) && qObj.o_en[idx]) ? String(qObj.o_en[idx]).trim() : '';
    if (mode === 'hi' || !en) return `${L}) ${hi}`;
    if (mode === 'en') return `${L}) ${en}`;
    return (en !== hi) ? `${L}) ${hi} / ${en}` : `${L}) ${hi}`;
  }

  // --- 2. LANGUAGE TOGGLE BAR UI ---
  function v105ToggleBarHtml_() {
    const mode = getExamLang_();
    const btn = (val, label) => {
      const act = mode === val;
      return `<button type="button" class="btn btn-sm ${act ? 'btn-blue' : 'btn-out'}" aria-pressed="${act ? 'true' : 'false'}" onclick="setExamLanguage('${val}')">${label}</button>`;
    };
    return `
      <div class="between no-print v105-lang-bar" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;margin:8px 0;">
        <span style="font-size:12px;font-weight:700;color:#334155;">🌐 भाषा (Language):</span>
        <div class="flex" style="gap:5px;">
          ${btn('both', 'दोनों (HI + EN)')}
          ${btn('hi', 'केवल हिंदी')}
          ${btn('en', 'Only English')}
        </div>
      </div>`;
  }

  function v105MountToggle_(containerId, beforeElId) {
    const box = $(containerId), ref = $(beforeElId);
    if (!box || !ref) return;
    let bar = box.querySelector('.v105-lang-wrap');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'v105-lang-wrap';
      ref.insertAdjacentElement('beforebegin', bar);
    }
    bar.innerHTML = v105ToggleBarHtml_();
  }

  function v105RefreshAllBars_() {
    document.querySelectorAll('.v105-lang-wrap').forEach(w => {
      w.innerHTML = v105ToggleBarHtml_();
    });
  }

  window.setExamLanguage = function(mode) {
    setExamLangVal_(mode);
    v105RefreshAllBars_();
    if (DAILY && !$('dailyHallCard').classList.contains('hidden')) {
      window.renderDailyQ();
    } else if (DAILY && !$('dailyResultCard').classList.contains('hidden')) {
      renderDailyResult();
    }
    if (CBT && !$('cbtHallCard').classList.contains('hidden')) {
      window.renderCBT();
    }
    if (LAST_KEY && !$('stab-key').classList.contains('hidden')) {
      renderAnswerKey(LAST_KEY);
    }
  };

  // --- 3. HOOK INTO DAILY HALL, CBT HALL & REVIEW CARDS ---
  window.renderDailyQ = function() {
    v105MountToggle_('dailyHallCard', 'dlQBody');
    const i = DAILY.qIdx, q = DAILY.questions[i], ch = DAILY.responses[i];
    $('dlQBody').innerHTML =
      `<div style="font-weight:700;font-size:15px;margin-bottom:10px;"><b>Q${i + 1}.</b> ${v105QHtml_(q)}</div>` +
      q.o.map((_, idx) => `<div class="opt ${ch === idx ? 'sel' : ''}" onclick="DAILY.responses[${i}]=${idx};renderDailyQ()"><b>(${String.fromCharCode(65 + idx)})</b> ${v105OptHtml_(q, idx)}</div>`).join('') +
      (ch !== undefined ? `<button type="button" class="btn btn-out btn-sm mt" onclick="delete DAILY.responses[${i}];renderDailyQ()">उत्तर हटाएँ</button>` : '');
    $('dlPalette').innerHTML = DAILY.questions.map((_, idx) =>
      `<button type="button" class="p-dot ${DAILY.responses[idx] !== undefined ? 'ans' : ''} ${idx === i ? 'cur' : ''}" onclick="DAILY.qIdx=${idx};renderDailyQ()">${idx + 1}</button>`
    ).join('');
  };

  window.renderCBT = function() {
    v105MountToggle_('cbtHallCard', 'cbtSecTabs');
    const sec = CBT.secs[CBT.secIdx], list = CBT.questions[sec.key] || [], i = CBT.qIdx, q = list[i], k = `${sec.key}_${i}`, ch = CBT.responses[k];
    $('cbtSecTabs').innerHTML = CBT.secs.map((s, idx) =>
      `<button type="button" class="tab-btn ${idx === CBT.secIdx ? 'active' : ''}" onclick="CBT.secIdx=${idx};CBT.qIdx=0;renderCBT()">${esc(s.name)} (${(CBT.questions[s.key] || []).length})</button>`
    ).join('');
    $('cbtQBody').innerHTML =
      `<div style="font-weight:700;font-size:15px;margin-bottom:10px;"><b>[${esc(sec.name)}] Q${i + 1}.</b> ${v105QHtml_(q)}</div>` +
      q.o.map((_, idx) => `<div class="opt ${ch === idx ? 'sel' : ''}" onclick="CBT.responses['${k}']=${idx};renderCBT()"><b>(${String.fromCharCode(65 + idx)})</b> ${v105OptHtml_(q, idx)}</div>`).join('') +
      (ch !== undefined ? `<button type="button" class="btn btn-out btn-sm mt" onclick="delete CBT.responses['${k}'];renderCBT()">उत्तर हटाएँ</button>` : '');
    $('cbtPalTitle').textContent = `${sec.name} — प्रश्न पैलेट (1–${list.length})`;
    $('cbtPalette').innerHTML = list.map((_, idx) => {
      const pk = `${sec.key}_${idx}`, cl = CBT.marked[pk] ? 'mrk' : (CBT.responses[pk] !== undefined ? 'ans' : '');
      return `<button type="button" class="p-dot ${cl} ${idx === i ? 'cur' : ''}" onclick="CBT.qIdx=${idx};renderCBT()">${idx + 1}</button>`;
    }).join('');
  };

  window.qReviewCard = function(item, idx, chosen, objLabel, canObj, mockId, secKey, isDaily) {
    const hasCh = chosen !== undefined && chosen !== null && chosen !== '';
    const ok = item.bonus === true || (hasCh && Number(chosen) === Number(item.ans));
    const bd = item.bonus ? '<span class="badge b-info">बोनस</span>' : (!hasCh ? '<span class="badge b-off">छोड़ा</span>' : (ok ? '<span class="badge b-on">सही</span>' : '<span class="badge b-red">गलत</span>'));
    const objPart = objLabel
      ? `<div style="font-size:12px;color:var(--purp);margin-top:4px;">${esc(objLabel)}</div>`
      : (canObj ? `<button type="button" class="btn btn-out btn-sm mt no-print" onclick="openObjModal('${escJs(mockId)}','${escJs(secKey)}',${idx},${item.ans},${!!isDaily})">⚠️ आपत्ति दर्ज करें</button>` : '');
    return `<div class="q-box">
      <div class="between" style="align-items:flex-start;"><div><b>Q${idx + 1}.</b> ${v105QHtml_(item)}</div>${bd}</div>
      <div style="font-size:13px;margin:6px 0;">आपका उत्तर: <b>${hasCh ? esc(v105OptPlain_(item, chosen)) : 'नहीं दिया'}</b><br>सही उत्तर: <b style="color:var(--green);">${esc(v105OptPlain_(item, item.ans))}</b></div>
      <div style="font-size:12px;background:#fff;padding:7px;border-radius:6px;border:1px solid #e2e8f0;"><b>हल:</b> ${esc(item.sol || '-')}</div>${objPart}
    </div>`;
  };

  const _origDailyRes = window.renderDailyResult;
  window.renderDailyResult = function() {
    if (typeof _origDailyRes === 'function') _origDailyRes();
    const c = $('dailyResultCard');
    if (c && !c.querySelector('.v105-lang-wrap')) {
      const w = document.createElement('div');
      w.className = 'v105-lang-wrap';
      w.innerHTML = v105ToggleBarHtml_();
      c.insertBefore(w, c.firstChild);
    }
  };

  const _origAnsKey = window.renderAnswerKey;
  window.renderAnswerKey = function(d) {
    if (typeof _origAnsKey === 'function') _origAnsKey(d);
    const c = $('keyContent');
    if (c && !c.querySelector('.v105-lang-wrap')) {
      const w = document.createElement('div');
      w.className = 'v105-lang-wrap';
      w.innerHTML = v105ToggleBarHtml_();
      c.insertBefore(w, c.firstChild);
    }
  };
})();
// =========================================================================
// v10.6 FIX: NO SILENT FAILURES IN RPC / admGenDaily / admGenFull
// Paste at the VERY BOTTOM of app.js -> Commit changes
// =========================================================================

(function() {
  // 1. Safe RPC that NEVER fails silently when Apps Script returns HTML error/timeout
  window.rpc = async function(fn, ...args) {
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
    } catch (parseErr) {
      const cleanPreview = rawTxt.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
      throw new Error(`सर्वर से JSON नहीं मिला (HTTP ${r.status}) — संभावित कारण: Apps Script टाइमआउट या नया Version Deploy नहीं हुआ।\nविवरण: ${cleanPreview || 'Empty response'}`);
    }
  };

  // 2. Override admGenDaily with full visible error alerts (zero silent catch)
  window.admGenDaily = async function(force) {
    const b = $('adm_ai_b') ? $('adm_ai_b').value : '';
    const p = $('adm_ai_p') ? $('adm_ai_p').value : '';
    if (!b || !p) return alert('❌ कृपया पहले भर्ती और पोस्ट चुनें।');

    showLoader(true, `[${p}] सिलेबस व सैंपल पेपर पैटर्न जाँचा जा रहा है...`);
    try {
      const pl = await rpc('adminGetGenerationPlan', ADM_PASS, 'DAILY', '', b, p);
      if (!pl || !pl.ok) {
        showLoader(false);
        return alert('❌ ' + ((pl && pl.error) || 'प्लान नहीं मिल सका।'));
      }
      if (!Array.isArray(pl.subjects) || !pl.subjects.length) {
        showLoader(false);
        return alert('❌ इस पोस्ट के सिलेबस में कोई विषय नहीं मिला।');
      }

      const dn = [], er = [];
      for (let i = 0; i < pl.subjects.length; i++) {
        const sk = pl.subjects[i];
        const sn = (pl.subjectNames && pl.subjectNames[sk]) || sk;
        const cnt = (pl.counts && pl.counts[sk]) || '';
        showLoader(true, `[${p}] मिनी मॉक: ${sn} (${cnt}Q) — ${i + 1}/${pl.subjects.length}...`);
        try {
          const r = await rpc('adminGenerateDailySingleSubject', ADM_PASS, !!force, b, p, sk);
          if (r && r.ok) dn.push(r.message || sn);
          else er.push(`${sn}: ${(r && r.error) || 'अज्ञात त्रुटि'}`);
        } catch (subErr) {
          er.push(`${sn}: ${subErr.message || subErr}`);
        }
        if (i < pl.subjects.length - 1) await sleep(1200);
      }

      showLoader(false);
      alert(
        (dn.length ? '✅ तैयार:\n' + dn.join('\n') + '\n\n' : '') +
        (er.length ? '❌ असफल:\n' + er.join('\n') : '') ||
        'कोई बदलाव नहीं हुआ।'
      );
      refreshAdminData();
    } catch (e) {
      showLoader(false);
      alert('❌ मिनी मॉक जनरेट नहीं हो सका:\n' + (e.message || e));
    }
  };

  // 3. Override admGenFull with full visible error alerts (zero silent catch)
  window.admGenFull = async function() {
    const b = $('adm_ai_b') ? $('adm_ai_b').value : '';
    const p = $('adm_ai_p') ? $('adm_ai_p').value : '';
    const dt = ($('adm_sun_date') && $('adm_sun_date').value) || (PUB && PUB.nextSunday) || '';
    if (!b || !p) return alert('❌ कृपया पहले भर्ती और पोस्ट चुनें।');

    showLoader(true, `[${p}] फुल मॉक पैटर्न जाँचा जा रहा है...`);
    try {
      const pl = await rpc('adminGetGenerationPlan', ADM_PASS, 'FULL', dt, b, p);
      if (!pl || !pl.ok) {
        showLoader(false);
        return alert('❌ ' + ((pl && pl.error) || 'प्लान नहीं मिल सका।'));
      }
      if (!Array.isArray(pl.subjects) || !pl.subjects.length) {
        showLoader(false);
        return alert('❌ इस पोस्ट के सिलेबस में कोई विषय नहीं मिला।');
      }

      const dk = 'FM' + Date.now();
      for (let i = 0; i < pl.subjects.length; i++) {
        const sk = pl.subjects[i];
        const sn = (pl.subjectNames && pl.subjectNames[sk]) || sk;
        const cnt = (pl.counts && pl.counts[sk]) || '';
        showLoader(true, `[${p}] फुल मॉक: ${sn} (${cnt}Q) — ${i + 1}/${pl.subjects.length}...`);
        const r = await rpc('adminGenerateFullMockSingleSubject', ADM_PASS, dt, b, p, sk, dk);
        if (!r || !r.ok) {
          showLoader(false);
          return alert(`❌ ${sn} बनाने में त्रुटि:\n${(r && r.error) || 'अज्ञात त्रुटि'}`);
        }
        if (i < pl.subjects.length - 1) await sleep(1200);
      }

      showLoader(true, `[${p}] फुल मॉक सेव हो रहा है...`);
      const fin = await rpc('adminFinalizeFullMock', ADM_PASS, dt, b, p, dk);
      showLoader(false);
      alert(fin && fin.ok ? ('✅ ' + fin.message) : ('❌ ' + ((fin && fin.error) || 'फुल मॉक सेव नहीं हो सका।')));
      if (fin && fin.ok) refreshAdminData();
    } catch (e) {
      showLoader(false);
      alert('❌ फुल मॉक जनरेट नहीं हो सका:\n' + (e.message || e));
    }
  };
})();
// =========================================================================
// v10.7 HOME PAGE MOBILE APP DOWNLOAD BUTTON + ADMIN LINK CONTROL
// Paste at the VERY BOTTOM of app.js -> Commit changes (No index.html edit needed)
// =========================================================================

(function() {
  function v107GetAppUrl_() {
    const u = (PUB && PUB.appDownloadUrl) ? String(PUB.appDownloadUrl).trim() : '';
    return /^https?:\/\/[^\s]+$/i.test(u) ? u : '';
  }

  function v107GetAppVer_() {
    return (PUB && PUB.appVersion) ? String(PUB.appVersion).trim() : '';
  }

  window.v107HandleAppDownload = function() {
    const url = v107GetAppUrl_();
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    openModal(`
      <div class="between mb">
        <h3 style="color:var(--navy);">📱 मोबाइल एप्लीकेशन</h3>
        <button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button>
      </div>
      <div class="alert a-info" style="font-size:15px;text-align:center;padding:16px;">
        <b>⏳ कृपया प्रतीक्षा करें</b><br>
        <span style="font-size:13px;color:#334155;display:block;margin-top:6px;">
          परीक्षा सेतु का आधिकारिक मोबाइल एप्लीकेशन अभी उपलब्ध नहीं है। तैयार होते ही आप यहीं से डाउनलोड कर सकेंगे।
        </span>
      </div>
      <div class="flex" style="justify-content:flex-end;margin-top:10px;">
        <button type="button" class="btn btn-blue" onclick="closeModal()">ठीक है</button>
      </div>`);
  };

  function v107RenderHomeAppSection_() {
    const home = $('publicHomeView');
    if (!home) return;

    const url = v107GetAppUrl_();
    const ver = v107GetAppVer_();
    const hasApp = !!url;

    // 1. Add Download App button in Home Page Hero button row
    const heroFlex = home.querySelector('.hero .flex');
    if (heroFlex) {
      let btn = $('v107HeroAppBtn');
      if (!btn) {
        btn = document.createElement('button');
        btn.id = 'v107HeroAppBtn';
        btn.type = 'button';
        btn.onclick = window.v107HandleAppDownload;
        heroFlex.appendChild(btn);
      }
      btn.className = hasApp ? 'btn btn-amber' : 'btn btn-out';
      btn.textContent = hasApp
        ? ('📱 ऐप डाउनलोड करें' + (ver ? ' (' + ver + ')' : ''))
        : '📱 ऐप डाउनलोड (कृपया प्रतीक्षा करें)';
    }

    // 2. Add clean dedicated App Download Card on Home Page
    let card = $('v107HomeAppCard');
    if (!card) {
      card = document.createElement('div');
      card.id = 'v107HomeAppCard';
      card.className = 'card';
      card.style.background = 'linear-gradient(135deg,#fffbeb,#eff6ff)';
      card.style.borderColor = '#93c5fd';
      home.appendChild(card);
    }

    card.innerHTML = hasApp
      ? `<div class="between">
          <div>
            <h3 style="color:var(--navy);margin-bottom:4px;">📱 परीक्षा सेतु मोबाइल ऐप डाउनलोड करें ${ver ? `<span class="badge b-on">${esc(ver)}</span>` : '<span class="badge b-on">उपलब्ध</span>'}</h3>
            <p style="font-size:13px;color:var(--gray);">अब अपने Android मोबाइल पर तेज़ और आसान तरीके से दैनिक मिनी मॉक व फुल CBT मॉक टेस्ट दें।</p>
          </div>
          <button type="button" class="btn btn-green" onclick="v107HandleAppDownload()">📥 ऐप डाउनलोड करें</button>
        </div>`
      : `<div class="between">
          <div>
            <h3 style="color:var(--navy);margin-bottom:4px;">📱 परीक्षा सेतु मोबाइल ऐप <span class="badge b-warn">कृपया प्रतीक्षा करें</span></h3>
            <p style="font-size:13px;color:var(--gray);">मोबाइल एप्लीकेशन अभी उपलब्ध नहीं है — <b>कृपया प्रतीक्षा करें</b>। तब तक आप यहीं वेबसाइट से सभी टेस्ट दे सकते हैं।</p>
          </div>
          <button type="button" class="btn btn-out" onclick="v107HandleAppDownload()">⏳ कृपया प्रतीक्षा करें</button>
        </div>`;
  }

  // 3. Inject App Download Link input in Admin Panel -> Settings Tab
  function v107PatchAdminSettings_() {
    const emailTab = $('atab-email');
    if (!emailTab) return;
    const grid = emailTab.querySelector('.card .grid.g3');
    if (!grid) return;

    if (!$('set_app_url')) {
      const w1 = document.createElement('div');
      w1.style.gridColumn = '1 / -1';
      w1.innerHTML = '<label>📱 मोबाइल ऐप डाउनलोड लिंक (Play Store / APK URL — खाली छोड़ने पर होम पेज पर "कृपया प्रतीक्षा करें" दिखेगा)</label><input id="set_app_url" type="url" placeholder="https://play.google.com/store/apps/details?id=... या डायरेक्ट APK लिंक">';
      grid.appendChild(w1);
    }
    if (!$('set_app_ver')) {
      const w2 = document.createElement('div');
      w2.innerHTML = '<label>📱 ऐप वर्जन (वैकल्पिक)</label><input id="set_app_ver" type="text" placeholder="जैसे: v1.0">';
      grid.appendChild(w2);
    }

    const s = (ADM_DATA && ADM_DATA.settings) ? ADM_DATA.settings : {};
    $('set_app_url').value = s.appDownloadUrl || '';
    $('set_app_ver').value = s.appVersion || '';
  }

  // Wrap renderPublicHome so app section stays synced with server state
  const _v107OrigHome = window.renderPublicHome;
  window.renderPublicHome = function() {
    if (typeof _v107OrigHome === 'function') _v107OrigHome();
    v107RenderHomeAppSection_();
  };

  // Wrap renderAdminDashboard so settings inputs stay synced
  const _v107OrigAdm = window.renderAdminDashboard;
  window.renderAdminDashboard = function() {
    if (typeof _v107OrigAdm === 'function') _v107OrigAdm();
    v107PatchAdminSettings_();
  };

  // Wrap admSaveAllSettings to save appDownloadUrl & appVersion cleanly
  window.admSaveAllSettings = async function() {
    const appUrl = ($('set_app_url') ? $('set_app_url').value : '').trim();
    const appVer = ($('set_app_ver') ? $('set_app_ver').value : '').trim();
    if (appUrl && !/^https?:\/\/[^\s]+$/i.test(appUrl)) {
      return alert('❌ कृपया सही ऐप डाउनलोड लिंक दर्ज करें (जो https:// या http:// से शुरू हो), या खाली छोड़ दें।');
    }
    const r = await admCall('सेटिंग्स सेव हो रही हैं...', 'adminSaveSettings', ADM_PASS, {
      registrationOpen: $('set_reg').value,
      answerKeyPublished: $('set_key').value,
      objectionWindowOpen: $('set_obj').value,
      resultPublished: $('set_res').value,
      adminAlertEmail: $('set_adm_email').value.trim(),
      adminPassword: $('set_adm_pass').value.trim(),
      portalUrl: $('set_url').value.trim(),
      cutoff_UR: $('set_ur').value,
      cutoff_OBC: $('set_obc').value,
      appDownloadUrl: appUrl,
      appVersion: appVer
    });
    if (r && r.ok) {
      ADM_PASS = $('set_adm_pass').value.trim();
      if (PUB) { PUB.appDownloadUrl = appUrl; PUB.appVersion = appVer; savePub(PUB); }
      alert(appUrl ? '✅ सेटिंग्स सेव हो गईं! अब होम पेज पर ऐप डाउनलोड लिंक चालू है।' : '✅ सेटिंग्स सेव हो गईं! होम पेज पर "कृपया प्रतीक्षा करें" दिखेगा।');
      refreshAdminData();
    }
  };

  v107RenderHomeAppSection_();
  if (typeof ADM_DATA !== 'undefined' && ADM_DATA) v107PatchAdminSettings_();
})();
// =========================================================================
// v10.8 STUDENT DASHBOARD APP DOWNLOAD BUTTON (Visible After Login Too)
// Paste at the VERY BOTTOM of app.js -> Commit changes (No Code.gs/index.html edit needed)
// =========================================================================

(function() {
  function v108GetAppUrl_() {
    const u = (PUB && PUB.appDownloadUrl) ? String(PUB.appDownloadUrl).trim() : '';
    return /^https?:\/\/[^\s]+$/i.test(u) ? u : '';
  }

  function v108GetAppVer_() {
    return (PUB && PUB.appVersion) ? String(PUB.appVersion).trim() : '';
  }

  function v108OnAppClick_() {
    if (typeof window.v107HandleAppDownload === 'function') {
      return window.v107HandleAppDownload();
    }
    const url = v108GetAppUrl_();
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    openModal(`
      <div class="between mb">
        <h3 style="color:var(--navy);">📱 मोबाइल एप्लीकेशन</h3>
        <button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button>
      </div>
      <div class="alert a-info" style="font-size:15px;text-align:center;padding:16px;">
        <b>⏳ कृपया प्रतीक्षा करें</b><br>
        <span style="font-size:13px;color:#334155;display:block;margin-top:6px;">
          परीक्षा सेतु का आधिकारिक मोबाइल एप्लीकेशन अभी उपलब्ध नहीं है। तैयार होते ही आप यहीं से डाउनलोड कर सकेंगे।
        </span>
      </div>
      <div class="flex" style="justify-content:flex-end;margin-top:10px;">
        <button type="button" class="btn btn-blue" onclick="closeModal()">ठीक है</button>
      </div>`);
  }

  function v108RenderStudentAppBtn_() {
    const stuView = $('studentPortalView');
    if (!stuView) return;

    // Locate the top action row inside Student Dashboard card (next to Logout button)
    const logoutBtn = stuView.querySelector('button[onclick*="studentLogout"]');
    const actionRow = logoutBtn ? logoutBtn.parentElement : null;
    if (!actionRow) return;

    const url = v108GetAppUrl_();
    const ver = v108GetAppVer_();
    const hasApp = !!url;

    let appBtn = $('v108StuAppBtn');
    if (!appBtn) {
      appBtn = document.createElement('button');
      appBtn.id = 'v108StuAppBtn';
      appBtn.type = 'button';
      appBtn.onclick = v108OnAppClick_;
      actionRow.insertBefore(appBtn, logoutBtn);
    }

    appBtn.className = hasApp ? 'btn btn-green btn-sm' : 'btn btn-out btn-sm';
    appBtn.textContent = hasApp
      ? ('📱 ऐप डाउनलोड करें' + (ver ? ' (' + ver + ')' : ''))
      : '📱 ऐप (कृपया प्रतीक्षा करें)';
  }

  const _v108OrigStuHeader = window.renderStudentHeader;
  window.renderStudentHeader = function() {
    if (typeof _v108OrigStuHeader === 'function') _v108OrigStuHeader();
    v108RenderStudentAppBtn_();
  };

  const _v108OrigApplySync = window.applySync;
  window.applySync = function(res, pw) {
    if (typeof _v108OrigApplySync === 'function') _v108OrigApplySync(res, pw);
    v108RenderStudentAppBtn_();
  };

  const _v108OrigSetView = window.setView;
  window.setView = function(mode) {
    if (typeof _v108OrigSetView === 'function') _v108OrigSetView(mode);
    if (mode === 'student') v108RenderStudentAppBtn_();
  };

  v108RenderStudentAppBtn_();
})();
// =========================================================================
// v10.9 SUBJECT-WISE FOLDERS (DATE-WISE INSIDE) + FULL MOCK DATE-WISE FOLDER
// Paste at the VERY BOTTOM of app.js -> Commit changes (No Code.gs/index.html edit needed)
// =========================================================================

(function() {
  let v109OpenSub = '';
  const escJs = s => esc(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  function fmtDateIN_(iso) {
    const s = String(iso || '').slice(0, 10);
    const p = s.split('-');
    return (p.length === 3 && p[0].length === 4) ? `${p[2]}-${p[1]}-${p[0]}` : s;
  }

  function injectFolderCss_() {
    if ($('v109FolderCss')) return;
    const st = document.createElement('style');
    st.id = 'v109FolderCss';
    st.textContent =
      '.ps-folder{border:1px solid #cbd5e1;border-radius:10px;background:#fff;margin-bottom:10px;overflow:hidden;}' +
      '.ps-folder>summary{list-style:none;cursor:pointer;padding:12px 14px;background:linear-gradient(135deg,#f8fafc,#eff6ff);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-weight:700;color:#0f172a;}' +
      '.ps-folder>summary::-webkit-details-marker{display:none;}' +
      '.ps-folder[open]>summary{border-bottom:1px solid #dbeafe;background:linear-gradient(135deg,#eff6ff,#dbeafe);}' +
      '.ps-folder-arrow{font-size:12px;color:#1d4ed8;transition:transform .15s;display:inline-block;}' +
      '.ps-folder[open] .ps-folder-arrow{transform:rotate(90deg);}' +
      '.ps-folder-body{padding:8px 12px;}' +
      '.ps-test-row{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:9px 10px;border-bottom:1px solid #e2e8f0;background:#fff;}' +
      '.ps-test-row:last-child{border-bottom:none;}' +
      '.ps-date-pill{display:inline-flex;align-items:center;gap:4px;background:#e0e7ff;color:#1e3a8a;font-weight:800;font-size:12px;padding:4px 9px;border-radius:7px;white-space:nowrap;}';
    document.head.appendChild(st);
  }

  function hideSeparateDatePicker_() {
    const sel = $('dl_date');
    if (sel) sel.style.display = 'none';
    const chips = $('dailyDateChips');
    if (chips) { chips.innerHTML = ''; chips.style.display = 'none'; }
  }

  // --- 1. DAILY MINI MOCK: SUBJECT-WISE FOLDERS WITH DATE-WISE TESTS INSIDE ---
  window.renderDailyDateDropdown = function() {
    hideSeparateDatePicker_();
  };

  window.renderDailyCards = function() {
    injectFolderCss_();
    hideSeparateDatePicker_();
    if (!PROF || !PUB) return;

    const b = PROF.Bharti, p = PROF.PostFolder, td = PUB.today || '';
    const pat = getPat(b, p);
    $('dailyHeading').textContent = `⚡ दैनिक मिनी मॉक फोल्डर — ${p}`;

    const grid = $('dailyCardsGrid');
    if (!grid) return;
    grid.classList.remove('g3', 'g2');
    grid.style.display = 'block';

    const subs = getSubsFor(b, p, '');
    if (!subs.length) {
      grid.innerHTML = `<div class="alert a-info">इस भर्ती के नए टेस्ट जल्द ही उपलब्ध होंगे।</div>`;
      return;
    }

    const meta = Array.isArray(PUB.allDailyMeta) ? PUB.allDailyMeta : [];
    const atts = getDA();

    // Ensure a valid default open subject folder
    if (!v109OpenSub || !subs.some(s => s.key === v109OpenSub)) {
      v109OpenSub = subs[0].key;
    }

    const html = subs.map((s) => {
      const savedSet = {};
      meta.forEach(m => {
        if (m.b === b && m.p === p && m.s === s.key && m.d) savedSet[m.d] = true;
      });
      const dateList = Object.keys(savedSet);
      if (td && pat && !savedSet[td]) dateList.push(td);
      // Sort newest date first (ISO YYYY-MM-DD lexicographical descending)
      dateList.sort((d1, d2) => String(d2).localeCompare(String(d1)));

      const doneCnt = dateList.filter(dt => !!atts[dKey(dt, b, p, s.key)]).length;
      const metaTxt = (s.miniCount && s.miniMinutes) ? `${s.miniCount} प्रश्न • ${s.miniMinutes} मिनट` : 'दैनिक मिनी मॉक';
      const isOpen = (v109OpenSub === s.key);
      const skJs = escJs(s.key);

      const rowsHtml = dateList.length
        ? dateList.map(dt => {
            const hasSaved = !!savedSet[dt];
            const isTd = (dt === td);
            const att = atts[dKey(dt, b, p, s.key)] || null;
            const dtLbl = fmtDateIN_(dt) + (isTd ? ' (आज)' : '');
            const statusTag = hasSaved
              ? '<span class="badge b-on">उपलब्ध</span>'
              : '<span class="badge b-info">आज का टेस्ट</span>';

            const rightAct = att
              ? `<div class="flex">
                  <span class="badge b-on">✅ अंक: ${att.score}${att.total ? '/' + att.total : ''}</span>
                  <button type="button" class="btn btn-green btn-sm" onclick="viewDailyResult('${skJs}','${dt}')">📊 View Result</button>
                  <button type="button" class="btn btn-amber btn-sm" onclick="reattemptDaily('${skJs}','${dt}')">🔁 Re-attempt</button>
                </div>`
              : `<div class="flex">
                  ${statusTag}
                  <button type="button" class="btn btn-blue btn-sm" onclick="startDaily('${skJs}','${dt}')">🚀 शुरू करें</button>
                </div>`;

            return `<div class="ps-test-row">
              <div class="flex" style="gap:8px;">
                <span class="ps-date-pill">📅 ${esc(dtLbl)}</span>
                <div>
                  <div style="font-weight:700;font-size:13.5px;color:#0f172a;">${esc(s.name)} — मिनी मॉक</div>
                  <div style="font-size:11.5px;color:#475569;">${esc(metaTxt)}</div>
                </div>
              </div>
              ${rightAct}
            </div>`;
          }).join('')
        : `<div class="alert a-info" style="margin:6px 0;">इस विषय का टेस्ट अभी उपलब्ध नहीं है।</div>`;

      return `<details class="ps-folder" name="miniSubFolders" ${isOpen ? 'open' : ''} ontoggle="if(this.open){v109OnFolderOpen('${skJs}');}">
        <summary>
          <div class="flex" style="gap:8px;">
            <span class="ps-folder-arrow">▶</span>
            <span style="font-size:15px;">📁 ${esc(s.name)}</span>
            <span style="font-size:12px;color:#475569;font-weight:600;">(${esc(metaTxt)})</span>
          </div>
          <div class="flex" style="gap:6px;">
            <span class="badge b-info">${dateList.length} टेस्ट</span>
            ${doneCnt ? `<span class="badge b-on">✅ ${doneCnt} पूर्ण</span>` : ''}
          </div>
        </summary>
        <div class="ps-folder-body">${rowsHtml}</div>
      </details>`;
    }).join('');

    grid.innerHTML = html;

    // Silent prefetch for today's bundle
    if (td) preDaily(b, p, td);
  };

  window.v109OnFolderOpen = function(subKey) {
    v109OpenSub = subKey;
    if (!PROF || !PUB) return;
    const b = PROF.Bharti, p = PROF.PostFolder;
    const meta = Array.isArray(PUB.allDailyMeta) ? PUB.allDailyMeta : [];
    const latest = meta.filter(m => m.b === b && m.p === p && m.s === subKey).map(m => m.d).sort((x, y) => String(y).localeCompare(String(x)))[0];
    if (latest) preDaily(b, p, latest);
  };

  // --- 2. DATE-AWARE startDaily, viewDailyResult, reattemptDaily ---
  window.startDaily = async function(subKey, dtOpt) {
    const dt = String(dtOpt || (DAILY && DAILY.dateKey) || (PUB && PUB.today) || '').slice(0, 10);
    const b = PROF.Bharti, p = PROF.PostFolder, k = `${dt}|${b}|${p}`;
    v109OpenSub = subKey;
    if (DAILY_MEM[k] && DAILY_MEM[k][subKey]) {
      openDailyHall(DAILY_MEM[k][subKey], subKey);
      return;
    }
    showLoader(true);
    try {
      const r = await rpc('getDailyMiniTest', subKey, dt, b, p);
      showLoader(false);
      if (!r || !r.ok) return alert(safeErr(r && r.error));
      if (!DAILY_MEM[k]) DAILY_MEM[k] = {};
      DAILY_MEM[k][subKey] = r;
      openDailyHall(r, subKey);
    } catch (e) {
      showLoader(false);
      alert('कृपया थोड़ी देर बाद प्रयास करें।');
    }
  };

  window.viewDailyResult = async function(subKey, dtOpt) {
    const dt = String(dtOpt || (DAILY && DAILY.dateKey) || (PUB && PUB.today) || '').slice(0, 10);
    const b = PROF.Bharti, p = PROF.PostFolder;
    const att = getDA()[dKey(dt, b, p, subKey)];
    if (!att) return alert('रिजल्ट नहीं मिला।');
    v109OpenSub = subKey;

    const k = `${dt}|${b}|${p}`;
    let data = (DAILY_MEM[k] && DAILY_MEM[k][subKey]) || null;
    if (!data) {
      showLoader(true);
      try {
        const r = await rpc('getDailyMiniTest', subKey, dt, b, p);
        showLoader(false);
        if (!r || !r.ok) return alert(safeErr(r && r.error));
        data = r;
        if (!DAILY_MEM[k]) DAILY_MEM[k] = {};
        DAILY_MEM[k][subKey] = r;
      } catch (e) { showLoader(false); return; }
    }
    const resp = att.responses || {};
    let c = 0, w = 0;
    data.questions.forEach((q, i) => {
      if (q.bonus === true) c++;
      else if (resp[i] != null && resp[i] !== '') { if (Number(resp[i]) === Number(q.ans)) c++; else w++; }
    });
    DAILY = {
      subject: subKey, subName: data.subjectName || subKey, dateKey: data.dateKey || dt,
      bharti: b, postFolder: p, questions: data.questions, qIdx: 0, responses: resp,
      objections: att.objections || {},
      summary: { correct: Object.keys(resp).length ? c : att.correct, wrong: Object.keys(resp).length ? w : att.wrong },
      secondsLeft: 0
    };
    $('dailyMenuCard').classList.add('hidden');
    $('dailyHallCard').classList.add('hidden');
    renderDailyResult();
  };

  window.reattemptDaily = function(subKey, dtOpt) {
    const dt = String(dtOpt || (DAILY && DAILY.dateKey) || (PUB && PUB.today) || '').slice(0, 10);
    if (confirm(`क्या आप ${fmtDateIN_(dt)} का यह मिनी मॉक दोबारा (Re-attempt) देना चाहते हैं?`)) {
      window.startDaily(subKey, dt);
    }
  };

  // Ensure Re-attempt button inside Daily Result card keeps exact dateKey
  const _v109OrigDailyRes = window.renderDailyResult;
  window.renderDailyResult = function() {
    if (typeof _v109OrigDailyRes === 'function') _v109OrigDailyRes();
    if (!DAILY) return;
    const card = $('dailyResultCard');
    if (!card) return;
    const reBtn = card.querySelector('button[onclick^="reattemptDaily("]');
    if (reBtn) {
      reBtn.setAttribute('onclick', `reattemptDaily('${escJs(DAILY.subject)}','${escJs(DAILY.dateKey)}')`);
    }
  };

  // --- 3. FULL CBT MOCK: FOLDER WITH DATE WRITTEN RIGHT IN FRONT OF EVERY MOCK ---
  window.renderFullMocksList = function() {
    injectFolderCss_();
    if (!PROF || !PUB) return;
    const b = PROF.Bharti, p = PROF.PostFolder, pat = getPat(b, p);
    const metaTxt = pat ? `${pat.totalQuestions} प्रश्न • ${pat.durationMinutes} मिनट` : 'फुल CBT मॉक';
    $('fullHeading').textContent = `💻 फुल CBT मॉक फोल्डर — ${p}`;

    const mks = (PUB.savedMocks || [])
      .filter(m => m.Bharti === b && m.PostFolder === p)
      .slice()
      .sort((a, b2) => String(b2.ExamDate || '').localeCompare(String(a.ExamDate || '')));

    if (!mks.length) {
      $('fullMocksList').innerHTML = `<div class="alert a-info">इस भर्ती के नए फुल मॉक टेस्ट जल्द ही उपलब्ध होंगे।</div>`;
      return;
    }

    preFull(mks[0].MockId);
    const fA = getFA();
    const doneCnt = mks.filter(m => !!fA[m.MockId]).length;

    const rowsHtml = mks.map(m => {
      const a = fA[m.MockId];
      const dtLbl = fmtDateIN_(m.ExamDate);
      const midJs = escJs(m.MockId);
      const rightAct = a
        ? `<div class="flex">
            <span class="badge b-on">✅ अंक: ${a.finalScore}</span>
            <button type="button" class="btn btn-green btn-sm" onclick="viewFullResult('${midJs}')">📊 View Result</button>
            <button type="button" class="btn btn-amber btn-sm" onclick="reattemptFull('${midJs}')">🔁 Re-attempt</button>
          </div>`
        : `<button type="button" class="btn btn-blue btn-sm" onclick="startFullMock('${midJs}',false)">🚀 शुरू करें</button>`;

      return `<div class="ps-test-row">
        <div class="flex" style="gap:8px;">
          <span class="ps-date-pill">📅 ${esc(dtLbl)}</span>
          <div>
            <div style="font-weight:700;font-size:13.5px;color:#0f172a;">${esc(m.Title)}</div>
            <div style="font-size:11.5px;color:#475569;">कोड: <b>${esc(m.MockId)}</b> • ${esc(metaTxt)}</div>
          </div>
        </div>
        ${rightAct}
      </div>`;
    }).join('');

    $('fullMocksList').innerHTML = `<details class="ps-folder" open>
      <summary>
        <div class="flex" style="gap:8px;">
          <span class="ps-folder-arrow">▶</span>
          <span style="font-size:15px;">📁 ${esc(p)} — फुल मॉक टेस्ट</span>
          <span style="font-size:12px;color:#475569;font-weight:600;">(${esc(metaTxt)})</span>
        </div>
        <div class="flex" style="gap:6px;">
          <span class="badge b-info">${mks.length} टेस्ट</span>
          ${doneCnt ? `<span class="badge b-on">✅ ${doneCnt} पूर्ण</span>` : ''}
        </div>
      </summary>
      <div class="ps-folder-body">${rowsHtml}</div>
    </details>`;
  };

  // Run immediately if student is already logged in
  if (typeof PROF !== 'undefined' && PROF && typeof PUB !== 'undefined' && PUB) {
    window.renderDailyCards();
    window.renderFullMocksList();
  }
})();
// =========================================================================
// v11.0 DRILL-DOWN FOLDER EXPLORER (STUDENT + ADMIN) + PENDING/COMPLETED FILTER
// Paste at the VERY BOTTOM of app.js -> Commit changes (No Code.gs/index.html edit needed)
// =========================================================================

(function() {
  let stuDailySub = '', stuDailyFilter = 'all';
  let stuFullOpen = false, stuFullFilter = 'all';
  let stuLastPostKey = '';
  let admDailyPostKey = '', admDailySubKey = '', admFullPostKey = '';

  const escJs = s => esc(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  function fmtDateIN_(iso) {
    const p = String(iso || '').slice(0, 10).split('-');
    return (p.length === 3 && p[0].length === 4) ? `${p[2]}-${p[1]}-${p[0]}` : String(iso || '');
  }

  function cmpDateDesc_(a, b) {
    const sa = String(a || '').slice(0, 10), sb = String(b || '').slice(0, 10);
    return sb > sa ? 1 : (sb < sa ? -1 : 0);
  }

  function syncPostReset_() {
    if (!PROF) return;
    const pk = `${PROF.Bharti}||${PROF.PostFolder}`;
    if (stuLastPostKey !== pk) {
      stuLastPostKey = pk;
      stuDailySub = '';
      stuDailyFilter = 'all';
      stuFullOpen = false;
      stuFullFilter = 'all';
    }
  }

  function injectV11Css_() {
    if ($('v11FolderCss')) return;
    const st = document.createElement('style');
    st.id = 'v11FolderCss';
    st.textContent =
      '.ps11-grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));}' +
      '.ps11-fcard{background:linear-gradient(145deg,#ffffff,#eff6ff);border:1.5px solid #bfdbfe;border-radius:12px;padding:14px;text-align:left;cursor:pointer;transition:transform .12s,box-shadow .12s,border-color .12s;display:flex;flex-direction:column;gap:7px;width:100%;}' +
      '.ps11-fcard:hover,.ps11-fcard:focus-visible{transform:translateY(-2px);border-color:#2563eb;box-shadow:0 6px 16px rgba(37,99,235,.14);outline:none;}' +
      '.ps11-fcard-top{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;}' +
      '.ps11-ficon{font-size:28px;line-height:1;}' +
      '.ps11-fname{font-size:15px;font-weight:800;color:#0f172a;line-height:1.3;}' +
      '.ps11-fmeta{font-size:12px;color:#475569;}' +
      '.ps11-fcta{font-size:12px;font-weight:700;color:#1d4ed8;margin-top:auto;padding-top:4px;}' +
      '.ps11-bar{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:9px 12px;margin-bottom:12px;}' +
      '.ps11-bc ol{display:flex;flex-wrap:wrap;align-items:center;list-style:none;margin:0;padding:0;gap:4px;font-size:13px;}' +
      '.ps11-bc li:not(:last-child)::after{content:"›";margin-left:6px;color:#64748b;font-weight:700;}' +
      '.ps11-bc-btn{background:none;border:none;color:#1d4ed8;font-weight:700;cursor:pointer;padding:2px 4px;font-size:13px;text-decoration:underline;}' +
      '.ps11-bc-cur{font-weight:800;color:#0f172a;}' +
      '.ps11-filters{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;}' +
      '.ps11-fbtn{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:99px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;}' +
      '.ps11-fbtn[aria-pressed="true"]{background:#1d4ed8;color:#fff;border-color:#1d4ed8;}' +
      '.ps11-fbtn.f-pend[aria-pressed="true"]{background:#b45309;border-color:#b45309;}' +
      '.ps11-fbtn.f-done[aria-pressed="true"]{background:#15803d;border-color:#15803d;}' +
      '.ps11-list{border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff;}' +
      '.ps11-row{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border-bottom:1px solid #e2e8f0;}' +
      '.ps11-row:last-child{border-bottom:none;}' +
      '.ps11-dpill{display:inline-flex;align-items:center;gap:4px;background:#e0e7ff;color:#1e3a8a;font-weight:800;font-size:12px;padding:4px 9px;border-radius:7px;white-space:nowrap;}';
    document.head.appendChild(st);
  }

  function hideDateDropdown_() {
    const sel = $('dl_date'); if (sel) sel.style.display = 'none';
    const ch = $('dailyDateChips'); if (ch) { ch.innerHTML = ''; ch.style.display = 'none'; }
  }

  function filterBarHtml_(cur, total, pend, done, fnName) {
    return `<div class="ps11-filters" role="group" aria-label="टेस्ट फ़िल्टर">
      <button type="button" class="ps11-fbtn" aria-pressed="${cur === 'all' ? 'true' : 'false'}" onclick="${fnName}('all')">📋 सभी (${total})</button>
      <button type="button" class="ps11-fbtn f-pend" aria-pressed="${cur === 'pending' ? 'true' : 'false'}" onclick="${fnName}('pending')">⏳ Pending (${pend})</button>
      <button type="button" class="ps11-fbtn f-done" aria-pressed="${cur === 'completed' ? 'true' : 'false'}" onclick="${fnName}('completed')">✅ Completed (${done})</button>
    </div>`;
  }

  function breadcrumbHtml_(backFn, items) {
    const lis = items.map((it, idx) => (idx === items.length - 1)
      ? `<li aria-current="page"><span class="ps11-bc-cur">${esc(it.label)}</span></li>`
      : `<li><button type="button" class="ps11-bc-btn" onclick="${it.onclick}">${esc(it.label)}</button></li>`
    ).join('');
    return `<div class="ps11-bar"><div class="flex" style="gap:8px;"><button type="button" class="btn btn-out btn-sm" onclick="${backFn}">⬅️ वापस</button><nav aria-label="Breadcrumb" class="ps11-bc"><ol>${lis}</ol></nav></div></div>`;
  }

  // --- 1. STUDENT DAILY MINI MOCK: DRILL-DOWN SUBJECT FOLDERS + FILTER ---

  window.renderDailyDateDropdown = function() { hideDateDropdown_(); };

  window.v11OpenDailyFolder = function(subKey) {
    stuDailySub = subKey;
    stuDailyFilter = 'all';
    window.renderDailyCards();
    if (PROF && PUB) {
      const meta = Array.isArray(PUB.allDailyMeta) ? PUB.allDailyMeta : [];
      const latest = meta
        .filter(m => m.b === PROF.Bharti && m.p === PROF.PostFolder && m.s === subKey)
        .map(m => m.d).sort(cmpDateDesc_)[0];
      if (latest) preDaily(PROF.Bharti, PROF.PostFolder, latest);
    }
  };

  window.v11CloseDailyFolder = function() { stuDailySub = ''; stuDailyFilter = 'all'; window.renderDailyCards(); };
  window.v11SetDailyFilter = function(f) { stuDailyFilter = (f === 'pending' || f === 'completed') ? f : 'all'; window.renderDailyCards(); };

  window.renderDailyCards = function() {
    injectV11Css_();
    hideDateDropdown_();
    if (!PROF || !PUB) return;
    syncPostReset_();

    const b = PROF.Bharti, p = PROF.PostFolder, td = PUB.today || '', pat = getPat(b, p);
    const grid = $('dailyCardsGrid');
    if (!grid) return;
    grid.classList.remove('g3', 'g2');
    grid.style.display = 'block';

    const subs = getSubsFor(b, p, '');
    if (!subs.length) {
      $('dailyHeading').textContent = `⚡ दैनिक मिनी मॉक — ${p}`;
      grid.innerHTML = `<div class="alert a-info">इस भर्ती के नए टेस्ट जल्द ही उपलब्ध होंगे।</div>`;
      return;
    }

    const meta = Array.isArray(PUB.allDailyMeta) ? PUB.allDailyMeta : [], atts = getDA();
    const getSubItems = sub => {
      const savedSet = {};
      meta.forEach(m => { if (m.b === b && m.p === p && m.s === sub.key && m.d) savedSet[m.d] = true; });
      const dates = Object.keys(savedSet);
      if (td && pat && !savedSet[td]) dates.push(td);
      dates.sort(cmpDateDesc_);
      return dates.map(dt => ({ dt, hasSaved: !!savedSet[dt], isTd: dt === td, att: atts[dKey(dt, b, p, sub.key)] || null }));
    };

    const activeSub = stuDailySub ? subs.find(s => s.key === stuDailySub) : null;
    if (!activeSub) {
      // LEVEL 1: SUBJECT FOLDER CARDS
      stuDailySub = '';
      $('dailyHeading').textContent = `⚡ दैनिक मिनी मॉक — ${p} (विषय फ़ोल्डर चुनें)`;
      const cards = subs.map(s => {
        const items = getSubItems(s), done = items.filter(x => !!x.att).length, pend = items.length - done;
        const metaTxt = (s.miniCount && s.miniMinutes) ? `${s.miniCount} प्रश्न • ${s.miniMinutes} मिनट` : 'दैनिक मिनी मॉक';
        return `<button type="button" class="ps11-fcard" onclick="v11OpenDailyFolder('${escJs(s.key)}')">
          <div class="ps11-fcard-top"><span class="ps11-ficon">📁</span><span class="badge b-info">${items.length} टेस्ट</span></div>
          <div class="ps11-fname">${esc(s.name)}</div>
          <div class="ps11-fmeta">${esc(metaTxt)}</div>
          <div class="flex" style="gap:5px;"><span class="badge b-warn">⏳ ${pend} Pending</span><span class="badge b-on">✅ ${done} पूर्ण</span></div>
          <div class="ps11-fcta">फ़ोल्डर खोलें →</div>
        </button>`;
      }).join('');
      grid.innerHTML = `<div class="ps11-grid">${cards}</div>`;
      if (td) preDaily(b, p, td);
      return;
    }

    // LEVEL 2: INSIDE SUBJECT FOLDER (BREADCRUMB + PENDING/COMPLETED FILTER + DATE-WISE ROWS)
    $('dailyHeading').textContent = `📁 ${activeSub.name} — ${p}`;
    const allItems = getSubItems(activeSub), doneCnt = allItems.filter(x => !!x.att).length, pendCnt = allItems.length - doneCnt;
    const shown = allItems.filter(x => stuDailyFilter === 'pending' ? !x.att : (stuDailyFilter === 'completed' ? !!x.att : true));
    const metaTxt = (activeSub.miniCount && activeSub.miniMinutes) ? `${activeSub.miniCount} प्रश्न • ${activeSub.miniMinutes} मिनट` : 'दैनिक मिनी मॉक';
    const skJs = escJs(activeSub.key);

    const bc = breadcrumbHtml_('v11CloseDailyFolder()', [
      { label: `${p} (सभी विषय)`, onclick: 'v11CloseDailyFolder()' },
      { label: `📁 ${activeSub.name}` }
    ]);
    const fBar = filterBarHtml_(stuDailyFilter, allItems.length, pendCnt, doneCnt, 'v11SetDailyFilter');

    let listHtml = '';
    if (!shown.length) {
      const emptyTxt = stuDailyFilter === 'pending'
        ? 'बढ़िया! इस फ़ोल्डर में कोई Pending टेस्ट बाकी नहीं है।'
        : (stuDailyFilter === 'completed' ? 'इस फ़ोल्डर में अभी कोई Completed टेस्ट नहीं है।' : 'इस विषय का टेस्ट अभी उपलब्ध नहीं है।');
      listHtml = `<div class="alert a-info">${emptyTxt}${stuDailyFilter !== 'all' ? ` <button type="button" class="btn btn-out btn-sm" style="margin-left:6px;" onclick="v11SetDailyFilter('all')">सभी देखें</button>` : ''}</div>`;
    } else {
      listHtml = `<div class="ps11-list">` + shown.map(it => {
        const dtLbl = fmtDateIN_(it.dt) + (it.isTd ? ' (आज)' : '');
        const act = it.att
          ? `<div class="flex"><span class="badge b-on">✅ अंक: ${it.att.score}${it.att.total ? '/' + it.att.total : ''}</span><button type="button" class="btn btn-green btn-sm" onclick="viewDailyResult('${skJs}','${it.dt}')">📊 View Result</button><button type="button" class="btn btn-amber btn-sm" onclick="reattemptDaily('${skJs}','${it.dt}')">🔁 Re-attempt</button></div>`
          : `<div class="flex"><span class="badge b-warn">⏳ Pending</span><button type="button" class="btn btn-blue btn-sm" onclick="startDaily('${skJs}','${it.dt}')">🚀 शुरू करें</button></div>`;
        return `<div class="ps11-row"><div class="flex" style="gap:8px;"><span class="ps11-dpill">📅 ${esc(dtLbl)}</span><div><div style="font-weight:700;font-size:13.5px;color:#0f172a;">${esc(activeSub.name)} — मिनी मॉक</div><div style="font-size:11.5px;color:#475569;">${esc(metaTxt)}</div></div></div>${act}</div>`;
      }).join('') + `</div>`;
    }

    grid.innerHTML = bc + fBar + listHtml;
    if (td) preDaily(b, p, td);
  };

  window.startDaily = async function(subKey, dtOpt) {
    const dt = String(dtOpt || (DAILY && DAILY.dateKey) || (PUB && PUB.today) || '').slice(0, 10);
    const b = PROF.Bharti, p = PROF.PostFolder, k = `${dt}|${b}|${p}`;
    stuDailySub = subKey;
    if (DAILY_MEM[k] && DAILY_MEM[k][subKey]) { openDailyHall(DAILY_MEM[k][subKey], subKey); return; }
    showLoader(true);
    try {
      const r = await rpc('getDailyMiniTest', subKey, dt, b, p); showLoader(false);
      if (!r || !r.ok) return alert(safeErr(r && r.error));
      if (!DAILY_MEM[k]) DAILY_MEM[k] = {}; DAILY_MEM[k][subKey] = r; openDailyHall(r, subKey);
    } catch (e) { showLoader(false); alert('कृपया थोड़ी देर बाद प्रयास करें।'); }
  };

  window.viewDailyResult = async function(subKey, dtOpt) {
    const dt = String(dtOpt || (DAILY && DAILY.dateKey) || (PUB && PUB.today) || '').slice(0, 10);
    const b = PROF.Bharti, p = PROF.PostFolder, att = getDA()[dKey(dt, b, p, subKey)];
    if (!att) return alert('रिजल्ट नहीं मिला।');
    stuDailySub = subKey;
    const k = `${dt}|${b}|${p}`; let data = (DAILY_MEM[k] && DAILY_MEM[k][subKey]) || null;
    if (!data) {
      showLoader(true);
      try {
        const r = await rpc('getDailyMiniTest', subKey, dt, b, p); showLoader(false);
        if (!r || !r.ok) return alert(safeErr(r && r.error));
        data = r; if (!DAILY_MEM[k]) DAILY_MEM[k] = {}; DAILY_MEM[k][subKey] = r;
      } catch (e) { showLoader(false); return; }
    }
    const resp = att.responses || {}; let c = 0, w = 0;
    data.questions.forEach((q, i) => { if (q.bonus === true) c++; else if (resp[i] != null && resp[i] !== '') { if (Number(resp[i]) === Number(q.ans)) c++; else w++; } });
    DAILY = {
      subject: subKey, subName: data.subjectName || subKey, dateKey: data.dateKey || dt,
      bharti: b, postFolder: p, questions: data.questions, qIdx: 0, responses: resp, objections: att.objections || {},
      summary: { correct: Object.keys(resp).length ? c : att.correct, wrong: Object.keys(resp).length ? w : att.wrong }, secondsLeft: 0
    };
    $('dailyMenuCard').classList.add('hidden'); $('dailyHallCard').classList.add('hidden'); renderDailyResult();
  };

  window.reattemptDaily = function(subKey, dtOpt) {
    const dt = String(dtOpt || (DAILY && DAILY.dateKey) || (PUB && PUB.today) || '').slice(0, 10);
    if (confirm(`क्या आप ${fmtDateIN_(dt)} का यह मिनी मॉक दोबारा (Re-attempt) देना चाहते हैं?`)) window.startDaily(subKey, dt);
  };

  const _v11OrigDailyRes = window.renderDailyResult;
  window.renderDailyResult = function() {
    if (typeof _v11OrigDailyRes === 'function') _v11OrigDailyRes();
    if (!DAILY) return;
    const reBtn = $('dailyResultCard') && $('dailyResultCard').querySelector('button[onclick^="reattemptDaily("]');
    if (reBtn) reBtn.setAttribute('onclick', `reattemptDaily('${escJs(DAILY.subject)}','${escJs(DAILY.dateKey)}')`);
  };

  // --- 2. STUDENT FULL CBT MOCK: DRILL-DOWN FOLDER + PENDING/COMPLETED FILTER ---

  window.v11OpenFullFolder = function() { stuFullOpen = true; stuFullFilter = 'all'; window.renderFullMocksList(); };
  window.v11CloseFullFolder = function() { stuFullOpen = false; stuFullFilter = 'all'; window.renderFullMocksList(); };
  window.v11SetFullFilter = function(f) { stuFullFilter = (f === 'pending' || f === 'completed') ? f : 'all'; window.renderFullMocksList(); };

  window.renderFullMocksList = function() {
    injectV11Css_();
    if (!PROF || !PUB) return;
    syncPostReset_();

    const b = PROF.Bharti, p = PROF.PostFolder, pat = getPat(b, p);
    const metaTxt = pat ? `${pat.totalQuestions} प्रश्न • ${pat.durationMinutes} मिनट` : 'फुल CBT मॉक';
    const box = $('fullMocksList');
    if (!box) return;

    const mks = (PUB.savedMocks || []).filter(m => m.Bharti === b && m.PostFolder === p).slice().sort((x, y) => cmpDateDesc_(x.ExamDate, y.ExamDate));
    if (!mks.length) {
      $('fullHeading').textContent = `💻 फुल CBT मॉक — ${p}`;
      box.innerHTML = `<div class="alert a-info">इस भर्ती के नए फुल मॉक टेस्ट जल्द ही उपलब्ध होंगे।</div>`;
      return;
    }

    preFull(mks[0].MockId);
    const fA = getFA(), doneCnt = mks.filter(m => !!fA[m.MockId]).length, pendCnt = mks.length - doneCnt;

    if (!stuFullOpen) {
      $('fullHeading').textContent = `💻 फुल CBT मॉक — ${p} (फ़ोल्डर खोलें)`;
      box.innerHTML = `<div class="ps11-grid"><button type="button" class="ps11-fcard" onclick="v11OpenFullFolder()">
        <div class="ps11-fcard-top"><span class="ps11-ficon">📁</span><span class="badge b-info">${mks.length} फुल मॉक</span></div>
        <div class="ps11-fname">${esc(p)} — फुल मॉक टेस्ट</div>
        <div class="ps11-fmeta">${esc(metaTxt)} • नवीनतम: ${esc(fmtDateIN_(mks[0].ExamDate))}</div>
        <div class="flex" style="gap:5px;"><span class="badge b-warn">⏳ ${pendCnt} Pending</span><span class="badge b-on">✅ ${doneCnt} पूर्ण</span></div>
        <div class="ps11-fcta">फ़ोल्डर खोलें →</div>
      </button></div>`;
      return;
    }

    $('fullHeading').textContent = `📁 ${p} — फुल CBT मॉक टेस्ट`;
    const shown = mks.filter(m => stuFullFilter === 'pending' ? !fA[m.MockId] : (stuFullFilter === 'completed' ? !!fA[m.MockId] : true));
    const bc = breadcrumbHtml_('v11CloseFullFolder()', [
      { label: 'फुल मॉक फ़ोल्डर', onclick: 'v11CloseFullFolder()' },
      { label: `📁 ${p}` }
    ]);
    const fBar = filterBarHtml_(stuFullFilter, mks.length, pendCnt, doneCnt, 'v11SetFullFilter');

    let listHtml = '';
    if (!shown.length) {
      const emptyTxt = stuFullFilter === 'pending' ? 'बढ़िया! इस फ़ोल्डर में कोई Pending फुल मॉक बाकी नहीं है।' : 'आपने अभी तक कोई फुल मॉक पूरा नहीं किया है।';
      listHtml = `<div class="alert a-info">${emptyTxt} <button type="button" class="btn btn-out btn-sm" style="margin-left:6px;" onclick="v11SetFullFilter('all')">सभी देखें</button></div>`;
    } else {
      listHtml = `<div class="ps11-list">` + shown.map(m => {
        const a = fA[m.MockId], midJs = escJs(m.MockId);
        const act = a
          ? `<div class="flex"><span class="badge b-on">✅ अंक: ${a.finalScore}</span><button type="button" class="btn btn-green btn-sm" onclick="viewFullResult('${midJs}')">📊 View Result</button><button type="button" class="btn btn-amber btn-sm" onclick="reattemptFull('${midJs}')">🔁 Re-attempt</button></div>`
          : `<div class="flex"><span class="badge b-warn">⏳ Pending</span><button type="button" class="btn btn-blue btn-sm" onclick="startFullMock('${midJs}',false)">🚀 शुरू करें</button></div>`;
        return `<div class="ps11-row"><div class="flex" style="gap:8px;"><span class="ps11-dpill">📅 ${esc(fmtDateIN_(m.ExamDate))}</span><div><div style="font-weight:700;font-size:13.5px;color:#0f172a;">${esc(m.Title)}</div><div style="font-size:11.5px;color:#475569;">कोड: <b>${esc(m.MockId)}</b> • ${esc(metaTxt)}</div></div></div>${act}</div>`;
      }).join('') + `</div>`;
    }
    box.innerHTML = bc + fBar + listHtml;
  };

  // --- 3. ADMIN PORTAL: DRILL-DOWN FOLDERS (POST -> SUBJECT -> DATE-WISE MOCKS) ---

  window.v11AdmDailyGo = function(postKey, subKey) { admDailyPostKey = postKey || ''; admDailySubKey = subKey || ''; renderAdminFolders_(); };
  window.v11AdmFullGo = function(postKey) { admFullPostKey = postKey || ''; renderAdminFolders_(); };

  window.v11AdmDelDailyExact = async function(dt, sub, b, p) {
    if (!confirm(`क्या आप ${fmtDateIN_(dt)} का यह मिनी मॉक डिलीट करना चाहते हैं?`)) return;
    const r = await admCall('मिनी मॉक हटाया जा रहा है...', 'adminDeleteDailyMock', ADM_PASS, dt, sub, b, p);
    if (r && r.ok) refreshAdminData();
  };

  function renderAdminFolders_() {
    injectV11Css_();
    if (!ADM_DATA) return;
    const cfg = ADM_DATA.bhartiConfig || {};

    // A) ADMIN DAILY MINI MOCKS: Level 1 (Post) -> Level 2 (Subject) -> Level 3 (Date-wise List)
    const dBox = $('admDailyBanksTable');
    if (dBox) {
      const banks = Array.isArray(ADM_DATA.dailyBanks) ? ADM_DATA.dailyBanks : [];
      if (!banks.length) {
        dBox.innerHTML = '<div class="alert a-info">कोई दैनिक मिनी मॉक नहीं है।</div>';
      } else {
        const byPost = {};
        banks.forEach(bk => {
          const b = bk.Bharti || 'OTHER', p = bk.PostFolder || b, pk = `${b}||${p}`;
          if (!byPost[pk]) byPost[pk] = { b, p, bLbl: (cfg[b] && cfg[b].label) || b, subs: {}, total: 0 };
          const sk = bk.Subject || 'general';
          if (!byPost[pk].subs[sk]) byPost[pk].subs[sk] = { key: sk, name: bk.SubjectName || sk, rows: [] };
          byPost[pk].subs[sk].rows.push(bk);
          byPost[pk].total++;
        });
        if (admDailyPostKey && !byPost[admDailyPostKey]) { admDailyPostKey = ''; admDailySubKey = ''; }
        if (admDailyPostKey && admDailySubKey && !byPost[admDailyPostKey].subs[admDailySubKey]) admDailySubKey = '';

        if (!admDailyPostKey) {
          const cards = Object.keys(byPost).sort().map(pk => {
            const g = byPost[pk], sc = Object.keys(g.subs).length;
            return `<button type="button" class="ps11-fcard" onclick="v11AdmDailyGo('${escJs(pk)}','')">
              <div class="ps11-fcard-top"><span class="ps11-ficon">📁</span><span class="badge b-info">${g.total} मिनी मॉक</span></div>
              <div class="ps11-fname">${esc(g.p)}</div>
              <div class="ps11-fmeta">${esc(g.bLbl)} • ${sc} विषय फ़ोल्डर</div>
              <div class="ps11-fcta">विषय फ़ोल्डर खोलें →</div>
            </button>`;
          }).join('');
          dBox.innerHTML = `<div class="ps11-grid">${cards}</div>`;
        } else if (!admDailySubKey) {
          const g = byPost[admDailyPostKey];
          const bc = breadcrumbHtml_("v11AdmDailyGo('','')", [
            { label: 'सभी भर्तियाँ', onclick: "v11AdmDailyGo('','')" },
            { label: `📁 ${g.p}` }
          ]);
          const cards = Object.keys(g.subs).map(sk => {
            const s = g.subs[sk]; s.rows.sort((x, y) => cmpDateDesc_(x.DateKey, y.DateKey));
            const latest = s.rows.length ? fmtDateIN_(s.rows[0].DateKey) : '-';
            return `<button type="button" class="ps11-fcard" onclick="v11AdmDailyGo('${escJs(admDailyPostKey)}','${escJs(sk)}')">
              <div class="ps11-fcard-top"><span class="ps11-ficon">📁</span><span class="badge b-on">${s.rows.length} टेस्ट</span></div>
              <div class="ps11-fname">${esc(s.name)}</div>
              <div class="ps11-fmeta">नवीनतम तिथि: ${esc(latest)}</div>
              <div class="ps11-fcta">टेस्ट देखें →</div>
            </button>`;
          }).join('');
          dBox.innerHTML = bc + `<div class="ps11-grid">${cards}</div>`;
        } else {
          const g = byPost[admDailyPostKey], s = g.subs[admDailySubKey];
          s.rows.sort((x, y) => cmpDateDesc_(x.DateKey, y.DateKey));
          const bc = breadcrumbHtml_(`v11AdmDailyGo('${escJs(admDailyPostKey)}','')`, [
            { label: 'सभी भर्तियाँ', onclick: "v11AdmDailyGo('','')" },
            { label: g.p, onclick: `v11AdmDailyGo('${escJs(admDailyPostKey)}','')` },
            { label: `📁 ${s.name}` }
          ]);
          const rows = s.rows.map(r => `<div class="ps11-row"><div class="flex" style="gap:8px;"><span class="ps11-dpill">📅 ${esc(fmtDateIN_(r.DateKey))}</span><div><div style="font-weight:700;font-size:13.5px;color:#0f172a;">${esc(s.name)} — मिनी मॉक</div><div style="font-size:11.5px;color:#475569;">बनाया गया: ${esc(r.CreatedAt || '-')}</div></div></div><button type="button" class="btn btn-red btn-sm" onclick="v11AdmDelDailyExact('${escJs(r.DateKey)}','${escJs(r.Subject)}','${escJs(r.Bharti)}','${escJs(r.PostFolder)}')">🗑️ डिलीट</button></div>`).join('');
          dBox.innerHTML = bc + `<div class="ps11-list">${rows}</div>`;
        }
      }
    }

    // B) ADMIN FULL MOCKS: Level 1 (Post) -> Level 2 (Date-wise List)
    const fBox = $('admFullMocksTable');
    if (fBox) {
      const mks = Array.isArray(ADM_DATA.mocks) ? ADM_DATA.mocks : [];
      if (!mks.length) {
        fBox.innerHTML = '<div class="alert a-info">कोई फुल मॉक नहीं है।</div>';
      } else {
        const byPost = {};
        mks.forEach(m => {
          const b = m.Bharti || 'OTHER', p = m.PostFolder || b, pk = `${b}||${p}`;
          if (!byPost[pk]) byPost[pk] = { b, p, bLbl: (cfg[b] && cfg[b].label) || b, rows: [] };
          byPost[pk].rows.push(m);
        });
        if (admFullPostKey && !byPost[admFullPostKey]) admFullPostKey = '';

        if (!admFullPostKey) {
          const cards = Object.keys(byPost).sort().map(pk => {
            const g = byPost[pk]; g.rows.sort((x, y) => cmpDateDesc_(x.ExamDate, y.ExamDate));
            return `<button type="button" class="ps11-fcard" onclick="v11AdmFullGo('${escJs(pk)}')">
              <div class="ps11-fcard-top"><span class="ps11-ficon">📁</span><span class="badge b-info">${g.rows.length} फुल मॉक</span></div>
              <div class="ps11-fname">${esc(g.p)}</div>
              <div class="ps11-fmeta">${esc(g.bLbl)} • नवीनतम: ${esc(fmtDateIN_(g.rows[0].ExamDate))}</div>
              <div class="ps11-fcta">फ़ोल्डर खोलें →</div>
            </button>`;
          }).join('');
          fBox.innerHTML = `<div class="ps11-grid">${cards}</div>`;
        } else {
          const g = byPost[admFullPostKey]; g.rows.sort((x, y) => cmpDateDesc_(x.ExamDate, y.ExamDate));
          const bc = breadcrumbHtml_("v11AdmFullGo('')", [
            { label: 'सभी भर्तियाँ', onclick: "v11AdmFullGo('')" },
            { label: `📁 ${g.p}` }
          ]);
          const rows = g.rows.map(m => `<div class="ps11-row"><div class="flex" style="gap:8px;"><span class="ps11-dpill">📅 ${esc(fmtDateIN_(m.ExamDate))}</span><div><div style="font-weight:700;font-size:13.5px;color:#0f172a;">${esc(m.Title)}</div><div style="font-size:11.5px;color:#475569;">कोड: <b>${esc(m.MockId)}</b></div></div></div><button type="button" class="btn btn-red btn-sm" onclick="admDelFull('${escJs(m.MockId)}')">🗑️ डिलीट</button></div>`).join('');
          fBox.innerHTML = bc + `<div class="ps11-list">${rows}</div>`;
        }
      }
    }
  }

  const _v11OrigRenderAdmin = window.renderAdminDashboard;
  window.renderAdminDashboard = function() {
    if (typeof _v11OrigRenderAdmin === 'function') _v11OrigRenderAdmin();
    renderAdminFolders_();
  };

  if (typeof PROF !== 'undefined' && PROF && typeof PUB !== 'undefined' && PUB) {
    window.renderDailyCards();
    window.renderFullMocksList();
  }
  if (typeof ADM_DATA !== 'undefined' && ADM_DATA) {
    renderAdminFolders_();
  }
})();
// =========================================================================
// v12.0 RESULT ANALYTICS: SCORE & RANK PIE CHARTS + RIGHT/WRONG SPLIT VIEW
// + SUBJECT-WISE BREAKDOWN + ALL 4 OPTIONS + ON-CLICK SOLUTION TOGGLE
// Paste at the VERY BOTTOM of app.js -> Commit changes (No index.html edit needed)
// =========================================================================

(function() {
  let dViewMode = 'split';
  let fViewMode = 'split';
  let fSubFilter = 'ALL';
  let solCounter = 0;

  const escJs = s => esc(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  function getLangMode_() {
    try {
      const v = localStorage.getItem('ps10_exam_lang');
      if (v === 'hi' || v === 'en' || v === 'both') return v;
    } catch (e) {}
    return 'both';
  }

  function v12QHtml_(qObj) {
    if (!qObj) return '';
    const m = getLangMode_(), hi = esc(qObj.q || ''), en = (qObj.q_en && String(qObj.q_en).trim()) ? esc(qObj.q_en) : '';
    if (m === 'hi' || !en) return '<div>' + hi + '</div>';
    if (m === 'en') return '<div>' + en + '</div>';
    return '<div>' + hi + '</div><div style="font-weight:500;font-size:13px;color:#334155;margin-top:3px;">' + en + '</div>';
  }

  function v12OptHtml_(qObj, idx) {
    if (!qObj || !Array.isArray(qObj.o)) return '-';
    const m = getLangMode_(), hi = String(qObj.o[idx] || '').trim();
    const en = (Array.isArray(qObj.o_en) && qObj.o_en[idx]) ? String(qObj.o_en[idx]).trim() : '';
    if (m === 'hi' || !en) return '<span>' + esc(hi) + '</span>';
    if (m === 'en') return '<span>' + esc(en) + '</span>';
    if (en === hi) return '<span>' + esc(hi) + '</span>';
    return '<span>' + esc(hi) + '<div style="font-size:12px;color:#475569;font-weight:400;margin-top:1px;">' + esc(en) + '</div></span>';
  }

  function injectV12Css_() {
    if ($('v12ResCss')) return;
    const st = document.createElement('style');
    st.id = 'v12ResCss';
    st.textContent =
      '.ps12-dash{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(265px,1fr));align-items:center;background:linear-gradient(135deg,#f8fafc,#eff6ff);border:1px solid #bfdbfe;border-radius:12px;padding:14px;margin:10px 0 14px;}' +
      '.ps12-pie-wrap{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;}' +
      '.ps12-svg-box{position:relative;width:148px;height:148px;flex-shrink:0;}' +
      '.ps12-svg-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;pointer-events:none;padding:10px;}' +
      '.ps12-legend{display:flex;flex-direction:column;gap:6px;font-size:13px;min-width:128px;}' +
      '.ps12-leg-row{display:flex;align-items:center;justify-content:space-between;gap:8px;}' +
      '.ps12-dot{width:11px;height:11px;border-radius:3px;display:inline-block;margin-right:6px;}' +
      '.ps12-kpi-grid{display:grid;grid-template-columns:repeat(2,minmax(115px,1fr));gap:8px;}' +
      '.ps12-kpi{background:#fff;border:1px solid #dbeafe;border-radius:10px;padding:9px;text-align:center;}' +
      '.ps12-kpi small{display:block;font-size:11px;color:#475569;font-weight:700;}' +
      '.ps12-kpi b{display:block;font-size:17px;color:#0f172a;margin-top:2px;}' +
      '.ps12-kpi.kpi-rank{background:linear-gradient(135deg,#fef3c7,#fffbeb);border-color:#fcd34d;}' +
      '.ps12-kpi.kpi-score{background:linear-gradient(135deg,#dcfce7,#f0fdf4);border-color:#86efac;}' +
      '.ps12-sub-bar,.ps12-mode-bar{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0;align-items:center;}' +
      '.ps12-pill{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:99px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;}' +
      '.ps12-pill[aria-pressed="true"]{background:#1d4ed8;color:#fff;border-color:#1d4ed8;}' +
      '.ps12-pill.p-ok[aria-pressed="true"]{background:#15803d;border-color:#15803d;}' +
      '.ps12-pill.p-bad[aria-pressed="true"]{background:#b91c1c;border-color:#b91c1c;}' +
      '.ps12-pill.p-skp[aria-pressed="true"]{background:#475569;border-color:#475569;}' +
      '.ps12-split{display:grid;grid-template-columns:1fr 1fr;gap:14px;align-items:start;}' +
      '@media(max-width:860px){.ps12-split{grid-template-columns:1fr;}}' +
      '.ps12-col{border-radius:12px;padding:10px;border:1.5px solid #e2e8f0;background:#fff;}' +
      '.ps12-col-ok{border-color:#86efac;background:#f0fdf4;}' +
      '.ps12-col-bad{border-color:#fecaca;background:#fef2f2;}' +
      '.ps12-col-hdr{font-size:14px;font-weight:800;padding:7px 10px;border-radius:8px;margin-bottom:9px;display:flex;justify-content:space-between;align-items:center;}' +
      '.ps12-col-ok .ps12-col-hdr{background:#dcfce7;color:#166534;}' +
      '.ps12-col-bad .ps12-col-hdr{background:#fee2e2;color:#991b1b;}' +
      '.ps12-qcard{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:10px;}' +
      '.ps12-qcard.q-ok{border-left:4px solid #16a34a;}' +
      '.ps12-qcard.q-bad{border-left:4px solid #dc2626;}' +
      '.ps12-qcard.q-skp{border-left:4px solid #64748b;}' +
      '.ps12-opts{display:grid;gap:6px;margin:8px 0;}' +
      '.ps12-opt{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:7px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;font-size:13px;}' +
      '.ps12-opt-l{display:flex;align-items:flex-start;gap:7px;}' +
      '.ps12-opt.opt-correct{background:#dcfce7;border-color:#16a34a;color:#14532d;font-weight:700;}' +
      '.ps12-opt.opt-wrong{background:#fee2e2;border-color:#dc2626;color:#7f1d1d;font-weight:700;}' +
      '.ps12-sol-box{margin-top:8px;padding:9px 11px;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;font-size:12.5px;color:#1e293b;line-height:1.55;}' +
      '.ps12-bar-bg{height:8px;background:#e2e8f0;border-radius:99px;overflow:hidden;display:flex;min-width:90px;}';
    document.head.appendChild(st);
  }

  function langBarHtml_() {
    if (typeof setExamLanguage !== 'function') return '';
    const m = getLangMode_();
    return '<div class="v105-lang-wrap"><div class="between no-print v105-lang-bar" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;margin:0 0 8px;">' +
      '<span style="font-size:12px;font-weight:700;color:#334155;">🌐 भाषा (Language):</span>' +
      '<div class="flex" style="gap:5px;">' +
      '<button type="button" class="btn btn-sm ' + (m === 'both' ? 'btn-blue' : 'btn-out') + '" onclick="setExamLanguage(\'both\')">दोनों (HI + EN)</button>' +
      '<button type="button" class="btn btn-sm ' + (m === 'hi' ? 'btn-blue' : 'btn-out') + '" onclick="setExamLanguage(\'hi\')">केवल हिंदी</button>' +
      '<button type="button" class="btn btn-sm ' + (m === 'en' ? 'btn-blue' : 'btn-out') + '" onclick="setExamLanguage(\'en\')">Only English</button>' +
      '</div></div></div>';
  }

  // --- 1. ACCESSIBLE, PRINT-SAFE SVG PIE CHARTS (SCORE PIE + RANK/PERCENTILE RING) ---
  function buildAnalyticsChartsHtml_(correct, wrong, skipped, scoreVal, maxScore, rankInfo, negMarks) {
    const c = Math.max(0, Number(correct) || 0);
    const w = Math.max(0, Number(wrong) || 0);
    const u = Math.max(0, Number(skipped) || 0);
    const tot = Math.max(1, c + w + u);
    const r = 54, circ = 2 * Math.PI * r;

    const lenC = (c / tot) * circ;
    const lenW = (w / tot) * circ;
    const lenU = Math.max(0, circ - lenC - lenW);
    const pctC = Math.round((c / tot) * 100);
    const pctW = Math.round((w / tot) * 100);
    const pctU = Math.max(0, 100 - pctC - pctW);
    const acc = (c + w) > 0 ? Math.round((c / (c + w)) * 100) : 0;

    const hasRk = !!(rankInfo && rankInfo.rank);
    const rkTxt = hasRk ? ('#' + rankInfo.rank + ' / ' + rankInfo.totalStudents) : 'लोड हो रहा...';
    const pctNum = hasRk ? Math.max(0, Math.min(100, Number(rankInfo.percentile || 0))) : 0;
    const pctLen = (pctNum / 100) * circ;
    const pctileTxt = hasRk ? (pctNum + '%ile') : '—';
    const topTxt = (hasRk && rankInfo.topScore !== undefined) ? String(rankInfo.topScore) : '—';

    const segC = lenC > 0 ? '<circle cx="74" cy="74" r="' + r + '" fill="none" stroke="#16a34a" stroke-width="20" stroke-dasharray="' + lenC.toFixed(2) + ' ' + circ.toFixed(2) + '" stroke-dashoffset="0" transform="rotate(-90 74 74)"></circle>' : '';
    const segW = lenW > 0 ? '<circle cx="74" cy="74" r="' + r + '" fill="none" stroke="#dc2626" stroke-width="20" stroke-dasharray="' + lenW.toFixed(2) + ' ' + circ.toFixed(2) + '" stroke-dashoffset="' + (-lenC).toFixed(2) + '" transform="rotate(-90 74 74)"></circle>' : '';
    const segU = lenU > 0 ? '<circle cx="74" cy="74" r="' + r + '" fill="none" stroke="#94a3b8" stroke-width="20" stroke-dasharray="' + lenU.toFixed(2) + ' ' + circ.toFixed(2) + '" stroke-dashoffset="' + (-(lenC + lenW)).toFixed(2) + '" transform="rotate(-90 74 74)"></circle>' : '';
    const negRow = negMarks ? '<div class="ps12-leg-row" style="color:#b91c1c;border-top:1px dashed #cbd5e1;padding-top:4px;"><span>नेगेटिव मार्किंग</span><b>-' + negMarks + '</b></div>' : '';

    const aria1 = 'स्कोर ' + scoreVal + '/' + maxScore + ', सही ' + c + ' (' + pctC + '%), गलत ' + w + ' (' + pctW + '%), छोड़े ' + u;
    const aria2 = 'रैंक ' + rkTxt + ', परसेंटाइल ' + pctileTxt;

    return '<div class="ps12-dash">' +
      '<div class="ps12-pie-wrap">' +
        '<div class="ps12-svg-box">' +
          '<svg width="148" height="148" viewBox="0 0 148 148" role="img" aria-label="' + esc(aria1) + '">' +
            '<circle cx="74" cy="74" r="' + r + '" fill="none" stroke="#e2e8f0" stroke-width="20"></circle>' +
            segC + segW + segU +
          '</svg>' +
          '<div class="ps12-svg-center"><span style="font-size:11px;color:#475569;font-weight:700;">स्कोर</span><b style="font-size:19px;color:#0f172a;line-height:1.1;">' + esc(String(scoreVal)) + '</b><span style="font-size:11px;color:#64748b;">/ ' + maxScore + '</span></div>' +
        '</div>' +
        '<div class="ps12-legend">' +
          '<div class="ps12-leg-row"><span><i class="ps12-dot" style="background:#16a34a;"></i>सही (Right)</span><b>' + c + ' (' + pctC + '%)</b></div>' +
          '<div class="ps12-leg-row"><span><i class="ps12-dot" style="background:#dc2626;"></i>गलत (Wrong)</span><b>' + w + ' (' + pctW + '%)</b></div>' +
          '<div class="ps12-leg-row"><span><i class="ps12-dot" style="background:#94a3b8;"></i>छोड़े (Skip)</span><b>' + u + ' (' + pctU + '%)</b></div>' +
          negRow +
        '</div>' +
      '</div>' +
      '<div class="ps12-pie-wrap">' +
        '<div class="ps12-svg-box">' +
          '<svg width="148" height="148" viewBox="0 0 148 148" role="img" aria-label="' + esc(aria2) + '">' +
            '<circle cx="74" cy="74" r="' + r + '" fill="none" stroke="#fde68a" stroke-width="18"></circle>' +
            '<circle class="v12-rk-arc" cx="74" cy="74" r="' + r + '" fill="none" stroke="#d97706" stroke-width="18" stroke-dasharray="' + pctLen.toFixed(2) + ' ' + circ.toFixed(2) + '" stroke-dashoffset="0" transform="rotate(-90 74 74)"></circle>' +
          '</svg>' +
          '<div class="ps12-svg-center"><span style="font-size:11px;color:#92400e;font-weight:700;">🏆 रैंक</span><b class="v12-rank-val" style="font-size:16px;color:#0f172a;line-height:1.15;">' + esc(rkTxt) + '</b><span class="v12-pct-mini" style="font-size:11px;color:#b45309;font-weight:700;">' + esc(pctileTxt) + '</span></div>' +
        '</div>' +
        '<div class="ps12-kpi-grid">' +
          '<div class="ps12-kpi kpi-score"><small>📊 स्कोर</small><b>' + esc(String(scoreVal)) + '/' + maxScore + '</b></div>' +
          '<div class="ps12-kpi kpi-rank"><small>🎯 सटीकता</small><b>' + acc + '%</b></div>' +
          '<div class="ps12-kpi" style="grid-column:1/-1;"><small>👑 टॉपर स्कोर / परसेंटाइल</small><b class="v12-pct-val" style="font-size:14px;">Top: ' + esc(topTxt) + ' • ' + esc(pctileTxt) + '</b></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function patchLiveRankDom_(containerEl, rk) {
    if (!containerEl || !rk || !rk.rank) return;
    const rv = containerEl.querySelector('.v12-rank-val');
    const pm = containerEl.querySelector('.v12-pct-mini');
    const pv = containerEl.querySelector('.v12-pct-val');
    const arc = containerEl.querySelector('.v12-rk-arc');
    if (rv) rv.textContent = '#' + rk.rank + ' / ' + rk.totalStudents;
    if (pm) pm.textContent = rk.percentile + '%ile';
    if (pv) pv.textContent = 'Top: ' + rk.topScore + ' • ' + rk.percentile + '%ile';
    if (arc) {
      const circ = 2 * Math.PI * 54;
      const pLen = (Math.max(0, Math.min(100, Number(rk.percentile || 0))) / 100) * circ;
      arc.setAttribute('stroke-dasharray', pLen.toFixed(2) + ' ' + circ.toFixed(2));
    }
  }

  // --- 2. QUESTION CARD: ALL 4 OPTIONS + ON-CLICK SOLUTION DISCLOSURE (ARIA) ---
  window.v12ToggleSol = function(btnEl, solId) {
    const panel = $(solId);
    if (!panel || !btnEl) return;
    const isOpen = btnEl.getAttribute('aria-expanded') === 'true';
    btnEl.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
    panel.hidden = isOpen;
    btnEl.textContent = isOpen ? '💡 हल देखें (View Solution)' : '🔼 हल छिपाएँ (Hide Solution)';
  };

  window.v12ToggleAllSols = function(containerId, showAll) {
    const box = $(containerId);
    if (!box) return;
    box.querySelectorAll('button.v12-sol-btn').forEach(btn => {
      const targetId = btn.getAttribute('aria-controls');
      const panel = targetId ? $(targetId) : null;
      if (!panel) return;
      btn.setAttribute('aria-expanded', showAll ? 'true' : 'false');
      panel.hidden = !showAll;
      btn.textContent = showAll ? '🔼 हल छिपाएँ (Hide Solution)' : '💡 हल देखें (View Solution)';
    });
  };

  function v12QuestionCard_(item, idx, chosen, objLabel, canObj, mockId, secKey, secLabel, isDaily) {
    const hasCh = chosen !== undefined && chosen !== null && chosen !== '';
    const chNum = hasCh ? Number(chosen) : -1;
    const ansNum = Number(item.ans);
    const isBonus = item.bonus === true;
    const isRight = isBonus || (hasCh && chNum === ansNum);
    const isWrong = !isBonus && hasCh && chNum !== ansNum;

    const cardCls = isRight ? 'q-ok' : (isWrong ? 'q-bad' : 'q-skp');
    const stBadge = isBonus
      ? '<span class="badge b-info">🎁 बोनस</span>'
      : (!hasCh ? '<span class="badge b-off">⏭️ छोड़ा</span>' : (isRight ? '<span class="badge b-on">✅ सही</span>' : '<span class="badge b-red">❌ गलत</span>'));

    // ALL 4 OPTIONS displayed clearly
    const opts = Array.isArray(item.o) ? item.o : [];
    const optsHtml = opts.map((_, oIdx) => {
      const L = String.fromCharCode(65 + oIdx);
      const isCorrectOpt = oIdx === ansNum;
      const isUserOpt = hasCh && oIdx === chNum;
      let cls = '', tag = '';
      if (isCorrectOpt && isUserOpt) { cls = 'opt-correct'; tag = '<span class="badge b-on">✅ आपका उत्तर (सही)</span>'; }
      else if (isCorrectOpt) { cls = 'opt-correct'; tag = '<span class="badge b-on">✔ सही उत्तर</span>'; }
      else if (isUserOpt) { cls = 'opt-wrong'; tag = '<span class="badge b-red">❌ आपका उत्तर</span>'; }
      return '<div class="ps12-opt ' + cls + '"><div class="ps12-opt-l"><b>(' + L + ')</b> ' + v12OptHtml_(item, oIdx) + '</div><div style="flex-shrink:0;">' + tag + '</div></div>';
    }).join('');

    const solId = 'v12sol_' + (++solCounter);
    const solTxt = esc(item.sol || 'इस प्रश्न के लिए विस्तृत हल उपलब्ध नहीं है।');
    const objHtml = objLabel
      ? '<span class="badge b-info">' + esc(objLabel) + '</span>'
      : (canObj ? '<button type="button" class="btn btn-out btn-sm no-print" onclick="openObjModal(\'' + escJs(mockId) + '\',\'' + escJs(secKey) + '\',' + idx + ',' + ansNum + ',' + (!!isDaily) + ')">⚠️ आपत्ति दर्ज करें</button>' : '');
    const secBadge = secLabel ? '<span class="badge b-info" style="margin-right:4px;">' + esc(secLabel) + '</span>' : '';

    return '<div class="ps12-qcard ' + cardCls + '">' +
      '<div class="between" style="align-items:flex-start;gap:8px;">' +
        '<div style="font-size:14px;font-weight:700;color:#0f172a;">' + secBadge + '<b>Q' + (idx + 1) + '.</b> ' + v12QHtml_(item) + '</div>' +
        stBadge +
      '</div>' +
      '<div class="ps12-opts">' + optsHtml + '</div>' +
      '<div class="flex no-print" style="margin-top:6px;">' +
        '<button type="button" class="btn btn-blue btn-sm v12-sol-btn" aria-expanded="false" aria-controls="' + solId + '" onclick="v12ToggleSol(this,\'' + solId + '\')">💡 हल देखें (View Solution)</button>' +
        objHtml +
      '</div>' +
      '<div id="' + solId + '" class="ps12-sol-box" hidden><b>📘 विस्तृत हल:</b> ' + solTxt + '</div>' +
    '</div>';
  }

  function renderSplitLayout_(items, viewMode, containerId, setModeFn) {
    const rightItems = items.filter(x => x.status === 'right');
    const wrongItems = items.filter(x => x.status === 'wrong');
    const skipItems = items.filter(x => x.status === 'skipped');

    const modeBar = '<div class="ps12-mode-bar no-print" role="group" aria-label="परिणाम दृश्य">' +
      '<button type="button" class="ps12-pill" aria-pressed="' + (viewMode === 'split' ? 'true' : 'false') + '" onclick="' + setModeFn + '(\'split\')">⚖️ सही / गलत साथ-साथ</button>' +
      '<button type="button" class="ps12-pill p-ok" aria-pressed="' + (viewMode === 'right' ? 'true' : 'false') + '" onclick="' + setModeFn + '(\'right\')">✅ केवल सही (' + rightItems.length + ')</button>' +
      '<button type="button" class="ps12-pill p-bad" aria-pressed="' + (viewMode === 'wrong' ? 'true' : 'false') + '" onclick="' + setModeFn + '(\'wrong\')">❌ केवल गलत (' + wrongItems.length + ')</button>' +
      '<button type="button" class="ps12-pill p-skp" aria-pressed="' + (viewMode === 'skipped' ? 'true' : 'false') + '" onclick="' + setModeFn + '(\'skipped\')">⏭️ छोड़े गए (' + skipItems.length + ')</button>' +
      '<button type="button" class="ps12-pill" aria-pressed="' + (viewMode === 'all' ? 'true' : 'false') + '" onclick="' + setModeFn + '(\'all\')">📋 क्रम से सभी (' + items.length + ')</button>' +
      '<button type="button" class="btn btn-out btn-sm" style="margin-left:auto;" onclick="v12ToggleAllSols(\'' + containerId + '\',true)">सभी हल खोलें</button>' +
      '<button type="button" class="btn btn-out btn-sm" onclick="v12ToggleAllSols(\'' + containerId + '\',false)">सभी हल छिपाएँ</button>' +
    '</div>';

    let body = '';
    if (viewMode === 'split') {
      const rHtml = rightItems.length ? rightItems.map(x => x.html).join('') : '<div class="alert a-info">इस श्रेणी में कोई सही प्रश्न नहीं है।</div>';
      const wHtml = wrongItems.length ? wrongItems.map(x => x.html).join('') : '<div class="alert a-ok">शानदार! इस श्रेणी में एक भी गलत प्रश्न नहीं है।</div>';
      const sBlock = skipItems.length
        ? '<details class="ps-folder mt" style="margin-top:12px;"><summary><span>⏭️ छोड़े गए प्रश्न (Unattempted — ' + skipItems.length + ')</span><span class="badge b-off">खोलकर देखें</span></summary><div class="ps-folder-body">' + skipItems.map(x => x.html).join('') + '</div></details>'
        : '';
      body = '<div class="ps12-split">' +
        '<div class="ps12-col ps12-col-ok"><div class="ps12-col-hdr"><span>✅ सही प्रश्न (Right)</span><span>' + rightItems.length + '</span></div>' + rHtml + '</div>' +
        '<div class="ps12-col ps12-col-bad"><div class="ps12-col-hdr"><span>❌ गलत प्रश्न (Wrong)</span><span>' + wrongItems.length + '</span></div>' + wHtml + '</div>' +
      '</div>' + sBlock;
    } else {
      const list = viewMode === 'right' ? rightItems : (viewMode === 'wrong' ? wrongItems : (viewMode === 'skipped' ? skipItems : items));
      body = list.length ? list.map(x => x.html).join('') : '<div class="alert a-info">इस फ़िल्टर में कोई प्रश्न नहीं है।</div>';
    }
    return modeBar + body;
  }

  // --- 3. DAILY MINI MOCK RESULT ---
  window.v12SetDailyView = function(m) { dViewMode = m; window.renderDailyResult(); };

  function fetchDailyRankBg_(dObj, attScore) {
    if (!dObj || !PROF) return;
    rpc('getDailyMiniRank', dObj.dateKey, dObj.subject, dObj.bharti, dObj.postFolder, PROF.RegNo, attScore).then(r => {
      if (!r || !r.ok || !DAILY) return;
      if (DAILY.dateKey !== dObj.dateKey || DAILY.subject !== dObj.subject) return;
      DAILY.rankInfo = { rank: r.rank, totalStudents: r.totalStudents, percentile: r.percentile, topScore: r.topScore };
      patchLiveRankDom_($('dailyResultCard'), DAILY.rankInfo);
    }).catch(() => {});
  }

  window.submitDaily = function() {
    clearInterval(DL_TMR);
    let c = 0, w = 0;
    DAILY.questions.forEach((q, i) => {
      if (q.bonus === true) c++;
      else if (DAILY.responses[i] !== undefined) { if (Number(DAILY.responses[i]) === Number(q.ans)) c++; else w++; }
    });
    DAILY.summary = { correct: c, wrong: w };
    DAILY.rankInfo = null;
    dViewMode = 'split';

    const snap = { dateKey: DAILY.dateKey, subject: DAILY.subject, bharti: DAILY.bharti, postFolder: DAILY.postFolder };
    const atts = getDA();
    atts[dKey(DAILY.dateKey, DAILY.bharti, DAILY.postFolder, DAILY.subject)] = {
      dateKey: DAILY.dateKey, subject: DAILY.subject, bharti: DAILY.bharti, postFolder: DAILY.postFolder,
      correct: c, wrong: w, score: c, total: DAILY.questions.length,
      responses: Object.assign({}, DAILY.responses), objections: Object.assign({}, DAILY.objections || {}),
      submittedAt: new Date().toLocaleString('en-IN')
    };
    setDA(atts);
    $('dailyHallCard').classList.add('hidden');
    $('studentTabsBar').classList.remove('hidden');
    window.renderDailyResult();

    rpc('submitDailyMiniTest', {
      regNo: PROF.RegNo, studentName: PROF.Name, dateKey: snap.dateKey, subject: snap.subject,
      bharti: snap.bharti, postFolder: snap.postFolder, correct: c, wrong: w, score: c,
      total: DAILY.questions.length, responses: DAILY.responses
    }).then(() => fetchDailyRankBg_(snap, c)).catch(() => fetchDailyRankBg_(snap, c));
  };

  window.renderDailyResult = function() {
    injectV12Css_();
    if (!DAILY) return;
    const c = DAILY.summary.correct, w = DAILY.summary.wrong, tot = DAILY.questions.length;
    const u = Math.max(0, tot - c - w);
    const mkId = 'DAILY|' + DAILY.dateKey + '|' + DAILY.bharti + '|' + DAILY.postFolder;

    const items = DAILY.questions.map((q, i) => {
      const ch = DAILY.responses[i], hasCh = ch !== undefined && ch !== null && ch !== '';
      const isRight = q.bonus === true || (hasCh && Number(ch) === Number(q.ans));
      const status = isRight ? 'right' : (hasCh ? 'wrong' : 'skipped');
      const objLbl = (DAILY.objections && DAILY.objections[i]) ? ('आपत्ति दर्ज: ' + DAILY.objections[i]) : '';
      return { status, html: v12QuestionCard_(q, i, ch, objLbl, true, mkId, DAILY.subject, '', true) };
    });

    const pieCard = buildAnalyticsChartsHtml_(c, w, u, c, tot, DAILY.rankInfo, 0);
    const splitHtml = renderSplitLayout_(items, dViewMode, 'dailyResultCard', 'v12SetDailyView');

    $('dailyResultCard').innerHTML =
      langBarHtml_() +
      '<div class="between mb"><h3>📊 मिनी मॉक परिणाम — ' + esc(DAILY.subName) + ' (' + esc(DAILY.dateKey) + ')</h3>' +
      '<div class="flex no-print"><button type="button" class="btn btn-out btn-sm" onclick="backToDaily()">⬅️ फ़ोल्डर पर वापस</button>' +
      '<button type="button" class="btn btn-amber btn-sm" onclick="reattemptDaily(\'' + escJs(DAILY.subject) + '\',\'' + escJs(DAILY.dateKey) + '\')">🔁 Re-attempt</button></div></div>' +
      pieCard + splitHtml;
    $('dailyResultCard').classList.remove('hidden');

    if (!DAILY.rankInfo) fetchDailyRankBg_(DAILY, c);
  };

  // --- 4. FULL CBT MOCK SUBMIT & DETAILED ANSWER KEY RESULT ---
  window.v12SetFullView = function(m) { fViewMode = m; if (LAST_KEY) window.renderAnswerKey(LAST_KEY); };
  window.v12SetFullSub = function(s) { fSubFilter = s || 'ALL'; if (LAST_KEY) window.renderAnswerKey(LAST_KEY); };

  window.submitCBT = async function() {
    clearInterval(CBT_TMR);
    const rn = CBT.roll.RollNo, mid = CBT.roll.MockId, sp = CBT.student.PostFolder, re = !!CBT.isReattempt;
    showLoader(true);
    try {
      const r = await rpc('submitSundayExam', { rollNo: rn, mockId: mid, responses: CBT.responses, isReattempt: re });
      if (!r || !r.ok) { showLoader(false); return alert(safeErr(r && r.error)); }

      const fm = getFA();
      fm[mid] = { attemptId: r.attemptId, mockId: mid, rollNo: rn, correct: r.correct, wrong: r.wrong, finalScore: r.finalScore, submittedAt: r.submittedAt };
      setFA(fm);

      $('cbtHallCard').classList.add('hidden');
      $('studentTabsBar').classList.remove('hidden');
      CBT = null;
      renderFullMocksList();

      // Immediately open full detailed Result Dashboard (Pie Charts + Rank + Subject-wise + Right/Wrong Split + 4 Options)
      const kr = await rpc('fetchAnswerKeyAndResponse', PROF.RegNo, PROF.Password, mid).catch(() => null);
      showLoader(false);
      if (kr && kr.ok) {
        LAST_KEY = kr;
        fViewMode = 'split';
        fSubFilter = 'ALL';
        showStudentTab('key');
        window.renderAnswerKey(kr);
        return;
      }

      const totQ = (Number(r.correct) || 0) + (Number(r.wrong) || 0) + (Number(r.unattempted) || 0);
      const rk = r.rank ? { rank: r.rank, totalStudents: r.totalStudents, percentile: r.percentile, topScore: r.topScore } : null;
      $('fullDoneCard').innerHTML =
        '<h3>✅ परीक्षा सफलतापूर्वक जमा हो गई — ' + esc(sp) + ' (' + esc(mid) + ')</h3>' +
        buildAnalyticsChartsHtml_(r.correct, r.wrong, r.unattempted, r.finalScore, totQ || 100, rk, r.negativeMarks) +
        '<div class="flex"><button type="button" class="btn btn-green" onclick="viewFullResult(\'' + escJs(mid) + '\')">📊 पूरा रिजल्ट व हल देखें</button>' +
        '<button type="button" class="btn btn-amber" onclick="reattemptFull(\'' + escJs(mid) + '\')">🔁 Re-attempt</button>' +
        '<button type="button" class="btn btn-out" onclick="$(\'fullDoneCard\').classList.add(\'hidden\');$(\'fullMenuCard\').classList.remove(\'hidden\');renderFullMocksList();">📋 सभी मॉक</button></div>';
      $('fullDoneCard').classList.remove('hidden');
    } catch (e) { showLoader(false); }
  };

  window.renderAnswerKey = function(d) {
    injectV12Css_();
    if (!d || !d.attempt) return;
    const a = d.attempt, qO = d.questions || {}, secs = buildSecs(qO, d.subjects), oM = {};
    (d.myObjections || []).forEach(o => { oM[o.Section + '_' + o.QIndex] = o; });

    let totalQ = 0;
    const subStats = [], allItems = [];

    secs.forEach(s => {
      const list = qO[s.key] || [];
      let sc = 0, sw = 0, su = 0;
      list.forEach((it, i) => {
        totalQ++;
        const k = s.key + '_' + i, ch = a.Responses[k];
        const hasCh = ch !== undefined && ch !== null && ch !== '';
        const isRight = it.bonus === true || (hasCh && Number(ch) === Number(it.ans));
        const status = isRight ? 'right' : (hasCh ? 'wrong' : 'skipped');
        if (status === 'right') sc++; else if (status === 'wrong') sw++; else su++;
        const ob = oM[k], objLbl = ob ? ('आपत्ति (' + ob.ObjId + '): ' + ob.Status) : '';
        allItems.push({ secKey: s.key, secName: s.name, status, html: v12QuestionCard_(it, i, ch, objLbl, d.objectionWindowOpen, a.MockId, s.key, s.name, false) });
      });
      subStats.push({ key: s.key, name: s.name, total: list.length, right: sc, wrong: sw, skipped: su });
    });

    if (fSubFilter !== 'ALL' && !secs.some(s => s.key === fSubFilter)) fSubFilter = 'ALL';
    const filteredItems = fSubFilter === 'ALL' ? allItems : allItems.filter(x => x.secKey === fSubFilter);
    const rkInfo = d.rankInfo || (a.Rank ? { rank: a.Rank, totalStudents: a.TotalStudents, percentile: a.Percentile, topScore: a.TopScore } : null);
    const pieHtml = buildAnalyticsChartsHtml_(a.Correct, a.Wrong, a.Unattempted, a.FinalScore, totalQ || 100, rkInfo, a.NegativeMarks);

    const subRows = subStats.map(st => {
      const pR = st.total ? Math.round((st.right / st.total) * 100) : 0;
      const pW = st.total ? Math.round((st.wrong / st.total) * 100) : 0;
      const acc = (st.right + st.wrong) ? Math.round((st.right / (st.right + st.wrong)) * 100) : 0;
      return '<tr><td><b>' + esc(st.name) + '</b></td><td>' + st.total + '</td>' +
        '<td><span class="badge b-on">✅ ' + st.right + '</span></td>' +
        '<td><span class="badge b-red">❌ ' + st.wrong + '</span></td>' +
        '<td><span class="badge b-off">⏭️ ' + st.skipped + '</span></td>' +
        '<td><div class="ps12-bar-bg"><div style="width:' + pR + '%;background:#16a34a;"></div><div style="width:' + pW + '%;background:#dc2626;"></div></div><small style="color:#475569;">सटीकता: ' + acc + '%</small></td></tr>';
    }).join('');

    const subSummaryCard = subStats.length > 1
      ? '<div class="card" style="padding:12px;margin-bottom:12px;background:#f8fafc;"><h4 class="mb" style="color:var(--navy);">📚 विषयवार विश्लेषण (Subject-wise Right / Wrong)</h4><div class="tbl-wrap"><table><tr><th>विषय</th><th>कुल</th><th>सही</th><th>गलत</th><th>छोड़े</th><th>ग्राफ / सटीकता</th></tr>' + subRows + '</table></div></div>'
      : '';

    const subPills = subStats.length > 1
      ? '<div class="ps12-sub-bar no-print" role="group" aria-label="विषय चुनें">' +
        '<button type="button" class="ps12-pill" aria-pressed="' + (fSubFilter === 'ALL' ? 'true' : 'false') + '" onclick="v12SetFullSub(\'ALL\')">📚 सभी विषय (' + allItems.length + ')</button>' +
        subStats.map(st => '<button type="button" class="ps12-pill" aria-pressed="' + (fSubFilter === st.key ? 'true' : 'false') + '" onclick="v12SetFullSub(\'' + escJs(st.key) + '\')">' + esc(st.name) + ' (✅' + st.right + ' / ❌' + st.wrong + ')</button>').join('') +
      '</div>'
      : '';

    const splitHtml = renderSplitLayout_(filteredItems, fViewMode, 'keyContent', 'v12SetFullView');

    $('keyContent').innerHTML =
      langBarHtml_() +
      '<div class="between mb"><div><b style="font-size:15px;color:var(--navy);">' + esc(a.StudentName) + '</b> <span class="badge b-info">' + esc(a.RegNo) + '</span> <span class="badge b-on">' + esc(a.PostFolder || '') + ' • ' + esc(a.MockId) + '</span></div>' +
      '<button type="button" class="btn btn-amber btn-sm no-print" onclick="reattemptFull(\'' + escJs(a.MockId) + '\')">🔁 Re-attempt</button></div>' +
      pieHtml + subSummaryCard + subPills + splitHtml;
  };
})();
// =========================================================================
// PARIKSHA SETU v16.0 — COMPLETE ERROR-FREE FRONTEND + APP UI (app.js)
// Delete ALL old patches (v12.1 to half v16.0) at bottom of app.js
// and paste THIS COMPLETE BLOCK from top to bottom -> Commit changes.
// =========================================================================

(function() {
  const escJs = s => esc(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const SECRET_HASH = '#ps-admin';
  let tapCount = 0, tapTimer = null, psDeferredPrompt = null;
  let psIsInstalled = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  let psSlideIdx = 0, psSlideTimer = null, psAppTab = 'home';

  // 1. Register PWA Service Worker & Set Browser Tab Favicon to Pariksha Setu Logo
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
  (function setFavicon_() {
    let lnk = document.querySelector('link[rel~="icon"]');
    if (!lnk) { lnk = document.createElement('link'); lnk.rel = 'icon'; document.head.appendChild(lnk); }
    lnk.href = './icon-192.png';
  })();

  // 2. Master CSS (App Interface + Logo + Safe SVG Figures + Hidden Admin)
  function injectV16Css_() {
    if ($('v16MasterCss')) return;
    const st = document.createElement('style');
    st.id = 'v16MasterCss';
    st.textContent =
      '.ps16-hidden{display:none !important;visibility:hidden !important;}' +
      '.ps16-logo-img{width:34px;height:34px;border-radius:9px;object-fit:cover;vertical-align:middle;border:1.5px solid rgba(255,255,255,.45);box-shadow:0 2px 6px rgba(0,0,0,.18);background:#1e3a8a;}' +
      '#ps16AppBar{position:sticky;top:0;z-index:920;background:linear-gradient(135deg,#1565c0,#1d4ed8);color:#fff;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 2px 10px rgba(21,101,192,.28);}' +
      '.ps16-bar-l,.ps16-bar-r{display:flex;align-items:center;gap:10px;}' +
      '.ps16-iconbtn{background:rgba(255,255,255,.14);border:none;color:#fff;width:36px;height:36px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font-size:18px;}' +
      '.ps16-iconbtn:active{transform:scale(.95);}' +
      '.ps16-exam-pill{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);color:#fff;border-radius:999px;padding:6px 12px;font-size:13.5px;font-weight:700;cursor:pointer;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '#ps16AppHome{max-width:680px;margin:0 auto;padding:12px 12px 96px;background:#f4f7fb;}' +
      '.ps16-banner{position:relative;border-radius:16px;overflow:hidden;color:#fff;padding:18px 16px;min-height:142px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 8px 22px rgba(21,101,192,.22);}' +
      '.ps16-b-tag{display:inline-block;background:#facc15;color:#111827;font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;width:fit-content;}' +
      '.ps16-b-title{font-size:19px;font-weight:800;line-height:1.25;margin:6px 0 4px;}' +
      '.ps16-b-sub{font-size:12.5px;opacity:.92;line-height:1.4;}' +
      '.ps16-b-cta{margin-top:10px;background:#facc15;color:#111827;border:none;font-weight:800;font-size:12.5px;padding:7px 14px;border-radius:999px;width:fit-content;cursor:pointer;}' +
      '.ps16-dots{display:flex;justify-content:center;gap:6px;margin:10px 0 14px;}' +
      '.ps16-dot{width:7px;height:7px;border-radius:999px;background:#cbd5e1;transition:all .2s;}' +
      '.ps16-dot.act{width:20px;background:#f59e0b;}' +
      '.ps16-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:11px;}' +
      '.ps16-tile{background:#fff;border:1px solid #e8eef6;border-radius:16px;padding:15px 8px 13px;text-align:center;box-shadow:0 4px 12px rgba(15,23,42,.06);cursor:pointer;transition:transform .12s ease;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:112px;}' +
      '.ps16-tile:active{transform:scale(.96);}' +
      '.ps16-tile-ic{width:46px;height:46px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:24px;margin-bottom:9px;}' +
      '.ps16-tile-lbl{font-size:12.5px;font-weight:700;color:#1e293b;line-height:1.25;}' +
      '.ps16-tile-sub{font-size:10.5px;color:#64748b;margin-top:2px;}' +
      '#ps16PillNav{position:fixed;bottom:14px;left:50%;transform:translateX(-50%);width:min(440px,calc(100% - 28px));background:rgba(255,255,255,.97);backdrop-filter:blur(10px);border:1px solid #e2e8f0;border-radius:999px;padding:7px 10px;display:flex;align-items:center;justify-content:space-around;box-shadow:0 10px 30px rgba(15,23,42,.18);z-index:930;}' +
      '.ps16-pnav-btn{border:none;background:transparent;color:#334155;padding:8px 18px;border-radius:999px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:700;transition:background .15s;}' +
      '.ps16-pnav-btn.act{background:#e2e8f0;color:#0f172a;}' +
      '.ps16-pnav-ic{font-size:20px;line-height:1;}' +
      '#ps16DrawerBg{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:960;display:none;}' +
      '#ps16Drawer{position:fixed;top:0;left:0;bottom:0;width:min(285px,82vw);background:#fff;z-index:961;transform:translateX(-105%);transition:transform .22s ease;display:flex;flex-direction:column;box-shadow:8px 0 28px rgba(0,0,0,.22);}' +
      '#ps16Drawer.open{transform:translateX(0);}' +
      '.ps16-dr-hdr{background:linear-gradient(135deg,#1565c0,#1e3a8a);color:#fff;padding:18px 16px;display:flex;align-items:center;gap:12px;}' +
      '.ps16-dr-item{border:none;background:transparent;text-align:left;padding:13px 18px;font-size:14px;font-weight:600;color:#1e293b;display:flex;align-items:center;gap:12px;cursor:pointer;border-bottom:1px solid #f1f5f9;}' +
      '.ps16-dr-item:hover{background:#f8fafc;}' +
      '.ps13-fig-wrap{margin:10px 0;padding:10px;background:#fff;border:1.5px solid #cbd5e1;border-radius:10px;text-align:center;overflow:hidden;}' +
      '.ps13-fig-img{display:block;margin:0 auto;max-width:100%;max-height:240px;height:auto;object-fit:contain;background:#fff;}' +
      '.ps13-opt-grid{display:grid;grid-template-columns:repeat(2,minmax(130px,1fr));gap:8px;margin:8px 0;}' +
      '@media(max-width:540px){.ps13-opt-grid{grid-template-columns:1fr;}}' +
      '.ps13-opt-fig{display:block;margin-top:6px;max-width:100%;max-height:110px;height:auto;border:1px solid #e2e8f0;border-radius:6px;background:#fff;padding:4px;}' +
      'body.ps16-app-padded{padding-bottom:88px !important;}';
    document.head.appendChild(st);
  }

  // 3. Hide Admin Login Everywhere + Deduplicate Student Login + Set Logo
  function isProtected_(el) {
    return !!(el && el.closest && el.closest('#adminPortalView, #adminView, #adminDashboard, #modalBox, #modalBg, [id^="atab-"]'));
  }

  function applyBrandingAndGuards_() {
    injectV16Css_();

    // A) Set Pariksha Setu Logo (./icon-192.png) on site header
    document.querySelectorAll('header, nav, .hdr, .topbar, .navbar').forEach(hdr => {
      if (hdr.id === 'ps16AppBar' || hdr.dataset.v16Logo) return;
      const oldImg = hdr.querySelector('img');
      if (oldImg) {
        if (!oldImg.src.includes('icon-192.png')) oldImg.src = './icon-192.png';
        oldImg.classList.add('ps16-logo-img');
        hdr.dataset.v16Logo = '1';
      } else {
        const titleEl = hdr.querySelector('h1, h2, .brand, .logo, .title');
        if (titleEl && !titleEl.querySelector('.ps16-logo-img')) {
          const img = document.createElement('img');
          img.src = './icon-192.png'; img.alt = 'परीक्षा सेतु'; img.className = 'ps16-logo-img'; img.style.marginRight = '8px';
          img.onerror = function() { this.style.display = 'none'; };
          titleEl.insertBefore(img, titleEl.firstChild);
          hdr.dataset.v16Logo = '1';
        }
      }
    });

    // B) Hide EVERY visible Admin Login button/tab/box across Main Site, Student Portal, Android & Windows App
    document.querySelectorAll('button, a, [role="button"], .tab, .nav-btn').forEach(el => {
      if (isProtected_(el)) return;
      const oc = String(el.getAttribute('onclick') || '').toLowerCase();
      const id = String(el.id || '').toLowerCase();
      const txt = String(el.textContent || '').replace(/\s+/g, ' ').trim();
      const isAdm =
        /(openadmin|showadmin|adminlogin|admlogin|setview\s*\(\s*['"]admin|switch.*['"]admin|openmodal\s*\(\s*['"]admin)/i.test(oc) ||
        /^(btn_?adm|adm_?login|admin_?login|nav_?adm|tab_?adm|open_?adm)/i.test(id) ||
        /^([^\w\u0900-\u097F]*)(एडमिन(\s*(लॉगिन|पैनल|प्रवेश))?|admin(\s*(login|panel))?)$/i.test(txt);
      if (isAdm) { el.classList.add('ps16-hidden'); el.setAttribute('aria-hidden', 'true'); el.setAttribute('tabindex', '-1'); }
    });
    ['adminLoginCard', 'adminLoginView', 'admLoginBox', 'loginTabAdmin'].forEach(cid => {
      const box = $(cid);
      if (box && !isProtected_(box)) box.classList.add('ps16-hidden');
    });

    // C) Fix duplicate Login button on Main Site (keep ONLY ONE clean Login button)
    const loginBtns = [];
    document.querySelectorAll('button, a').forEach(el => {
      if (isProtected_(el) || el.closest('#ps16AppBar, #ps16AppHome, #ps16Drawer, #ps16PillNav')) return;
      if (el.classList.contains('ps16-hidden') || el.offsetParent === null) return;
      const txt = String(el.textContent || '').replace(/\s+/g, ' ').trim();
      const oc = String(el.getAttribute('onclick') || '').toLowerCase();
      const isStuLogin =
        /^(.*)?(छात्र\s*लॉगिन|स्टूडेंट\s*लॉगिन|लॉगिन\s*करें|student\s*login|login)$/i.test(txt) &&
        !/(रजिस्टर|register|साइन\s*अप|signup|पासवर्ड|forgot)/i.test(txt) &&
        !/(submit|doLogin|studentLoginSubmit)/i.test(oc);
      if (isStuLogin) loginBtns.push(el);
    });
    for (let i = 1; i < loginBtns.length; i++) loginBtns[i].classList.add('ps16-hidden');
  }

  // 4. Secret Admin Login (5-Tap Logo/Header | Alt+Shift+A | #ps-admin)
  window.v133OpenSecretAdmin = function() {
    const admView = $('adminPortalView') || $('adminView') || $('adminDashboard');
    if (admView && !admView.classList.contains('hidden') && admView.offsetParent !== null) return;
    openModal(
      '<div class="between mb"><h3 style="color:var(--navy);">🔐 एडमिन सुरक्षित प्रवेश</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>' +
      '<div id="v16AdmErr" class="alert a-err hidden" style="margin-bottom:10px;"></div>' +
      '<form onsubmit="event.preventDefault();v16SubmitAdmin();">' +
        '<label for="v16AdmPass">एडमिन पासवर्ड दर्ज करें</label>' +
        '<div class="flex" style="gap:6px;margin-top:4px;">' +
          '<input id="v16AdmPass" type="password" autocomplete="current-password" placeholder="एडमिन पासवर्ड..." required style="flex:1;">' +
          '<button type="button" class="btn btn-out btn-sm" onclick="var i=$(\'v16AdmPass\');if(i)i.type=i.type===\'password\'?\'text\':\'password\';">👁️</button>' +
        '</div>' +
        '<div class="flex" style="justify-content:flex-end;gap:8px;margin-top:14px;">' +
          '<button type="button" class="btn btn-out" onclick="closeModal()">रद्द करें</button>' +
          '<button type="submit" id="v16AdmGoBtn" class="btn btn-blue">🔓 लॉगिन करें</button>' +
        '</div>' +
      '</form>'
    );
    setTimeout(() => { const inp = $('v16AdmPass'); if (inp) inp.focus(); }, 60);
  };

  window.v16SubmitAdmin = async function() {
    const inp = $('v16AdmPass'), errBox = $('v16AdmErr'), btn = $('v16AdmGoBtn');
    const pass = inp ? inp.value.trim() : '';
    if (!pass) return;
    if (errBox) errBox.classList.add('hidden');
    if (btn) { btn.disabled = true; btn.textContent = 'जाँच हो रही है...'; }
    try {
      const r = await rpc('adminGetDashboard', pass);
      if (!r || !r.ok) {
        if (errBox) { errBox.textContent = '❌ ' + ((r && r.error) || 'गलत एडमिन पासवर्ड।'); errBox.classList.remove('hidden'); }
        if (btn) { btn.disabled = false; btn.textContent = '🔓 लॉगिन करें'; }
        if (inp) { inp.value = ''; inp.focus(); }
        return;
      }
      ADM_PASS = pass; ADM_DATA = r; closeModal();
      if (typeof setView === 'function') setView('admin');
      if (typeof renderAdminDashboard === 'function') renderAdminDashboard();
      syncAppUi_();
    } catch (e) {
      if (errBox) { errBox.textContent = '❌ ' + ((e && e.message) || e); errBox.classList.remove('hidden'); }
      if (btn) { btn.disabled = false; btn.textContent = '🔓 लॉगिन करें'; }
    }
  };

  document.addEventListener('click', ev => {
    const t = ev.target;
    if (!t || !t.closest || isProtected_(t)) return;
    if (t.closest('button, a, input, select, textarea, label') && !t.closest('#ps16TapZone')) return;
    if (!t.closest('#ps16TapZone, header, nav, .hdr, .topbar, .navbar, .brand, .logo, h1')) return;
    tapCount++; clearTimeout(tapTimer);
    if (tapCount >= 5) { tapCount = 0; window.v133OpenSecretAdmin(); return; }
    tapTimer = setTimeout(() => { tapCount = 0; }, 3000);
  });

  document.addEventListener('keydown', ev => {
    if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && String(ev.key || '').toLowerCase() === 'a') {
      ev.preventDefault(); window.v133OpenSecretAdmin();
    }
  });

  function checkSecretHash_() {
    if (String(window.location.hash || '').toLowerCase() !== SECRET_HASH) return;
    try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {}
    setTimeout(() => window.v133OpenSecretAdmin(), 250);
  }
  window.addEventListener('hashchange', checkSecretHash_);

  // 5. App Interface (Blue App Bar + Banner Slider + 3x3 Icon Grid + Floating Pill Nav)
  const isExamOrAdmin_ = () => ['adminPortalView', 'adminView', 'adminDashboard', 'dailyHallCard', 'cbtHallCard'].some(id => {
    const el = $(id); return !!(el && !el.classList.contains('hidden') && el.offsetParent !== null);
  });
  const isStuIn_ = () => !!(typeof STU !== 'undefined' && STU && (STU.email || STU.id || STU.name));
  const curPostLbl_ = () => (isStuIn_() && STU.postFolder) ? STU.postFolder : 'All Exams';

  function openStuAuth_() {
    if (typeof openLoginModal === 'function') return openLoginModal();
    if (typeof showStudentLogin === 'function') return showStudentLogin();
    const btn = Array.from(document.querySelectorAll('button, a')).find(el =>
      !el.closest('#ps16AppBar, #ps16AppHome, #ps16Drawer, #ps16PillNav') &&
      /छात्र\s*लॉगिन|स्टूडेंट\s*लॉगिन|लॉगिन|student\s*login|login/i.test(el.textContent || '') &&
      !/एडमिन|admin|रजिस्टर|register/i.test(el.textContent || '')
    );
    if (btn) btn.click();
    else if (typeof setView === 'function') setView('student');
  }

  function jumpSection_(kw) {
    if (!isStuIn_()) { openStuAuth_(); return; }
    psAppTab = 'tests'; syncAppUi_();
    const re = new RegExp(kw, 'i');
    const el = Array.from(document.querySelectorAll('button, .tab, h2, h3, .card')).find(n =>
      !n.closest('#ps16AppBar, #ps16AppHome, #ps16Drawer, #ps16PillNav') && n.offsetParent !== null && re.test(n.textContent || '')
    );
    if (el) {
      if (el.tagName === 'BUTTON' || el.classList.contains('tab')) el.click();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  window.ps16DrawerToggle = function(show) {
    const bg = $('ps16DrawerBg'), dr = $('ps16Drawer');
    if (!bg || !dr) return;
    if (show) { bg.style.display = 'block'; setTimeout(() => dr.classList.add('open'), 10); }
    else { dr.classList.remove('open'); setTimeout(() => { bg.style.display = 'none'; }, 220); }
  };

  window.ps16SwitchNav = function(tab) {
    psAppTab = tab; syncAppUi_();
    if (tab === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
    else if (tab === 'tests') jumpSection_('मिनी मॉक|दैनिक|फुल मॉक|CBT|विषय');
    else if (tab === 'results') jumpSection_('परिणाम|रिजल्ट|आंसर की|रैंक|Result|Answer Key');
    else if (tab === 'profile') {
      if (!isStuIn_()) { openStuAuth_(); return; }
      openModal(
        '<div class="between mb"><h3 style="color:var(--navy);">👤 छात्र प्रोफ़ाइल</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>' +
        '<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:12px;">' +
          '<div style="font-size:16px;font-weight:800;color:#0f172a;">' + esc(STU.name || 'छात्र') + '</div>' +
          '<div style="font-size:13px;color:#475569;margin-top:3px;">📧 ' + esc(STU.email || '') + '</div>' +
          '<div style="font-size:13px;color:#1e3a8a;font-weight:700;margin-top:6px;">🎯 परीक्षा: ' + esc(STU.bharti || '') + ' — ' + esc(STU.postFolder || '') + '</div>' +
        '</div>' +
        '<div class="flex" style="gap:8px;justify-content:flex-end;">' +
          '<button type="button" class="btn btn-blue btn-sm" onclick="closeModal();ps16TileClick(\'switch\')">🔄 परीक्षा बदलें</button>' +
          (typeof studentLogout === 'function' ? '<button type="button" class="btn btn-red btn-sm" onclick="closeModal();studentLogout()">🚪 लॉगआउट</button>' : '') +
        '</div>'
      );
    }
  };

  window.ps16TileClick = function(act) {
    if (act === 'install') return window.v132InstallPwa();
    if (!isStuIn_()) return openStuAuth_();
    if (act === 'daily') return jumpSection_('दैनिक मिनी मॉक|मिनी मॉक|Daily');
    if (act === 'full') return jumpSection_('रविवार फुल|फुल मॉक|Full Mock|CBT');
    if (act === 'ca') {
      if (typeof startDailyMini === 'function') { psAppTab = 'tests'; syncAppUi_(); return startDailyMini('current_affairs'); }
      return jumpSection_('समसामयिकी|घटना चक्र|Current Affairs');
    }
    if (act === 'folders') return jumpSection_('विषय|फ़ोल्डर|Subject');
    if (act === 'archive') return jumpSection_('पुराने टेस्ट|सेव्ड|Archive|Saved');
    if (act === 'results') return window.ps16SwitchNav('results');
    if (act === 'syllabus') return jumpSection_('सिलेबस|पैटर्न|Syllabus');
    if (act === 'switch') return jumpSection_('भर्ती बदलें|पोस्ट बदलें|Switch');
  };

  function buildAppShell_() {
    injectV16Css_();
    if (!$('ps16AppBar')) {
      const bar = document.createElement('div'); bar.id = 'ps16AppBar';
      bar.innerHTML =
        '<div class="ps16-bar-l">' +
          '<button type="button" class="ps16-iconbtn" onclick="ps16DrawerToggle(true)" aria-label="Menu">☰</button>' +
          '<div id="ps16TapZone" style="display:flex;align-items:center;gap:8px;cursor:pointer;">' +
            '<img src="./icon-192.png" alt="परीक्षा सेतु" class="ps16-logo-img" onerror="this.style.display=\'none\'">' +
            '<button type="button" id="ps16ExamPill" class="ps16-exam-pill" onclick="ps16TileClick(\'switch\')">All Exams ⌄</button>' +
          '</div>' +
        '</div>' +
        '<div class="ps16-bar-r">' +
          '<button type="button" class="ps16-iconbtn" onclick="ps16TileClick(\'ca\')" title="समसामयिकी घटना चक्र">🔔</button>' +
          '<button type="button" class="ps16-iconbtn" onclick="ps16TileClick(\'archive\')" title="सेव्ड टेस्ट">📁</button>' +
          '<button type="button" class="ps16-iconbtn" onclick="ps16TileClick(\'folders\')" title="विषय खोजें">🔍</button>' +
        '</div>';
      document.body.insertBefore(bar, document.body.firstChild);
    }
    if (!$('ps16AppHome')) {
      const home = document.createElement('div'); home.id = 'ps16AppHome';
      const bar = $('ps16AppBar'); bar.parentNode.insertBefore(home, bar.nextSibling);
    }
    if (!$('ps16PillNav')) {
      const nav = document.createElement('div'); nav.id = 'ps16PillNav';
      nav.innerHTML =
        '<button type="button" class="ps16-pnav-btn act" data-tab="home" onclick="ps16SwitchNav(\'home\')"><span class="ps16-pnav-ic">🏠</span><span>होम</span></button>' +
        '<button type="button" class="ps16-pnav-btn" data-tab="tests" onclick="ps16SwitchNav(\'tests\')"><span class="ps16-pnav-ic">📚</span><span>टेस्ट्स</span></button>' +
        '<button type="button" class="ps16-pnav-btn" data-tab="results" onclick="ps16SwitchNav(\'results\')"><span class="ps16-pnav-ic">📄</span><span>परिणाम</span></button>' +
        '<button type="button" class="ps16-pnav-btn" data-tab="profile" onclick="ps16SwitchNav(\'profile\')"><span class="ps16-pnav-ic">👤</span><span>प्रोफ़ाइल</span></button>';
      document.body.appendChild(nav);
    }
    if (!$('ps16DrawerBg')) {
      const bg = document.createElement('div'); bg.id = 'ps16DrawerBg'; bg.onclick = () => window.ps16DrawerToggle(false);
      document.body.appendChild(bg);
      const dr = document.createElement('div'); dr.id = 'ps16Drawer';
      dr.innerHTML =
        '<div class="ps16-dr-hdr">' +
          '<img src="./icon-192.png" alt="परीक्षा सेतु" class="ps16-logo-img" style="width:44px;height:44px;" onerror="this.style.display=\'none\'">' +
          '<div><div style="font-weight:800;font-size:16px;">परीक्षा सेतु</div><div id="ps16DrSub" style="font-size:12px;opacity:.9;">ऑनलाइन मॉक टेस्ट पोर्टल</div></div>' +
        '</div>' +
        '<button type="button" class="ps16-dr-item" onclick="ps16DrawerToggle(false);ps16SwitchNav(\'home\')">🏠 होम डैशबोर्ड</button>' +
        '<button type="button" class="ps16-dr-item" onclick="ps16DrawerToggle(false);ps16TileClick(\'daily\')">⏱️ दैनिक मिनी मॉक</button>' +
        '<button type="button" class="ps16-dr-item" onclick="ps16DrawerToggle(false);ps16TileClick(\'full\')">📝 साप्ताहिक फुल CBT टेस्ट</button>' +
        '<button type="button" class="ps16-dr-item" onclick="ps16DrawerToggle(false);ps16TileClick(\'ca\')">📰 समसामयिकी घटना चक्र</button>' +
        '<button type="button" class="ps16-dr-item" onclick="ps16DrawerToggle(false);ps16TileClick(\'results\')">📊 मेरे परिणाम व रैंक</button>' +
        '<button type="button" class="ps16-dr-item" id="ps16DrInstall" onclick="ps16DrawerToggle(false);v132InstallPwa()">📲 फ्री ऐप इंस्टॉल करें</button>';
      document.body.appendChild(dr);
    }
  }

  function renderAppHomeGrid_() {
    const home = $('ps16AppHome'); if (!home) return;
    const slides = [
      { bg: 'linear-gradient(135deg,#0f172a,#1e3a8a,#1d4ed8)', tag: '100% निःशुल्क पोर्टल', title: 'परीक्षा सेतु — डेली मिनी व फुल CBT मॉक', sub: 'द्विभाषी (हिंदी + English), आकृति-आधारित प्रश्न व तुरंत रैंक विश्लेषण।', cta: isStuIn_() ? 'टेस्ट शुरू करें →' : 'छात्र लॉगिन / रजिस्टर →', act: 'daily' },
      { bg: 'linear-gradient(135deg,#064e3b,#047857,#059669)', tag: 'नई सुविधा • 10 प्रश्न रोज़', title: 'समसामयिकी / घटना चक्र (Current Affairs)', sub: 'हर भर्ती के सिलेबस अनुसार ताज़ा राष्ट्रीय व अंतरराष्ट्रीय घटना चक्र।', cta: 'घटना चक्र टेस्ट दें →', act: 'ca' },
      { bg: 'linear-gradient(135deg,#7c2d12,#c2410c,#ea580c)', tag: 'हर रविवार • फुल पैटर्न', title: 'रविवार साप्ताहिक फुल CBT मॉक टेस्ट', sub: 'असली परीक्षा जैसा टाइमर, सेक्शन स्विच व विस्तृत हल।', cta: 'फुल टेस्ट देखें →', act: 'full' }
    ];
    const sl = slides[psSlideIdx % slides.length];
    const tiles = [
      { ic: '⏱️', bg: '#eff6ff', lbl: 'Daily Mini Mock', sub: 'दैनिक विषय टेस्ट', act: 'daily' },
      { ic: '📅', bg: '#ecfdf5', lbl: 'Free Weekly Test', sub: 'रविवार फुल CBT', act: 'full' },
      { ic: '📰', bg: '#fef3c7', lbl: 'Current Affairs', sub: 'घटना चक्र (10Q)', act: 'ca' },
      { ic: '📂', bg: '#f3e8ff', lbl: 'Subject Folders', sub: 'विषयवार फ़ोल्डर', act: 'folders' },
      { ic: '🗂️', bg: '#e0f2fe', lbl: 'Saved Archive', sub: 'पुराने मॉक टेस्ट', act: 'archive' },
      { ic: '📊', bg: '#dcfce7', lbl: 'Results & Rank', sub: 'स्कोर व आंसर की', act: 'results' },
      { ic: '📋', bg: '#ffedd5', lbl: 'Syllabus & Info', sub: 'परीक्षा पैटर्न', act: 'syllabus' },
      { ic: '🔄', bg: '#e0e7ff', lbl: 'Switch Exam', sub: 'भर्ती / पोस्ट बदलें', act: 'switch' },
      { ic: psIsInstalled ? '👤' : '📲', bg: '#fce7f3', lbl: psIsInstalled ? 'My Profile' : 'Install Free App', sub: psIsInstalled ? 'छात्र प्रोफ़ाइल' : '1-क्लिक मोबाइल ऐप', act: psIsInstalled ? 'profile' : 'install' }
    ];

    home.innerHTML =
      '<div class="ps16-banner" style="background:' + sl.bg + ';">' +
        '<span class="ps16-b-tag">' + sl.tag + '</span>' +
        '<div class="ps16-b-title">' + sl.title + '</div>' +
        '<div class="ps16-b-sub">' + sl.sub + '</div>' +
        '<button type="button" class="ps16-b-cta" onclick="ps16TileClick(\'' + sl.act + '\')">' + sl.cta + '</button>' +
      '</div>' +
      '<div class="ps16-dots">' + slides.map((_, idx) => '<span class="ps16-dot ' + (idx === (psSlideIdx % slides.length) ? 'act' : '') + '"></span>').join('') + '</div>' +
      '<div class="ps16-grid">' +
        tiles.map(t => '<div class="ps16-tile" onclick="' + (t.act === 'profile' ? 'ps16SwitchNav(\'profile\')' : 'ps16TileClick(\'' + t.act + '\')') + '"><div class="ps16-tile-ic" style="background:' + t.bg + ';">' + t.ic + '</div><div class="ps16-tile-lbl">' + t.lbl + '</div><div class="ps16-tile-sub">' + t.sub + '</div></div>').join('') +
      '</div>';

    const pill = $('ps16ExamPill'); if (pill) pill.textContent = curPostLbl_() + ' ⌄';
    const drSub = $('ps16DrSub'); if (drSub) drSub.textContent = isStuIn_() ? (STU.name + ' • ' + curPostLbl_()) : 'छात्र लॉगिन खुला है';
    const drInst = $('ps16DrInstall'); if (drInst) drInst.style.display = psIsInstalled ? 'none' : '';
  }

  function syncAppUi_() {
    buildAppShell_(); applyBrandingAndGuards_();
    const busy = isExamOrAdmin_(), bar = $('ps16AppBar'), home = $('ps16AppHome'), nav = $('ps16PillNav');
    if (busy) {
      if (bar) bar.style.display = 'none';
      if (home) home.style.display = 'none';
      if (nav) nav.style.display = 'none';
      document.body.classList.remove('ps16-app-padded');
      return;
    }
    if (bar) bar.style.display = 'flex';
    if (nav) nav.style.display = 'flex';
    document.body.classList.add('ps16-app-padded');
    if (home) { home.style.display = psAppTab === 'home' ? 'block' : 'none'; if (psAppTab === 'home') renderAppHomeGrid_(); }
    if (nav) nav.querySelectorAll('.ps16-pnav-btn').forEach(b => b.classList.toggle('act', b.dataset.tab === psAppTab));
  }

  // 6. Free PWA Installer
  window.v132InstallPwa = async function() {
    const extUrl = (PUB && PUB.appDownloadUrl && /^https?:\/\/[^\s]+$/i.test(String(PUB.appDownloadUrl).trim())) ? String(PUB.appDownloadUrl).trim() : '';
    if (extUrl) { window.open(extUrl, '_blank', 'noopener,noreferrer'); return; }
    if (psDeferredPrompt) {
      const ev = psDeferredPrompt; psDeferredPrompt = null;
      try { await ev.prompt(); const ch = await ev.userChoice; if (ch && ch.outcome === 'accepted') psIsInstalled = true; } catch (e) {}
      syncAppUi_(); return;
    }
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    openModal(
      '<div class="between mb"><h3 style="color:var(--navy);">📲 फ्री ऐप इंस्टॉल करें</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>' +
      (isIOS ? '<p style="font-size:13.5px;line-height:1.7;">Safari में नीचे <b>Share (⬆️)</b> दबाएँ → <b>Add to Home Screen</b> चुनें → <b>Add</b> टैप करें।</p>'
        : '<p style="font-size:13.5px;line-height:1.7;">ब्राउज़र के ऊपर <b>⋮ (3 डॉट)</b> मेनू में जाकर <b>Install app / Add to Home screen</b> पर टैप करें।</p>') +
      '<div class="flex" style="justify-content:flex-end;margin-top:12px;"><button type="button" class="btn btn-blue" onclick="closeModal()">समझ गया</button></div>'
    );
  };
  window.v107HandleAppDownload = window.v132InstallPwa;
  window.addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); psDeferredPrompt = ev; syncAppUi_(); });
  window.addEventListener('appinstalled', () => { psIsInstalled = true; psDeferredPrompt = null; syncAppUi_(); });

  // 7. Universal Safe SVG Figure Renderer (Question + 4 Options + Result + Objection)
  function v13CleanSvg_(raw) {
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
  const v13SvgUri_ = s => { const c = v13CleanSvg_(s); return c ? ('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(c)) : ''; };
  const v13FigBox_ = q => { const u = (q && q.svg) ? v13SvgUri_(q.svg) : ''; return u ? ('<div class="ps13-fig-wrap"><img class="ps13-fig-img" src="' + u + '" alt="प्रश्न आकृति" loading="eager"></div>') : ''; };
  const v13OptFig_ = (q, i) => { const u = (q && Array.isArray(q.o_svg) && q.o_svg[i]) ? v13SvgUri_(q.o_svg[i]) : ''; return u ? ('<img class="ps13-opt-fig" src="' + u + '" alt="विकल्प आकृति" loading="eager">') : ''; };
  const getLang_ = () => { try { const v = localStorage.getItem('ps10_exam_lang'); if (v === 'hi' || v === 'en' || v === 'both') return v; } catch (e) {} return 'both'; };
  const v13QHtml_ = q => {
    const m = getLang_(), hi = esc(q.q || ''), en = (q.q_en && String(q.q_en).trim()) ? esc(q.q_en) : '';
    const t = (m === 'hi' || !en) ? ('<div>' + hi + '</div>') : (m === 'en' ? ('<div>' + en + '</div>') : ('<div>' + hi + '</div><div style="font-weight:500;font-size:13.5px;color:#334155;margin-top:4px;">' + en + '</div>'));
    return t + v13FigBox_(q);
  };
  const v13OHtml_ = (q, i) => {
    const m = getLang_(), hi = String((q.o && q.o[i]) || '').trim(), en = (Array.isArray(q.o_en) && q.o_en[i]) ? String(q.o_en[i]).trim() : '';
    const t = (m === 'hi' || !en || en === hi) ? ('<span>' + esc(hi) + '</span>') : (m === 'en' ? ('<span>' + esc(en) + '</span>') : ('<span>' + esc(hi) + '<div style="font-size:12px;color:#475569;font-weight:400;">' + esc(en) + '</div></span>'));
    return '<div style="width:100%;">' + t + v13OptFig_(q, i) + '</div>';
  };

  const _origDailyQ = window.renderDailyQ;
  window.renderDailyQ = function() {
    injectV16Css_(); syncAppUi_();
    if (typeof _origDailyQ === 'function') _origDailyQ();
    if (!DAILY || !Array.isArray(DAILY.questions)) return;
    const i = DAILY.qIdx, q = DAILY.questions[i], ch = DAILY.responses[i];
    if (!q || (!q.svg && !q.o_svg)) return;
    const hasO = Array.isArray(q.o_svg) && q.o_svg.some(Boolean);
    const opts = q.o.map((_, idx) => '<div class="opt ' + (ch === idx ? 'sel' : '') + '" onclick="DAILY.responses[' + i + ']=' + idx + ';renderDailyQ()"><b>(' + String.fromCharCode(65 + idx) + ')</b> ' + v13OHtml_(q, idx) + '</div>').join('');
    $('dlQBody').innerHTML = '<div style="font-weight:700;font-size:15px;margin-bottom:10px;"><b>Q' + (i + 1) + '.</b> ' + v13QHtml_(q) + '</div>' + (hasO ? '<div class="ps13-opt-grid">' + opts + '</div>' : opts) + (ch !== undefined ? '<button type="button" class="btn btn-out btn-sm mt" onclick="delete DAILY.responses[' + i + '];renderDailyQ()">उत्तर हटाएँ</button>' : '');
  };

  const _origCBT = window.renderCBT;
  window.renderCBT = function() {
    injectV16Css_(); syncAppUi_();
    if (typeof _origCBT === 'function') _origCBT();
    if (!CBT || !CBT.secs || !CBT.secs[CBT.secIdx]) return;
    const sec = CBT.secs[CBT.secIdx], list = CBT.questions[sec.key] || [], i = CBT.qIdx, q = list[i];
    if (!q || (!q.svg && !q.o_svg)) return;
    const k = sec.key + '_' + i, ch = CBT.responses[k], hasO = Array.isArray(q.o_svg) && q.o_svg.some(Boolean);
    const opts = q.o.map((_, idx) => '<div class="opt ' + (ch === idx ? 'sel' : '') + '" onclick="CBT.responses[\'' + k + '\']=' + idx + ';renderCBT()"><b>(' + String.fromCharCode(65 + idx) + ')</b> ' + v13OHtml_(q, idx) + '</div>').join('');
    $('cbtQBody').innerHTML = '<div style="font-weight:700;font-size:15px;margin-bottom:10px;"><b>[' + esc(sec.name) + '] Q' + (i + 1) + '.</b> ' + v13QHtml_(q) + '</div>' + (hasO ? '<div class="ps13-opt-grid">' + opts + '</div>' : opts) + (ch !== undefined ? '<button type="button" class="btn btn-out btn-sm mt" onclick="delete CBT.responses[\'' + k + '\'];renderCBT()">उत्तर हटाएँ</button>' : '');
  };

  function injectResFigs_(el, lookup) {
    if (!el) return;
    el.querySelectorAll('.ps12-qcard').forEach(card => {
      if (card.dataset.v16Fig) return;
      let qObj = null;
      const objBtn = card.querySelector('button[onclick*="openObjModal"]');
      if (objBtn) { const m = (objBtn.getAttribute('onclick') || '').match(/openObjModal\('([^']*)','([^']*)',(\d+),/); if (m) qObj = lookup(m[2], Number(m[3]), card); }
      if (!qObj) { const b = card.querySelector('b'), qm = b && String(b.textContent || '').match(/^Q(\d+)\./); if (qm) qObj = lookup(null, Number(qm[1]) - 1, card); }
      if (!qObj || (!qObj.svg && !qObj.o_svg)) return;
      card.dataset.v16Fig = '1';
      if (qObj.svg) { const ow = card.querySelector('.ps12-opts'); if (ow) ow.insertAdjacentHTML('beforebegin', v13FigBox_(qObj)); }
      if (Array.isArray(qObj.o_svg)) card.querySelectorAll('.ps12-opt').forEach((row, oIdx) => { const f = v13OptFig_(qObj, oIdx); if (f) (row.querySelector('.ps12-opt-l') || row).insertAdjacentHTML('beforeend', f); });
    });
  }

  const _origDailyRes = window.renderDailyResult;
  window.renderDailyResult = function() {
    if (typeof _origDailyRes === 'function') _origDailyRes();
    if (DAILY && Array.isArray(DAILY.questions)) injectResFigs_($('dailyResultCard'), (_, idx) => DAILY.questions[idx] || null);
    syncAppUi_();
  };

  const _origAnsKey = window.renderAnswerKey;
  window.renderAnswerKey = function(d) {
    if (typeof _origAnsKey === 'function') _origAnsKey(d);
    if (!d || !d.questions) return;
    const map = {}; ((typeof buildSecs === 'function') ? buildSecs(d.questions, d.subjects) : []).forEach(s => { map[String(s.name || '').trim()] = s.key; });
    injectResFigs_($('keyContent'), (sec, idx, card) => {
      if (sec && d.questions[sec]) return d.questions[sec][idx] || null;
      const bdg = card && card.querySelector('.between .badge.b-info');
      const sk = bdg ? map[String(bdg.textContent || '').trim()] : '';
      if (sk && d.questions[sk]) return d.questions[sk][idx] || null;
      const ks = Object.keys(d.questions); return ks.length === 1 ? (d.questions[ks[0]][idx] || null) : null;
    });
  };

  const _origObjModal = window.openObjModal;
  window.openObjModal = function(mid, sec, qi, offAns, isD) {
    if (typeof _origObjModal === 'function') _origObjModal(mid, sec, qi, offAns, isD);
    let qIt = null;
    if (isD && DAILY && Array.isArray(DAILY.questions)) qIt = DAILY.questions[qi] || null;
    else if (!isD && typeof LAST_KEY !== 'undefined' && LAST_KEY && LAST_KEY.questions && LAST_KEY.questions[sec]) qIt = LAST_KEY.questions[sec][qi] || null;
    if (!qIt || !qIt.svg) return;
    const modal = $('modalBox') || $('modalBg');
    const pv = modal && modal.querySelector('div[style*="background:#f8fafc"]');
    if (pv && !pv.querySelector('.ps13-fig-wrap')) pv.insertAdjacentHTML('beforeend', v13FigBox_(qIt));
  };

  const _origStartDaily = window.startDailyMini;
  if (typeof _origStartDaily === 'function') {
    window.startDailyMini = async function(subKey, dtKey) {
      await _origStartDaily(subKey, dtKey);
      if (window.DAILY && Array.isArray(window.DAILY.questions)) {
        const exp = Number(window.DAILY.expectedCount || window.DAILY.questions.length || 0);
        if (exp > 0 && window.DAILY.questions.length < exp) {
          window.DAILY = null;
          if ($('dailyHallCard')) $('dailyHallCard').classList.add('hidden');
          alert('⚠️ यह मिनी मॉक अभी अधूरा है। कृपया एडमिन पैनल से इसे दोबारा जनरेट करें।');
        }
      }
      syncAppUi_();
    };
  }

  // 8. Admin 503 Auto-Retry + Model Selector + Bharti/Syllabus Editor + Cleanup & Schedule
  const isRetryable503_ = msg => /503|high demand|UNAVAILABLE|overloaded|429|RESOURCE_EXHAUSTED|टाइमआउट|JSON नहीं मिला/i.test(String(msg || ''));
  async function runWithRetry_(lbl, fnCall) {
    const waits = [8, 15, 25]; let last = null;
    for (let a = 0; a <= waits.length; a++) {
      try { const r = await fnCall(); if (r && r.ok) return r; last = r || { ok: false, error: 'अज्ञात त्रुटि' }; }
      catch (e) { last = { ok: false, error: String((e && e.message) || e) }; }
      if (!isRetryable503_(last.error) || a === waits.length) return last;
      showLoader(true, `⏳ Google सर्वर व्यस्त (503) — ${waits[a]}s में ${lbl} पुनः प्रयास (${a + 2}/${waits.length + 1})...`);
      await sleep(waits[a] * 1000);
    }
    return last;
  }

  window.admGenDaily = async function(force) {
    const b = $('adm_ai_b') ? $('adm_ai_b').value : '', p = $('adm_ai_p') ? $('adm_ai_p').value : '';
    if (!b || !p) return alert('❌ कृपया पहले भर्ती और पोस्ट चुनें।');
    showLoader(true, `[${p}] सिलेबस पैटर्न जाँचा जा रहा है...`);
    try {
      const pl = await rpc('adminGetGenerationPlan', ADM_PASS, 'DAILY', '', b, p);
      if (!pl || !pl.ok) { showLoader(false); return alert('❌ ' + ((pl && pl.error) || 'प्लान नहीं मिला।')); }
      const dn = [], er = [];
      for (let i = 0; i < pl.subjects.length; i++) {
        const sk = pl.subjects[i], sn = (pl.subjectNames && pl.subjectNames[sk]) || sk;
        showLoader(true, `[${p}] ${sn} — ${i + 1}/${pl.subjects.length}...`);
        const r = await runWithRetry_(sn, () => rpc('adminGenerateDailySingleSubject', ADM_PASS, !!force, b, p, sk));
        if (r && r.ok) dn.push(r.message || sn); else er.push(`${sn}: ${(r && r.error) || 'अज्ञात त्रुटि'}`);
        if (i < pl.subjects.length - 1) await sleep(1500);
      }
      showLoader(false);
      alert((dn.length ? '✅ तैयार:\n' + dn.join('\n') + '\n\n' : '') + (er.length ? '❌ असफल:\n' + er.join('\n') : '') || 'पूरा हुआ।');
      refreshAdminData();
    } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
  };

  window.admGenFull = async function() {
    const b = $('adm_ai_b') ? $('adm_ai_b').value : '', p = $('adm_ai_p') ? $('adm_ai_p').value : '';
    const dt = ($('adm_sun_date') && $('adm_sun_date').value) || (PUB && PUB.nextSunday) || '';
    if (!b || !p) return alert('❌ कृपया पहले भर्ती और पोस्ट चुनें।');
    showLoader(true, `[${p}] फुल मॉक पैटर्न जाँचा जा रहा है...`);
    try {
      const pl = await rpc('adminGetGenerationPlan', ADM_PASS, 'FULL', dt, b, p);
      if (!pl || !pl.ok) { showLoader(false); return alert('❌ ' + ((pl && pl.error) || 'प्लान नहीं मिला।')); }
      const dk = 'FM' + Date.now();
      for (let i = 0; i < pl.subjects.length; i++) {
        const sk = pl.subjects[i], sn = (pl.subjectNames && pl.subjectNames[sk]) || sk;
        showLoader(true, `[${p}] फुल मॉक: ${sn} — ${i + 1}/${pl.subjects.length}...`);
        const r = await runWithRetry_(sn, () => rpc('adminGenerateFullMockSingleSubject', ADM_PASS, dt, b, p, sk, dk));
        if (!r || !r.ok) { showLoader(false); return alert(`❌ ${sn} बनाने में त्रुटि:\n${(r && r.error) || 'अज्ञात त्रुटि'}`); }
        if (i < pl.subjects.length - 1) await sleep(1500);
      }
      showLoader(true, `[${p}] फुल मॉक सेव हो रहा है...`);
      const fin = await rpc('adminFinalizeFullMock', ADM_PASS, dt, b, p, dk);
      showLoader(false);
      alert(fin && fin.ok ? ('✅ ' + fin.message) : ('❌ ' + ((fin && fin.error) || 'सेव नहीं हो सका।')));
      if (fin && fin.ok) refreshAdminData();
    } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
  };

  function buildSubRow_(s) {
    return '<div class="v14-sub-item" data-key="' + esc((s && s.key) || '') + '" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:8px;margin-bottom:8px;">' +
      '<div style="display:grid;grid-template-columns:2fr 70px 70px auto;gap:6px;align-items:center;">' +
        '<input type="text" class="v14-s-name" value="' + esc((s && s.name) || '') + '" placeholder="विषय का नाम">' +
        '<input type="number" class="v14-s-mini" value="' + esc(String((s && s.miniCount) || 20)) + '" min="5" max="100" title="मिनी मॉक प्रश्न">' +
        '<input type="number" class="v14-s-full" value="' + esc(String((s && s.fullCount) || 25)) + '" min="5" max="150" title="फुल मॉक प्रश्न">' +
        '<button type="button" class="btn btn-red btn-sm" onclick="this.closest(\'.v14-sub-item\').remove()">🗑️</button>' +
      '</div>' +
      '<input type="text" class="v14-s-topics" value="' + esc((s && s.topics) || '') + '" placeholder="मुख्य टॉपिक..." style="margin-top:5px;font-size:12px;">' +
    '</div>';
  }

  window.v14OpenEditBharti = async function(bKey, pName) {
    if (!bKey) return alert('❌ कृपया पहले भर्ती चुनें।');
    showLoader(true, 'भर्ती व सिलेबस लोड हो रहा है...');
    try {
      const r = await rpc('adminGetBhartiEditDetails', ADM_PASS, bKey, pName || '');
      showLoader(false);
      if (!r || !r.ok) return alert('❌ ' + ((r && r.error) || 'लोड नहीं हो सका।'));
      const subs = Array.isArray(r.subjects) ? r.subjects : [];
      const hasCA = subs.some(s => String(s.key || '').toLowerCase() === 'current_affairs' || /(समसामयिक|घटना\s*चक्र|current\s*affairs)/i.test(String(s.name || '')));
      openModal(
        '<div class="between mb"><h3 style="color:var(--navy);">✏️ भर्ती व सिलेबस एडिट (' + esc(r.bhartiKey) + ')</h3><button type="button" class="btn btn-out btn-sm" onclick="closeModal()">✕</button></div>' +
        '<div style="max-height:74vh;overflow-y:auto;padding-right:4px;">' +
          '<div class="grid2" style="gap:10px;margin-bottom:10px;">' +
            '<div><label style="font-weight:700;font-size:12px;">भर्ती का नाम</label><input id="v14_ed_blabel" type="text" value="' + esc(r.bhartiLabel) + '"></div>' +
            '<div><label style="font-weight:700;font-size:12px;">पोस्ट का नाम</label><input id="v14_ed_post" type="text" value="' + esc(r.postFolder) + '"></div>' +
          '</div>' +
          '<div style="margin-bottom:10px;"><label style="font-weight:700;font-size:12px;">सिलेबस विवरण</label><textarea id="v14_ed_lvl" rows="3" style="width:100%;font-size:13px;">' + esc(r.levelSummary) + '</textarea></div>' +
          '<div style="margin-bottom:10px;"><label style="font-weight:700;font-size:12px;">सैंपल पेपर पैटर्न</label><textarea id="v14_ed_smp" rows="2" style="width:100%;font-size:13px;">' + esc(r.sampleSummary) + '</textarea></div>' +
          '<div class="between" style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:8px 10px;margin-bottom:10px;">' +
            '<div><b style="font-size:13px;color:#1e3a8a;">📰 समसामयिकी / घटना चक्र फ़ोल्डर</b><div style="font-size:11.5px;color:#475569;">मिनी 10Q • फुल 8Q (7–10)</div></div>' +
            '<button type="button" class="btn btn-blue btn-sm" onclick="v14AddCA()">' + (hasCA ? '✅ जुड़ा है' : '➕ घटना चक्र जोड़ें') + '</button>' +
          '</div>' +
          '<div class="between mb"><b style="font-size:13px;color:var(--navy);">📚 विषय सूची</b><button type="button" class="btn btn-green btn-sm" onclick="$(\'v14_sub_list\').insertAdjacentHTML(\'beforeend\',v16EmptySubRow())">➕ नया विषय</button></div>' +
          '<div id="v14_sub_list">' + (subs.map(buildSubRow_).join('') || '<div class="alert a-info">अभी विषय नहीं हैं।</div>') + '</div>' +
        '</div>' +
        '<div class="flex" style="justify-content:flex-end;gap:8px;margin-top:12px;border-top:1px solid #e2e8f0;padding-top:10px;">' +
          '<button type="button" class="btn btn-out" onclick="closeModal()">रद्द करें</button>' +
          '<button type="button" id="v14_save_btn" class="btn btn-green" onclick="v14SaveEdit(\'' + escJs(r.bhartiKey) + '\',\'' + escJs(r.postFolder) + '\')">💾 सेव करें</button>' +
        '</div>'
      );
    } catch (e) { showLoader(false); alert('❌ ' + (e.message || e)); }
  };

  window.v16EmptySubRow = () => buildSubRow_({ key: '', name: '', miniCount: 20, fullCount: 25, topics: '' });
  window.v14AddCA = function() {
    const box = $('v14_sub_list'); if (!box) return;
    if (Array.from(box.querySelectorAll('.v14-sub-item')).some(el => el.dataset.key === 'current_affairs')) return alert('✅ घटना चक्र फ़ोल्डर पहले से जुड़ा है!');
    const a = box.querySelector('.alert'); if (a) a.remove();
    box.insertAdjacentHTML('beforeend', buildSubRow_({ key: 'current_affairs', name: 'समसामयिकी / घटना चक्र (Current Affairs)', miniCount: 10, fullCount: 8, topics: 'राष्ट्रीय व अंतरराष्ट्रीय समसामयिकी घटना चक्र, योजनाएँ, पुरस्कार, खेल, नियुक्तियाँ, बजट व सूचकांक' }));
  };

  window.v14SaveEdit = async function(bKey, oldPost) {
    const subjects = [];
    document.querySelectorAll('#v14_sub_list .v14-sub-item').forEach(el => {
      const name = (el.querySelector('.v14-s-name') || {}).value.trim(); if (!name) return;
      subjects.push({ key: el.dataset.key || '', name, miniCount: Number((el.querySelector('.v14-s-mini') || {}).value) || 20, fullCount: Number((el.querySelector('.v14-s-full') || {}).value) || 25, topics: (el.querySelector('.v14-s-topics') || {}).value.trim() });
    });
    const btn = $('v14_save_btn'); if (btn) { btn.disabled = true; btn.textContent = 'सेव हो रहा है...'; }
    try {
      const r = await rpc('adminUpdateBhartiAndSyllabus', ADM_PASS, {
        bhartiKey: bKey, bhartiLabel: ($('v14_ed_blabel') || {}).value.trim(),
        oldPostFolder: oldPost, newPostFolder: (($('v14_ed_post') || {}).value || oldPost).trim(),
        levelSummary: ($('v14_ed_lvl') || {}).value.trim(), sampleSummary: ($('v14_ed_smp') || {}).value.trim(), subjects
      });
      if (!r || !r.ok) { if (btn) { btn.disabled = false; btn.textContent = '💾 सेव करें'; } return alert('❌ ' + ((r && r.error) || 'त्रुटि')); }
      closeModal(); alert(r.message);
      if (typeof refreshAdminData === 'function') refreshAdminData();
      if (typeof loadPublicState === 'function') loadPublicState();
    } catch (e) { if (btn) { btn.disabled = false; btn.textContent = '💾 सेव करें'; } alert('❌ ' + (e.message || e)); }
  };

  function patchAdminControls_() {
    const sel = $('adm_api_model');
    if (sel) {
      const saved = (ADM_DATA && ADM_DATA.settings && ADM_DATA.settings.geminiModel) || 'gemini-4-hydrogen';
      const opts = [
        { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Free Tier — Recommended)' },
        { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Paid API Only — Auto Free Backup)' },
        { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Free Tier — Fast)' },
        { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash (Free Tier — Balanced)' },
        { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Free Tier — High Accuracy)' },
        { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite (Free Tier — Backup)' }
      ];
      sel.innerHTML = opts.map(o => `<option value="${o.id}" ${saved === o.id ? 'selected' : ''}>${o.label}</option>`).join('');
      if (!opts.some(o => o.id === saved)) sel.value = 'gemini-4-hydrogen';
    }

    ['adm_doc_p', 'adm_ai_p'].forEach(selId => {
      const pSel = $(selId), bSel = $(selId.replace('_p', '_b'));
      if (!pSel || !bSel || $('v14_btn_' + selId)) return;
      const btn = document.createElement('button');
      btn.id = 'v14_btn_' + selId; btn.type = 'button'; btn.className = 'btn btn-amber btn-sm'; btn.style.marginLeft = '6px';
      btn.textContent = '✏️ भर्ती / सिलेबस एडिट';
      btn.onclick = () => window.v14OpenEditBharti(bSel.value, pSel.value);
      pSel.parentNode.insertBefore(btn, pSel.nextSibling);
    });

    const admRoot = $('adminPortalView') || $('adminView') || $('adminDashboard') || document.body;
    admRoot.querySelectorAll('tr').forEach(tr => {
      if (tr.dataset.v14RowDone) return;
      const actBtn = tr.querySelector('button[onclick*="admDelBp"], button[onclick*="admDelCustom"], button[onclick*="adminDeleteBlueprint"]');
      if (!actBtn) return;
      const m = (actBtn.getAttribute('onclick') || '').match(/\(\s*'([^']+)'\s*,\s*'([^']*)'/);
      if (!m) return;
      tr.dataset.v14RowDone = '1';
      const edBtn = document.createElement('button');
      edBtn.type = 'button'; edBtn.className = 'btn btn-blue btn-sm'; edBtn.style.marginRight = '5px'; edBtn.textContent = '✏️ एडिट';
      edBtn.onclick = () => window.v14OpenEditBharti(m[1], m[2]);
      actBtn.parentNode.insertBefore(edBtn, actBtn);
    });

    if (!$('v16CleanSchedBtn')) {
      const bar = admRoot.querySelector('.flex') || admRoot;
      const btn = document.createElement('button');
      btn.id = 'v16CleanSchedBtn'; btn.type = 'button'; btn.className = 'btn btn-amber btn-sm';
      btn.textContent = '🧹 अधूरे मॉक हटाएँ + रात शेड्यूल चालू करें';
      btn.onclick = async () => {
        if (!confirm('पुराने अधूरे/गलत मॉक हटाकर, घटना चक्र फ़ोल्डर सिंक करें और रात 12–7 (मिनी) व रविवार रात 12–8 (फुल) शेड्यूल चालू करें?')) return;
        showLoader(true, 'सफ़ाई व शेड्यूल सेट हो रहा है...');
        try { const r = await rpc('v16_adminCleanAndSchedule', ADM_PASS); showLoader(false); alert((r && r.message) || 'पूरा हुआ।'); refreshAdminData(); }
        catch (e) { showLoader(false); alert('❌ ' + ((e && e.message) || e)); }
      };
      bar.appendChild(btn);
    }
  }

  // 9. Lifecycle Hooks + Debounced MutationObserver + Auto Banner Slider
  const _origAdm = window.renderAdminDashboard;
  window.renderAdminDashboard = function() { if (typeof _origAdm === 'function') _origAdm(); setTimeout(() => { patchAdminControls_(); syncAppUi_(); }, 70); };
  const _origHome = window.renderPublicHome;
  window.renderPublicHome = function() { if (typeof _origHome === 'function') _origHome(); setTimeout(syncAppUi_, 40); };
  const _origStuHdr = window.renderStudentHeader;
  window.renderStudentHeader = function() { if (typeof _origStuHdr === 'function') _origStuHdr(); setTimeout(syncAppUi_, 40); };
  const _origSetView = window.setView;
  window.setView = function(mode) { if (typeof _origSetView === 'function') _origSetView(mode); setTimeout(syncAppUi_, 40); };

  function bootV16_() {
    syncAppUi_(); checkSecretHash_();
    if (!psSlideTimer) psSlideTimer = setInterval(() => { if (psAppTab === 'home' && !isExamOrAdmin_()) { psSlideIdx++; renderAppHomeGrid_(); } }, 4500);
    if (window.MutationObserver) {
      let mutT = null;
      new MutationObserver(() => { clearTimeout(mutT); mutT = setTimeout(applyBrandingAndGuards_, 80); }).observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootV16_);
  else bootV16_();
})();
// === END OF PARIKSHA SETU v16.0 app.js ===
