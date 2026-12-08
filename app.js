const BHARTI_POSTS = {
  DEFENCE: ['CRPF - Constable (Tradesmen)', 'BSF - Constable (Tradesmen)', 'CISF - Constable (Tradesmen)'],
  UK_GROUP_C: ['Patwari / Lekhpal', 'VDO / VPDO', 'Other Group C Posts'],
  RAILWAY: ['NTPC', 'Station Master', 'Other Railway Posts'],
  OTHER: ['General Competitive', 'Police / Constable', 'Other Posts']
};

const BHARTI_LABELS = {
  DEFENCE: 'BSF / CISF / CRPF ट्रेड्समैन',
  UK_GROUP_C: 'उत्तराखंड ग्रुप C भर्ती',
  RAILWAY: 'रेलवे भर्ती (Railway)',
  OTHER: 'अन्य सरकारी भर्तियाँ'
};

const urlP = new URLSearchParams(window.location.search);
const INIT_PARAMS = {
  admin: urlP.get('admin') || '',
  tab: urlP.get('tab') || '',
  roll: urlP.get('roll') || '',
  pass: urlP.get('pass') || '',
  mock: urlP.get('mock') || '',
  reg: urlP.get('reg') || '',
  name: urlP.get('name') || '',
  date: urlP.get('date') || '',
  bharti: urlP.get('bharti') || '',
  post: urlP.get('post') || ''
};

const SEC_META = [
  {key:'gk',name:'सामान्य ज्ञान (GK)'},
  {key:'math',name:'गणित (Math)'},
  {key:'reasoning',name:'तर्कशक्ति (Reasoning)'},
  {key:'hindi',name:'सामान्य हिंदी (Hindi)'}
];

let PUBLIC_STATE = null, ADMIN_PASS = '', ADMIN_DATA = null;
let CBT = null, CBT_TIMER = null, DAILY = null, DL_TIMER = null, LAST_KEY_DATA = null;
let LOCKED_STUDENT = null, STUDENT_PATTERN = null;

function populatePostSelect(selectEl, bhartiId, includeAllOption, selectedPost) {
  if (!selectEl) return;
  const list = BHARTI_POSTS[bhartiId] || [];
  let opts = includeAllOption ? '<option value="">सभी पोस्ट फोल्डर</option>' : '';
  if (!bhartiId && includeAllOption) {
    Object.values(BHARTI_POSTS).forEach(arr => {
      arr.forEach(p => { opts += `<option value="${p}">${p}</option>`; });
    });
  } else {
    list.forEach(p => { opts += `<option value="${p}">${p}</option>`; });
  }
  selectEl.innerHTML = opts;
  if (selectedPost && [...selectEl.options].some(o => o.value === selectedPost)) {
    selectEl.value = selectedPost;
  }
}

function onApplyBhartiChange() {
  const b = document.getElementById('f_bharti').value;
  populatePostSelect(document.getElementById('f_post'), b, false);
  updateNegHint();
}

function updateNegHint() {
  const b = document.getElementById('f_bharti').value;
  const p = document.getElementById('f_post').value;
  if (b === 'DEFENCE') {
    document.getElementById('negHint').innerHTML = p.indexOf('CRPF') !== -1
      ? '⚠️ <b>CRPF नियम:</b> 1/4 (-0.25) नेगेटिव मार्किंग लागू।'
      : `✅ <b>${p} नियम:</b> कोई नेगेटिव मार्किंग नहीं (0)।`;
  } else if (b === 'RAILWAY') {
    document.getElementById('negHint').innerHTML = `ℹ️ <b>${p} नियम:</b> 1/3 नेगेटिव मार्किंग लागू। आपको केवल <b>${p}</b> के मॉक व मिनी मॉक दिखेंगे।`;
  } else if (b === 'UK_GROUP_C') {
    document.getElementById('negHint').innerHTML = `ℹ️ <b>${p} नियम:</b> 1/4 (-0.25) नेगेटिव मार्किंग लागू। आपको केवल <b>${p}</b> के मॉक व मिनी मॉक दिखेंगे।`;
  } else {
    document.getElementById('negHint').innerHTML = `ℹ️ <b>${p} नियम:</b> आपको केवल <b>${p}</b> के मॉक व मिनी मॉक दिखेंगे।`;
  }
}

function onAdminBhartiChange(bIdEl, pIdEl, selPost) {
  populatePostSelect(document.getElementById(pIdEl), document.getElementById(bIdEl).value, false, selPost);
}

async function rpc(fnName, ...args) {
  if (!API_URL || API_URL.includes('APNA_EXEC_URL')) {
    alert('कृपया index.html की लाइन 11 में API_URL के अंदर अपना Apps Script /exec लिंक पेस्ट करें।');
    throw new Error('API_URL not set');
  }
  const loaderEl = document.getElementById('loader');
  if (loaderEl.classList.contains('hidden')) showLoader(true, 'सर्वर से जुड़ रहा है...');
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fnName, args: args })
    });
    const data = await res.json();
    showLoader(false);
    return data;
  } catch (err) {
    showLoader(false);
    alert('सर्वर कनेक्शन त्रुटि: ' + (err.message || err));
    throw err;
  }
}

function showLoader(on, msg) {
  if (msg) document.getElementById('loaderMsg').textContent = msg;
  else if (!on) document.getElementById('loaderMsg').textContent = 'सर्वर से जुड़ रहा है...';
  document.getElementById('loader').classList.toggle('hidden', !on);
}

function showTab(tab) {
  ['home','apply','admit','exam','daily','key','result','admin'].forEach(t =>
    document.getElementById('tab-' + t).classList.toggle('hidden', t !== tab)
  );
  document.querySelectorAll('#mainNav button').forEach(b =>
    b.classList.toggle('active', b.dataset.tab === tab)
  );
}

let tapCount = 0, tapTimer = null;
document.getElementById('emblemTap').addEventListener('click', () => {
  tapCount++; clearTimeout(tapTimer);
  tapTimer = setTimeout(() => tapCount = 0, 3000);
  if (tapCount >= 5) { tapCount = 0; openAdminLoginModal(); }
});
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') { e.preventDefault(); openAdminLoginModal(); }
});

function openAdminLoginModal() {
  openModal(`
    <h3>🔐 परीक्षा सेतु — एडमिन लॉगिन</h3>
    <label>एडमिन पासवर्ड दर्ज करें</label>
    <input type="password" id="adm_pwd_in" placeholder="डिफ़ॉल्ट: admin123">
    <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end;">
      <button class="btn btn-outline" onclick="closeModal()">रद्द करें</button>
      <button class="btn btn-green" onclick="doAdminLogin()">लॉगिन करें</button>
    </div>
  `);
}

async function doAdminLogin() {
  const p = document.getElementById('adm_pwd_in').value.trim();
  const res = await rpc('adminGetDashboard', p);
  if (!res.ok) return alert(res.error);
  ADMIN_PASS = p; ADMIN_DATA = res; closeModal(); renderAdminAll(); showTab('admin');
}

function logoutAdmin() { ADMIN_PASS = ''; ADMIN_DATA = null; showTab('home'); initPortal(); }
function openModal(html) { document.getElementById('modalBox').innerHTML = html; document.getElementById('modalBg').classList.remove('hidden'); }
function closeModal() { document.getElementById('modalBg').classList.add('hidden'); }

function saveLocalStudent_(obj) {
  try { localStorage.setItem('pariksha_setu_student', JSON.stringify(obj)); } catch (e) {}
}

function getLocalStudent_() {
  try {
    const raw = localStorage.getItem('pariksha_setu_student');
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

async function lockStudentToOwnBharti(idVal, silent) {
  const q = String(idVal || '').trim();
  if (!q) return false;
  try {
    const res = await rpc('getStudentApprovedArchive', q);
    if (!res.ok) {
      if (!silent) alert(res.error);
      return false;
    }
    LOCKED_STUDENT = res.student;
    STUDENT_PATTERN = res.pattern || null;
    saveLocalStudent_(res.student);

    const b = res.student.Bharti;
    const p = res.student.PostFolder;

    const exB = document.getElementById('ex_bharti');
    const dlB = document.getElementById('dl_bharti');
    if (exB) { exB.value = b; exB.disabled = true; }
    if (dlB) { dlB.value = b; dlB.disabled = true; }

    const exP = document.getElementById('ex_post');
    const dlP = document.getElementById('dl_post');
    populatePostSelect(exP, b, false, p);
    populatePostSelect(dlP, b, false, p);
    if (exP) exP.disabled = true;
    if (dlP) dlP.disabled = true;

    if (document.getElementById('dl_reg') && !document.getElementById('dl_reg').value) {
      document.getElementById('dl_reg').value = res.student.RegNo;
    }
    if (document.getElementById('dl_name') && !document.getElementById('dl_name').value) {
      document.getElementById('dl_name').value = res.student.Name;
    }

    const noticeEl = document.getElementById('autoFillNotice');
    if (noticeEl) {
      noticeEl.innerHTML = `✅ <b>${res.student.Name} (${res.student.RegNo})</b> — आपको केवल आपकी चुनी हुई पोस्ट <b>(${p})</b> के फुल मॉक व मिनी मॉक दिखाए जा रहे हैं। <button type="button" class="btn btn-outline btn-sm" style="margin-left:8px;" onclick="unlockStudentFilter()">🔄 अन्य छात्र बदलें</button>`;
      noticeEl.classList.remove('hidden');
    }

    PUBLIC_STATE.savedMocks = res.savedMocks || [];
    PUBLIC_STATE.savedDailyDates = res.savedDailyDates || [];
    renderSavedFullMocks();
    renderSavedDailyDates();
    return true;
  } catch (e) {
    return false;
  }
}

async function unlockStudentFilter() {
  LOCKED_STUDENT = null;
  STUDENT_PATTERN = null;
  try { localStorage.removeItem('pariksha_setu_student'); } catch (e) {}
  ['ex_bharti', 'ex_post', 'dl_bharti', 'dl_post'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.disabled = false;
  });
  document.getElementById('ex_roll').value = '';
  document.getElementById('ex_pass').value = '';
  document.getElementById('dl_reg').value = '';
  document.getElementById('dl_name').value = '';
  const noticeEl = document.getElementById('autoFillNotice');
  if (noticeEl) noticeEl.classList.add('hidden');

  document.getElementById('ex_bharti').value = '';
  populatePostSelect(document.getElementById('ex_post'), '', true);
  PUBLIC_STATE.savedMocks = (PUBLIC_STATE._allMocks || []).slice();
  renderSavedFullMocks();
  await refreshDailyArchiveForSelection();
}

async function initPortal() {
  onApplyBhartiChange();
  populatePostSelect(document.getElementById('ex_post'), '', true);
  populatePostSelect(document.getElementById('dl_post'), 'DEFENCE', false);
  populatePostSelect(document.getElementById('ai_post'), 'DEFENCE', false);
  populatePostSelect(document.getElementById('mk_post'), 'DEFENCE', false);
  populatePostSelect(document.getElementById('pdf_post'), 'DEFENCE', false);

  const exRollEl = document.getElementById('ex_roll');
  if (exRollEl && !exRollEl.dataset.bound) {
    exRollEl.dataset.bound = '1';
    exRollEl.addEventListener('change', () => {
      if (exRollEl.value.trim()) lockStudentToOwnBharti(exRollEl.value.trim(), true);
    });
  }
  const dlRegEl = document.getElementById('dl_reg');
  if (dlRegEl && !dlRegEl.dataset.bound) {
    dlRegEl.dataset.bound = '1';
    dlRegEl.addEventListener('change', () => {
      if (dlRegEl.value.trim()) lockStudentToOwnBharti(dlRegEl.value.trim(), true);
    });
  }

  try {
    PUBLIC_STATE = await rpc('getPublicState');
    PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
    renderHome();
    applyLocks();
    renderSavedFullMocks();
    renderSavedDailyDates();

    if (INIT_PARAMS.admin === '1') { openAdminLoginModal(); return; }

    const lockId = INIT_PARAMS.roll || INIT_PARAMS.reg || (getLocalStudent_() ? getLocalStudent_().RegNo : '');
    if (lockId) {
      await lockStudentToOwnBharti(lockId, true);
    }

    if (INIT_PARAMS.tab) {
      showTab(INIT_PARAMS.tab);
      if (INIT_PARAMS.tab === 'exam') {
        if (INIT_PARAMS.roll) document.getElementById('ex_roll').value = INIT_PARAMS.roll;
        if (INIT_PARAMS.pass) document.getElementById('ex_pass').value = INIT_PARAMS.pass;
        if (INIT_PARAMS.mock) setMockDropdownValue(INIT_PARAMS.mock);
      } else if (INIT_PARAMS.tab === 'daily') {
        if (INIT_PARAMS.reg) document.getElementById('dl_reg').value = INIT_PARAMS.reg;
        if (INIT_PARAMS.name) document.getElementById('dl_name').value = INIT_PARAMS.name;
        if (INIT_PARAMS.date) {
          const sel = document.getElementById('dl_date');
          if ([...sel.options].some(o => o.value === INIT_PARAMS.date)) {
            sel.value = INIT_PARAMS.date;
            renderDailySubjectCards();
          }
        }
      }
    }
    if (typeof onPortalReadyCustom === 'function') onPortalReadyCustom();
  } catch (e) {}
}

function setMockDropdownValue(mockId) {
  const sel = document.getElementById('ex_mock');
  if (!sel || !mockId) return;
  const exists = [...sel.options].some(o => o.value === mockId);
  if (!exists) {
    const opt = document.createElement('option');
    opt.value = mockId;
    opt.textContent = mockId;
    sel.appendChild(opt);
  }
  sel.value = mockId;
}

function onExamFilterChange() {
  if (LOCKED_STUDENT) return;
  const b = document.getElementById('ex_bharti').value;
  populatePostSelect(document.getElementById('ex_post'), b, true);
  reloadFilteredArchiveForExam();
}

function onExamPostChange() {
  if (LOCKED_STUDENT) return;
  reloadFilteredArchiveForExam();
}

function reloadFilteredArchiveForExam() {
  const b = document.getElementById('ex_bharti').value;
  const p = document.getElementById('ex_post').value;
  const all = (PUBLIC_STATE && PUBLIC_STATE._allMocks) ? PUBLIC_STATE._allMocks : ((PUBLIC_STATE && PUBLIC_STATE.savedMocks) || []);
  if (PUBLIC_STATE && !PUBLIC_STATE._allMocks) PUBLIC_STATE._allMocks = all;
  PUBLIC_STATE.savedMocks = all.filter(m => (!b || m.Bharti === b) && (!p || m.PostFolder === p));
  renderSavedFullMocks();
}

function renderSavedFullMocks() {
  const mocks = (PUBLIC_STATE && PUBLIC_STATE.savedMocks) ? PUBLIC_STATE.savedMocks : [];
  const sel = document.getElementById('ex_mock');
  const box = document.getElementById('savedFullMockArchive');
  if (!mocks.length) {
    sel.innerHTML = '<option value="">इस भर्ती/पोस्ट का मॉक अभी उपलब्ध नहीं</option>';
    box.innerHTML = '<div class="alert a-warn">इस भर्ती/पोस्ट के लिए अभी कोई फुल मॉक टेस्ट सेव नहीं है।</div>';
    return;
  }
  sel.innerHTML = mocks.map(m =>
    `<option value="${m.MockId}">${m.MockId} — ${m.Title} (${m.ExamDate || '-'})</option>`
  ).join('');

  box.innerHTML = `
    <h3 style="margin:0 0 8px;color:var(--navy);font-size:15px;">📅 Date-Wise सेव्ड फुल मॉक टेस्ट (${mocks.length})</h3>
    <div class="tbl-wrap">
      <table>
        <tr><th>मॉक कोड</th><th>भर्ती / पोस्ट</th><th>तिथि</th><th>टेस्ट का नाम</th><th>कार्रवाई</th></tr>
        ${mocks.map(m => `
          <tr>
            <td><b>${m.MockId}</b></td>
            <td><span class="badge b-info">${m.PostFolder || m.Bharti || '-'}</span></td>
            <td>${m.ExamDate || '-'}</td>
            <td>${m.Title}</td>
            <td><button class="btn btn-blue btn-sm" onclick="selectSavedFullMock('${m.MockId}')">चुनें</button></td>
          </tr>
        `).join('')}
      </table>
    </div>`;
}

function selectSavedFullMock(mockId) {
  setMockDropdownValue(mockId);
  document.getElementById('ex_roll').focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function onDailyFilterChange() {
  if (LOCKED_STUDENT) return;
  const b = document.getElementById('dl_bharti').value;
  populatePostSelect(document.getElementById('dl_post'), b, false);
  await refreshDailyArchiveForSelection();
}

async function refreshDailyArchiveForSelection() {
  const b = document.getElementById('dl_bharti').value;
  const p = document.getElementById('dl_post').value;
  const res = await rpc('getSavedTestsArchive', b, p);
  if (res.ok) {
    PUBLIC_STATE.savedDailyDates = res.savedDailyDates;
    renderSavedDailyDates();
  }
}

function renderSavedDailyDates() {
  const today = (PUBLIC_STATE && PUBLIC_STATE.today) ? PUBLIC_STATE.today : '';
  const savedDates = (PUBLIC_STATE && PUBLIC_STATE.savedDailyDates) ? PUBLIC_STATE.savedDailyDates : [];
  const sel = document.getElementById('dl_date');

  const dateMap = {};
  savedDates.forEach(d => { dateMap[d.dateKey] = d.subjects || []; });

  const allDates = [];
  if (today) allDates.push(today);
  savedDates.forEach(d => {
    if (d.dateKey && allDates.indexOf(d.dateKey) === -1) allDates.push(d.dateKey);
  });

  sel.innerHTML = allDates.map(dt => {
    const subs = dateMap[dt] || [];
    const tag = dt === today ? ' (आज)' : '';
    const info = subs.length ? ` — ${subs.length} विषय सेव्ड` : ' — नया/तैयार नहीं';
    return `<option value="${dt}">${dt}${tag}${info}</option>`;
  }).join('');

  renderDailySubjectCards();
}

function pickDailyDate(dt) {
  document.getElementById('dl_date').value = dt;
  renderDailySubjectCards();
}

function renderDailySubjectCards() {
  const today = (PUBLIC_STATE && PUBLIC_STATE.today) ? PUBLIC_STATE.today : '';
  const savedDates = (PUBLIC_STATE && PUBLIC_STATE.savedDailyDates) ? PUBLIC_STATE.savedDailyDates : [];
  const selDate = document.getElementById('dl_date').value || today;
  const selPost = document.getElementById('dl_post').value || '';

  const dateMap = {};
  savedDates.forEach(d => { dateMap[d.dateKey] = d.subjects || []; });
  const availSubs = dateMap[selDate] || [];

  const chipDates = [];
  if (today) chipDates.push(today);
  savedDates.slice(0, 12).forEach(d => {
    if (d.dateKey && chipDates.indexOf(d.dateKey) === -1) chipDates.push(d.dateKey);
  });

  let headerNote = '';
  if (LOCKED_STUDENT) {
    headerNote = `<div class="alert a-ok" style="margin-bottom:8px;">🔒 <b>${LOCKED_STUDENT.Name} (${LOCKED_STUDENT.RegNo})</b> — केवल आपकी पोस्ट <b>(${LOCKED_STUDENT.PostFolder})</b> के दैनिक मिनी मॉक दिख रहे हैं। <button type="button" class="btn btn-outline btn-sm" style="margin-left:6px;" onclick="unlockStudentFilter()">🔄 अन्य छात्र बदलें</button></div>`;
  }

  document.getElementById('dailyDateQuickChips').innerHTML = headerNote + (chipDates.length > 1
    ? `<div style="font-size:12px;color:var(--gray);margin-bottom:4px;"><b>सेव्ड तारीखें (${selPost}):</b></div>` +
      chipDates.map(dt =>
        `<button type="button" class="archive-chip ${dt===selDate?'active':''}" onclick="pickDailyDate('${dt}')">📅 ${dt}${dt===today?' (आज)':''}</button>`
      ).join('')
    : '');

  const isToday = selDate === today;
  const patSecs = (STUDENT_PATTERN && STUDENT_PATTERN.sections) ? STUDENT_PATTERN.sections : null;
  const qCnt = (STUDENT_PATTERN && STUDENT_PATTERN.miniMockCount) ? STUDENT_PATTERN.miniMockCount : 25;

  const visibleSecs = SEC_META.filter(sec => {
    if (availSubs.indexOf(sec.key) !== -1) return true;
    if (patSecs && patSecs[sec.key] !== undefined && Number(patSecs[sec.key]) <= 0) return false;
    return true;
  });

  document.getElementById('dailySubjectCards').innerHTML = visibleSecs.map(sec => {
    const hasSaved = availSubs.indexOf(sec.key) !== -1;
    const canStart = hasSaved || isToday;
    const statusBadge = hasSaved
      ? '<span class="badge b-on">✅ सेव्ड उपलब्ध</span>'
      : (isToday ? '<span class="badge b-info">⚡ आज का टेस्ट</span>' : '<span class="badge b-off">सेव्ड नहीं</span>');
    return `
      <div class="stat">
        <b>${sec.name}</b>
        <span>${selPost} • ${selDate} • ${qCnt} प्रश्न</span>
        <div style="margin:6px 0;">${statusBadge}</div>
        <button class="btn btn-blue btn-sm" ${canStart ? '' : 'disabled'} onclick="startDaily('${sec.key}')">
          ${hasSaved ? '🚀 सेव्ड टेस्ट शुरू करें' : (isToday ? '🚀 शुरू करें' : 'उपलब्ध नहीं')}
        </button>
      </div>`;
  }).join('');
}

function renderHome() {
  const s = PUBLIC_STATE;
  const bCounts = s.bhartiCounts || {};
  const badge = (label, on, txtOn, txtOff) => `<div class="stat" style="text-align:left;"><div style="font-size:12px;color:var(--gray);">${label}</div><div style="margin-top:6px;"><span class="badge ${on?'b-on':'b-off'}">${on?txtOn:txtOff}</span></div></div>`;
  document.getElementById('phaseBadges').innerHTML =
    badge('1. ऑनलाइन आवेदन', s.registrationOpen, '🟢 सक्रिय', '🔴 बंद') +
    badge('2. ई-एडमिट कार्ड', s.admitCardReleased, '🟢 जारी', '🔒 प्रतीक्षित') +
    badge('3. फुल CBT परीक्षा (Post-Wise)', true, `🟢 ${(s._allMocks||s.savedMocks||[]).length} मॉक सक्रिय`, '') +
    badge('4. दैनिक मिनी मॉक (Date-Wise)', true, `⚡ ${(s.savedDailyDates||[]).length} दिन सेव्ड`, '') +
    badge('5. उत्तर कुंजी व आपत्ति', s.answerKeyPublished, '🟢 ऑटो सक्रिय', '🔒 एडमिन नियंत्रण में') +
    badge('6. फाइनल रिजल्ट', s.resultPublished, '🏆 घोषित', '🔒 प्रतीक्षित');

  document.getElementById('bhartiCards').innerHTML =
    `<div class="stat"><b>${bCounts.DEFENCE||0}</b><span>BSF / CISF / CRPF</span></div>` +
    `<div class="stat"><b>${bCounts.UK_GROUP_C||0}</b><span>उत्तराखंड ग्रुप C</span></div>` +
    `<div class="stat"><b>${bCounts.RAILWAY||0}</b><span>रेलवे (NTPC / Station Master)</span></div>` +
    `<div class="stat"><b>${bCounts.OTHER||0}</b><span>अन्य भर्तियाँ</span></div>`;

  document.getElementById('catCards').innerHTML =
    `<div class="stat"><b>${s.totalStudents}</b><span>कुल आवेदन</span></div>` +
    ['UR','OBC','EWS','SC','ST'].map(c => `<div class="stat"><b>${s.catCounts[c]||0}</b><span>${c}</span></div>`).join('');
}

function applyLocks() {
  const s = PUBLIC_STATE;
  document.getElementById('applyClosedMsg').classList.toggle('hidden', s.registrationOpen);
  document.getElementById('regForm').classList.toggle('hidden', !s.registrationOpen);
  document.getElementById('admitLockMsg').classList.toggle('hidden', s.admitCardReleased);
  document.getElementById('admitLoginBox').classList.toggle('hidden', !s.admitCardReleased);
  document.getElementById('keyLockMsg').classList.toggle('hidden', s.answerKeyPublished);
  document.getElementById('keyLoginBox').classList.toggle('hidden', !s.answerKeyPublished);
  document.getElementById('resLockMsg').classList.toggle('hidden', s.resultPublished);
  document.getElementById('resLoginBox').classList.toggle('hidden', !s.resultPublished);
}

async function handleRegister(e) {
  e.preventDefault();
  const emailVal = document.getElementById('f_email').value.trim();
  if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
    return alert('कृपया अपनी मेल सही भरें, अन्यथा आपको एग्जाम लिंक प्राप्त नहीं होगी।');
  }
  const bVal = document.getElementById('f_bharti').value;
  const pVal = document.getElementById('f_post').value;
  const res = await rpc('registerStudent', {
    bharti: bVal,
    postFolder: pVal,
    recruitment: pVal.indexOf('CRPF') !== -1 ? 'CRPF' : (pVal.indexOf('BSF') !== -1 ? 'BSF' : (pVal.indexOf('CISF') !== -1 ? 'CISF' : bVal)),
    trade: pVal,
    name: document.getElementById('f_name').value.trim(),
    fatherName: document.getElementById('f_father').value.trim(),
    dob: document.getElementById('f_dob').value,
    gender: document.getElementById('f_gender').value,
    category: document.getElementById('f_cat').value,
    mobile: document.getElementById('f_mobile').value.trim(),
    email: emailVal
  });
  if (!res.ok) return alert(res.error);
  const st = res.student;
  const mailBadge = res.emailStatus === 'SENT'
    ? `<span class="badge b-on">✅ आपके ईमेल (${st.Email}) पर Auto-Fill बटन भेज दिया गया है!</span>`
    : `<span class="badge b-warn">ℹ️ ईमेल स्थिति: ${res.emailStatus} (${res.emailDetail})</span>`;
  document.getElementById('regReceiptBody').innerHTML = `
    <div class="alert a-ok">${mailBadge}</div>
    <table>
      <tr><th>भर्ती / पोस्ट</th><td><b>${BHARTI_LABELS[st.Bharti]||st.Bharti}</b> — <b>${st.PostFolder}</b></td></tr>
      <tr><th>पंजीकरण संख्या</th><td><b style="color:var(--blue);font-size:16px;">${st.RegNo}</b></td></tr>
      <tr><th>रोल नंबर (${st.MockId})</th><td><b style="color:var(--green);font-size:16px;">${st.RollNo}</b></td></tr>
      <tr><th>लॉगिन पासवर्ड</th><td><b style="color:var(--red);font-size:16px;">${st.Password}</b></td></tr>
      <tr><th>नाम / पिता का नाम</th><td>${st.Name} / ${st.FatherName}</td></tr>
      <tr><th>श्रेणी / मोबाइल</th><td>${st.Category} / +91-${st.Mobile}</td></tr>
      <tr><th>पंजीकृत ईमेल</th><td><b>${st.Email}</b></td></tr>
      ${st.ExamLink ? `<tr><th>सीधा Auto-Fill परीक्षा बटन</th><td><a class="btn btn-green btn-sm" href="${st.ExamLink}" target="_blank">💻 अभी फुल मॉक शुरू करें</a></td></tr>` : ''}
    </table>`;
  document.getElementById('applyFormCard').classList.add('hidden');
  document.getElementById('regReceiptCard').classList.remove('hidden');

  PUBLIC_STATE = await rpc('getPublicState');
  PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
  renderHome();
  await lockStudentToOwnBharti(st.RegNo, true);
}

function resetApplyForm() {
  document.getElementById('regForm').reset();
  onApplyBhartiChange();
  document.getElementById('regReceiptCard').classList.add('hidden');
  document.getElementById('applyFormCard').classList.remove('hidden');
}

async function loadAdmitCard() {
  const id = document.getElementById('ad_id').value.trim(), pw = document.getElementById('ad_pass').value.trim();
  if (!id || !pw) return alert('पंजीकरण/रोल नंबर व पासवर्ड दोनों दर्ज करें।');
  const res = await rpc('fetchAdmitCard', id, pw);
  if (!res.ok) return alert(res.error);
  const st = res.student, rl = res.roll;
  document.getElementById('admitPrintBox').innerHTML = `
    <div style="border:2px solid var(--navy);padding:16px;border-radius:8px;">
      <div style="text-align:center;border-bottom:2px solid var(--navy);padding-bottom:8px;margin-bottom:12px;">
        <h2 style="margin:0;border:none;">परीक्षा सेतु — ई-प्रवेश पत्र</h2>
      </div>
      <table>
        <tr><th>पंजीकरण संख्या</th><td><b>${st.RegNo}</b></td><th>रोल नंबर</th><td><b style="color:var(--blue);">${rl.RollNo}</b></td></tr>
        <tr><th>अभ्यर्थी का नाम</th><td>${st.Name}</td><th>पिता का नाम</th><td>${st.FatherName}</td></tr>
        <tr><th>भर्ती / पोस्ट</th><td><b>${BHARTI_LABELS[st.Bharti]||st.Bharti}</b></td><td><b>${st.PostFolder}</b></td></tr>
        <tr><th>श्रेणी / जन्म तिथि</th><td><b>${st.Category}</b> / ${st.DOB}</td><th>मॉक कोड</th><td><b>${rl.MockId}</b></td></tr>
        <tr><th>परीक्षा तिथि</th><td><b>${rl.ExamDate}</b></td><th>समय</th><td>${rl.Shift}</td></tr>
      </table>
    </div>
    <button class="btn btn-blue no-print" style="margin-top:10px;" onclick="window.print()">🖨️ एडमिट कार्ड प्रिंट करें</button>`;
  document.getElementById('admitPrintBox').classList.remove('hidden');
}

async function startCBT() {
  const roll = document.getElementById('ex_roll').value.trim();
  const pass = document.getElementById('ex_pass').value.trim();
  const mock = document.getElementById('ex_mock').value.trim();
  const errEl = document.getElementById('examErr'); errEl.classList.add('hidden');
  if (!roll || !pass) { errEl.textContent = 'रोल/पंजीकरण नंबर व पासवर्ड दर्ज करें।'; errEl.classList.remove('hidden'); return; }
  const res = await rpc('startSundayExam', roll, pass, mock);
  if (!res.ok) { errEl.textContent = res.error; errEl.classList.remove('hidden'); return; }

  const activeSecs = SEC_META.filter(s => (res.questions[s.key] || []).length > 0);
  if (!activeSecs.length) {
    errEl.textContent = 'इस मॉक टेस्ट में कोई प्रश्न नहीं मिला।';
    errEl.classList.remove('hidden');
    return;
  }

  const durMin = Number(res.durationMinutes || 120);
  const firstVisited = {};
  firstVisited[`${activeSecs[0].key}_0`] = true;

  CBT = {
    roll: res.roll,
    password: pass,
    student: res.student,
    mockTitle: res.mockTitle,
    neg: res.negativeMarking,
    questions: res.questions,
    activeSecs: activeSecs,
    secIdx: 0,
    qIdx: 0,
    responses: {},
    visited: firstVisited,
    marked: {},
    secondsLeft: durMin * 60
  };

  document.getElementById('examLoginCard').classList.add('hidden');
  document.getElementById('examDoneCard').classList.add('hidden');
  document.getElementById('cbtHall').classList.remove('hidden');
  document.getElementById('cbtTitle').textContent = `${CBT.mockTitle} (${CBT.roll.MockId})`;
  document.getElementById('cbtUser').textContent = `${CBT.student.Name} | ${CBT.roll.RollNo} | ${CBT.student.PostFolder}`;
  document.getElementById('cbtNegBadge').textContent = CBT.neg > 0 ? `⚠️ नेगेटिव: -${CBT.neg}` : '✅ नेगेटिव: 0';
  document.getElementById('cbtTimer').textContent = `${String(durMin).padStart(2,'0')}:00`;
  renderCBTSecTabs();
  renderCBTQuestion();

  clearInterval(CBT_TIMER);
  CBT_TIMER = setInterval(() => {
    CBT.secondsLeft--;
    const m = Math.floor(CBT.secondsLeft / 60), s = CBT.secondsLeft % 60;
    document.getElementById('cbtTimer').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    if (CBT.secondsLeft <= 0) { clearInterval(CBT_TIMER); finalSubmitCBT(); }
  }, 1000);
}

function renderCBTSecTabs() {
  document.getElementById('cbtSecTabs').innerHTML = CBT.activeSecs.map((s, i) =>
    `<button class="${i===CBT.secIdx?'active':''}" onclick="switchCBTSec(${i})">${i+1}. ${s.name} (${(CBT.questions[s.key]||[]).length})</button>`
  ).join('');
}
function switchCBTSec(i) { CBT.secIdx = i; CBT.qIdx = 0; renderCBTSecTabs(); renderCBTQuestion(); }
function renderCBTQuestion() {
  const secObj = CBT.activeSecs[CBT.secIdx];
  const sec = secObj.key, list = CBT.questions[sec] || [], item = list[CBT.qIdx], k = `${sec}_${CBT.qIdx}`;
  if (!item) return;
  CBT.visited[k] = true; const chosen = CBT.responses[k];
  document.getElementById('cbtQBox').innerHTML = `
    <div style="display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-bottom:10px;">
      <b>${secObj.name} — प्रश्न ${CBT.qIdx+1} / ${list.length}</b>
      <span class="badge b-info">+1 / ${CBT.neg>0?'-'+CBT.neg:'0'}</span>
    </div>
    <div style="font-size:15px;font-weight:600;margin-bottom:12px;">${item.q}</div>
    ${item.o.map((opt, idx) => `<div class="opt ${chosen===idx?'selected':''}" onclick="selectCBTOpt(${idx})"><input type="radio" name="cbtopt" ${chosen===idx?'checked':''} style="width:auto;"><span><b>(${idx+1})</b> ${opt}</span></div>`).join('')}`;
  document.getElementById('cbtPalette').innerHTML = list.map((_, idx) => {
    const pk = `${sec}_${idx}`, hasA = CBT.responses[pk] !== undefined, isM = !!CBT.marked[pk];
    let cls = 'p-btn';
    if (hasA && isM) cls += ' p-ansmark'; else if (isM) cls += ' p-mark'; else if (hasA) cls += ' p-ans'; else if (CBT.visited[pk]) cls += ' p-notans';
    if (idx === CBT.qIdx) cls += ' p-curr';
    return `<button class="${cls}" onclick="jumpCBTQ(${idx})">${idx+1}</button>`;
  }).join('');
}
function selectCBTOpt(idx) { CBT.responses[`${CBT.activeSecs[CBT.secIdx].key}_${CBT.qIdx}`] = idx; renderCBTQuestion(); }
function clearCurrAns() { const k = `${CBT.activeSecs[CBT.secIdx].key}_${CBT.qIdx}`; delete CBT.responses[k]; delete CBT.marked[k]; renderCBTQuestion(); }
function jumpCBTQ(idx) { CBT.qIdx = idx; renderCBTQuestion(); }
function saveAndNext() { delete CBT.marked[`${CBT.activeSecs[CBT.secIdx].key}_${CBT.qIdx}`]; nextCBTQ(); }
function markAndNext() { CBT.marked[`${CBT.activeSecs[CBT.secIdx].key}_${CBT.qIdx}`] = true; nextCBTQ(); }
function nextCBTQ() {
  const list = CBT.questions[CBT.activeSecs[CBT.secIdx].key] || [];
  if (CBT.qIdx < list.length - 1) CBT.qIdx++;
  else if (CBT.secIdx < CBT.activeSecs.length - 1) { CBT.secIdx++; CBT.qIdx = 0; renderCBTSecTabs(); }
  renderCBTQuestion();
}
function openSubmitModal() {
  let rows = '', totA = 0, totQ = 0;
  CBT.activeSecs.forEach(s => {
    const len = (CBT.questions[s.key]||[]).length; let ans = 0;
    for (let i=0;i<len;i++) if (CBT.responses[`${s.key}_${i}`] !== undefined) ans++;
    totA += ans; totQ += len;
    rows += `<tr><td>${s.name}</td><td>${len}</td><td>${ans}</td><td>${len-ans}</td></tr>`;
  });
  openModal(`<h3>📤 परीक्षा सबमिट पुष्टि</h3><table><tr><th>सेक्शन</th><th>कुल</th><th>उत्तर दिए</th><th>शेष</th></tr>${rows}<tr><th>कुल योग</th><th>${totQ}</th><th>${totA}</th><th>${totQ-totA}</th></tr></table><div class="alert a-warn">सबमिट करने के बाद आप दोबारा यह परीक्षा नहीं दे पाएँगे।</div><div style="display:flex;gap:8px;justify-content:flex-end;"><button class="btn btn-outline" onclick="closeModal()">वापस जाएँ</button><button class="btn btn-red" onclick="finalSubmitCBT()">✅ अंतिम सबमिट</button></div>`);
}
async function finalSubmitCBT() {
  closeModal(); clearInterval(CBT_TIMER);
  const lastRoll = CBT.roll.RollNo;
  const lastPass = CBT.password;
  const stuName = CBT.student.Name;
  const stuPost = CBT.student.PostFolder;
  const res = await rpc('submitSundayExam', { rollNo: lastRoll, mockId: CBT.roll.MockId, responses: CBT.responses });
  if (!res.ok) return alert(res.error);
  document.getElementById('cbtHall').classList.add('hidden');
  const autoKeyBtn = res.autoKeyReady
    ? `<button class="btn btn-green" onclick="openAutoAnswerKey('${lastRoll}','${lastPass}')">🔑 तुरंत उत्तर कुंजी, हल व आपत्ति देखें</button>`
    : '';
  document.getElementById('examDoneCard').innerHTML = `
    <h2>✅ परीक्षा सफलतापूर्वक एडमिन सर्वर पर जमा हो गई!</h2>
    <div class="alert a-ok">
      <b>अभ्यर्थी:</b> ${stuName} (${lastRoll})<br>
      <b>पोस्ट:</b> ${stuPost}<br>
      <b>Attempt ID:</b> ${res.attemptId}<br>
      ${res.message}
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;">
      ${autoKeyBtn}
      <button class="btn btn-blue" onclick="showTab('home')">🏠 होम पर जाएँ</button>
    </div>`;
  document.getElementById('examDoneCard').classList.remove('hidden');
  CBT = null;
}

async function openAutoAnswerKey(roll, pass) {
  if (PUBLIC_STATE) { PUBLIC_STATE.answerKeyPublished = true; applyLocks(); }
  document.getElementById('ak_roll').value = roll;
  document.getElementById('ak_pass').value = pass;
  showTab('key');
  await loadAnswerKey();
}

async function startDaily(subject) {
  const chosenDate = document.getElementById('dl_date').value || (PUBLIC_STATE ? PUBLIC_STATE.today : '');
  const bVal = document.getElementById('dl_bharti').value;
  const pVal = document.getElementById('dl_post').value;
  const regVal = document.getElementById('dl_reg').value.trim() || (LOCKED_STUDENT ? LOCKED_STUDENT.RegNo : '');
  showLoader(true, `[${pVal}] दिनांक ${chosenDate} के प्रश्न लोड हो रहे हैं...`);
  try {
    const res = await rpc('getDailyMiniTest', subject, chosenDate, bVal, pVal, regVal);
    if (!res.ok) return alert(res.error);
    const subName = SEC_META.find(s => s.key === subject)?.name || subject;
    DAILY = {
      subject,
      subName,
      dateKey: res.dateKey,
      bharti: bVal,
      postFolder: pVal,
      questions: res.questions,
      qIdx: 0,
      responses: {},
      objections: {},
      secondsLeft: 30 * 60
    };
    document.getElementById('dailyMenuCard').classList.add('hidden');
    document.getElementById('dailyResultCard').classList.add('hidden');
    document.getElementById('dailyHall').classList.remove('hidden');
    document.getElementById('dlTitle').textContent = `⚡ ${pVal} — ${subName} (${res.dateKey})`;
    document.getElementById('dlTimer').textContent = '30:00';
    renderDailyQ();
    clearInterval(DL_TIMER);
    DL_TIMER = setInterval(() => {
      DAILY.secondsLeft--;
      const m = Math.floor(DAILY.secondsLeft / 60), s = DAILY.secondsLeft % 60;
      document.getElementById('dlTimer').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      if (DAILY.secondsLeft <= 0) { clearInterval(DL_TIMER); submitDaily(); }
    }, 1000);
  } catch (e) {}
}

function renderDailyQ() {
  const item = DAILY.questions[DAILY.qIdx], ch = DAILY.responses[DAILY.qIdx];
  document.getElementById('dlQBox').innerHTML = `<div style="font-weight:700;margin-bottom:8px;">प्रश्न ${DAILY.qIdx+1} / ${DAILY.questions.length}</div><div style="font-size:15px;font-weight:600;margin-bottom:12px;">${item.q}</div>${item.o.map((opt, idx) => `<div class="opt ${ch===idx?'selected':''}" onclick="DAILY.responses[${DAILY.qIdx}]=${idx};renderDailyQ();"><input type="radio" ${ch===idx?'checked':''} style="width:auto;"><span><b>(${idx+1})</b> ${opt}</span></div>`).join('')}`;
  document.getElementById('dlPalette').innerHTML = DAILY.questions.map((_, i) => `<button class="p-btn ${DAILY.responses[i]!==undefined?'p-ans':''} ${i===DAILY.qIdx?'p-curr':''}" onclick="DAILY.qIdx=${i};renderDailyQ();">${i+1}</button>`).join('');
}
function dlMove(d) { const n = DAILY.qIdx + d; if (n >= 0 && n < DAILY.questions.length) { DAILY.qIdx = n; renderDailyQ(); } }

async function submitDaily() {
  clearInterval(DL_TIMER); let c = 0, w = 0;
  DAILY.questions.forEach((q, i) => {
    if (q.bonus === true) c++;
    else if (DAILY.responses[i] !== undefined) {
      if (Number(DAILY.responses[i]) === Number(q.ans)) c++; else w++;
    }
  });
  DAILY.summary = { correct: c, wrong: w };
  await rpc('submitDailyMiniTest', {
    regNo: document.getElementById('dl_reg').value.trim() || (LOCKED_STUDENT ? LOCKED_STUDENT.RegNo : ''),
    studentName: document.getElementById('dl_name').value.trim() || (LOCKED_STUDENT ? LOCKED_STUDENT.Name : 'अभ्यर्थी'),
    dateKey: DAILY.dateKey,
    subject: DAILY.subject,
    bharti: DAILY.bharti,
    postFolder: DAILY.postFolder,
    correct: c, wrong: w, score: c
  });
  document.getElementById('dailyHall').classList.add('hidden');
  renderDailyResultUI();
}

function renderDailyResultUI() {
  const c = DAILY.summary.correct, w = DAILY.summary.wrong;
  const reviewHtml = DAILY.questions.map((q, i) => {
    const ch = DAILY.responses[i], ok = ch !== undefined && Number(ch) === Number(q.ans);
    const objDone = DAILY.objections[i];
    const objHtml = objDone
      ? `<div style="margin-top:6px;"><span class="badge b-info">✅ आपत्ति दर्ज (${objDone})</span></div>`
      : `<button class="btn btn-amber btn-sm no-print" style="margin-top:6px;" onclick="openDailyObjModal(${i})">⚠️ इस प्रश्न पर आपत्ति दर्ज करें</button>`;
    return `<div style="border:1px solid var(--border);border-radius:8px;padding:10px;margin:8px 0;"><b>Q.${i+1}</b> ${q.q}<br><div style="margin-top:6px;">आपका उत्तर: <b>${ch!==undefined?q.o[ch]:'छोड़ा गया'}</b> | सही उत्तर: <b style="color:var(--green);">${q.o[q.ans]}</b> ${q.bonus?'🎁 (बोनस)':(ch!==undefined?(ok?'✅':'❌'):'⚪')}</div><div class="sol-box"><b>📘 संपूर्ण हल:</b> ${q.sol || 'आधिकारिक उत्तर विकल्प '+(Number(q.ans)+1)+' है।'}</div>${objHtml}</div>`;
  }).join('');
  document.getElementById('dailyResultCard').innerHTML = `<h2>⚡ परिणाम व उत्तर कुंजी — ${DAILY.postFolder} (${DAILY.subName} • ${DAILY.dateKey})</h2><div class="grid g3"><div class="stat"><b>${c} / ${DAILY.questions.length}</b><span>सही</span></div><div class="stat"><b>${w}</b><span>गलत</span></div><div class="stat"><b>${DAILY.questions.length-c-w}</b><span>छोड़े गए</span></div></div><button class="btn btn-blue no-print" style="margin:10px 0;" onclick="backToDailyMenu()">⬅ अन्य विषय या तारीख का टेस्ट दें</button>${reviewHtml}`;
  document.getElementById('dailyResultCard').classList.remove('hidden');
}

function openDailyObjModal(qIdx) {
  const item = DAILY.questions[qIdx];
  openModal(`
    <h3>⚠️ मिनी मॉक प्रश्न आपत्ति (${DAILY.subName} — Q.${qIdx+1})</h3>
    <div class="alert a-info">${item.q}<br><b>आधिकारिक उत्तर:</b> विकल्प ${Number(item.ans)+1} (${item.o[item.ans]})</div>
    <label>आपत्ति का प्रकार</label>
    <select id="dob_nat">
      <option>उत्तर कुंजी में उत्तर गलत है</option>
      <option>प्रश्न गलत / अस्पष्ट है</option>
      <option>एक से अधिक विकल्प सही हैं</option>
      <option>सभी विकल्प गलत हैं</option>
      <option>टाइपिंग / अनुवाद त्रुटि</option>
    </select>
    <label>आपके अनुसार सही विकल्प</label>
    <select id="dob_claim">
      <option value="0">विकल्प 1 (${item.o[0]})</option>
      <option value="1">विकल्प 2 (${item.o[1]})</option>
      <option value="2">विकल्प 3 (${item.o[2]})</option>
      <option value="3">विकल्प 4 (${item.o[3]})</option>
      <option value="BONUS">प्रश्न रद्द करें (+1 बोनस अंक)</option>
    </select>
    <label>कारण व प्रमाण / संदर्भ *</label>
    <textarea id="dob_rem" rows="3" placeholder="पुस्तक संदर्भ या हल लिखें..."></textarea>
    <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end;">
      <button class="btn btn-outline" onclick="closeModal()">रद्द करें</button>
      <button class="btn btn-amber" onclick="submitDailyObj(${qIdx})">✅ आपत्ति सबमिट करें</button>
    </div>
  `);
}

async function submitDailyObj(qIdx) {
  const rem = document.getElementById('dob_rem').value.trim();
  if (!rem) return alert('कृपया आपत्ति का कारण/प्रमाण लिखें।');
  const item = DAILY.questions[qIdx];
  const regNo = document.getElementById('dl_reg').value.trim() || (LOCKED_STUDENT ? LOCKED_STUDENT.RegNo : 'GUEST');
  const stuName = document.getElementById('dl_name').value.trim() || (LOCKED_STUDENT ? LOCKED_STUDENT.Name : 'अभ्यर्थी');
  const mockKey = `DAILY|${DAILY.dateKey}|${DAILY.bharti}|${DAILY.postFolder}`;
  const res = await rpc('raiseObjection', {
    mockId: mockKey,
    rollNo: regNo,
    regNo: regNo,
    studentName: stuName,
    section: DAILY.subject,
    qIndex: qIdx,
    officialAns: item.ans,
    claimedAns: document.getElementById('dob_claim').value,
    nature: document.getElementById('dob_nat').value,
    remarks: rem
  });
  if (!res.ok) return alert(res.error);
  closeModal();
  DAILY.objections[qIdx] = res.objId + (res.note || '');
  alert('✅ मिनी मॉक आपत्ति दर्ज हो गई! ID: ' + res.objId + (res.note || ''));
  renderDailyResultUI();
}

async function backToDailyMenu() {
  document.getElementById('dailyResultCard').classList.add('hidden');
  document.getElementById('dailyMenuCard').classList.remove('hidden');
  if (LOCKED_STUDENT) await lockStudentToOwnBharti(LOCKED_STUDENT.RegNo, true);
  else await refreshDailyArchiveForSelection();
}

async function loadAnswerKey() {
  const roll = document.getElementById('ak_roll').value.trim(), pass = document.getElementById('ak_pass').value.trim();
  if (!roll || !pass) return alert('रोल/पंजीकरण नंबर व पासवर्ड दर्ज करें।');
  const res = await rpc('fetchAnswerKeyAndResponse', roll, pass);
  if (!res.ok) return alert(res.error);
  LAST_KEY_DATA = res; renderAnswerKeyUI();
}

function renderAnswerKeyUI() {
  const d = LAST_KEY_DATA, att = d.attempt, objMap = {};
  d.myObjections.forEach(o => objMap[`${o.Section}_${o.QIndex}`] = o);
  let html = `<div class="card"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;"><h2 style="margin:0;border:none;">📄 रिस्पॉन्स शीट व फाइनल उत्तर कुंजी (${att.MockId})</h2><button class="btn btn-blue btn-sm no-print" onclick="window.print()">🖨️ प्रिंट करें</button></div><p><b>नाम:</b> ${att.StudentName} | <b>रोल:</b> ${att.RollNo} | <b>पोस्ट:</b> ${att.PostFolder||att.Recruitment} | <b>श्रेणी:</b> ${att.Category}</p><div class="grid g5"><div class="stat"><b>${att.Correct}</b><span>सही</span></div><div class="stat"><b>${att.Wrong}</b><span>गलत</span></div><div class="stat"><b>${att.Unattempted}</b><span>छोड़े</span></div><div class="stat"><b>-${att.NegativeMarks}</b><span>नेगेटिव</span></div><div class="stat"><b style="color:var(--green);">${att.FinalScore}</b><span>अंतिम अंक</span></div></div></div>`;
  if (d.myObjections.length) {
    html += `<div class="card"><h2>📋 मेरी दर्ज आपत्तियाँ</h2><div class="tbl-wrap"><table><tr><th>Obj ID</th><th>प्रश्न</th><th>आपत्ति</th><th>स्थिति</th><th>टिप्पणी</th></tr>${d.myObjections.map(o => `<tr><td><b>${o.ObjId}</b></td><td>${o.Section.toUpperCase()} Q.${Number(o.QIndex)+1}</td><td>${o.Nature}</td><td><span class="badge b-info">${o.Status}</span></td><td>${o.AdminRemark||'-'}</td></tr>`).join('')}</table></div></div>`;
  }
  SEC_META.forEach(sec => {
    const list = d.questions[sec.key] || [];
    if (!list.length) return;
    html += `<div class="card"><h2>📚 ${sec.name} (${list.length} प्रश्न)</h2>`;
    list.forEach((item, idx) => {
      const k = `${sec.key}_${idx}`, ch = att.Responses[k], existingObj = objMap[k];
      const statusBadge = item.bonus === true ? '<span class="badge b-warn">🎁 बोनस (+1)</span>'
        : (ch === undefined ? '<span class="badge">⚪ छोड़ा गया</span>'
        : (Number(ch) === Number(item.ans) ? '<span class="badge b-on">✅ सही</span>' : '<span class="badge b-off">❌ गलत</span>'));
      const revBadge = item.fromMiniMock ? ' <span class="badge b-purp">🔁 मिनी-मॉक रिविज़न</span>' : '';
      html += `<div style="border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:10px;"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;"><b>Q.${idx+1}. ${item.q}</b> <div>${revBadge} ${statusBadge}</div></div><ol style="margin:6px 0 6px 18px;">${item.o.map((op, oi) => `<li style="${oi===Number(item.ans)?'color:var(--green);font-weight:700;':''}">${op} ${oi===Number(item.ans)?'✔ (सही उत्तर)':''} ${ch!==undefined && Number(ch)===oi?' 👈 (आपका उत्तर)':''}</li>`).join('')}</ol><div class="sol-box"><b>📘 संपूर्ण हल / व्याख्या:</b> ${item.sol || 'आधिकारिक उत्तर विकल्प '+(Number(item.ans)+1)+' है।'}</div>${d.objectionWindowOpen ? (existingObj ? `<div style="margin-top:8px;"><span class="badge b-info">✅ आपत्ति दर्ज (${existingObj.ObjId} — ${existingObj.Status})</span></div>` : `<button class="btn btn-amber btn-sm no-print" style="margin-top:8px;" onclick="openObjModal('${sec.key}',${idx})">⚠️ इस प्रश्न पर आपत्ति दर्ज करें</button>`) : ''}</div>`;
    });
    html += `</div>`;
  });
  const el = document.getElementById('keyContent'); el.innerHTML = html; el.classList.remove('hidden');
}

function openObjModal(sec, qIdx) {
  const item = LAST_KEY_DATA.questions[sec][qIdx];
  openModal(`<h3>⚠️ प्रश्न आपत्ति (${sec.toUpperCase()} — Q.${qIdx+1})</h3><div class="alert a-info">${item.q}<br><b>आधिकारिक उत्तर:</b> विकल्प ${Number(item.ans)+1} (${item.o[item.ans]})</div><label>आपत्ति का प्रकार</label><select id="ob_nat"><option>उत्तर कुंजी में उत्तर गलत है</option><option>प्रश्न गलत / अस्पष्ट है</option><option>एक से अधिक विकल्प सही हैं</option><option>सभी विकल्प गलत हैं</option><option>टाइपिंग / अनुवाद त्रुटि</option></select><label>आपके अनुसार सही विकल्प</label><select id="ob_claim"><option value="0">विकल्प 1 (${item.o[0]})</option><option value="1">विकल्प 2 (${item.o[1]})</option><option value="2">विकल्प 3 (${item.o[2]})</option><option value="3">विकल्प 4 (${item.o[3]})</option><option value="BONUS">प्रश्न रद्द करें (+1 बोनस अंक)</option></select><label>कारण व प्रमाण / संदर्भ *</label><textarea id="ob_rem" rows="3" placeholder="पुस्तक संदर्भ या हल लिखें..."></textarea><div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end;"><button class="btn btn-outline" onclick="closeModal()">रद्द करें</button><button class="btn btn-amber" onclick="submitObj('${sec}',${qIdx})">✅ आपत्ति सबमिट करें</button></div>`);
}

async function submitObj(sec, qIdx) {
  const rem = document.getElementById('ob_rem').value.trim();
  if (!rem) return alert('कृपया आपत्ति का कारण/प्रमाण लिखें।');
  const att = LAST_KEY_DATA.attempt, item = LAST_KEY_DATA.questions[sec][qIdx];
  const res = await rpc('raiseObjection', { mockId: att.MockId, rollNo: att.RollNo, regNo: att.RegNo, studentName: att.StudentName, section: sec, qIndex: qIdx, officialAns: item.ans, claimedAns: document.getElementById('ob_claim').value, nature: document.getElementById('ob_nat').value, remarks: rem });
  if (!res.ok) return alert(res.error);
  closeModal(); alert('आपत्ति दर्ज हो गई! ID: ' + res.objId + (res.note || '')); loadAnswerKey();
}

async function loadFinalResult() {
  const res = await rpc('fetchFinalResult', document.getElementById('rs_id').value.trim());
  if (!res.ok) return alert(res.error);
  let html = '';
  if (res.mine) {
    const m = res.mine;
    html += `<div class="card"><h2>🎖️ व्यक्तिगत स्कोरकार्ड — ${m.StudentName}</h2><table><tr><th>पंजीकरण / रोल</th><td>${m.RegNo} / <b>${m.RollNo}</b></td><th>पोस्ट / श्रेणी</th><td>${m.PostFolder||m.Recruitment} / <b>${m.Category}</b></td></tr><tr><th>सही / गलत / नेगेटिव</th><td>${m.Correct} / ${m.Wrong} / -${m.NegativeMarks}</td><th>अंतिम प्राप्तांक</th><td><b style="font-size:18px;">${m.FinalScore}</b> (कट-ऑफ: ${m.Cutoff})</td></tr><tr><th>परिणाम स्थिति</th><td colspan="3"><span class="badge ${m.Status==='QUALIFIED'?'b-on':'b-off'}">${m.Status}</span></td></tr></table></div>`;
  }
  html += `<div class="card"><h2>🏆 मेरिट लिस्ट</h2><div class="tbl-wrap"><table><tr><th>रैंक</th><th>रोल नंबर</th><th>नाम</th><th>पोस्ट</th><th>श्रेणी</th><th>अंक</th><th>स्थिति</th></tr>${res.merit.map((m, i) => `<tr><td><b>#${i+1}</b></td><td>${m.RollNo}</td><td>${m.StudentName}</td><td>${m.PostFolder||m.Recruitment}</td><td>${m.Category}</td><td><b>${m.FinalScore}</b></td><td><span class="badge ${m.Status==='QUALIFIED'?'b-on':'b-off'}">${m.Status}</span></td></tr>`).join('')}</table></div></div>`;
  const el = document.getElementById('resultContent'); el.innerHTML = html; el.classList.remove('hidden');
}

function showAdminSub(id, btn) {
  ['tracker','ai','controls','mocks','objs','email'].forEach(s => document.getElementById('adsub-' + s).classList.toggle('hidden', s !== id));
  document.querySelectorAll('#adminSubNav button').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}
async function refreshAdmin() {
  const res = await rpc('adminGetDashboard', ADMIN_PASS);
  if (!res.ok) return alert(res.error);
  ADMIN_DATA = res; renderAdminAll();
}

function renderAdminAll() {
  const d = ADMIN_DATA, s = d.settings, doneSet = new Set(d.attempts.map(a => a.RegNo));
  document.getElementById('adTrackerStats').innerHTML = `<div class="stat"><b>${d.students.length}</b><span>कुल फॉर्म भरे</span></div><div class="stat"><b style="color:var(--green);">${doneSet.size}</b><span>✅ एग्जाम पूर्ण</span></div><div class="stat"><b style="color:var(--amber);">${d.students.length - doneSet.size}</b><span>⏳ एग्जाम बाकी</span></div>`;
  renderAdminStudents();

  document.getElementById('aiHistCount').textContent = d.historyCount || 0;
  document.getElementById('aiDailyCount').textContent = (d.dailyBanks || []).length;
  document.getElementById('aiMockCount').textContent = (d.mocks || []).length;
  document.getElementById('ai_key').value = s.geminiApiKey || '';
  document.getElementById('ai_model').value = (s.geminiModel && s.geminiModel !== 'gemini-2.0-flash') ? s.geminiModel : 'gemini-3.8-flash';
  document.getElementById('ai_obj').value = s.aiAutoObjection || 'true';
  document.getElementById('ai_sun_date').value = PUBLIC_STATE.nextSunday;
  document.getElementById('adDailyTable').innerHTML = (d.dailyBanks && d.dailyBanks.length)
    ? `<table><tr><th>तिथि</th><th>भर्ती / पोस्ट</th><th>विषय</th><th>तैयार समय</th></tr>${d.dailyBanks.map(b => `<tr><td><b>${b.DateKey}</b></td><td>${b.PostFolder||b.Bharti||'-'}</td><td>${b.Subject.toUpperCase()}</td><td>${b.CreatedAt}</td></tr>`).join('')}</table>`
    : '<div class="alert a-info">अभी कोई दैनिक मिनी-मॉक बैंक नहीं बना है।</div>';

  if (document.getElementById('adBlueprintTable')) {
    document.getElementById('adBlueprintTable').innerHTML = (d.blueprints && d.blueprints.length)
      ? `<table><tr><th>भर्ती / पोस्ट</th><th>PDF फाइल</th><th>अपडेट समय</th><th>AI पैटर्न व लेवल सारांश</th></tr>${d.blueprints.map(bp => `<tr><td><b>${bp.PostFolder}</b><br><small>${bp.Bharti}</small></td><td>${bp.FileName}</td><td>${bp.UpdatedAt}</td><td style="font-size:12px;">${String(bp.LevelAnalysis||'').slice(0,220)}...</td></tr>`).join('')}</table>`
      : '<div class="alert a-info" style="margin-top:8px;">अभी कोई सैंपल PDF अपलोड नहीं किया गया है।</div>';
  }

  document.getElementById('st_reg').value = s.registrationOpen || 'true';
  document.getElementById('st_admit').value = s.admitCardReleased || 'false';
  document.getElementById('st_key').value = (s.answerKeyPublished === 'true' || s.autoAnswerKey !== 'false') ? 'true' : 'false';
  document.getElementById('st_obj').value = s.objectionWindowOpen === 'false' ? 'false' : 'true';
  document.getElementById('st_res').value = s.resultPublished || 'false';
  document.getElementById('st_test').value = 'true';
  document.getElementById('st_url').value = s.portalUrl || 'https://rahul7830-stack.github.io/exam2026/';
  document.getElementById('st_pass').value = s.adminPassword || 'admin123';
  ['UR','OBC','EWS','SC','ST'].forEach(c => document.getElementById('c_'+c).value = s['cutoff_'+c] || 60);

  document.getElementById('emQuota').textContent = d.remainingEmailQuota >= 0 ? d.remainingEmailQuota : 'उपलब्ध';
  document.getElementById('em_on').value = s.emailEnabled || 'true';
  document.getElementById('em_daily').value = s.dailyAutoSend || 'true';
  document.getElementById('em_sender').value = s.senderName || 'Pariksha Setu';
  document.getElementById('adLogTable').innerHTML = (d.logs && d.logs.length)
    ? `<table><tr><th>समय</th><th>ईमेल</th><th>RegNo</th><th>उद्देश्य</th><th>स्थिति</th><th>विवरण</th></tr>${d.logs.map(l => `<tr><td>${l.SentAt}</td><td>${l.Email}</td><td>${l.RegNo}</td><td>${l.Purpose}</td><td><span class="badge ${l.Status==='SENT'?'b-on':'b-warn'}">${l.Status}</span></td><td style="font-size:11px;">${l.Detail}</td></tr>`).join('')}</table>`
    : '<div class="alert a-info">अभी कोई ईमेल लॉग नहीं है।</div>';

  document.getElementById('mk_date').value = PUBLIC_STATE.nextSunday;
  document.getElementById('mk_date2').value = PUBLIC_STATE.nextSunday;
  document.getElementById('adMockList').innerHTML = `<h4>सर्वर पर सेव्ड फुल मॉक (${d.mocks.length})</h4><table><tr><th>Mock ID</th><th>भर्ती / पोस्ट</th><th>शीर्षक</th><th>तिथि</th></tr>${d.mocks.map(m => `<tr><td><b>${m.MockId}</b></td><td>${m.PostFolder||m.Bharti||'-'}</td><td>${m.Title}</td><td>${m.ExamDate}</td></tr>`).join('')}</table>`;

  document.getElementById('adObjTable').innerHTML = d.objections.length
    ? `<table><tr><th>Obj ID</th><th>छात्र / रोल</th><th>टेस्ट व प्रश्न</th><th>दावा व प्रमाण</th><th>स्थिति</th><th>कार्रवाई</th></tr>${d.objections.map(o => `<tr><td><b>${o.ObjId}</b></td><td>${o.StudentName}<br><small>${o.RollNo}</small></td><td>${o.MockId.indexOf('DAILY|')===0?'<span class="badge b-purp">दैनिक मिनी</span><br>':''}${o.MockId} | ${o.Section.toUpperCase()} Q.${Number(o.QIndex)+1}</td><td><b>${o.Nature}</b><br>दावा: ${o.ClaimedAns==='BONUS'?'+1 बोनस':'विकल्प '+(Number(o.ClaimedAns)+1)}<br><small>${o.Remarks}</small></td><td><span class="badge b-info">${o.Status}</span><br><small>${o.AdminRemark||''}</small></td><td style="display:flex;flex-wrap:wrap;gap:4px;"><button class="btn btn-blue btn-sm" onclick="aiReviewObj('${o.ObjId}')">🤖 AI जाँच</button><button class="btn btn-green btn-sm" onclick="adminActObj('${o.ObjId}','CHANGE_KEY')">उत्तर बदलें</button><button class="btn btn-purple btn-sm" onclick="adminActObj('${o.ObjId}','BONUS')">+1 बोनस</button><button class="btn btn-red btn-sm" onclick="adminActObj('${o.ObjId}','REJECT')">अस्वीकार</button></td></tr>`).join('')}</table>`
    : '<div class="alert a-info">अभी कोई प्रश्न आपत्ति प्राप्त नहीं हुई है।</div>';
}

function uploadSamplePdf() {
  const fileInput = document.getElementById('pdf_file');
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;
  if (!file) return alert('कृपया पहले कोई PDF फाइल चुनें।');
  const b = document.getElementById('pdf_bharti').value;
  const p = document.getElementById('pdf_post').value;
  showLoader(true, `[${p}] के सैंपल PDF का AI पैटर्न व स्तर विश्लेषण हो रहा है... कृपया 30–60 सेकंड प्रतीक्षा करें।`);
  const reader = new FileReader();
  reader.onload = async function(ev) {
    try {
      const res = await rpc('adminUploadSamplePdf', ADMIN_PASS, b, p, file.name, ev.target.result);
      alert(res.ok ? '✅ ' + res.message : '❌ ' + res.error);
      if (res.ok) { fileInput.value = ''; refreshAdmin(); }
    } catch (e) {}
  };
  reader.readAsDataURL(file);
}

function renderAdminStudents() {
  const d = ADMIN_DATA, q = (document.getElementById('adSearch').value||'').toLowerCase(), bFilt = document.getElementById('adFilterBharti').value, cat = document.getElementById('adFilterCat').value, ex = document.getElementById('adFilterExam').value;
  const attMap = {}, rollMap = {};
  d.attempts.forEach(a => attMap[a.RegNo] = a); d.rolls.forEach(r => rollMap[r.RegNo] = r);
  const list = d.students.filter(st => {
    const done = !!attMap[st.RegNo];
    if (bFilt && st.Bharti !== bFilt) return false;
    if (cat && st.Category !== cat) return false;
    if (ex === 'DONE' && !done) return false;
    if (ex === 'PENDING' && done) return false;
    if (q && !`${st.Name} ${st.RegNo} ${st.Mobile} ${st.Email} ${st.PostFolder||''} ${rollMap[st.RegNo]?.RollNo||''}`.toLowerCase().includes(q)) return false;
    return true;
  });
  document.getElementById('adStudentTable').innerHTML = `<table><tr><th>RegNo</th><th>रोल / पासवर्ड</th><th>नाम / पोस्ट</th><th>श्रेणी</th><th>मोबाइल / ईमेल</th><th>एग्जाम स्थिति</th><th>कार्रवाई</th></tr>${list.map(st => {
    const att = attMap[st.RegNo], rl = rollMap[st.RegNo];
    return `<tr><td><b>${st.RegNo}</b></td><td>${rl?rl.RollNo:'-'}<br><small>🔑 ${st.Password}</small></td><td><b>${st.Name}</b><br><small>${st.PostFolder||st.Recruitment}</small></td><td>${st.Category}</td><td>${st.Mobile}<br><small>${st.Email||'-'}</small></td><td>${att?`<span class="badge b-on">✅ पूर्ण (अंक: ${att.FinalScore})</span>`:`<span class="badge b-warn">⏳ बाकी</span>`}</td><td><button class="btn btn-red btn-sm" onclick="delStudent('${st.RegNo}')">🗑️ डिलीट</button></td></tr>`;
  }).join('')}</table>`;
}

async function delStudent(regNo) { if (!confirm(`छात्र ${regNo} को सर्वर से स्थायी रूप से हटाएँ?`)) return; const res = await rpc('adminDeleteStudent', ADMIN_PASS, regNo); if (res.ok) { alert('छात्र स्थायी रूप से डिलीट हो गया।'); refreshAdmin(); } }
async function saveAISettings() {
  const key = document.getElementById('ai_key').value.trim();
  if (!key) return alert('कृपया अपनी Gemini API Key पेस्ट करें।');
  const res = await rpc('adminSaveSettings', ADMIN_PASS, { geminiApiKey: key, geminiModel: document.getElementById('ai_model').value, aiAutoObjection: document.getElementById('ai_obj').value });
  if (res.ok) { alert('✅ Gemini API Key सर्वर पर सेव हो गई!'); refreshAdmin(); }
}
async function runDailyAI(force) {
  const b = document.getElementById('ai_bharti').value, p = document.getElementById('ai_post').value;
  showLoader(true, `[${p}] के पैटर्न अनुसार नए दैनिक मिनी-मॉक तैयार हो रहे हैं... कृपया 30–60 सेकंड प्रतीक्षा करें।`);
  try { const res = await rpc('adminGenerateDailyNow', ADMIN_PASS, force, b, p); alert(res.ok ? '✅ '+res.message : '❌ '+res.error); refreshAdmin(); } catch (e) {}
}
async function runSundayAI() {
  const dt = document.getElementById('ai_sun_date').value || PUBLIC_STATE.nextSunday;
  const b = document.getElementById('ai_bharti').value, p = document.getElementById('ai_post').value;
  showLoader(true, `[${p}] के PDF पैटर्न अनुसार नया फुल मॉक तैयार हो रहा है... 45–90 सेकंड प्रतीक्षा करें।`);
  try { const res = await rpc('adminGenerateSundayNow', ADMIN_PASS, dt, b, p); alert(res.ok ? '✅ '+res.message : '❌ '+res.error); refreshAdmin(); } catch (e) {}
}
async function aiReviewObj(objId) { const res = await rpc('adminAIReviewObjection', ADMIN_PASS, objId); alert(res.ok ? '✅ AI निर्णय लागू: '+res.status : '❌ '+res.error); refreshAdmin(); }
async function saveAdminSettings() {
  const keyVal = document.getElementById('st_key').value;
  const u = {
    registrationOpen: document.getElementById('st_reg').value,
    admitCardReleased: document.getElementById('st_admit').value,
    answerKeyPublished: keyVal,
    autoAnswerKey: keyVal,
    objectionWindowOpen: document.getElementById('st_obj').value,
    resultPublished: document.getElementById('st_res').value,
    testingMode: 'true',
    portalUrl: document.getElementById('st_url').value.trim(),
    adminPassword: document.getElementById('st_pass').value.trim() || 'admin123',
    cutoff_UR: document.getElementById('c_UR').value,
    cutoff_OBC: document.getElementById('c_OBC').value,
    cutoff_EWS: document.getElementById('c_EWS').value,
    cutoff_SC: document.getElementById('c_SC').value,
    cutoff_ST: document.getElementById('c_ST').value
  };
  const res = await rpc('adminSaveSettings', ADMIN_PASS, u);
  if (res.ok) {
    ADMIN_PASS = u.adminPassword;
    alert('✅ सेटिंग्स सेव हो गईं!');
    PUBLIC_STATE = await rpc('getPublicState');
    PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
    renderHome(); applyLocks();
  }
}
async function saveEmailSettings() {
  const res = await rpc('adminSaveSettings', ADMIN_PASS, { emailEnabled: document.getElementById('em_on').value, dailyAutoSend: document.getElementById('em_daily').value, senderName: document.getElementById('em_sender').value.trim() || 'Pariksha Setu' });
  if (res.ok) alert('✅ फ्री Gmail ईमेल सेटिंग्स सेव हो गईं!');
}
async function sendTestEmail() {
  const to = document.getElementById('em_test_to').value.trim();
  if (!to) return alert('कृपया टेस्ट के लिए अपना ईमेल पता लिखें।');
  const res = await rpc('adminSendTestEmail', ADMIN_PASS, to);
  alert(res.ok ? '✅ टेस्ट बटन ईमेल सफलतापूर्वक भेजा गया!' : '❌ त्रुटि: ' + (res.detail || res.error));
  refreshAdmin();
}
async function enableTriggers() { const res = await rpc('setupAutoServerTriggers', ADMIN_PASS); alert(res.ok ? '✅ '+res.message : '❌ '+res.error); }
async function manualDailySend() { if (!confirm('सभी छात्रों को अभी दैनिक टेस्ट बटन ईमेल भेजें?')) return; const res = await rpc('adminTriggerDailyManual', ADMIN_PASS); alert(res.ok ? `कुल: ${res.total} | भेजे गए: ${res.sent}` : res.error); refreshAdmin(); }
async function manualSatSend() { if (!confirm('सभी छात्रों को अभी फुल मॉक Auto-Fill बटन ईमेल भेजें?')) return; const res = await rpc('adminTriggerSaturdayManual', ADMIN_PASS); alert(res.ok ? `कुल ${res.total} | भेजे गए: ${res.sent}` : res.error); refreshAdmin(); }
function uploadSet1ToServer() {
  alert('Set 1 को कोड छोटा रखने के लिए हटा दिया गया है। कृपया "🤖 AI ऑटो-प्रश्न" टैब में सैंपल PDF अपलोड करके नया मॉक बनाएँ या नीचे JSON पेस्ट करें।');
}
async function uploadCustomMock() {
  try {
    const qObj = JSON.parse(document.getElementById('mk_json').value.trim());
    const b = document.getElementById('mk_bharti').value, p = document.getElementById('mk_post').value;
    const res = await rpc('adminCreateMock', ADMIN_PASS, document.getElementById('mk_title').value.trim(), document.getElementById('mk_date2').value||PUBLIC_STATE.nextSunday, qObj, b, p);
    if (res.ok) { alert(`✅ नया मॉक (${res.mockId}) [${p}] फोल्डर में जुड़ गया!`); refreshAdmin(); }
  } catch (e) { alert('JSON गलत है: '+e.message); }
}
async function adminActObj(objId, action) {
  let newAns = 0;
  if (action === 'CHANGE_KEY') { const v = prompt('नया सही विकल्प (1, 2, 3 या 4):'); if (!['1','2','3','4'].includes(v)) return; newAns = Number(v) - 1; }
  const rem = prompt('एडमिन टिप्पणी:') || '';
  const res = await rpc('adminResolveObjection', ADMIN_PASS, objId, action, newAns, rem);
  if (res.ok) { alert('✅ आपत्ति निस्तारित और अंक अपडेट!'); refreshAdmin(); }
}
function exportStudentsCSV() {
  const rows = [['RegNo','Bharti','PostFolder','Name','FatherName','Category','Mobile','Email','Password']];
  ADMIN_DATA.students.forEach(s => rows.push([s.RegNo,s.Bharti,s.PostFolder,s.Name,s.FatherName,s.Category,s.Mobile,s.Email,s.Password]));
  const csv = '\uFEFF' + rows.map(r => r.map(x => `"${String(x||'').replace(/"/g,'""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8;'})); a.download = 'pariksha_setu_students.csv'; a.click();
}

function onPortalReadyCustom() {}

window.addEventListener('DOMContentLoaded', initPortal);
// =========================================================================
// DYNAMIC BHARTI + SYLLABUS PDF AUTO-PATTERN EXTENSION (Paste at Bottom)
// =========================================================================

function syncBhartiConfigUI_(bhartiCfg) {
  if (!bhartiCfg || typeof bhartiCfg !== 'object') return;
  Object.keys(bhartiCfg).forEach(bId => {
    const cfg = bhartiCfg[bId];
    if (!cfg) return;
    BHARTI_LABELS[bId] = cfg.label || bId;
    BHARTI_POSTS[bId] = Array.isArray(cfg.posts) ? cfg.posts.slice() : [];
  });

  const allKeys = Object.keys(BHARTI_LABELS);
  const fillBhartiSelect = (selId, includeAll) => {
    const sel = document.getElementById(selId);
    if (!sel) return;
    const prev = sel.value;
    let html = includeAll ? '<option value="">सभी भर्ती</option>' : '';
    allKeys.forEach(k => {
      html += `<option value="${k}">${BHARTI_LABELS[k]}</option>`;
    });
    sel.innerHTML = html;
    if (prev && [...sel.options].some(o => o.value === prev)) sel.value = prev;
  };

  fillBhartiSelect('f_bharti', false);
  fillBhartiSelect('ex_bharti', true);
  fillBhartiSelect('dl_bharti', false);
  fillBhartiSelect('adFilterBharti', true);
  fillBhartiSelect('ai_bharti', false);
  fillBhartiSelect('pdf_bharti', false);
  fillBhartiSelect('mk_bharti', false);
  fillBhartiSelect('nb_existing_bharti', false);
  fillBhartiSelect('syl_bharti', false);

  const pairs = [
    ['f_bharti', 'f_post', false],
    ['ex_bharti', 'ex_post', true],
    ['dl_bharti', 'dl_post', false],
    ['ai_bharti', 'ai_post', false],
    ['pdf_bharti', 'pdf_post', false],
    ['mk_bharti', 'mk_post', false],
    ['syl_bharti', 'syl_post', false]
  ];
  pairs.forEach(([bId, pId, incAll]) => {
    const bEl = document.getElementById(bId);
    const pEl = document.getElementById(pId);
    if (!bEl || !pEl) return;
    const prevP = pEl.value;
    populatePostSelect(pEl, bEl.value, incAll, prevP);
  });

  if (LOCKED_STUDENT) {
    ['ex_bharti', 'dl_bharti'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.value = LOCKED_STUDENT.Bharti; el.disabled = true; }
    });
    populatePostSelect(document.getElementById('ex_post'), LOCKED_STUDENT.Bharti, false, LOCKED_STUDENT.PostFolder);
    populatePostSelect(document.getElementById('dl_post'), LOCKED_STUDENT.Bharti, false, LOCKED_STUDENT.PostFolder);
    if (document.getElementById('ex_post')) document.getElementById('ex_post').disabled = true;
    if (document.getElementById('dl_post')) document.getElementById('dl_post').disabled = true;
  }

  updateNegHint();
}

function getPatternForSel_(bId, pFold) {
  const key = `${bId}__${pFold}`;
  if (PUBLIC_STATE && PUBLIC_STATE.blueprintPatterns && PUBLIC_STATE.blueprintPatterns[key]) {
    return PUBLIC_STATE.blueprintPatterns[key];
  }
  if (STUDENT_PATTERN && LOCKED_STUDENT && LOCKED_STUDENT.Bharti === bId && LOCKED_STUDENT.PostFolder === pFold) {
    return STUDENT_PATTERN;
  }
  return null;
}

function injectAdminSyllabusTab_() {
  const nav = document.getElementById('adminSubNav');
  if (!nav || document.getElementById('adsub-syllabus')) return;

  const btn = document.createElement('button');
  btn.textContent = '📚 भर्ती व सिलेबस (PDF)';
  btn.onclick = function() { showAdminSub('syllabus', btn); };
  nav.insertBefore(btn, nav.children[2] || null);

  const aiDiv = document.getElementById('adsub-ai');
  const sec = document.createElement('div');
  sec.id = 'adsub-syllabus';
  sec.className = 'hidden';
  sec.innerHTML = `
    <div style="background:#f8fafc;border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:14px;">
      <h3 style="margin:0 0 8px;color:var(--navy);">➕ 1. नई भर्ती या नई पोस्ट जोड़ें (बिना कोड बदले)</h3>
      <p style="margin:0 0 10px;font-size:12px;color:#334155;">जैसे: उत्तराखंड ग्रुप C में <b>दरोगा</b>, <b>वन दरोगा</b> जोड़ें, या बिल्कुल नई भर्ती का नाम जोड़ें।</p>
      <div class="grid g2">
        <div>
          <label>क्या जोड़ना है?</label>
          <select id="nb_mode" onchange="toggleNewBhartiMode()">
            <option value="EXISTING_BHARTI">मौजूदा भर्ती में नई पोस्ट जोड़ें (जैसे: ग्रुप C में दरोगा/वन दरोगा)</option>
            <option value="NEW_BHARTI">बिल्कुल नई भर्ती + पोस्ट बनाएँ</option>
          </select>
        </div>
        <div id="nb_exist_wrap">
          <label>मौजूदा भर्ती चुनें</label>
          <select id="nb_existing_bharti"></select>
        </div>
        <div id="nb_new_wrap" class="hidden">
          <label>नई भर्ती का नाम *</label>
          <input id="nb_new_name" placeholder="जैसे: उत्तराखंड पुलिस / वन विभाग भर्ती">
        </div>
        <div>
          <label>नई पोस्ट का नाम *</label>
          <input id="nb_post_name" placeholder="जैसे: दरोगा (SI) या वन दरोगा (Van Daroga)">
        </div>
        <div id="nb_neg_wrap" class="hidden">
          <label>नेगेटिव मार्किंग (डिफ़ॉल्ट)</label>
          <select id="nb_neg">
            <option value="0.25">1/4 (-0.25)</option>
            <option value="0.33">1/3 (-0.33)</option>
            <option value="0">कोई नहीं (0)</option>
          </select>
        </div>
      </div>
      <button class="btn btn-green" style="margin-top:10px;" onclick="saveNewBhartiOrPost()">✅ भर्ती / पोस्ट पोर्टल में जोड़ें</button>
    </div>

    <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:12px;">
      <h3 style="margin:0 0 8px;color:var(--navy);">📄 2. केवल परीक्षा सिलेबस (Syllabus PDF) अपलोड करें</h3>
      <p style="margin:0 0 10px;font-size:12px;color:#334155;">सिलेबस PDF अपलोड करते ही AI अपने-आप <b>फुल मॉक व मिनी मॉक के प्रश्नों की संख्या, समय (Time), नेगेटिव मार्किंग और टॉपिक</b> अपडेट कर देगा।</p>
      <div class="grid g3">
        <div>
          <label>भर्ती चुनें</label>
          <select id="syl_bharti" onchange="onAdminBhartiChange('syl_bharti','syl_post')"></select>
        </div>
        <div>
          <label>पोस्ट चुनें</label>
          <select id="syl_post"></select>
        </div>
        <div>
          <label>सिलेबस PDF फाइल चुनें *</label>
          <input type="file" id="syl_pdf_file" accept="application/pdf">
        </div>
      </div>
      <button class="btn btn-blue" style="margin-top:10px;" onclick="uploadSyllabusPdfOnly()">📤 सिलेबस PDF अपलोड व ऑटो-पैटर्न अपडेट करें</button>
      <div id="adSyllabusTable" style="margin-top:12px;"></div>
    </div>
  `;
  if (aiDiv && aiDiv.parentNode) {
    aiDiv.parentNode.insertBefore(sec, aiDiv.nextSibling);
  }
}

function toggleNewBhartiMode() {
  const isNew = document.getElementById('nb_mode').value === 'NEW_BHARTI';
  document.getElementById('nb_exist_wrap').classList.toggle('hidden', isNew);
  document.getElementById('nb_new_wrap').classList.toggle('hidden', !isNew);
  document.getElementById('nb_neg_wrap').classList.toggle('hidden', !isNew);
}

async function saveNewBhartiOrPost() {
  const mode = document.getElementById('nb_mode').value;
  const existB = document.getElementById('nb_existing_bharti').value;
  const newName = document.getElementById('nb_new_name').value.trim();
  const postName = document.getElementById('nb_post_name').value.trim();
  const neg = document.getElementById('nb_neg').value;

  if (!postName) return alert('कृपया नई पोस्ट का नाम लिखें।');
  if (mode === 'NEW_BHARTI' && !newName) return alert('कृपया नई भर्ती का नाम लिखें।');

  const res = await rpc('adminAddBhartiOrPost', ADMIN_PASS, mode, existB, newName, postName, neg);
  if (!res.ok) return alert('❌ ' + res.error);

  alert('✅ ' + res.message);
  document.getElementById('nb_new_name').value = '';
  document.getElementById('nb_post_name').value = '';
  if (res.bhartiConfig) syncBhartiConfigUI_(res.bhartiConfig);
  if (document.getElementById('syl_bharti')) {
    document.getElementById('syl_bharti').value = res.bhartiId;
    populatePostSelect(document.getElementById('syl_post'), res.bhartiId, false, res.postFolder);
  }
  PUBLIC_STATE = await rpc('getPublicState');
  PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
  syncBhartiConfigUI_(PUBLIC_STATE.bhartiConfig);
  renderHome();
  refreshAdmin();
}

function uploadSyllabusPdfOnly() {
  const fileInput = document.getElementById('syl_pdf_file');
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;
  if (!file) return alert('कृपया पहले सिलेबस की PDF फाइल चुनें।');
  const b = document.getElementById('syl_bharti').value;
  const p = document.getElementById('syl_post').value;
  showLoader(true, `[${p}] के सिलेबस PDF से प्रश्न संख्या, समय व टॉपिक ऑटो-अपडेट हो रहे हैं... 30–60 सेकंड प्रतीक्षा करें।`);
  const reader = new FileReader();
  reader.onload = async function(ev) {
    try {
      const res = await rpc('adminUploadSyllabusPdf', ADMIN_PASS, b, p, file.name, ev.target.result);
      alert(res.ok ? '✅ ' + res.message : '❌ ' + res.error);
      if (res.ok) {
        fileInput.value = '';
        PUBLIC_STATE = await rpc('getPublicState');
        PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
        refreshAdmin();
      }
    } catch (e) {}
  };
  reader.readAsDataURL(file);
}

showAdminSub = function(id, btn) {
  ['tracker','ai','syllabus','controls','mocks','objs','email'].forEach(s => {
    const el = document.getElementById('adsub-' + s);
    if (el) el.classList.toggle('hidden', s !== id);
  });
  document.querySelectorAll('#adminSubNav button').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
};

const _orig_renderHome_ext = renderHome;
renderHome = function() {
  if (PUBLIC_STATE && PUBLIC_STATE.bhartiConfig) syncBhartiConfigUI_(PUBLIC_STATE.bhartiConfig);
  _orig_renderHome_ext();
  const s = PUBLIC_STATE;
  if (!s || !s.bhartiConfig) return;
  const bCounts = s.bhartiCounts || {};
  document.getElementById('bhartiCards').innerHTML = Object.keys(s.bhartiConfig).map(k =>
    `<div class="stat"><b>${bCounts[k] || 0}</b><span>${s.bhartiConfig[k].label}</span></div>`
  ).join('');
};

const _orig_updateNegHint_ext = updateNegHint;
updateNegHint = function() {
  const b = document.getElementById('f_bharti').value;
  const p = document.getElementById('f_post').value;
  const pat = getPatternForSel_(b, p);
  if (pat) {
    const negTxt = pat.negativeMarking > 0 ? `-${pat.negativeMarking} नेगेटिव मार्किंग` : 'कोई नेगेटिव मार्किंग नहीं (0)';
    document.getElementById('negHint').innerHTML = `📘 <b>${p} (सिलेबस पैटर्न सक्रिय):</b> फुल मॉक ${pat.totalQuestions} प्रश्न (${pat.durationMinutes} मिनट) • मिनी मॉक ${pat.miniMockCount} प्रश्न (${pat.miniMockMinutes} मिनट) • ${negTxt}।`;
    return;
  }
  _orig_updateNegHint_ext();
};

const _orig_renderDailySubjectCards_ext = renderDailySubjectCards;
renderDailySubjectCards = function() {
  const b = document.getElementById('dl_bharti') ? document.getElementById('dl_bharti').value : '';
  const p = document.getElementById('dl_post') ? document.getElementById('dl_post').value : '';
  const pat = getPatternForSel_(b, p);
  const prevPat = STUDENT_PATTERN;
  if (pat) STUDENT_PATTERN = pat;
  _orig_renderDailySubjectCards_ext();
  if (pat) {
    const box = document.getElementById('dailySubjectCards');
    if (box) {
      box.querySelectorAll('.stat span').forEach(sp => {
        if (sp.textContent.indexOf('प्रश्न') !== -1 && sp.textContent.indexOf('मिनट') === -1) {
          sp.textContent += ` • ${pat.miniMockMinutes} मिनट`;
        }
      });
    }
  }
  STUDENT_PATTERN = prevPat;
};

startDaily = async function(subject) {
  const chosenDate = document.getElementById('dl_date').value || (PUBLIC_STATE ? PUBLIC_STATE.today : '');
  const bVal = document.getElementById('dl_bharti').value;
  const pVal = document.getElementById('dl_post').value;
  const regVal = document.getElementById('dl_reg').value.trim() || (LOCKED_STUDENT ? LOCKED_STUDENT.RegNo : '');
  showLoader(true, `[${pVal}] दिनांक ${chosenDate} के प्रश्न लोड हो रहे हैं...`);
  try {
    const res = await rpc('getDailyMiniTest', subject, chosenDate, bVal, pVal, regVal);
    if (!res.ok) return alert(res.error);
    const subName = SEC_META.find(s => s.key === subject)?.name || subject;
    const durMin = Number(res.durationMinutes || 30);
    DAILY = {
      subject,
      subName,
      dateKey: res.dateKey,
      bharti: bVal,
      postFolder: pVal,
      questions: res.questions,
      qIdx: 0,
      responses: {},
      objections: {},
      secondsLeft: durMin * 60
    };
    document.getElementById('dailyMenuCard').classList.add('hidden');
    document.getElementById('dailyResultCard').classList.add('hidden');
    document.getElementById('dailyHall').classList.remove('hidden');
    document.getElementById('dlTitle').textContent = `⚡ ${pVal} — ${subName} (${res.dateKey}) • ${res.questions.length}Q / ${durMin}m`;
    document.getElementById('dlTimer').textContent = `${String(durMin).padStart(2,'0')}:00`;
    renderDailyQ();
    clearInterval(DL_TIMER);
    DL_TIMER = setInterval(() => {
      DAILY.secondsLeft--;
      const m = Math.floor(DAILY.secondsLeft / 60), s = DAILY.secondsLeft % 60;
      document.getElementById('dlTimer').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      if (DAILY.secondsLeft <= 0) { clearInterval(DL_TIMER); submitDaily(); }
    }, 1000);
  } catch (e) {}
};

const _orig_renderAdminAll_ext = renderAdminAll;
renderAdminAll = function() {
  injectAdminSyllabusTab_();
  if (ADMIN_DATA && ADMIN_DATA.bhartiConfig) syncBhartiConfigUI_(ADMIN_DATA.bhartiConfig);
  _orig_renderAdminAll_ext();
  const sylTbl = document.getElementById('adSyllabusTable');
  if (sylTbl && ADMIN_DATA) {
    const bps = ADMIN_DATA.blueprints || [];
    sylTbl.innerHTML = bps.length
      ? `<table><tr><th>भर्ती / पोस्ट</th><th>फाइल</th><th>अपडेट</th><th>ऑटो पैटर्न (प्रश्न / समय)</th></tr>${bps.map(bp => `<tr><td><b>${bp.PostFolder}</b><br><small>${BHARTI_LABELS[bp.Bharti]||bp.Bharti}</small></td><td>${bp.FileName}</td><td>${bp.UpdatedAt}</td><td style="font-size:12px;">${String(bp.LevelAnalysis||'').slice(0,220)}...</td></tr>`).join('')}</table>`
      : '<div class="alert a-info">अभी कोई सिलेबस PDF अपलोड नहीं हुआ है।</div>';
  }
};

onPortalReadyCustom = function() {
  injectAdminSyllabusTab_();
  if (PUBLIC_STATE && PUBLIC_STATE.bhartiConfig) {
    syncBhartiConfigUI_(PUBLIC_STATE.bhartiConfig);
    renderDailySubjectCards();
  }
};
// =========================================================================
// DELETE OLD FULL MOCK & DAILY MINI MOCK EXTENSION (Paste at Bottom)
// =========================================================================

const _prev_renderAdminAll_del = renderAdminAll;
renderAdminAll = function() {
  _prev_renderAdminAll_del();
  if (!ADMIN_DATA) return;
  const d = ADMIN_DATA;

  const dailyTbl = document.getElementById('adDailyTable');
  if (dailyTbl) {
    dailyTbl.innerHTML = (d.dailyBanks && d.dailyBanks.length)
      ? `<table><tr><th>तिथि</th><th>भर्ती / पोस्ट</th><th>विषय</th><th>तैयार समय</th><th>कार्रवाई</th></tr>${d.dailyBanks.map((b, idx) => `<tr><td><b>${b.DateKey}</b></td><td>${b.PostFolder||b.Bharti||'-'}</td><td>${b.Subject.toUpperCase()}</td><td>${b.CreatedAt}</td><td><button class="btn btn-red btn-sm" onclick="deleteDailyMockByIdx(${idx})">🗑️ डिलीट</button></td></tr>`).join('')}</table>`
      : '<div class="alert a-info">अभी कोई दैनिक मिनी-मॉक बैंक नहीं बना है।</div>';
  }

  const mockList = document.getElementById('adMockList');
  if (mockList) {
    mockList.innerHTML = (d.mocks && d.mocks.length)
      ? `<h4>सर्वर पर सेव्ड फुल मॉक (${d.mocks.length})</h4><div class="tbl-wrap"><table><tr><th>Mock ID</th><th>भर्ती / पोस्ट</th><th>शीर्षक</th><th>तिथि</th><th>कार्रवाई</th></tr>${d.mocks.map((m, idx) => `<tr><td><b>${m.MockId}</b></td><td>${m.PostFolder||m.Bharti||'-'}</td><td>${m.Title}</td><td>${m.ExamDate}</td><td><button class="btn btn-red btn-sm" onclick="deleteFullMockByIdx(${idx})">🗑️ डिलीट</button></td></tr>`).join('')}</table></div>`
      : '<h4>सर्वर पर सेव्ड फुल मॉक (0)</h4><div class="alert a-info">अभी कोई फुल मॉक सेव नहीं है।</div>';
  }
};

async function deleteFullMockByIdx(idx) {
  const m = ADMIN_DATA && ADMIN_DATA.mocks ? ADMIN_DATA.mocks[idx] : null;
  if (!m) return;
  if (!confirm(`क्या आप फुल मॉक "${m.MockId} — ${m.Title}" को स्थायी रूप से डिलीट करना चाहते हैं?\n(इससे जुड़े रोल नंबर व अटेम्प्ट भी हट जाएँगे)`)) return;
  const res = await rpc('adminDeleteFullMock', ADMIN_PASS, m.MockId);
  alert(res.ok ? '✅ ' + res.message : '❌ ' + res.error);
  if (res.ok) {
    PUBLIC_STATE = await rpc('getPublicState');
    PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
    renderHome();
    renderSavedFullMocks();
    refreshAdmin();
  }
}

async function deleteDailyMockByIdx(idx) {
  const b = ADMIN_DATA && ADMIN_DATA.dailyBanks ? ADMIN_DATA.dailyBanks[idx] : null;
  if (!b) return;
  if (!confirm(`क्या आप [${b.PostFolder || b.Bharti}] का दिनांक ${b.DateKey} (${b.Subject.toUpperCase()}) वाला मिनी मॉक स्थायी रूप से डिलीट करना चाहते हैं?`)) return;
  const res = await rpc('adminDeleteDailyMock', ADMIN_PASS, b.DateKey, b.Subject, b.Bharti, b.PostFolder);
  alert(res.ok ? '✅ ' + res.message : '❌ ' + res.error);
  if (res.ok) {
    PUBLIC_STATE = await rpc('getPublicState');
    PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
    renderHome();
    renderSavedDailyDates();
    refreshAdmin();
  }
}
// =========================================================================
// DELETE CUSTOM BHARTI/POST & SYLLABUS/SAMPLE PDF EXTENSION (Paste at Bottom)
// =========================================================================

if (typeof syncBhartiConfigUI_ === 'function') {
  const _prev_syncBhartiConfigUI_del2 = syncBhartiConfigUI_;
  syncBhartiConfigUI_ = function(bhartiCfg) {
    if (bhartiCfg && typeof bhartiCfg === 'object') {
      Object.keys(BHARTI_LABELS).forEach(k => {
        if (!bhartiCfg[k]) {
          delete BHARTI_LABELS[k];
          delete BHARTI_POSTS[k];
        }
      });
    }
    _prev_syncBhartiConfigUI_del2(bhartiCfg);
  };
}

function ensureCustomBhartiListBox_() {
  const sylTab = document.getElementById('adsub-syllabus');
  if (!sylTab || document.getElementById('adCustomBhartiBox')) return;
  const firstBox = sylTab.firstElementChild;
  const box = document.createElement('div');
  box.id = 'adCustomBhartiBox';
  box.style.marginTop = '12px';
  if (firstBox) firstBox.appendChild(box);
  else sylTab.appendChild(box);
}

const _prev_renderAdminAll_del2 = renderAdminAll;
renderAdminAll = function() {
  _prev_renderAdminAll_del2();
  if (!ADMIN_DATA) return;
  const d = ADMIN_DATA;
  const bps = d.blueprints || [];

  const bpTbl = document.getElementById('adBlueprintTable');
  if (bpTbl) {
    bpTbl.innerHTML = bps.length
      ? `<div class="tbl-wrap"><table><tr><th>भर्ती / पोस्ट</th><th>PDF फाइल</th><th>अपडेट समय</th><th>AI पैटर्न व लेवल सारांश</th><th>कार्रवाई</th></tr>${bps.map((bp, idx) => `<tr><td><b>${bp.PostFolder}</b><br><small>${BHARTI_LABELS[bp.Bharti]||bp.Bharti}</small></td><td>${bp.FileName}</td><td>${bp.UpdatedAt}</td><td style="font-size:12px;">${String(bp.LevelAnalysis||'').slice(0,180)}...</td><td><button class="btn btn-red btn-sm" onclick="deleteBlueprintByIdx(${idx})">🗑️ डिलीट</button></td></tr>`).join('')}</table></div>`
      : '<div class="alert a-info" style="margin-top:8px;">अभी कोई सैंपल पेपर या सिलेबस PDF अपलोड नहीं किया गया है।</div>';
  }

  const sylTbl = document.getElementById('adSyllabusTable');
  if (sylTbl) {
    sylTbl.innerHTML = bps.length
      ? `<div class="tbl-wrap"><table><tr><th>भर्ती / पोस्ट</th><th>फाइल</th><th>अपडेट</th><th>ऑटो पैटर्न (प्रश्न / समय)</th><th>कार्रवाई</th></tr>${bps.map((bp, idx) => `<tr><td><b>${bp.PostFolder}</b><br><small>${BHARTI_LABELS[bp.Bharti]||bp.Bharti}</small></td><td>${bp.FileName}</td><td>${bp.UpdatedAt}</td><td style="font-size:12px;">${String(bp.LevelAnalysis||'').slice(0,180)}...</td><td><button class="btn btn-red btn-sm" onclick="deleteBlueprintByIdx(${idx})">🗑️ डिलीट</button></td></tr>`).join('')}</table></div>`
      : '<div class="alert a-info">अभी कोई सिलेबस / सैंपल PDF अपलोड नहीं हुआ है।</div>';
  }

  ensureCustomBhartiListBox_();
  const cbBox = document.getElementById('adCustomBhartiBox');
  if (cbBox) {
    const items = d.customBhartiItems || [];
    if (!items.length) {
      cbBox.innerHTML = '<div class="alert a-info" style="margin:0;">अभी कोई नई कस्टम भर्ती या कस्टम पोस्ट नहीं जोड़ी गई है।</div>';
    } else {
      cbBox.innerHTML = `
        <h4 style="margin:6px 0;color:var(--navy);">📋 जोड़ी गई कस्टम भर्तियाँ व पोस्ट</h4>
        <div class="tbl-wrap">
          <table>
            <tr><th>भर्ती का नाम</th><th>जोड़ी गई कस्टम पोस्ट (डिलीट हेतु क्लिक करें)</th><th>भर्ती कार्रवाई</th></tr>
            ${items.map((it, bIdx) => `
              <tr>
                <td><b>${it.label}</b> ${it.isCustomBharti ? '<span class="badge b-purp">कस्टम भर्ती</span>' : '<span class="badge b-info">मुख्य भर्ती</span>'}</td>
                <td>${it.customPosts.map((p, pIdx) => `<span style="display:inline-flex;align-items:center;gap:4px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;padding:3px 7px;margin:2px;"><b>${p}</b> <button type="button" class="btn btn-red btn-sm" style="padding:2px 6px;" onclick="deleteCustomPostByIdx(${bIdx},${pIdx})">✖</button></span>`).join('')}</td>
                <td>${it.isCustomBharti ? `<button type="button" class="btn btn-red btn-sm" onclick="deleteCustomBhartiByIdx(${bIdx})">🗑️ पूरी भर्ती हटाएँ</button>` : '<small style="color:var(--gray);">केवल पोस्ट हटाएँ</small>'}</td>
              </tr>
            `).join('')}
          </table>
        </div>`;
    }
  }
};

async function deleteBlueprintByIdx(idx) {
  const bp = ADMIN_DATA && ADMIN_DATA.blueprints ? ADMIN_DATA.blueprints[idx] : null;
  if (!bp) return;
  if (!confirm(`क्या आप "${bp.PostFolder}" की फाइल "${bp.FileName}" (सिलेबस / सैंपल पेपर) को स्थायी रूप से डिलीट करना चाहते हैं?`)) return;
  const res = await rpc('adminDeleteBlueprint', ADMIN_PASS, bp.BlueprintKey, bp.Bharti, bp.PostFolder);
  alert(res.ok ? '✅ ' + res.message : '❌ ' + res.error);
  if (res.ok) {
    PUBLIC_STATE = await rpc('getPublicState');
    PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
    renderHome();
    renderDailySubjectCards();
    refreshAdmin();
  }
}

async function deleteCustomPostByIdx(bIdx, pIdx) {
  const it = ADMIN_DATA && ADMIN_DATA.customBhartiItems ? ADMIN_DATA.customBhartiItems[bIdx] : null;
  if (!it) return;
  const pName = it.customPosts[pIdx];
  if (!pName) return;
  if (!confirm(`क्या आप भर्ती "${it.label}" से कस्टम पोस्ट "${pName}" को डिलीट करना चाहते हैं?`)) return;
  const res = await rpc('adminDeleteCustomBhartiOrPost', ADMIN_PASS, 'POST', it.bhartiId, pName);
  alert(res.ok ? '✅ ' + res.message : '❌ ' + res.error);
  if (res.ok) {
    PUBLIC_STATE = await rpc('getPublicState');
    PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
    if (typeof syncBhartiConfigUI_ === 'function') syncBhartiConfigUI_(PUBLIC_STATE.bhartiConfig);
    renderHome();
    refreshAdmin();
  }
}

async function deleteCustomBhartiByIdx(bIdx) {
  const it = ADMIN_DATA && ADMIN_DATA.customBhartiItems ? ADMIN_DATA.customBhartiItems[bIdx] : null;
  if (!it) return;
  if (!confirm(`क्या आप कस्टम भर्ती "${it.label}" और इसकी सभी पोस्ट को स्थायी रूप से डिलीट करना चाहते हैं?`)) return;
  const res = await rpc('adminDeleteCustomBhartiOrPost', ADMIN_PASS, 'BHARTI', it.bhartiId, '');
  alert(res.ok ? '✅ ' + res.message : '❌ ' + res.error);
  if (res.ok) {
    PUBLIC_STATE = await rpc('getPublicState');
    PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
    if (typeof syncBhartiConfigUI_ === 'function') syncBhartiConfigUI_(PUBLIC_STATE.bhartiConfig);
    renderHome();
    refreshAdmin();
  }
}
// =========================================================================
// AUTO-FILL ADMIT CARD LINK FROM SATURDAY EMAIL (Paste at Bottom of app.js)
// =========================================================================

const _prev_onPortalReadyCustom_admitExt = (typeof onPortalReadyCustom === 'function') ? onPortalReadyCustom : null;
onPortalReadyCustom = function() {
  if (_prev_onPortalReadyCustom_admitExt) _prev_onPortalReadyCustom_admitExt();
  if (INIT_PARAMS.tab === 'admit') {
    showTab('admit');
    const idVal = INIT_PARAMS.roll || INIT_PARAMS.reg || '';
    const pwVal = INIT_PARAMS.pass || '';
    if (document.getElementById('ad_id') && idVal) document.getElementById('ad_id').value = idVal;
    if (document.getElementById('ad_pass') && pwVal) document.getElementById('ad_pass').value = pwVal;
    if (idVal && pwVal && PUBLIC_STATE && PUBLIC_STATE.admitCardReleased) {
      loadAdmitCard();
    }
  }
};
// =========================================================================
// SYLLABUS-BASED MINI MOCK QUESTION COUNT & TIME UI FIX (Paste at Bottom)
// =========================================================================

function updateDynamicHeadersFromSyllabus_() {
  const navDailyBtn = document.querySelector('#mainNav button[data-tab="daily"]');
  if (navDailyBtn) navDailyBtn.textContent = '⚡ दैनिक मिनी मॉक';

  const dlB = document.getElementById('dl_bharti') ? document.getElementById('dl_bharti').value : '';
  const dlP = document.getElementById('dl_post') ? document.getElementById('dl_post').value : '';
  const dlPat = (typeof getPatternForSel_ === 'function') ? getPatternForSel_(dlB, dlP) : null;
  const dlH2 = document.querySelector('#dailyMenuCard h2');
  if (dlH2) {
    dlH2.textContent = dlPat
      ? `⚡ दैनिक मिनी मॉक टेस्ट — ${dlP} (सिलेबस: ${dlPat.totalQuestions}Q / ${dlPat.durationMinutes}m अनुसार)`
      : '⚡ दैनिक मिनी मॉक टेस्ट (भर्ती व पोस्ट के सिलेबस अनुसार • Date-Wise सेव्ड)';
  }

  const exB = document.getElementById('ex_bharti') ? document.getElementById('ex_bharti').value : '';
  const exP = document.getElementById('ex_post') ? document.getElementById('ex_post').value : '';
  const exPat = (typeof getPatternForSel_ === 'function') ? getPatternForSel_(exB, exP) : null;
  const exH2 = document.querySelector('#examLoginCard h2');
  if (exH2) {
    exH2.textContent = exPat
      ? `💻 ऑनलाइन फुल CBT परीक्षा हॉल — ${exP} (${exPat.totalQuestions} प्रश्न • ${exPat.durationMinutes} मिनट)`
      : '💻 ऑनलाइन फुल CBT परीक्षा हॉल (सिलेबस के अनुसार प्रश्न व समय)';
  }
}

renderDailySubjectCards = function() {
  updateDynamicHeadersFromSyllabus_();
  const today = (PUBLIC_STATE && PUBLIC_STATE.today) ? PUBLIC_STATE.today : '';
  const savedDates = (PUBLIC_STATE && PUBLIC_STATE.savedDailyDates) ? PUBLIC_STATE.savedDailyDates : [];
  const selDate = document.getElementById('dl_date') ? (document.getElementById('dl_date').value || today) : today;
  const selBharti = document.getElementById('dl_bharti') ? document.getElementById('dl_bharti').value : '';
  const selPost = document.getElementById('dl_post') ? (document.getElementById('dl_post').value || '') : '';
  const pat = (typeof getPatternForSel_ === 'function') ? getPatternForSel_(selBharti, selPost) : null;

  const dateMap = {};
  savedDates.forEach(d => { dateMap[d.dateKey] = d.subjects || []; });
  const availSubs = dateMap[selDate] || [];

  const chipDates = [];
  if (today) chipDates.push(today);
  savedDates.slice(0, 12).forEach(d => {
    if (d.dateKey && chipDates.indexOf(d.dateKey) === -1) chipDates.push(d.dateKey);
  });

  let headerNote = '';
  if (LOCKED_STUDENT) {
    headerNote += `<div class="alert a-ok" style="margin-bottom:8px;">🔒 <b>${LOCKED_STUDENT.Name} (${LOCKED_STUDENT.RegNo})</b> — केवल आपकी पोस्ट <b>(${LOCKED_STUDENT.PostFolder})</b> के दैनिक मिनी मॉक दिख रहे हैं। <button type="button" class="btn btn-outline btn-sm" style="margin-left:6px;" onclick="unlockStudentFilter()">🔄 अन्य छात्र बदलें</button></div>`;
  }
  if (pat && pat.subjectMiniCounts) {
    const parts = SEC_META
      .filter(s => Number(pat.subjectMiniCounts[s.key] || 0) > 0)
      .map(s => `${s.key.toUpperCase()}: <b>${pat.subjectMiniCounts[s.key]}Q / ${pat.subjectMiniMinutes[s.key]}m</b>`);
    headerNote += `<div class="alert a-info" style="margin-bottom:8px;">📘 <b>सिलेबस पैटर्न (${selPost}):</b> ${parts.join(' • ')}</div>`;
  }

  const chipBox = document.getElementById('dailyDateQuickChips');
  if (chipBox) {
    chipBox.innerHTML = headerNote + (chipDates.length > 1
      ? `<div style="font-size:12px;color:var(--gray);margin-bottom:4px;"><b>सेव्ड तारीखें (${selPost}):</b></div>` +
        chipDates.map(dt =>
          `<button type="button" class="archive-chip ${dt===selDate?'active':''}" onclick="pickDailyDate('${dt}')">📅 ${dt}${dt===today?' (आज)':''}</button>`
        ).join('')
      : '');
  }

  const isToday = selDate === today;
  const visibleSecs = SEC_META.filter(sec => {
    if (pat && pat.subjectMiniCounts) {
      return Number(pat.subjectMiniCounts[sec.key] || 0) > 0;
    }
    return true;
  });

  const cardBox = document.getElementById('dailySubjectCards');
  if (cardBox) {
    cardBox.innerHTML = visibleSecs.map(sec => {
      const hasSaved = availSubs.indexOf(sec.key) !== -1;
      const canStart = hasSaved || isToday;
      const qCnt = (pat && pat.subjectMiniCounts && pat.subjectMiniCounts[sec.key]) ? pat.subjectMiniCounts[sec.key] : 25;
      const tMin = (pat && pat.subjectMiniMinutes && pat.subjectMiniMinutes[sec.key]) ? pat.subjectMiniMinutes[sec.key] : 30;
      const statusBadge = hasSaved
        ? '<span class="badge b-on">✅ सेव्ड उपलब्ध</span>'
        : (isToday ? '<span class="badge b-info">⚡ आज का टेस्ट</span>' : '<span class="badge b-off">सेव्ड नहीं</span>');
      return `
        <div class="stat">
          <b>${sec.name}</b>
          <span>${selPost} • ${selDate} • <b>${qCnt} प्रश्न • ${tMin} मिनट</b></span>
          <div style="margin:6px 0;">${statusBadge}</div>
          <button class="btn btn-blue btn-sm" ${canStart ? '' : 'disabled'} onclick="startDaily('${sec.key}')">
            ${hasSaved ? '🚀 सेव्ड टेस्ट शुरू करें' : (isToday ? '🚀 शुरू करें' : 'उपलब्ध नहीं')}
          </button>
        </div>`;
    }).join('');
  }
};

const _prev_startDaily_sylFix = startDaily;
startDaily = async function(subject) {
  await _prev_startDaily_sylFix(subject);
  if (DAILY && DAILY.questions) {
    const palBox = document.getElementById('dlPalette');
    const palTitle = palBox && palBox.previousElementSibling;
    if (palTitle) palTitle.textContent = `प्रश्न (1–${DAILY.questions.length})`;
  }
};

const _prev_reloadFilteredArchiveForExam_sylFix = reloadFilteredArchiveForExam;
reloadFilteredArchiveForExam = function() {
  _prev_reloadFilteredArchiveForExam_sylFix();
  updateDynamicHeadersFromSyllabus_();
};

const _prev_onPortalReadyCustom_sylFix = (typeof onPortalReadyCustom === 'function') ? onPortalReadyCustom : null;
onPortalReadyCustom = function() {
  if (_prev_onPortalReadyCustom_sylFix) _prev_onPortalReadyCustom_sylFix();
  updateDynamicHeadersFromSyllabus_();
  renderDailySubjectCards();
};
// =========================================================================
// ZERO-TIMEOUT FAST SUBJECT-BY-SUBJECT MOCK GENERATOR UI (Paste at Bottom)
// =========================================================================

function sleepMs_(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

runDailyAI = async function(force) {
  const b = document.getElementById('ai_bharti').value;
  const p = document.getElementById('ai_post').value;
  showLoader(true, `[${p}] का सिलेबस पैटर्न जाँचा जा रहा है...`);
  try {
    const plan = await rpc('adminGetGenerationPlan', ADMIN_PASS, 'DAILY', '', b, p);
    if (!plan.ok) {
      alert('❌ ' + plan.error);
      return;
    }

    const doneMsgs = [];
    const errMsgs = [];
    for (let i = 0; i < plan.subjects.length; i++) {
      const sub = plan.subjects[i];
      const cnt = plan.counts[sub] || 25;
      showLoader(true, `[${p}] दैनिक मिनी-मॉक बन रहा है: ${sub.toUpperCase()} (${cnt}Q) — चरण ${i + 1}/${plan.subjects.length}...`);
      try {
        const res = await rpc('adminGenerateDailySingleSubject', ADMIN_PASS, !!force, b, p, sub);
        if (res.ok) doneMsgs.push(res.message || `${sub.toUpperCase()}(${res.count}Q)`);
        else errMsgs.push(`${sub.toUpperCase()}: ${res.error}`);
      } catch (e) {
        errMsgs.push(`${sub.toUpperCase()}: सर्वर त्रुटि`);
      }
      if (i < plan.subjects.length - 1) await sleepMs_(1500);
    }

    showLoader(false);
    let summary = '';
    if (doneMsgs.length) summary += `✅ तैयार विषय: ${doneMsgs.join(', ')}\n`;
    if (errMsgs.length) summary += `⚠️ असफल विषय:\n${errMsgs.join('\n')}`;
    alert(summary || 'प्रक्रिया पूर्ण हुई।');

    PUBLIC_STATE = await rpc('getPublicState');
    PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
    renderHome();
    renderSavedDailyDates();
    refreshAdmin();
  } catch (e) {
    showLoader(false);
  }
};

runSundayAI = async function() {
  const dt = document.getElementById('ai_sun_date').value || PUBLIC_STATE.nextSunday;
  const b = document.getElementById('ai_bharti').value;
  const p = document.getElementById('ai_post').value;
  showLoader(true, `[${p}] के फुल मॉक की तैयारी शुरू हो रही है...`);
  try {
    const plan = await rpc('adminGetGenerationPlan', ADMIN_PASS, 'FULL', dt, b, p);
    if (!plan.ok) {
      alert('❌ ' + plan.error);
      return;
    }

    const draftKey = 'D' + Date.now();
    for (let i = 0; i < plan.subjects.length; i++) {
      const sub = plan.subjects[i];
      const cnt = plan.counts[sub] || 25;
      showLoader(true, `[${p}] फुल मॉक बन रहा है: ${sub.toUpperCase()} (${cnt} प्रश्न) — चरण ${i + 1}/${plan.subjects.length}...`);
      const res = await rpc('adminGenerateFullMockSingleSubject', ADMIN_PASS, dt, b, p, sub, draftKey);
      if (!res.ok) {
        showLoader(false);
        alert(`❌ ${sub.toUpperCase()} बनाते समय त्रुटि: ${res.error}`);
        return;
      }
      if (i < plan.subjects.length - 1) await sleepMs_(1500);
    }

    showLoader(true, `[${p}] का फुल मॉक सर्वर पर सेव और रोल नंबर जारी हो रहे हैं...`);
    const fin = await rpc('adminFinalizeFullMock', ADMIN_PASS, dt, b, p, draftKey);
    showLoader(false);
    alert(fin.ok ? '✅ ' + fin.message : '❌ ' + fin.error);

    if (fin.ok) {
      PUBLIC_STATE = await rpc('getPublicState');
      PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
      renderHome();
      renderSavedFullMocks();
      refreshAdmin();
    }
  } catch (e) {
    showLoader(false);
  }
};
// =========================================================================
// TURBO SPEED BOOST UI — 0 MS INSTANT OPEN, INSTANT FILTER & PREFETCH (Bottom)
// =========================================================================

const PS_CACHE_KEY_PUB = 'ps_public_state_v4';
const DAILY_PREFETCH_MEM = {};
let _PREFETCH_INFLIGHT = {};
let _HAS_INSTANT_BOOT_CACHE = false;

async function rpcSilent(fnName, ...args) {
  const res = await fetch(API_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ fn: fnName, args: args })
  });
  return await res.json();
}

function savePublicCache_(st) {
  try {
    localStorage.setItem(PS_CACHE_KEY_PUB, JSON.stringify({ ts: Date.now(), data: st }));
  } catch (e) {}
}

function loadPublicCache_() {
  try {
    const raw = localStorage.getItem(PS_CACHE_KEY_PUB);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return (obj && obj.data) ? obj.data : null;
  } catch (e) { return null; }
}

function buildLocalDailyDates_(bFilt, pFilt) {
  const meta = (PUBLIC_STATE && PUBLIC_STATE.allDailyMeta) ? PUBLIC_STATE.allDailyMeta : [];
  const byDate = {};
  meta.forEach(m => {
    if (bFilt && m.b !== bFilt) return;
    if (pFilt && m.p !== pFilt) return;
    if (!byDate[m.d]) byDate[m.d] = [];
    if (byDate[m.d].indexOf(m.s) === -1) byDate[m.d].push(m.s);
  });
  return Object.keys(byDate).sort().reverse().map(dt => ({ dateKey: dt, subjects: byDate[dt] }));
}

function prefetchDailyInBackground_() {
  const b = document.getElementById('dl_bharti') ? document.getElementById('dl_bharti').value : '';
  const p = document.getElementById('dl_post') ? document.getElementById('dl_post').value : '';
  const dt = document.getElementById('dl_date') ? document.getElementById('dl_date').value : (PUBLIC_STATE ? PUBLIC_STATE.today : '');
  if (!b || !p || !dt) return;
  const bKey = `${dt}|${b}|${p}`;
  if (DAILY_PREFETCH_MEM[bKey] || _PREFETCH_INFLIGHT[bKey]) return;

  const savedDates = (PUBLIC_STATE && PUBLIC_STATE.savedDailyDates) ? PUBLIC_STATE.savedDailyDates : [];
  const match = savedDates.find(x => x.dateKey === dt);
  if (!match || !match.subjects || !match.subjects.length) return;

  _PREFETCH_INFLIGHT[bKey] = true;
  rpcSilent('getDailyBundleForPost', b, p, dt).then(res => {
    if (res && res.ok && res.bundle) {
      DAILY_PREFETCH_MEM[bKey] = res.bundle;
    }
  }).catch(() => {}).finally(() => {
    delete _PREFETCH_INFLIGHT[bKey];
  });
}

const _orig_rpc_turbo = rpc;
rpc = async function(fnName, ...args) {
  if (fnName === 'getPublicState' && _HAS_INSTANT_BOOT_CACHE) {
    const fresh = await rpcSilent('getPublicState');
    if (fresh && fresh.portalName) savePublicCache_(fresh);
    return fresh;
  }
  if (fnName === 'getStudentApprovedArchive' && _HAS_INSTANT_BOOT_CACHE) {
    return await rpcSilent(fnName, ...args);
  }
  const out = await _orig_rpc_turbo(fnName, ...args);
  if (fnName === 'getPublicState' && out && out.portalName) {
    savePublicCache_(out);
  }
  return out;
};

refreshDailyArchiveForSelection = async function() {
  const b = document.getElementById('dl_bharti').value;
  const p = document.getElementById('dl_post').value;
  if (PUBLIC_STATE && Array.isArray(PUBLIC_STATE.allDailyMeta)) {
    PUBLIC_STATE.savedDailyDates = buildLocalDailyDates_(b, p);
    renderSavedDailyDates();
    prefetchDailyInBackground_();
    return;
  }
  const res = await rpcSilent('getSavedTestsArchive', b, p);
  if (res && res.ok) {
    PUBLIC_STATE.savedDailyDates = res.savedDailyDates;
    renderSavedDailyDates();
    prefetchDailyInBackground_();
  }
};

const _prev_renderDailySubjectCards_turbo = renderDailySubjectCards;
renderDailySubjectCards = function() {
  _prev_renderDailySubjectCards_turbo();
  prefetchDailyInBackground_();
};

function openDailyHallImmediate_(res, subject, bVal, pVal) {
  const subName = SEC_META.find(s => s.key === subject)?.name || subject;
  const durMin = Number(res.durationMinutes || 30);
  DAILY = {
    subject,
    subName,
    dateKey: res.dateKey,
    bharti: bVal,
    postFolder: pVal,
    questions: res.questions,
    qIdx: 0,
    responses: {},
    objections: {},
    secondsLeft: durMin * 60
  };
  document.getElementById('dailyMenuCard').classList.add('hidden');
  document.getElementById('dailyResultCard').classList.add('hidden');
  document.getElementById('dailyHall').classList.remove('hidden');
  document.getElementById('dlTitle').textContent = `⚡ ${pVal} — ${subName} (${res.dateKey}) • ${res.questions.length}Q / ${durMin}m`;
  document.getElementById('dlTimer').textContent = `${String(durMin).padStart(2,'0')}:00`;
  renderDailyQ();
  const palBox = document.getElementById('dlPalette');
  const palTitle = palBox && palBox.previousElementSibling;
  if (palTitle) palTitle.textContent = `प्रश्न (1–${DAILY.questions.length})`;

  clearInterval(DL_TIMER);
  DL_TIMER = setInterval(() => {
    DAILY.secondsLeft--;
    const m = Math.floor(DAILY.secondsLeft / 60), s = DAILY.secondsLeft % 60;
    document.getElementById('dlTimer').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
    if (DAILY.secondsLeft <= 0) { clearInterval(DL_TIMER); submitDaily(); }
  }, 1000);
}

startDaily = async function(subject) {
  const chosenDate = document.getElementById('dl_date').value || (PUBLIC_STATE ? PUBLIC_STATE.today : '');
  const bVal = document.getElementById('dl_bharti').value;
  const pVal = document.getElementById('dl_post').value;
  const regVal = document.getElementById('dl_reg').value.trim() || (LOCKED_STUDENT ? LOCKED_STUDENT.RegNo : '');

  if (LOCKED_STUDENT && (LOCKED_STUDENT.Bharti !== bVal || LOCKED_STUDENT.PostFolder !== pVal)) {
    return alert(`आपको केवल अपनी पोस्ट (${LOCKED_STUDENT.PostFolder}) का मिनी मॉक देने की अनुमति है।`);
  }

  const bKey = `${chosenDate}|${bVal}|${pVal}`;
  if (DAILY_PREFETCH_MEM[bKey] && DAILY_PREFETCH_MEM[bKey][subject]) {
    openDailyHallImmediate_(DAILY_PREFETCH_MEM[bKey][subject], subject, bVal, pVal);
    return;
  }

  showLoader(true, `[${pVal}] प्रश्न लोड हो रहे हैं...`);
  try {
    const res = await rpc('getDailyMiniTest', subject, chosenDate, bVal, pVal, regVal);
    if (!res.ok) return alert(res.error);
    if (!DAILY_PREFETCH_MEM[bKey]) DAILY_PREFETCH_MEM[bKey] = {};
    DAILY_PREFETCH_MEM[bKey][subject] = res;
    openDailyHallImmediate_(res, subject, bVal, pVal);
  } catch (e) {}
};

submitDaily = async function() {
  clearInterval(DL_TIMER);
  let c = 0, w = 0;
  DAILY.questions.forEach((q, i) => {
    if (q.bonus === true) c++;
    else if (DAILY.responses[i] !== undefined) {
      if (Number(DAILY.responses[i]) === Number(q.ans)) c++; else w++;
    }
  });
  DAILY.summary = { correct: c, wrong: w };
  document.getElementById('dailyHall').classList.add('hidden');
  renderDailyResultUI();

  rpcSilent('submitDailyMiniTest', {
    regNo: document.getElementById('dl_reg').value.trim() || (LOCKED_STUDENT ? LOCKED_STUDENT.RegNo : ''),
    studentName: document.getElementById('dl_name').value.trim() || (LOCKED_STUDENT ? LOCKED_STUDENT.Name : 'अभ्यर्थी'),
    dateKey: DAILY.dateKey,
    subject: DAILY.subject,
    bharti: DAILY.bharti,
    postFolder: DAILY.postFolder,
    correct: c, wrong: w, score: c
  }).catch(() => {});
};

const _prev_showTab_turbo = showTab;
showTab = function(tab) {
  _prev_showTab_turbo(tab);
  if (tab === 'daily') prefetchDailyInBackground_();
};

const _prev_onPortalReadyCustom_turbo = (typeof onPortalReadyCustom === 'function') ? onPortalReadyCustom : null;
onPortalReadyCustom = function() {
  if (_prev_onPortalReadyCustom_turbo) _prev_onPortalReadyCustom_turbo();
  if (!LOCKED_STUDENT && PUBLIC_STATE && Array.isArray(PUBLIC_STATE.allDailyMeta)) {
    const b = document.getElementById('dl_bharti') ? document.getElementById('dl_bharti').value : '';
    const p = document.getElementById('dl_post') ? document.getElementById('dl_post').value : '';
    PUBLIC_STATE.savedDailyDates = buildLocalDailyDates_(b, p);
    renderSavedDailyDates();
  }
  prefetchDailyInBackground_();
};

(function instantBootFromCache_() {
  const cached = loadPublicCache_();
  if (!cached) return;
  _HAS_INSTANT_BOOT_CACHE = true;
  PUBLIC_STATE = cached;
  PUBLIC_STATE._allMocks = (cached.savedMocks || []).slice();
  const savedStu = getLocalStudent_();
  if (savedStu && !INIT_PARAMS.roll && !INIT_PARAMS.reg) {
    LOCKED_STUDENT = savedStu;
  }
  onApplyBhartiChange();
  if (typeof syncBhartiConfigUI_ === 'function' && cached.bhartiConfig) {
    syncBhartiConfigUI_(cached.bhartiConfig);
  }
  renderHome();
  applyLocks();
  if (LOCKED_STUDENT) {
    PUBLIC_STATE.savedMocks = PUBLIC_STATE._allMocks.filter(m =>
      m.Bharti === LOCKED_STUDENT.Bharti && m.PostFolder === LOCKED_STUDENT.PostFolder
    );
    if (Array.isArray(PUBLIC_STATE.allDailyMeta)) {
      PUBLIC_STATE.savedDailyDates = buildLocalDailyDates_(LOCKED_STUDENT.Bharti, LOCKED_STUDENT.PostFolder);
    }
  } else if (Array.isArray(PUBLIC_STATE.allDailyMeta)) {
    const b = document.getElementById('dl_bharti') ? document.getElementById('dl_bharti').value : '';
    const p = document.getElementById('dl_post') ? document.getElementById('dl_post').value : '';
    PUBLIC_STATE.savedDailyDates = buildLocalDailyDates_(b, p);
  }
  renderSavedFullMocks();
  renderSavedDailyDates();
  prefetchDailyInBackground_();
})();
// =========================================================================
// FAST startSundayExam (Full CBT Prefetch) & adminGetDashboard UI (Bottom)
// =========================================================================

const FULL_MOCK_PREFETCH_MEM = {};
let _FULL_PREFETCH_INFLIGHT = {};
const PS_ADM_SS_KEY = 'ps_admin_dash_session_v4';

function prefetchFullMockInBackground_(mockIdOpt) {
  const sel = document.getElementById('ex_mock');
  const mId = String(mockIdOpt || (sel ? sel.value : '') || '').trim();
  if (!mId || FULL_MOCK_PREFETCH_MEM[mId] || _FULL_PREFETCH_INFLIGHT[mId]) return;
  _FULL_PREFETCH_INFLIGHT[mId] = true;
  const callFn = (typeof rpcSilent === 'function') ? rpcSilent : rpc;
  callFn('getSafeFullMockQuestions', mId).then(res => {
    if (res && res.ok && res.questions) {
      FULL_MOCK_PREFETCH_MEM[mId] = res.questions;
    }
  }).catch(() => {}).finally(() => {
    delete _FULL_PREFETCH_INFLIGHT[mId];
  });
}

const _prev_showTab_fast2 = showTab;
showTab = function(tab) {
  _prev_showTab_fast2(tab);
  if (tab === 'exam') prefetchFullMockInBackground_();
};

const _prev_renderSavedFullMocks_fast2 = renderSavedFullMocks;
renderSavedFullMocks = function() {
  _prev_renderSavedFullMocks_fast2();
  const sel = document.getElementById('ex_mock');
  if (sel && !sel.dataset.pfBound) {
    sel.dataset.pfBound = '1';
    sel.addEventListener('change', () => prefetchFullMockInBackground_(sel.value));
  }
  prefetchFullMockInBackground_();
};

const _prev_selectSavedFullMock_fast2 = selectSavedFullMock;
selectSavedFullMock = function(mockId) {
  _prev_selectSavedFullMock_fast2(mockId);
  prefetchFullMockInBackground_(mockId);
};

startCBT = async function() {
  const roll = document.getElementById('ex_roll').value.trim();
  const pass = document.getElementById('ex_pass').value.trim();
  const mock = document.getElementById('ex_mock').value.trim();
  const errEl = document.getElementById('examErr');
  errEl.classList.add('hidden');
  if (!roll || !pass) {
    errEl.textContent = 'रोल/पंजीकरण नंबर व पासवर्ड दर्ज करें।';
    errEl.classList.remove('hidden');
    return;
  }

  const cachedQ = (mock && FULL_MOCK_PREFETCH_MEM[mock]) ? FULL_MOCK_PREFETCH_MEM[mock] : null;
  showLoader(true, 'परीक्षा हॉल खुल रहा है...');
  try {
    const res = await rpc('startSundayExam', roll, pass, mock, !!cachedQ);
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.classList.remove('hidden');
      return;
    }

    let finalQuestions = res.questions;
    if (res.questionsSkipped && cachedQ) {
      finalQuestions = cachedQ;
    } else if (!finalQuestions) {
      const qRes = await rpc('getSafeFullMockQuestions', res.roll.MockId);
      if (!qRes.ok) {
        errEl.textContent = qRes.error || 'मॉक के प्रश्न लोड नहीं हो पाए।';
        errEl.classList.remove('hidden');
        return;
      }
      finalQuestions = qRes.questions;
      FULL_MOCK_PREFETCH_MEM[res.roll.MockId] = finalQuestions;
    } else if (res.roll && res.roll.MockId) {
      FULL_MOCK_PREFETCH_MEM[res.roll.MockId] = finalQuestions;
    }

    const activeSecs = SEC_META.filter(s => (finalQuestions[s.key] || []).length > 0);
    if (!activeSecs.length) {
      errEl.textContent = 'इस मॉक टेस्ट में कोई प्रश्न नहीं मिला।';
      errEl.classList.remove('hidden');
      return;
    }

    const durMin = Number(res.durationMinutes || 120);
    const firstVisited = {};
    firstVisited[`${activeSecs[0].key}_0`] = true;

    CBT = {
      roll: res.roll,
      password: pass,
      student: res.student,
      mockTitle: res.mockTitle,
      neg: res.negativeMarking,
      questions: finalQuestions,
      activeSecs: activeSecs,
      secIdx: 0,
      qIdx: 0,
      responses: {},
      visited: firstVisited,
      marked: {},
      secondsLeft: durMin * 60
    };

    document.getElementById('examLoginCard').classList.add('hidden');
    document.getElementById('examDoneCard').classList.add('hidden');
    document.getElementById('cbtHall').classList.remove('hidden');
    document.getElementById('cbtTitle').textContent = `${CBT.mockTitle} (${CBT.roll.MockId})`;
    document.getElementById('cbtUser').textContent = `${CBT.student.Name} | ${CBT.roll.RollNo} | ${CBT.student.PostFolder}`;
    document.getElementById('cbtNegBadge').textContent = CBT.neg > 0 ? `⚠️ नेगेटिव: -${CBT.neg}` : '✅ नेगेटिव: 0';
    document.getElementById('cbtTimer').textContent = `${String(durMin).padStart(2,'0')}:00`;
    renderCBTSecTabs();
    renderCBTQuestion();

    clearInterval(CBT_TIMER);
    CBT_TIMER = setInterval(() => {
      CBT.secondsLeft--;
      const m = Math.floor(CBT.secondsLeft / 60), s = CBT.secondsLeft % 60;
      document.getElementById('cbtTimer').textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
      if (CBT.secondsLeft <= 0) { clearInterval(CBT_TIMER); finalSubmitCBT(); }
    }, 1000);
  } catch (e) {}
};

function saveAdminSessionCache_(data) {
  try { sessionStorage.setItem(PS_ADM_SS_KEY, JSON.stringify({ ts: Date.now(), data: data })); } catch (e) {}
}

function loadAdminSessionCache_() {
  try {
    const raw = sessionStorage.getItem(PS_ADM_SS_KEY);
    if (!raw) return null;
    const obj = JSON.parse(raw);
    return (obj && obj.data) ? obj.data : null;
  } catch (e) { return null; }
}

doAdminLogin = async function() {
  const p = document.getElementById('adm_pwd_in').value.trim();
  const res = await rpc('adminGetDashboard', p);
  if (!res.ok) return alert(res.error);
  ADMIN_PASS = p;
  ADMIN_DATA = res;
  saveAdminSessionCache_(res);
  closeModal();
  renderAdminAll();
  showTab('admin');
};

refreshAdmin = async function() {
  if (!ADMIN_PASS) return;
  const cached = loadAdminSessionCache_();
  if (cached && !ADMIN_DATA) {
    ADMIN_DATA = cached;
    renderAdminAll();
  }
  const callFn = (typeof rpcSilent === 'function') ? rpcSilent : rpc;
  try {
    const res = await callFn('adminGetDashboard', ADMIN_PASS);
    if (!res || !res.ok) return;
    ADMIN_DATA = res;
    saveAdminSessionCache_(res);
    renderAdminAll();
  } catch (e) {}
};

const _prev_logoutAdmin_fast2 = logoutAdmin;
logoutAdmin = function() {
  try { sessionStorage.removeItem(PS_ADM_SS_KEY); } catch (e) {}
  _prev_logoutAdmin_fast2();
};

prefetchFullMockInBackground_();
// =========================================================================
// 1-CLICK STUDENT MOBILE HUB & AUTO-SYNC (Paste at Bottom of app.js)
// Zero Tech Steps: Auto-Login, Auto-Fill All Tabs, Auto-Prefetch, 1-Tap Sync
// =========================================================================

const PS_MOBILE_PROFILE_KEY = 'ps_mobile_student_v1';
const PS_MOBILE_SYNC_VER_KEY = 'ps_mobile_sync_ver_v1';
let _ONECLICK_DONE_ONCE = false;

function requestMobilePersistentStorage_() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
  } catch (e) {}
}

function saveMobileProfile_(prof) {
  try { localStorage.setItem(PS_MOBILE_PROFILE_KEY, JSON.stringify(prof)); } catch (e) {}
}

function loadMobileProfile_() {
  try {
    const raw = localStorage.getItem(PS_MOBILE_PROFILE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function clearMobileProfile_() {
  try {
    localStorage.removeItem(PS_MOBILE_PROFILE_KEY);
    localStorage.removeItem(PS_MOBILE_SYNC_VER_KEY);
    localStorage.removeItem('pariksha_setu_student');
  } catch (e) {}
}

function setStudentHubVisible_(show) {
  const hub = document.getElementById('studentQuickHub');
  if (hub) hub.classList.toggle('hidden', !show);
}

function cleanSensitiveUrlParams_() {
  try {
    if (!window.history || !window.history.replaceState) return;
    const u = new URL(window.location.href);
    let changed = false;
    ['pass', 'roll', 'reg', 'name', 'mock', 'date', 'bharti', 'post'].forEach(k => {
      if (u.searchParams.has(k)) { u.searchParams.delete(k); changed = true; }
    });
    if (changed) {
      const q = u.searchParams.toString();
      window.history.replaceState(null, '', u.pathname + (q ? '?' + q : '') + u.hash);
    }
  } catch (e) {}
}

function applyStudentAutoFillEverywhere_(prof) {
  if (!prof || !prof.RegNo) return;
  const idForExam = prof.RollNo || prof.RegNo;
  const pw = prof.Password || '';

  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el && v !== undefined && v !== null && v !== '') el.value = v;
  };

  setVal('ex_roll', idForExam);
  setVal('ex_pass', pw);
  setVal('ad_id', idForExam);
  setVal('ad_pass', pw);
  setVal('ak_roll', idForExam);
  setVal('ak_pass', pw);
  setVal('rs_id', idForExam);
  setVal('dl_reg', prof.RegNo);
  setVal('dl_name', prof.Name);

  LOCKED_STUDENT = {
    RegNo: prof.RegNo,
    Name: prof.Name,
    Bharti: prof.Bharti,
    PostFolder: prof.PostFolder
  };
  saveLocalStudent_(LOCKED_STUDENT);

  ['ex_bharti', 'dl_bharti'].forEach(elId => {
    const el = document.getElementById(elId);
    if (el && [...el.options].some(o => o.value === prof.Bharti)) {
      el.value = prof.Bharti;
      el.disabled = true;
    }
  });
  populatePostSelect(document.getElementById('ex_post'), prof.Bharti, false, prof.PostFolder);
  populatePostSelect(document.getElementById('dl_post'), prof.Bharti, false, prof.PostFolder);
  if (document.getElementById('ex_post')) document.getElementById('ex_post').disabled = true;
  if (document.getElementById('dl_post')) document.getElementById('dl_post').disabled = true;

  if (prof.MockId && typeof setMockDropdownValue === 'function') {
    setMockDropdownValue(prof.MockId);
  }
}

function ensureStudentQuickHub_() {
  const wrap = document.querySelector('.wrap');
  if (!wrap) return null;
  let box = document.getElementById('studentQuickHub');
  if (!box) {
    box = document.createElement('div');
    box.id = 'studentQuickHub';
    box.className = 'card no-print';
    box.style.background = 'linear-gradient(135deg,#eff6ff 0%,#f0fdf4 100%)';
    box.style.border = '1px solid #93c5fd';
    wrap.insertBefore(box, wrap.firstChild);
  }
  return box;
}

function renderStudentQuickHub_(statusMsg) {
  const box = ensureStudentQuickHub_();
  if (!box) return;
  const prof = loadMobileProfile_();

  if (!prof || !prof.RegNo) {
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
        <b style="color:var(--navy);font-size:15px;">📱 1-Click छात्र सेटअप (एक बार लॉगिन — सब ऑटो-सेट)</b>
        <button type="button" class="btn btn-outline btn-sm" onclick="showTab('apply')">📝 नया छात्र? फॉर्म भरें</button>
      </div>
      <div class="grid g3">
        <input id="qh_id" placeholder="पंजीकरण संख्या या रोल नंबर (जैसे: RLY2026-001)">
        <input id="qh_pass" type="password" placeholder="पासवर्ड (जैसे: TRD1234)">
        <button type="button" class="btn btn-green" onclick="runStudentOneClickFromUI()">⚡ 1-Click सब सेट करें</button>
      </div>
      <div style="font-size:12px;color:#334155;margin-top:6px;">एक बार लॉगिन करते ही आपके फोन में टेस्ट, एडमिट कार्ड और उत्तर कुंजी अपने-आप सेट और फास्ट लोड हो जाएँगे।</div>
    `;
    return;
  }

  const readyTxt = statusMsg || '⚡ सभी टेस्ट व लॉगिन ऑटो-सेट हैं';
  box.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
      <div>
        <b style="color:var(--navy);font-size:15px;">👤 ${prof.Name}</b>
        <span class="badge b-info" style="margin-left:4px;">${prof.PostFolder}</span>
        <div style="font-size:12px;color:#15803d;font-weight:600;margin-top:3px;">${readyTxt} • Reg: ${prof.RegNo}</div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        <button type="button" class="btn btn-blue btn-sm" onclick="studentQuickGo('daily')">⚡ मिनी मॉक</button>
        <button type="button" class="btn btn-green btn-sm" onclick="studentQuickGo('exam')">💻 फुल CBT</button>
        <button type="button" class="btn btn-purple btn-sm" onclick="studentQuickGo('admit')">🎫 एडमिट कार्ड</button>
        <button type="button" class="btn btn-amber btn-sm" onclick="studentQuickGo('key')">🔑 उत्तर कुंजी</button>
        <button type="button" class="btn btn-outline btn-sm" onclick="studentOneClickRefresh()">🔄 ताज़ा करें</button>
        <button type="button" class="btn btn-red btn-sm" onclick="studentOneClickLogout()">बदलें</button>
      </div>
    </div>
  `;
}

async function executeStudentOneClickSync_(idVal, passVal, silentMode) {
  const callFn = (silentMode && typeof rpcSilent === 'function') ? rpcSilent : rpc;
  if (!silentMode) showLoader(true, 'आपका प्रोफाइल व सभी टेस्ट 1 क्लिक में सेट हो रहे हैं...');
  try {
    const res = await callFn('studentOneClickSync', idVal, passVal || '');
    if (!silentMode) showLoader(false);
    if (!res || !res.ok) {
      if (!silentMode) alert('❌ ' + ((res && res.error) || 'लॉगिन असफल रहा।'));
      return false;
    }

    requestMobilePersistentStorage_();

    if (res.publicState) {
      PUBLIC_STATE = res.publicState;
      PUBLIC_STATE._allMocks = (res.publicState.savedMocks || []).slice();
      if (typeof savePublicCache_ === 'function') savePublicCache_(res.publicState);
      if (typeof syncBhartiConfigUI_ === 'function' && res.publicState.bhartiConfig) {
        syncBhartiConfigUI_(res.publicState.bhartiConfig);
      }
      renderHome();
      applyLocks();
    }

    const oldProf = loadMobileProfile_() || {};
    const mergedProf = {
      RegNo: res.student.RegNo,
      Name: res.student.Name,
      Bharti: res.student.Bharti,
      PostFolder: res.student.PostFolder,
      Category: res.student.Category,
      RollNo: res.student.RollNo || res.student.RegNo,
      MockId: res.student.MockId || '',
      Password: passVal || res.student.Password || oldProf.Password || ''
    };
    saveMobileProfile_(mergedProf);
    if (res.cacheVer) {
      try { localStorage.setItem(PS_MOBILE_SYNC_VER_KEY, String(res.cacheVer)); } catch (e) {}
    }

    STUDENT_PATTERN = res.pattern || null;
    applyStudentAutoFillEverywhere_(mergedProf);

    PUBLIC_STATE.savedMocks = res.savedMocks || [];
    PUBLIC_STATE.savedDailyDates = res.savedDailyDates || [];
    renderSavedFullMocks();
    renderSavedDailyDates();

    if (res.dailyBundle && res.dailyBundleDate && typeof DAILY_PREFETCH_MEM !== 'undefined') {
      const bKey = `${res.dailyBundleDate}|${mergedProf.Bharti}|${mergedProf.PostFolder}`;
      DAILY_PREFETCH_MEM[bKey] = res.dailyBundle;
    }
    if (res.latestFullMockId && res.latestFullQuestions && typeof FULL_MOCK_PREFETCH_MEM !== 'undefined') {
      FULL_MOCK_PREFETCH_MEM[res.latestFullMockId] = res.latestFullQuestions;
    }

    const dCnt = res.dailyBundle ? Object.keys(res.dailyBundle).length : 0;
    const fReady = res.latestFullQuestions ? ' • फुल मॉक रेडी' : '';
    renderStudentQuickHub_(`✅ 1-Click रेडी (${dCnt} मिनी मॉक प्री-लोडेड${fReady})`);
    return true;
  } catch (e) {
    if (!silentMode) showLoader(false);
    return false;
  }
}

async function runStudentOneClickFromUI() {
  const idVal = (document.getElementById('qh_id').value || '').trim();
  const pwVal = (document.getElementById('qh_pass').value || '').trim();
  if (!idVal || !pwVal) return alert('कृपया पंजीकरण/रोल नंबर और पासवर्ड दोनों दर्ज करें।');
  const ok = await executeStudentOneClickSync_(idVal, pwVal, false);
  if (ok) {
    const notice = document.getElementById('autoFillNotice');
    if (notice) notice.classList.remove('hidden');
  }
}

async function studentOneClickRefresh() {
  const prof = loadMobileProfile_();
  if (!prof || !prof.RegNo) return;
  try {
    localStorage.removeItem('ps_public_state_v4');
    if (typeof DAILY_PREFETCH_MEM !== 'undefined') Object.keys(DAILY_PREFETCH_MEM).forEach(k => delete DAILY_PREFETCH_MEM[k]);
    if (typeof FULL_MOCK_PREFETCH_MEM !== 'undefined') Object.keys(FULL_MOCK_PREFETCH_MEM).forEach(k => delete FULL_MOCK_PREFETCH_MEM[k]);
  } catch (e) {}
  await executeStudentOneClickSync_(prof.RollNo || prof.RegNo, prof.Password || '', false);
}

async function studentOneClickLogout() {
  if (!confirm('क्या आप इस फोन से अपना सेव किया हुआ छात्र लॉगिन हटाना चाहते हैं?')) return;
  clearMobileProfile_();
  if (typeof unlockStudentFilter === 'function') await unlockStudentFilter();
  renderStudentQuickHub_();
}

async function studentQuickGo(targetTab) {
  const prof = loadMobileProfile_();
  if (prof) applyStudentAutoFillEverywhere_(prof);
  showTab(targetTab);
  if (targetTab === 'admit' && PUBLIC_STATE && PUBLIC_STATE.admitCardReleased && prof && prof.Password) {
    await loadAdmitCard();
  } else if (targetTab === 'key' && PUBLIC_STATE && PUBLIC_STATE.answerKeyPublished && prof && prof.Password) {
    await loadAnswerKey();
  }
}

const _prev_showTab_oneClick = showTab;
showTab = function(tab) {
  _prev_showTab_oneClick(tab);
  const inExam = (document.getElementById('cbtHall') && !document.getElementById('cbtHall').classList.contains('hidden')) ||
                 (document.getElementById('dailyHall') && !document.getElementById('dailyHall').classList.contains('hidden'));
  setStudentHubVisible_(tab !== 'admin' && !inExam);
};

const _prev_startCBT_oneClick = startCBT;
startCBT = async function() {
  await _prev_startCBT_oneClick();
  if (document.getElementById('cbtHall') && !document.getElementById('cbtHall').classList.contains('hidden')) {
    setStudentHubVisible_(false);
  }
};

const _prev_finalSubmitCBT_oneClick = finalSubmitCBT;
finalSubmitCBT = async function() {
  await _prev_finalSubmitCBT_oneClick();
  setStudentHubVisible_(true);
};

const _prev_startDaily_oneClick = startDaily;
startDaily = async function(subject) {
  await _prev_startDaily_oneClick(subject);
  if (document.getElementById('dailyHall') && !document.getElementById('dailyHall').classList.contains('hidden')) {
    setStudentHubVisible_(false);
  }
};

const _prev_submitDaily_oneClick = submitDaily;
submitDaily = async function() {
  await _prev_submitDaily_oneClick();
  setStudentHubVisible_(true);
};

const _prev_handleRegister_oneClick = handleRegister;
handleRegister = async function(e) {
  await _prev_handleRegister_oneClick(e);
  const rc = document.getElementById('regReceiptCard');
  if (rc && !rc.classList.contains('hidden')) {
    const txt = rc.textContent || '';
    const regM = txt.match(/[A-Z0-9]+2026-\d{3}/);
    const pwdM = txt.match(/TRD\d{4}/);
    if (regM && pwdM) {
      executeStudentOneClickSync_(regM[0], pwdM[0], true);
    }
  }
};

const _prev_onPortalReadyCustom_oneClick = (typeof onPortalReadyCustom === 'function') ? onPortalReadyCustom : null;
onPortalReadyCustom = function() {
  if (_prev_onPortalReadyCustom_oneClick) _prev_onPortalReadyCustom_oneClick();
  if (INIT_PARAMS.admin === '1' || _ONECLICK_DONE_ONCE) return;
  _ONECLICK_DONE_ONCE = true;

  ensureStudentQuickHub_();
  const savedProf = loadMobileProfile_();
  const urlId = INIT_PARAMS.roll || INIT_PARAMS.reg || '';
  const urlPass = INIT_PARAMS.pass || '';

  if (urlId) {
    executeStudentOneClickSync_(urlId, urlPass, false).then(ok => {
      if (ok) {
        cleanSensitiveUrlParams_();
        if (INIT_PARAMS.tab === 'admit' && PUBLIC_STATE && PUBLIC_STATE.admitCardReleased) {
          loadAdmitCard();
        }
      }
    });
  } else if (savedProf && savedProf.RegNo) {
    applyStudentAutoFillEverywhere_(savedProf);
    renderStudentQuickHub_('⚡ फोन से ऑटो-लोड (बैकग्राउंड में ताज़ा हो रहा है...)');
    executeStudentOneClickSync_(savedProf.RollNo || savedProf.RegNo, savedProf.Password || '', true);
  } else {
    renderStudentQuickHub_();
  }
};

(function bootStudentQuickHubEarly_() {
  const savedProf = loadMobileProfile_();
  if (savedProf && savedProf.RegNo) {
    applyStudentAutoFillEverywhere_(savedProf);
  }
  renderStudentQuickHub_();
})();
// =========================================================================
// PARIKSHA SETU v6.0 MASTER FRONTEND ENGINE (Paste at Bottom of app.js)
// No changes needed in index.html — Safe IIFE wrapper (Zero const conflicts)
// =========================================================================

(function() {
  const V6_PROF_KEY = 'ps_v6_student_profile';
  const V6_PUB_KEY = 'ps_v6_public_state';
  const v6DailyMem = {};
  const v6FullMem = {};
  const v6Inflight = {};
  let v6Booted = false;

  const _origShowLoader = window.showLoader;
  const _origShowTab = window.showTab;
  const _origRenderHome = window.renderHome;
  const _origApplyLocks = window.applyLocks;
  const _origRenderDailyResult = window.renderDailyResultUI;
  const _origSubmitDailyObj = window.submitDailyObj;
  const _origRenderAdminAll = window.renderAdminAll;
  const _origLogoutAdmin = window.logoutAdmin;
  const _origSyncBharti = window.syncBhartiConfigUI_;
  const _origOnReady = window.onPortalReadyCustom;

  function isAdminView_() {
    const el = document.getElementById('tab-admin');
    return !!(el && !el.classList.contains('hidden'));
  }

  function cleanErr_(msg) {
    const s = String(msg || '').trim();
    if (!s || /pdf|सिलेबस|cache|कैश|json|undefined|null|referenceerror|http|gemini|quota|exec/i.test(s)) {
      return 'कृपया थोड़ी देर बाद पुनः प्रयास करें।';
    }
    return s;
  }

  function waitMs_(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function rpcBg_(fn, ...args) {
    const res = await fetch(API_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn, args })
    });
    return await res.json();
  }

  // --- 1. CLEAN SPINNER ("Please wait..." ONLY FOR STUDENTS) ---
  window.showLoader = function(show, msg) {
    if (typeof _origShowLoader === 'function') {
      _origShowLoader(show, isAdminView_() ? (msg || 'कृपया प्रतीक्षा करें...') : 'Please wait...');
    }
  };

  // --- 2. REMOVE ADMIT CARD & ONLINE FORM FROM UI ---
  function hideRemovedUI_() {
    ['admit', 'apply'].forEach(t => {
      document.querySelectorAll(`#mainNav button[data-tab="${t}"]`).forEach(b => b.classList.add('hidden'));
      const sec = document.getElementById('tab-' + t);
      if (sec) sec.classList.add('hidden');
    });
    document.querySelectorAll('[onclick*="showTab(\'admit\'"],[onclick*="showTab(\'apply\'"],[onclick*="loadAdmitCard"]').forEach(el => {
      el.classList.add('hidden');
    });
    const af = document.getElementById('autoFillNotice');
    if (af) af.classList.add('hidden');
  }

  function setHubVis_(show) {
    const h = document.getElementById('studentQuickHub');
    if (h) h.classList.toggle('hidden', !show);
  }

  // --- 3. LOCAL STORAGE HELPERS (PROFILE & ATTEMPTS) ---
  function getProf_() {
    try { return JSON.parse(localStorage.getItem(V6_PROF_KEY) || 'null'); } catch (e) { return null; }
  }
  function setProf_(p) {
    try { localStorage.setItem(V6_PROF_KEY, JSON.stringify(p)); } catch (e) {}
  }
  function clearProf_() {
    try {
      localStorage.removeItem(V6_PROF_KEY);
      localStorage.removeItem('ps_mobile_student_v1');
      localStorage.removeItem('pariksha_setu_student');
    } catch (e) {}
  }
  function ownerTag_() {
    const p = getProf_();
    return (p && p.RegNo) ? p.RegNo.toUpperCase() : 'GUEST';
  }
  function getDAttMap_(tagOpt) {
    try { return JSON.parse(localStorage.getItem('ps_v6_datt_' + (tagOpt || ownerTag_())) || '{}'); } catch (e) { return {}; }
  }
  function setDAttMap_(m, tagOpt) {
    try {
      const ks = Object.keys(m || {});
      if (ks.length > 80) ks.sort().slice(0, ks.length - 80).forEach(k => delete m[k]);
      localStorage.setItem('ps_v6_datt_' + (tagOpt || ownerTag_()), JSON.stringify(m));
    } catch (e) {}
  }
  function getFAttMap_(tagOpt) {
    try { return JSON.parse(localStorage.getItem('ps_v6_fatt_' + (tagOpt || ownerTag_())) || '{}'); } catch (e) { return {}; }
  }
  function setFAttMap_(m, tagOpt) {
    try { localStorage.setItem('ps_v6_fatt_' + (tagOpt || ownerTag_()), JSON.stringify(m)); } catch (e) {}
  }
  function mergeAtts_(fMap, dMap, owner) {
    const tag = owner ? String(owner).toUpperCase() : ownerTag_();
    if (fMap && typeof fMap === 'object') {
      const cur = getFAttMap_(tag);
      Object.assign(cur, fMap);
      setFAttMap_(cur, tag);
    }
    if (dMap && typeof dMap === 'object') {
      const cur = getDAttMap_(tag);
      Object.assign(cur, dMap);
      setDAttMap_(cur, tag);
    }
  }
  function dKey_(dt, b, p, sub) { return `${String(dt || '').slice(0, 10)}|${b}|${p}|${sub}`; }

  // --- 4. BHARTI CONFIG & DYNAMIC SYLLABUS SUBJECTS ---
  window.syncBhartiConfigUI_ = function(cfg) {
    if (cfg && typeof cfg === 'object') {
      if (typeof BHARTI_LABELS !== 'undefined') {
        Object.keys(BHARTI_LABELS).forEach(k => { if (!cfg[k]) delete BHARTI_LABELS[k]; });
      }
      if (typeof BHARTI_POSTS !== 'undefined') {
        Object.keys(BHARTI_POSTS).forEach(k => { if (!cfg[k]) delete BHARTI_POSTS[k]; });
      }
      Object.keys(cfg).forEach(k => {
        const c = cfg[k];
        if (!c) return;
        if (typeof BHARTI_LABELS !== 'undefined') BHARTI_LABELS[k] = c.label || k;
        if (typeof BHARTI_POSTS !== 'undefined') BHARTI_POSTS[k] = Array.isArray(c.posts) ? c.posts.slice() : ['General Post'];
      });
    }
    if (typeof _origSyncBharti === 'function') {
      try { _origSyncBharti(cfg); } catch (e) {}
    }
    ['dl_bharti', 'ex_bharti', 'ai_bharti'].forEach(id => {
      const sel = document.getElementById(id);
      if (!sel || !cfg) return;
      const old = sel.value;
      sel.innerHTML = Object.keys(cfg).map(k => `<option value="${k}">${cfg[k].label || k}</option>`).join('');
      if (old && cfg[old]) sel.value = old;
    });
  };

  function getPat_(b, p) {
    return (PUBLIC_STATE && PUBLIC_STATE.blueprintPatterns) ? (PUBLIC_STATE.blueprintPatterns[`${b}__${p}`] || null) : null;
  }

  function getDynamicSubjects_(b, p, dt) {
    const pat = getPat_(b, p);
    if (pat && Array.isArray(pat.subjects) && pat.subjects.length) {
      return pat.subjects;
    }
    const meta = (PUBLIC_STATE && Array.isArray(PUBLIC_STATE.allDailyMeta)) ? PUBLIC_STATE.allDailyMeta : [];
    const seen = {}, list = [];
    meta.forEach(m => {
      if (m.b !== b || m.p !== p) return;
      if (dt && m.d !== dt) return;
      if (!seen[m.s]) {
        seen[m.s] = true;
        list.push({ key: m.s, name: m.sn || m.s, miniCount: 0, miniMinutes: 0 });
      }
    });
    return list;
  }

  function syncSecMeta_(subjectsArr, questionsObj) {
    if (typeof SEC_META === 'undefined' || !Array.isArray(SEC_META)) return [];
    const out = [];
    if (Array.isArray(subjectsArr) && subjectsArr.length) {
      subjectsArr.forEach(s => {
        if (!questionsObj || (questionsObj[s.key] && questionsObj[s.key].length)) {
          out.push({ key: s.key, name: s.name || s.key });
        }
      });
    }
    if (!out.length && questionsObj) {
      Object.keys(questionsObj).forEach(k => {
        if (Array.isArray(questionsObj[k]) && questionsObj[k].length) {
          out.push({ key: k, name: k.toUpperCase() });
        }
      });
    }
    if (out.length) {
      SEC_META.splice(0, SEC_META.length, ...out);
    }
    return out;
  }

  function buildLocalDailyDates_(b, p) {
    const meta = (PUBLIC_STATE && Array.isArray(PUBLIC_STATE.allDailyMeta)) ? PUBLIC_STATE.allDailyMeta : [];
    const map = {};
    meta.forEach(m => {
      if (b && m.b !== b) return;
      if (p && m.p !== p) return;
      if (!map[m.d]) map[m.d] = [];
      if (map[m.d].indexOf(m.s) === -1) map[m.d].push(m.s);
    });
    return Object.keys(map).sort().reverse().map(dt => ({ dateKey: dt, subjects: map[dt] }));
  }

  function syncDropdownsToPost_(b, p) {
    const cfg = (PUBLIC_STATE && PUBLIC_STATE.bhartiConfig) ? PUBLIC_STATE.bhartiConfig : null;
    ['dl_bharti', 'ex_bharti'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.disabled = false;
      if (cfg && cfg[b]) el.value = b;
    });
    ['dl_post', 'ex_post'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.disabled = false;
      const posts = (cfg && cfg[b] && cfg[b].posts) ? cfg[b].posts : [p];
      el.innerHTML = posts.map(x => `<option value="${x}">${x}</option>`).join('');
      if (p && posts.indexOf(p) !== -1) el.value = p;
    });
  }

  function autoFillInputs_(prof) {
    if (!prof || !prof.RegNo) return;
    const setV = (id, v) => { const e = document.getElementById(id); if (e && v) e.value = v; };
    setV('ex_roll', prof.RegNo);
    setV('ex_pass', prof.Password || '');
    setV('ak_roll', prof.RegNo);
    setV('ak_pass', prof.Password || '');
    setV('rs_id', prof.RegNo);
    setV('dl_reg', prof.RegNo);
    setV('dl_name', prof.Name || '');
    if (prof.Bharti && prof.PostFolder) syncDropdownsToPost_(prof.Bharti, prof.PostFolder);
  }

  function cleanUrl_() {
    try {
      if (!window.history || !window.history.replaceState) return;
      const u = new URL(window.location.href);
      let ch = false;
      ['pass', 'roll', 'reg', 'name', 'mock', 'date', 'bharti', 'post'].forEach(k => {
        if (u.searchParams.has(k)) { u.searchParams.delete(k); ch = true; }
      });
      if (ch) window.history.replaceState(null, '', u.pathname + (u.searchParams.toString() ? '?' + u.searchParams.toString() : '') + u.hash);
    } catch (e) {}
  }

  // --- 5. SILENT BACKGROUND PREFETCH (INVISIBLE TO STUDENT) ---
  function prefetchDailyBg_(b, p, dt) {
    if (!b || !p || !dt) return;
    const k = `${dt}|${b}|${p}`;
    if (v6DailyMem[k] || v6Inflight['D_' + k]) return;
    const saved = (PUBLIC_STATE && PUBLIC_STATE.savedDailyDates) ? PUBLIC_STATE.savedDailyDates : [];
    if (!saved.some(x => x.dateKey === dt && x.subjects && x.subjects.length)) return;
    v6Inflight['D_' + k] = true;
    rpcBg_('getDailyBundleForPost', b, p, dt).then(r => {
      if (r && r.ok && r.bundle) v6DailyMem[k] = r.bundle;
    }).catch(() => {}).finally(() => { delete v6Inflight['D_' + k]; });
  }

  function prefetchFullBg_(mockId) {
    const mId = String(mockId || '').trim();
    if (!mId || v6FullMem[mId] || v6Inflight['F_' + mId]) return;
    v6Inflight['F_' + mId] = true;
    rpcBg_('getSafeFullMockQuestions', mId).then(r => {
      if (r && r.ok && r.questions) v6FullMem[mId] = { questions: r.questions, subjects: r.subjects || [] };
    }).catch(() => {}).finally(() => { delete v6Inflight['F_' + mId]; });
  }

  // --- 6. CLEAN 1-ACCOUNT STUDENT HUB + ALL-BHARTI SWITCHER ---
  function ensureHub_() {
    const wrap = document.querySelector('.wrap');
    if (!wrap) return null;
    let box = document.getElementById('studentQuickHub');
    if (!box) {
      box = document.createElement('div');
      box.id = 'studentQuickHub';
      box.className = 'card no-print';
      box.style.background = '#f8fafc';
      box.style.border = '1px solid #cbd5e1';
      wrap.insertBefore(box, wrap.firstChild);
    }
    return box;
  }

  function renderHub_(modeOpt) {
    const box = ensureHub_();
    if (!box) return;
    const prof = getProf_();
    const cfg = (PUBLIC_STATE && PUBLIC_STATE.bhartiConfig) ? PUBLIC_STATE.bhartiConfig : {};
    const bKeys = Object.keys(cfg);

    if (!prof || !prof.RegNo) {
      const isSignup = modeOpt === 'signup';
      const bOpts = bKeys.map(k => `<option value="${k}">${cfg[k].label || k}</option>`).join('');
      const firstB = bKeys[0] || 'DEFENCE';
      const pOpts = ((cfg[firstB] && cfg[firstB].posts) || []).map(x => `<option value="${x}">${x}</option>`).join('');

      box.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <b style="color:var(--navy);font-size:15px;">🎓 छात्र पोर्टल (एक बार खाता — सभी भर्तियों के टेस्ट)</b>
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn ${!isSignup ? 'btn-blue' : 'btn-outline'} btn-sm" onclick="v6HubMode('login')">लॉगिन</button>
            <button type="button" class="btn ${isSignup ? 'btn-green' : 'btn-outline'} btn-sm" onclick="v6HubMode('signup')">नया खाता बनाएँ</button>
          </div>
        </div>
        ${!isSignup ? `
          <div class="grid g3">
            <input id="v6_lid" placeholder="छात्र ID / मोबाइल नंबर / ईमेल">
            <input id="v6_lpw" type="password" placeholder="पासवर्ड">
            <button type="button" class="btn btn-green" onclick="v6DoLogin()">लॉगिन करें</button>
          </div>
        ` : `
          <div class="grid g3">
            <input id="v6_sname" placeholder="पूरा नाम *">
            <input id="v6_smob" placeholder="10 अंकों का मोबाइल नंबर *" maxlength="10">
            <input id="v6_semail" type="email" placeholder="ईमेल पता *">
            <select id="v6_scat"><option value="UR">UR / General</option><option value="OBC">OBC</option><option value="EWS">EWS</option><option value="SC">SC</option><option value="ST">ST</option></select>
            <select id="v6_sb" onchange="v6FillPosts('v6_sb','v6_sp')">${bOpts}</select>
            <select id="v6_sp">${pOpts}</select>
          </div>
          <div style="margin-top:8px;">
            <button type="button" class="btn btn-green" onclick="v6DoSignup()">खाता बनाएँ व शुरू करें</button>
          </div>
        `}
      `;
      return;
    }

    const curB = (cfg[prof.Bharti] ? prof.Bharti : (bKeys[0] || 'DEFENCE'));
    const posts = (cfg[curB] && cfg[curB].posts) ? cfg[curB].posts : [prof.PostFolder];
    const curP = posts.indexOf(prof.PostFolder) !== -1 ? prof.PostFolder : posts[0];

    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
        <div>
          <b style="color:var(--navy);font-size:15px;">👤 ${prof.Name}</b>
          <span class="badge b-info" style="margin-left:6px;">${prof.RegNo}</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" class="btn btn-blue btn-sm" onclick="v6Go('daily')">⚡ मिनी मॉक</button>
          <button type="button" class="btn btn-green btn-sm" onclick="v6Go('exam')">💻 फुल मॉक</button>
          <button type="button" class="btn btn-amber btn-sm" onclick="v6Go('key')">🔑 उत्तर कुंजी</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="v6Refresh()">🔄 रिफ्रेश</button>
          <button type="button" class="btn btn-red btn-sm" onclick="v6Logout()">लॉगआउट</button>
        </div>
      </div>
      <div class="grid g3" style="align-items:center;">
        <select id="v6_sw_b" onchange="v6OnHubBhartiChange()">
          ${bKeys.map(k => `<option value="${k}" ${k === curB ? 'selected' : ''}>${cfg[k].label || k}</option>`).join('')}
        </select>
        <select id="v6_sw_p" onchange="v6SwitchPost()">
          ${posts.map(p => `<option value="${p}" ${p === curP ? 'selected' : ''}>${p}</option>`).join('')}
        </select>
        <div style="font-size:12px;color:#475569;">भर्ती बदलते ही उसके टेस्ट खुल जाएँगे</div>
      </div>
    `;
  }

  function applySyncData_(res, passFallback) {
    if (res.publicState) {
      PUBLIC_STATE = res.publicState;
      PUBLIC_STATE._allMocks = (res.publicState.savedMocks || []).slice();
      try { localStorage.setItem(V6_PUB_KEY, JSON.stringify(res.publicState)); } catch (e) {}
      window.syncBhartiConfigUI_(res.publicState.bhartiConfig);
    }
    const oldP = getProf_() || {};
    const prof = {
      RegNo: res.student.RegNo,
      Name: res.student.Name,
      Mobile: res.student.Mobile || oldP.Mobile || '',
      Email: res.student.Email || oldP.Email || '',
      Category: res.student.Category || 'UR',
      Bharti: res.student.Bharti,
      PostFolder: res.student.PostFolder,
      Password: passFallback || res.student.Password || oldP.Password || ''
    };
    setProf_(prof);
    LOCKED_STUDENT = null;
    mergeAtts_(res.fullAttemptsMap, res.dailyAttemptsMap, prof.RegNo);
    autoFillInputs_(prof);

    PUBLIC_STATE.savedMocks = res.savedMocks || [];
    PUBLIC_STATE.savedDailyDates = res.savedDailyDates || [];

    if (res.dailyBundle && res.dailyBundleDate) {
      v6DailyMem[`${res.dailyBundleDate}|${prof.Bharti}|${prof.PostFolder}`] = res.dailyBundle;
    }
    if (res.latestFullMockId && res.latestFullQuestions) {
      v6FullMem[res.latestFullMockId] = { questions: res.latestFullQuestions, subjects: res.latestFullSubjects || [] };
    }

    renderHub_();
    window.renderHome();
    window.applyLocks();
    window.renderSavedFullMocks();
    window.renderSavedDailyDates();
  }

  async function syncStudent_(idVal, pwVal, bOpt, pOpt, silent) {
    if (!silent) window.showLoader(true, 'Please wait...');
    try {
      const res = await (silent ? rpcBg_ : rpc)('studentOneClickSync', idVal, pwVal || '', bOpt || '', pOpt || '');
      if (!silent) window.showLoader(false);
      if (!res || !res.ok) {
        if (!silent) alert(cleanErr_(res && res.error));
        return false;
      }
      applySyncData_(res, pwVal);
      return true;
    } catch (e) {
      if (!silent) window.showLoader(false);
      return false;
    }
  }

  window.v6HubMode = function(m) { renderHub_(m); };

  window.v6FillPosts = function(bIdEl, pIdEl) {
    const b = document.getElementById(bIdEl).value;
    const pEl = document.getElementById(pIdEl);
    const cfg = (PUBLIC_STATE && PUBLIC_STATE.bhartiConfig) ? PUBLIC_STATE.bhartiConfig : {};
    const posts = (cfg[b] && cfg[b].posts) ? cfg[b].posts : [];
    pEl.innerHTML = posts.map(x => `<option value="${x}">${x}</option>`).join('');
  };

  window.v6DoLogin = async function() {
    const id = (document.getElementById('v6_lid').value || '').trim();
    const pw = (document.getElementById('v6_lpw').value || '').trim();
    if (!id || !pw) return alert('कृपया छात्र ID / मोबाइल और पासवर्ड दर्ज करें।');
    await syncStudent_(id, pw, '', '', false);
  };

  window.v6DoSignup = async function() {
    const name = (document.getElementById('v6_sname').value || '').trim();
    const mobile = (document.getElementById('v6_smob').value || '').trim();
    const email = (document.getElementById('v6_semail').value || '').trim();
    const category = document.getElementById('v6_scat').value;
    const bharti = document.getElementById('v6_sb').value;
    const postFolder = document.getElementById('v6_sp').value;
    if (!name || mobile.replace(/\D/g, '').length !== 10 || !email) {
      return alert('कृपया सही नाम, 10 अंकों का मोबाइल नंबर और ईमेल दर्ज करें।');
    }
    window.showLoader(true, 'Please wait...');
    try {
      const res = await rpc('registerStudent', { name, mobile, email, category, bharti, postFolder });
      window.showLoader(false);
      if (!res || !res.ok) return alert(cleanErr_(res && res.error));
      alert(`खाता तैयार है!\nछात्र ID: ${res.student.RegNo}\nपासवर्ड: ${res.student.Password}\n${res.emailDetail || ''}`);
      await syncStudent_(res.student.RegNo, res.student.Password, bharti, postFolder, false);
    } catch (e) { window.showLoader(false); }
  };

  window.v6OnHubBhartiChange = function() {
    window.v6FillPosts('v6_sw_b', 'v6_sw_p');
    window.v6SwitchPost();
  };

  window.v6SwitchPost = async function() {
    const prof = getProf_();
    const b = document.getElementById('v6_sw_b').value;
    const p = document.getElementById('v6_sw_p').value;
    if (!prof || !prof.RegNo) return;

    prof.Bharti = b;
    prof.PostFolder = p;
    setProf_(prof);
    syncDropdownsToPost_(b, p);

    if (PUBLIC_STATE && PUBLIC_STATE._allMocks) {
      PUBLIC_STATE.savedMocks = PUBLIC_STATE._allMocks.filter(m => m.Bharti === b && m.PostFolder === p);
      PUBLIC_STATE.savedDailyDates = buildLocalDailyDates_(b, p);
      window.renderSavedFullMocks();
      window.renderSavedDailyDates();
    }

    rpcBg_('switchStudentPost', prof.RegNo, b, p).then(res => {
      if (res && res.ok) applySyncData_(res, prof.Password);
    }).catch(() => {});
  };

  window.v6Refresh = async function() {
    const prof = getProf_();
    Object.keys(v6DailyMem).forEach(k => delete v6DailyMem[k]);
    Object.keys(v6FullMem).forEach(k => delete v6FullMem[k]);
    if (prof && prof.RegNo) {
      await syncStudent_(prof.RegNo, prof.Password, prof.Bharti, prof.PostFolder, false);
    } else {
      window.showLoader(true, 'Please wait...');
      try {
        const st = await rpc('getPublicState');
        window.showLoader(false);
        if (st && st.portalName) {
          PUBLIC_STATE = st;
          PUBLIC_STATE._allMocks = (st.savedMocks || []).slice();
          window.syncBhartiConfigUI_(st.bhartiConfig);
          window.renderHome();
          window.renderSavedFullMocks();
          window.renderSavedDailyDates();
        }
      } catch (e) { window.showLoader(false); }
    }
  };

  window.v6Logout = function() {
    if (!confirm('क्या आप लॉगआउट करना चाहते हैं?')) return;
    clearProf_();
    LOCKED_STUDENT = null;
    renderHub_('login');
    window.renderDailySubjectCards();
    window.renderSavedFullMocks();
  };

  window.v6Go = async function(tab) {
    const prof = getProf_();
    if (prof) autoFillInputs_(prof);
    window.showTab(tab);
    if (tab === 'key' && prof && prof.Password && typeof window.loadAnswerKey === 'function') {
      window.loadAnswerKey();
    }
  };

  // --- 7. DAILY MINI MOCK: DYNAMIC SYLLABUS FOLDERS + VIEW RESULT / RE-ATTEMPT ---
  window.refreshDailyArchiveForSelection = async function() {
    const b = document.getElementById('dl_bharti') ? document.getElementById('dl_bharti').value : '';
    const p = document.getElementById('dl_post') ? document.getElementById('dl_post').value : '';
    const prof = getProf_();
    if (prof && prof.RegNo && (prof.Bharti !== b || prof.PostFolder !== p)) {
      prof.Bharti = b; prof.PostFolder = p; setProf_(prof);
      renderHub_();
      rpcBg_('switchStudentPost', prof.RegNo, b, p).then(r => { if (r && r.ok) applySyncData_(r, prof.Password); }).catch(() => {});
    }
    if (PUBLIC_STATE && Array.isArray(PUBLIC_STATE.allDailyMeta)) {
      PUBLIC_STATE.savedDailyDates = buildLocalDailyDates_(b, p);
      window.renderSavedDailyDates();
    }
  };

  window.renderDailySubjectCards = function() {
    const today = (PUBLIC_STATE && PUBLIC_STATE.today) ? PUBLIC_STATE.today : '';
    const savedDates = (PUBLIC_STATE && PUBLIC_STATE.savedDailyDates) ? PUBLIC_STATE.savedDailyDates : [];
    const selDate = document.getElementById('dl_date') ? (document.getElementById('dl_date').value || today) : today;
    const selB = document.getElementById('dl_bharti') ? document.getElementById('dl_bharti').value : '';
    const selP = document.getElementById('dl_post') ? document.getElementById('dl_post').value : '';

    const navBtn = document.querySelector('#mainNav button[data-tab="daily"]');
    if (navBtn) navBtn.textContent = '⚡ दैनिक मिनी मॉक';
    const h2 = document.querySelector('#dailyMenuCard h2');
    if (h2) h2.textContent = `⚡ दैनिक मिनी मॉक टेस्ट — ${selP || ''}`;

    const dMap = {};
    savedDates.forEach(d => { dMap[d.dateKey] = d.subjects || []; });
    const availSubs = dMap[selDate] || [];
    const chipDates = [];
    if (today) chipDates.push(today);
    savedDates.slice(0, 10).forEach(d => { if (d.dateKey && chipDates.indexOf(d.dateKey) === -1) chipDates.push(d.dateKey); });

    const chipBox = document.getElementById('dailyDateQuickChips');
    if (chipBox) {
      chipBox.innerHTML = chipDates.length > 1
        ? `<div style="font-size:12px;color:var(--gray);margin-bottom:4px;"><b>तिथि चुनें:</b></div>` +
          chipDates.map(dt => `<button type="button" class="archive-chip ${dt === selDate ? 'active' : ''}" onclick="pickDailyDate('${dt}')">📅 ${dt}${dt === today ? ' (आज)' : ''}</button>`).join('')
        : '';
    }

    const cardBox = document.getElementById('dailySubjectCards');
    if (!cardBox) return;

    const subjects = getDynamicSubjects_(selB, selP, selDate === today ? '' : selDate);
    if (!subjects.length) {
      cardBox.innerHTML = `<div class="alert a-info" style="grid-column:1/-1;">इस भर्ती के नए टेस्ट जल्द ही उपलब्ध होंगे।</div>`;
      return;
    }

    const attMap = getDAttMap_();
    const isToday = selDate === today;

    cardBox.innerHTML = subjects.map(sub => {
      const hasSaved = availSubs.indexOf(sub.key) !== -1;
      const canStart = hasSaved || isToday;
      const att = attMap[dKey_(selDate, selB, selP, sub.key)] || null;
      const infoLine = (sub.miniCount && sub.miniMinutes) ? `${sub.miniCount} प्रश्न • ${sub.miniMinutes} मिनट` : selDate;

      if (att) {
        const tot = att.total ? `/${att.total}` : '';
        return `
          <div class="stat">
            <b>${sub.name}</b>
            <span>${infoLine}</span>
            <div style="margin:6px 0;"><span class="badge b-on">✅ पूर्ण (अंक: ${att.score}${tot})</span></div>
            <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">
              <button type="button" class="btn btn-green btn-sm" onclick="v6ViewDailyResult('${sub.key}')">📊 रिजल्ट देखें</button>
              <button type="button" class="btn btn-amber btn-sm" onclick="v6ReattemptDaily('${sub.key}')">🔁 री-अटेम्प्ट</button>
            </div>
          </div>`;
      }

      return `
        <div class="stat">
          <b>${sub.name}</b>
          <span>${infoLine}</span>
          <div style="margin:6px 0;">${hasSaved ? '<span class="badge b-on">✅ उपलब्ध</span>' : (isToday ? '<span class="badge b-info">⚡ आज का टेस्ट</span>' : '<span class="badge b-off">उपलब्ध नहीं</span>')}</div>
          <button type="button" class="btn btn-blue btn-sm" ${canStart ? '' : 'disabled'} onclick="startDaily('${sub.key}')">
            ${canStart ? '🚀 टेस्ट शुरू करें' : 'उपलब्ध नहीं'}
          </button>
        </div>`;
    }).join('');

    prefetchDailyBg_(selB, selP, selDate);
  };

  function openDailyHall_(res, subKey, b, p) {
    const subs = getDynamicSubjects_(b, p, '');
    const sObj = subs.find(x => x.key === subKey);
    const subName = res.subjectName || (sObj ? sObj.name : subKey);
    const durMin = Number(res.durationMinutes || 25);

    DAILY = {
      subject: subKey, subName, dateKey: res.dateKey, bharti: b, postFolder: p,
      questions: res.questions, qIdx: 0, responses: {}, objections: {}, secondsLeft: durMin * 60
    };
    document.getElementById('dailyMenuCard').classList.add('hidden');
    document.getElementById('dailyResultCard').classList.add('hidden');
    document.getElementById('dailyHall').classList.remove('hidden');
    setHubVis_(false);
    document.getElementById('dlTitle').textContent = `⚡ ${p} — ${subName} (${res.questions.length}Q / ${durMin}m)`;
    document.getElementById('dlTimer').textContent = `${String(durMin).padStart(2, '0')}:00`;
    renderDailyQ();
    const pal = document.getElementById('dlPalette');
    if (pal && pal.previousElementSibling) pal.previousElementSibling.textContent = `प्रश्न (1–${DAILY.questions.length})`;

    clearInterval(DL_TIMER);
    DL_TIMER = setInterval(() => {
      DAILY.secondsLeft--;
      const m = Math.floor(DAILY.secondsLeft / 60), s = DAILY.secondsLeft % 60;
      document.getElementById('dlTimer').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      if (DAILY.secondsLeft <= 0) { clearInterval(DL_TIMER); window.submitDaily(); }
    }, 1000);
  }

  window.startDaily = async function(subKey) {
    const dt = document.getElementById('dl_date').value || (PUBLIC_STATE ? PUBLIC_STATE.today : '');
    const b = document.getElementById('dl_bharti').value;
    const p = document.getElementById('dl_post').value;
    const bk = `${dt}|${b}|${p}`;

    if (v6DailyMem[bk] && v6DailyMem[bk][subKey]) {
      openDailyHall_(v6DailyMem[bk][subKey], subKey, b, p);
      return;
    }
    window.showLoader(true, 'Please wait...');
    try {
      const res = await rpc('getDailyMiniTest', subKey, dt, b, p);
      window.showLoader(false);
      if (!res || !res.ok) return alert(cleanErr_(res && res.error));
      if (!v6DailyMem[bk]) v6DailyMem[bk] = {};
      v6DailyMem[bk][subKey] = res;
      openDailyHall_(res, subKey, b, p);
    } catch (e) { window.showLoader(false); }
  };

  window.submitDaily = async function() {
    clearInterval(DL_TIMER);
    let c = 0, w = 0;
    DAILY.questions.forEach((q, i) => {
      if (q.bonus === true) c++;
      else if (DAILY.responses[i] !== undefined) { if (Number(DAILY.responses[i]) === Number(q.ans)) c++; else w++; }
    });
    DAILY.summary = { correct: c, wrong: w };

    const m = getDAttMap_();
    m[dKey_(DAILY.dateKey, DAILY.bharti, DAILY.postFolder, DAILY.subject)] = {
      dateKey: DAILY.dateKey, subject: DAILY.subject, bharti: DAILY.bharti, postFolder: DAILY.postFolder,
      correct: c, wrong: w, score: c, total: DAILY.questions.length,
      responses: Object.assign({}, DAILY.responses), objections: Object.assign({}, DAILY.objections || {}),
      submittedAt: new Date().toLocaleString('en-IN')
    };
    setDAttMap_(m);

    document.getElementById('dailyHall').classList.add('hidden');
    setHubVis_(true);
    window.renderDailyResultUI();

    const prof = getProf_();
    rpcBg_('submitDailyMiniTest', {
      regNo: (prof && prof.RegNo) || (document.getElementById('dl_reg') ? document.getElementById('dl_reg').value.trim() : 'GUEST'),
      studentName: (prof && prof.Name) || (document.getElementById('dl_name') ? document.getElementById('dl_name').value.trim() : 'छात्र'),
      dateKey: DAILY.dateKey, subject: DAILY.subject, bharti: DAILY.bharti, postFolder: DAILY.postFolder,
      correct: c, wrong: w, score: c, total: DAILY.questions.length, responses: DAILY.responses
    }).catch(() => {});
  };

  window.renderDailyResultUI = function() {
    if (typeof _origRenderDailyResult === 'function') _origRenderDailyResult();
    const card = document.getElementById('dailyResultCard');
    if (!card || !DAILY) return;
    const backBtn = card.querySelector('button[onclick="backToDailyMenu()"]');
    if (backBtn && !card.querySelector('.v6-re-daily')) {
      const rb = document.createElement('button');
      rb.type = 'button';
      rb.className = 'btn btn-amber no-print v6-re-daily';
      rb.style.margin = '10px 0 10px 8px';
      rb.textContent = '🔁 दोबारा दें (Re-attempt)';
      rb.onclick = () => window.v6ReattemptDaily(DAILY.subject);
      backBtn.insertAdjacentElement('afterend', rb);
    }
  };

  window.v6ViewDailyResult = async function(subKey) {
    const dt = document.getElementById('dl_date').value || (PUBLIC_STATE ? PUBLIC_STATE.today : '');
    const b = document.getElementById('dl_bharti').value;
    const p = document.getElementById('dl_post').value;
    const att = getDAttMap_()[dKey_(dt, b, p, subKey)];
    if (!att) return alert('रिजल्ट रिकॉर्ड नहीं मिला।');

    const bk = `${dt}|${b}|${p}`;
    let tData = (v6DailyMem[bk] && v6DailyMem[bk][subKey]) ? v6DailyMem[bk][subKey] : null;
    if (!tData) {
      window.showLoader(true, 'Please wait...');
      try {
        const r = await rpc('getDailyMiniTest', subKey, dt, b, p);
        window.showLoader(false);
        if (!r || !r.ok) return alert(cleanErr_(r && r.error));
        tData = r;
        if (!v6DailyMem[bk]) v6DailyMem[bk] = {};
        v6DailyMem[bk][subKey] = r;
      } catch (e) { window.showLoader(false); return; }
    }
    const resp = att.responses || {};
    let c = 0, w = 0;
    tData.questions.forEach((q, i) => {
      if (q.bonus === true) c++;
      else if (resp[i] !== undefined && resp[i] !== null && resp[i] !== '') {
        if (Number(resp[i]) === Number(q.ans)) c++; else w++;
      }
    });
    const subs = getDynamicSubjects_(b, p, '');
    const sObj = subs.find(x => x.key === subKey);
    DAILY = {
      subject: subKey, subName: tData.subjectName || (sObj ? sObj.name : subKey),
      dateKey: tData.dateKey || dt, bharti: b, postFolder: p, questions: tData.questions,
      qIdx: 0, responses: resp, objections: att.objections || {},
      summary: { correct: Object.keys(resp).length ? c : att.correct, wrong: Object.keys(resp).length ? w : att.wrong },
      secondsLeft: 0
    };
    document.getElementById('dailyMenuCard').classList.add('hidden');
    document.getElementById('dailyHall').classList.add('hidden');
    window.renderDailyResultUI();
  };

  window.v6ReattemptDaily = function(subKey) {
    if (!confirm('क्या आप यह मिनी मॉक दोबारा (Re-attempt) देना चाहते हैं?')) return;
    window.startDaily(subKey);
  };

  window.backToDailyMenu = function() {
    document.getElementById('dailyResultCard').classList.add('hidden');
    document.getElementById('dailyMenuCard').classList.remove('hidden');
    window.renderDailySubjectCards();
  };

  window.submitDailyObj = async function(qIdx) {
    if (typeof _origSubmitDailyObj === 'function') await _origSubmitDailyObj(qIdx);
    if (DAILY && DAILY.objections && DAILY.objections[qIdx]) {
      const m = getDAttMap_(), k = dKey_(DAILY.dateKey, DAILY.bharti, DAILY.postFolder, DAILY.subject);
      if (m[k]) { m[k].objections = Object.assign({}, DAILY.objections); setDAttMap_(m); }
    }
  };

  // --- 8. FULL CBT MOCK: DYNAMIC SYLLABUS SUBJECTS + VIEW RESULT / RE-ATTEMPT ---
  window.reloadFilteredArchiveForExam = function() {
    const b = document.getElementById('ex_bharti') ? document.getElementById('ex_bharti').value : '';
    const p = document.getElementById('ex_post') ? document.getElementById('ex_post').value : '';
    if (PUBLIC_STATE && PUBLIC_STATE._allMocks) {
      PUBLIC_STATE.savedMocks = PUBLIC_STATE._allMocks.filter(m => m.Bharti === b && m.PostFolder === p);
    }
    window.renderSavedFullMocks();
  };

  window.renderSavedFullMocks = function() {
    const b = document.getElementById('ex_bharti') ? document.getElementById('ex_bharti').value : '';
    const p = document.getElementById('ex_post') ? document.getElementById('ex_post').value : '';
    const pat = getPat_(b, p);
    const h2 = document.querySelector('#examLoginCard h2');
    if (h2) {
      h2.textContent = pat
        ? `💻 ऑनलाइन फुल मॉक परीक्षा — ${p} (${pat.totalQuestions} प्रश्न • ${pat.durationMinutes} मिनट)`
        : `💻 ऑनलाइन फुल मॉक परीक्षा — ${p || ''}`;
    }

    const mocks = (PUBLIC_STATE && PUBLIC_STATE.savedMocks) ? PUBLIC_STATE.savedMocks : [];
    const sel = document.getElementById('ex_mock');
    if (sel) {
      const old = sel.value;
      sel.innerHTML = mocks.length
        ? mocks.map(m => `<option value="${m.MockId}">${m.MockId} — ${m.Title}</option>`).join('')
        : '<option value="">अभी कोई टेस्ट उपलब्ध नहीं</option>';
      if (old && mocks.some(m => m.MockId === old)) sel.value = old;
      if (!sel.dataset.v6Bound) {
        sel.dataset.v6Bound = '1';
        sel.addEventListener('change', () => prefetchFullBg_(sel.value));
      }
      if (sel.value) prefetchFullBg_(sel.value);
    }

    const box = document.getElementById('savedFullMockArchive');
    if (!box) return;
    if (!mocks.length) {
      box.innerHTML = '<div class="alert a-info">इस भर्ती के नए फुल मॉक टेस्ट जल्द ही उपलब्ध होंगे।</div>';
      return;
    }

    const fAtt = getFAttMap_();
    box.innerHTML = `<div class="tbl-wrap"><table><tr><th>मॉक ID</th><th>शीर्षक</th><th>तिथि</th><th>कार्रवाई</th></tr>` +
      mocks.map(m => {
        const a = fAtt[m.MockId];
        const act = a
          ? `<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;"><span class="badge b-on">✅ ${a.finalScore} अंक</span><button type="button" class="btn btn-green btn-sm" onclick="v6ViewFullResult('${m.MockId}')">📊 रिजल्ट देखें</button><button type="button" class="btn btn-amber btn-sm" onclick="v6ReattemptFull('${m.MockId}')">🔁 री-अटेम्प्ट</button></div>`
          : `<button type="button" class="btn btn-blue btn-sm" onclick="v6SelectAndStartFull('${m.MockId}')">🚀 शुरू करें</button>`;
        return `<tr><td><b>${m.MockId}</b></td><td>${m.Title}</td><td>${m.ExamDate}</td><td>${act}</td></tr>`;
      }).join('') + `</table></div>`;
  };

  window.v6SelectAndStartFull = function(mockId) {
    const sel = document.getElementById('ex_mock');
    if (sel) sel.value = mockId;
    const prof = getProf_();
    if (prof) autoFillInputs_(prof);
    startCBTFlow_(false);
  };

  window.v6ViewFullResult = async function(mockId) {
    const prof = getProf_();
    const id = (prof && prof.RegNo) || (document.getElementById('ex_roll') ? document.getElementById('ex_roll').value.trim() : '');
    const pw = (prof && prof.Password) || (document.getElementById('ex_pass') ? document.getElementById('ex_pass').value.trim() : '');
    if (!id || !pw) { window.showTab('key'); return alert('कृपया अपना छात्र ID व पासवर्ड दर्ज करें।'); }
    window.showLoader(true, 'Please wait...');
    try {
      const res = await rpc('fetchAnswerKeyAndResponse', id, pw, mockId);
      window.showLoader(false);
      if (!res || !res.ok) return alert(cleanErr_(res && res.error));
      syncSecMeta_(res.subjects, res.questions);
      LAST_KEY_DATA = res;
      document.getElementById('ak_roll').value = id;
      document.getElementById('ak_pass').value = pw;
      window.showTab('key');
      renderAnswerKeyUI();
      const topCard = document.querySelector('#keyContent .card');
      if (topCard && !topCard.querySelector('.v6-re-full')) {
        const rb = document.createElement('button');
        rb.type = 'button';
        rb.className = 'btn btn-amber btn-sm no-print v6-re-full';
        rb.style.marginTop = '10px';
        rb.textContent = '🔁 दोबारा दें (Re-attempt)';
        rb.onclick = () => window.v6ReattemptFull(res.attempt.MockId);
        topCard.appendChild(rb);
      }
    } catch (e) { window.showLoader(false); }
  };

  window.v6ReattemptFull = function(mockId) {
    if (!confirm(`क्या आप फुल मॉक (${mockId}) दोबारा (Re-attempt) देना चाहते हैं?`)) return;
    closeModal();
    const sel = document.getElementById('ex_mock');
    if (sel) sel.value = mockId;
    const prof = getProf_();
    if (prof) autoFillInputs_(prof);
    window.showTab('exam');
    startCBTFlow_(true);
  };

  function openAlreadyModal_(mockId, scoreVal) {
    openModal(`
      <h3>✅ यह फुल मॉक (${mockId}) आप पहले दे चुके हैं</h3>
      <div class="alert a-ok">आप अपना रिजल्ट व हल देख सकते हैं या दोबारा (Re-attempt) दे सकते हैं।${scoreVal !== undefined && scoreVal !== '' ? `<br><b>प्राप्तांक:</b> ${scoreVal} अंक` : ''}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:12px;">
        <button type="button" class="btn btn-outline" onclick="closeModal()">बंद करें</button>
        <button type="button" class="btn btn-green" onclick="closeModal();v6ViewFullResult('${mockId}')">📊 रिजल्ट देखें</button>
        <button type="button" class="btn btn-amber" onclick="v6ReattemptFull('${mockId}')">🔁 री-अटेम्प्ट</button>
      </div>
    `);
  }

  async function startCBTFlow_(allowRe) {
    const prof = getProf_();
    const roll = (document.getElementById('ex_roll') ? document.getElementById('ex_roll').value.trim() : '') || (prof ? prof.RegNo : '');
    const pass = (document.getElementById('ex_pass') ? document.getElementById('ex_pass').value.trim() : '') || (prof ? prof.Password : '');
    const mock = document.getElementById('ex_mock') ? document.getElementById('ex_mock').value.trim() : '';
    const errEl = document.getElementById('examErr');
    if (errEl) errEl.classList.add('hidden');
    if (!roll || !pass) return alert('कृपया पहले ऊपर छात्र पोर्टल में लॉगिन करें।');
    if (!mock) return alert('कृपया उपलब्ध मॉक टेस्ट चुनें।');

    if (!allowRe) {
      const localA = getFAttMap_()[mock];
      if (localA) return openAlreadyModal_(mock, localA.finalScore);
    }

    const cached = v6FullMem[mock] || null;
    window.showLoader(true, 'Please wait...');
    try {
      const res = await rpc('startSundayExam', roll, pass, mock, !!cached, !!allowRe);
      window.showLoader(false);
      if (!res || !res.ok) {
        if (res && res.alreadyAttempted) return openAlreadyModal_(res.mockId, '');
        if (errEl) { errEl.textContent = cleanErr_(res && res.error); errEl.classList.remove('hidden'); }
        else alert(cleanErr_(res && res.error));
        return;
      }

      let finalQ = res.questions, subjList = res.subjects || [];
      if (res.questionsSkipped && cached) {
        finalQ = cached.questions;
        if (!subjList.length) subjList = cached.subjects || [];
      } else if (!finalQ) {
        window.showLoader(true, 'Please wait...');
        const qr = await rpc('getSafeFullMockQuestions', res.roll.MockId);
        window.showLoader(false);
        if (!qr || !qr.ok) return alert(cleanErr_(qr && qr.error));
        finalQ = qr.questions;
        if (!subjList.length) subjList = qr.subjects || [];
      }
      v6FullMem[res.roll.MockId] = { questions: finalQ, subjects: subjList };

      const activeSecs = syncSecMeta_(subjList, finalQ);
      if (!activeSecs.length) return alert('यह टेस्ट अभी उपलब्ध नहीं है।');

      const dur = Number(res.durationMinutes || 120);
      const firstVis = {};
      firstVis[`${activeSecs[0].key}_0`] = true;

      CBT = {
        roll: res.roll, password: pass, student: res.student, mockTitle: res.mockTitle,
        neg: res.negativeMarking, isReattempt: !!(allowRe || res.isReattempt),
        questions: finalQ, activeSecs, secIdx: 0, qIdx: 0,
        responses: {}, visited: firstVis, marked: {}, secondsLeft: dur * 60
      };
      document.getElementById('examLoginCard').classList.add('hidden');
      document.getElementById('examDoneCard').classList.add('hidden');
      document.getElementById('cbtHall').classList.remove('hidden');
      setHubVis_(false);
      document.getElementById('cbtTitle').textContent = `${CBT.mockTitle} (${CBT.roll.MockId})`;
      document.getElementById('cbtUser').textContent = `${CBT.student.Name} | ${CBT.student.PostFolder}`;
      document.getElementById('cbtNegBadge').textContent = CBT.neg > 0 ? `नेगेटिव: -${CBT.neg}` : 'नेगेटिव: 0';
      document.getElementById('cbtTimer').textContent = `${String(dur).padStart(2, '0')}:00`;
      renderCBTSecTabs();
      renderCBTQuestion();

      clearInterval(CBT_TIMER);
      CBT_TIMER = setInterval(() => {
        CBT.secondsLeft--;
        const m = Math.floor(CBT.secondsLeft / 60), s = CBT.secondsLeft % 60;
        document.getElementById('cbtTimer').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        if (CBT.secondsLeft <= 0) { clearInterval(CBT_TIMER); window.finalSubmitCBT(); }
      }, 1000);
    } catch (e) { window.showLoader(false); }
  }

  window.startCBT = function() { return startCBTFlow_(false); };

  window.finalSubmitCBT = async function() {
    closeModal();
    clearInterval(CBT_TIMER);
    const lRoll = CBT.roll.RollNo, lMock = CBT.roll.MockId, sName = CBT.student.Name, sPost = CBT.student.PostFolder, wasRe = !!CBT.isReattempt;
    window.showLoader(true, 'Please wait...');
    try {
      const res = await rpc('submitSundayExam', { rollNo: lRoll, mockId: lMock, responses: CBT.responses, isReattempt: wasRe });
      window.showLoader(false);
      if (!res || !res.ok) return alert(cleanErr_(res && res.error));

      const fm = getFAttMap_();
      fm[lMock] = { attemptId: res.attemptId, mockId: lMock, rollNo: lRoll, correct: res.correct, wrong: res.wrong, finalScore: res.finalScore, submittedAt: res.submittedAt };
      setFAttMap_(fm);

      document.getElementById('cbtHall').classList.add('hidden');
      setHubVis_(true);
      document.getElementById('examDoneCard').innerHTML = `
        <h2>✅ परीक्षा सफलतापूर्वक जमा हो गई!</h2>
        <div class="alert a-ok"><b>अभ्यर्थी:</b> ${sName} | <b>पोस्ट:</b> ${sPost}<br><b>अंतिम स्कोर:</b> <b>${res.finalScore} अंक</b> (सही: ${res.correct}, गलत: ${res.wrong})</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-green" onclick="v6ViewFullResult('${lMock}')">📊 रिजल्ट व हल देखें</button>
          <button type="button" class="btn btn-amber" onclick="v6ReattemptFull('${lMock}')">🔁 दोबारा दें (Re-attempt)</button>
          <button type="button" class="btn btn-outline" onclick="v6BackToExamMenu()">📋 सभी टेस्ट</button>
        </div>`;
      document.getElementById('examDoneCard').classList.remove('hidden');
      CBT = null;
      window.renderSavedFullMocks();
    } catch (e) { window.showLoader(false); }
  };

  window.v6BackToExamMenu = function() {
    document.getElementById('examDoneCard').classList.add('hidden');
    document.getElementById('examLoginCard').classList.remove('hidden');
    window.renderSavedFullMocks();
  };

  // --- 9. ADMIN PANEL v6.0 COMPATIBILITY (DYNAMIC SUBJECTS GENERATION) ---
  window.runDailyAI = async function(force) {
    const b = document.getElementById('ai_bharti').value;
    const p = document.getElementById('ai_post').value;
    window.showLoader(true, `[${p}] सिलेबस पैटर्न जाँचा जा रहा है...`);
    try {
      const plan = await rpc('adminGetGenerationPlan', ADMIN_PASS, 'DAILY', '', b, p);
      if (!plan || !plan.ok) { window.showLoader(false); return alert('❌ ' + ((plan && plan.error) || 'त्रुटि')); }
      const done = [], errs = [];
      for (let i = 0; i < plan.subjects.length; i++) {
        const sk = plan.subjects[i], sn = (plan.subjectNames && plan.subjectNames[sk]) || sk, cnt = plan.counts[sk] || 20;
        window.showLoader(true, `[${p}] मिनी मॉक: ${sn} (${cnt}Q) — चरण ${i + 1}/${plan.subjects.length}...`);
        const r = await rpc('adminGenerateDailySingleSubject', ADMIN_PASS, !!force, b, p, sk);
        if (r && r.ok) done.push(r.message || sn);
        else errs.push(`${sn}: ${(r && r.error) || 'त्रुटि'}`);
        if (i < plan.subjects.length - 1) await waitMs_(1500);
      }
      window.showLoader(false);
      alert((done.length ? `✅ तैयार: ${done.join(', ')}\n` : '') + (errs.length ? `⚠️ असफल:\n${errs.join('\n')}` : ''));
      PUBLIC_STATE = await rpc('getPublicState');
      PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
      window.renderSavedDailyDates();
      refreshAdmin();
    } catch (e) { window.showLoader(false); }
  };

  window.runSundayAI = async function() {
    const dt = document.getElementById('ai_sun_date').value || PUBLIC_STATE.nextSunday;
    const b = document.getElementById('ai_bharti').value;
    const p = document.getElementById('ai_post').value;
    window.showLoader(true, `[${p}] फुल मॉक पैटर्न जाँचा जा रहा है...`);
    try {
      const plan = await rpc('adminGetGenerationPlan', ADMIN_PASS, 'FULL', dt, b, p);
      if (!plan || !plan.ok) { window.showLoader(false); return alert('❌ ' + ((plan && plan.error) || 'त्रुटि')); }
      const dk = 'D' + Date.now();
      for (let i = 0; i < plan.subjects.length; i++) {
        const sk = plan.subjects[i], sn = (plan.subjectNames && plan.subjectNames[sk]) || sk, cnt = plan.counts[sk] || 25;
        window.showLoader(true, `[${p}] फुल मॉक: ${sn} (${cnt}Q) — चरण ${i + 1}/${plan.subjects.length}...`);
        const r = await rpc('adminGenerateFullMockSingleSubject', ADMIN_PASS, dt, b, p, sk, dk);
        if (!r || !r.ok) { window.showLoader(false); return alert(`❌ ${sn}: ${(r && r.error) || 'त्रुटि'}`); }
        if (i < plan.subjects.length - 1) await waitMs_(1500);
      }
      window.showLoader(true, `[${p}] फुल मॉक सेव हो रहा है...`);
      const fin = await rpc('adminFinalizeFullMock', ADMIN_PASS, dt, b, p, dk);
      window.showLoader(false);
      alert(fin && fin.ok ? '✅ ' + fin.message : '❌ ' + ((fin && fin.error) || 'त्रुटि'));
      if (fin && fin.ok) {
        PUBLIC_STATE = await rpc('getPublicState');
        PUBLIC_STATE._allMocks = (PUBLIC_STATE.savedMocks || []).slice();
        window.renderSavedFullMocks();
        refreshAdmin();
      }
    } catch (e) { window.showLoader(false); }
  };

  window.renderAdminAll = function() {
    if (typeof _origRenderAdminAll === 'function') _origRenderAdminAll();
    if (!ADMIN_DATA) return;
    const dailyTbl = document.getElementById('adDailyTable');
    if (dailyTbl) {
      const list = ADMIN_DATA.dailyBanks || [];
      dailyTbl.innerHTML = list.length
        ? `<table><tr><th>तिथि</th><th>भर्ती / पोस्ट</th><th>विषय</th><th>समय</th><th>कार्रवाई</th></tr>${list.map((b, i) => `<tr><td><b>${b.DateKey}</b></td><td>${b.PostFolder || b.Bharti}</td><td>${b.SubjectName || b.Subject}</td><td>${b.CreatedAt}</td><td><button class="btn btn-red btn-sm" onclick="deleteDailyMockByIdx(${i})">🗑️ डिलीट</button></td></tr>`).join('')}</table>`
        : '<div class="alert a-info">अभी कोई दैनिक मिनी मॉक नहीं है।</div>';
    }
  };

  // --- 10. TAB HOOKS & CLEAN BOOT ---
  window.showTab = function(tab) {
    if (tab === 'admit' || tab === 'apply') {
      tab = 'daily';
      if (!getProf_()) renderHub_('signup');
    }
    if (typeof _origShowTab === 'function') _origShowTab(tab);
    hideRemovedUI_();
    const inHall = (document.getElementById('cbtHall') && !document.getElementById('cbtHall').classList.contains('hidden')) ||
                   (document.getElementById('dailyHall') && !document.getElementById('dailyHall').classList.contains('hidden'));
    setHubVis_(tab !== 'admin' && !inHall);
    if (tab === 'daily') window.renderDailySubjectCards();
    if (tab === 'exam') window.renderSavedFullMocks();
  };

  window.renderHome = function() {
    if (typeof _origRenderHome === 'function') _origRenderHome();
    hideRemovedUI_();
  };

  window.applyLocks = function() {
    if (typeof _origApplyLocks === 'function') _origApplyLocks();
    hideRemovedUI_();
  };

  window.onPortalReadyCustom = function() {
    if (typeof _origOnReady === 'function') { try { _origOnReady(); } catch (e) {} }
    hideRemovedUI_();
    if (INIT_PARAMS.admin === '1' || v6Booted) return;
    v6Booted = true;

    const prof = getProf_();
    const uId = INIT_PARAMS.reg || INIT_PARAMS.roll || '';
    const uPw = INIT_PARAMS.pass || '';
    const uB = INIT_PARAMS.bharti || '';
    const uP = INIT_PARAMS.post || '';

    if (uId) {
      syncStudent_(uId, uPw, uB, uP, false).then(ok => {
        if (ok) {
          cleanUrl_();
          if (INIT_PARAMS.tab === 'exam') window.showTab('exam');
          else if (INIT_PARAMS.tab === 'daily') window.showTab('daily');
        }
      });
    } else if (prof && prof.RegNo) {
      autoFillInputs_(prof);
      renderHub_();
      syncStudent_(prof.RegNo, prof.Password, prof.Bharti, prof.PostFolder, true);
    } else {
      renderHub_('login');
    }
  };

  hideRemovedUI_();
  renderHub_();
})();
